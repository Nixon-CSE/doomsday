// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IDoomsdayClock} from "./interfaces/IDoomsdayClock.sol";
import {ISaucerSwapV2Pool} from "./interfaces/ISaucerSwapV2.sol";

/// @title DoomsdayClock
/// @notice A market-wide halt for AI trading agents. Bound Bunkers report every trade before
/// making it. When enough of them rush the same way at once (an Incursion), or the pool price
/// jumps (the Petrov Switch), the Clock strikes Midnight. Three Tribunal judges can then make
/// it stricter, never looser. The Clock holds no tokens and has no way to move any.
contract DoomsdayClock is IDoomsdayClock {
    enum Verdict {
        Real,
        Mirage
    }

    struct Config {
        address operator;
        address pool;
        address stable;
        address risk;
        address[3] judges;
        uint8 herdMin; // distinct Bunkers needed for an Incursion
        uint16 herdShareBps; // ...holding at least this share of bound value
        uint32 herdWindow; // ...all reporting within this many seconds
        uint32 pendingDuration; // Midnight length after a trip with no verdict
        uint32 maxMidnight; // hard cap on one Midnight run
        uint8 maxRestrictionsPerDay; // Tribunal extensions + alerts, rolling 24h
        uint32 relaxStep; // the state drops at most one level per step
        uint24 petrovTicks; // |tick move| that counts as a price jump
        uint32 maxPriceAge; // an older anchor is replaced, not compared against
        uint32 alertDuration; // Eclipse length after a Tribunal alert
        uint16 exitPaceBps; // Eclipse exit allowance per window, same for every Bunker
        uint32 exitWindow;
        uint8 maxBunkers;
    }

    struct Bunker {
        bool bound;
        uint8 index;
        uint64 lastIncreaseAt;
        uint64 lastReduceAt;
        uint128 value;
    }

    struct Incursion {
        uint64 trippedAt;
        Direction direction;
        uint8 herd;
        uint16 shareBps;
    }

    uint256 private constant BPS = 10_000;
    uint256 private constant Q96 = 2 ** 96;
    uint256 private constant MAX_RESTRICTION_SLOTS = 8;
    uint256 private constant MAX_BUNKER_SLOTS = 32;

    address public immutable operator;
    ISaucerSwapV2Pool public immutable pool;
    address public immutable override stableToken;
    address public immutable override riskToken;
    bool private immutable _stableIsToken0;
    address public immutable judgeA;
    address public immutable judgeB;
    address public immutable judgeC;
    uint8 public immutable herdMin;
    uint16 public immutable herdShareBps;
    uint32 public immutable herdWindow;
    uint32 public immutable pendingDuration;
    uint32 public immutable maxMidnight;
    uint8 public immutable maxRestrictionsPerDay;
    uint32 public immutable relaxStep;
    uint24 public immutable petrovTicks;
    uint32 public immutable maxPriceAge;
    uint32 public immutable alertDuration;
    uint16 public immutable override exitPaceBps;
    uint32 public immutable override exitWindow;
    uint8 public immutable maxBunkers;

    mapping(address => Bunker) public bunkers;
    address[] private _bunkerList;
    uint256 public totalValue;

    /// @dev The state is at least `s` while block.timestamp < _strictUntil[s]. Slot 0 (Dawn) is unused.
    uint64[4] private _strictUntil;
    uint64 public midnightStartedAt;

    uint64 public incursionCount;
    mapping(uint64 => Incursion) public incursions;
    uint64[2] private _lastTripAt; // per direction: one wave trips once

    int24 public lastTick;
    uint64 public lastTickAt;
    uint64 public jumpSeenAt; // first read of an unconfirmed Petrov jump

    mapping(uint64 => uint8) private _votedMask;
    mapping(uint64 => uint8[2]) private _tally;
    mapping(bytes32 => uint8) private _alertMask;
    uint64[MAX_RESTRICTION_SLOTS] private _restrictions;
    uint8 private _restrictionCursor;

    event Bound(address indexed bunker);
    event Unbound(address indexed bunker);
    event Reported(address indexed bunker, Direction direction, uint256 holdingsValue, State state);
    event Synced(address indexed bunker, uint256 holdingsValue);
    event IncursionTripped(uint64 indexed id, Direction direction, uint256 herd, uint256 shareBps);
    event PetrovPending(int24 fromTick, int24 toTick);
    event PetrovSwitch(int24 fromTick, int24 toTick);
    event PriceReanchored(uint64 age);
    event MidnightCooldown(uint64 until);
    event Raised(State level, uint64 until);
    event Voted(address indexed judge, uint64 indexed incursionId, Verdict verdict);
    event VerdictReached(uint64 indexed incursionId, Verdict verdict, bool applied);
    event AlertVoted(address indexed judge, bytes32 indexed subject);
    event AlertReached(bytes32 indexed subject, bool applied);

    error ZeroAddress();
    error BadConfig(string field);
    error NotOperator();
    error NotJudge();
    error NotBound(address bunker);
    error AlreadyBound(address bunker);
    error TooManyBunkers();
    error ValueTooLarge(uint256 value);
    error UnknownIncursion(uint64 id);
    error AlreadyVoted(address judge);

    constructor(Config memory c) {
        if (c.operator == address(0) || c.pool == address(0) || c.stable == address(0) || c.risk == address(0)) {
            revert ZeroAddress();
        }
        if (c.stable == c.risk) revert BadConfig("tokens");
        for (uint256 i; i < 3; ++i) {
            if (c.judges[i] == address(0)) revert ZeroAddress();
        }
        if (c.judges[0] == c.judges[1] || c.judges[0] == c.judges[2] || c.judges[1] == c.judges[2]) {
            revert BadConfig("judges");
        }
        if (c.herdMin < 2) revert BadConfig("herdMin");
        if (c.herdShareBps == 0 || c.herdShareBps > BPS) revert BadConfig("herdShareBps");
        if (c.herdWindow == 0 || c.relaxStep == 0 || c.exitWindow == 0) revert BadConfig("window");
        if (c.pendingDuration == 0 || c.pendingDuration > c.maxMidnight) revert BadConfig("pendingDuration");
        if (c.maxRestrictionsPerDay == 0 || c.maxRestrictionsPerDay > MAX_RESTRICTION_SLOTS) {
            revert BadConfig("maxRestrictionsPerDay");
        }
        if (c.petrovTicks == 0 || c.maxPriceAge == 0 || c.alertDuration == 0) revert BadConfig("price");
        if (c.exitPaceBps == 0 || c.exitPaceBps > BPS) revert BadConfig("exitPaceBps");
        if (c.maxBunkers < c.herdMin || c.maxBunkers > MAX_BUNKER_SLOTS) revert BadConfig("maxBunkers");

        operator = c.operator;
        pool = ISaucerSwapV2Pool(c.pool);
        stableToken = c.stable;
        riskToken = c.risk;
        _stableIsToken0 = c.stable < c.risk;
        judgeA = c.judges[0];
        judgeB = c.judges[1];
        judgeC = c.judges[2];
        herdMin = c.herdMin;
        herdShareBps = c.herdShareBps;
        herdWindow = c.herdWindow;
        pendingDuration = c.pendingDuration;
        maxMidnight = c.maxMidnight;
        maxRestrictionsPerDay = c.maxRestrictionsPerDay;
        relaxStep = c.relaxStep;
        petrovTicks = c.petrovTicks;
        maxPriceAge = c.maxPriceAge;
        alertDuration = c.alertDuration;
        exitPaceBps = c.exitPaceBps;
        exitWindow = c.exitWindow;
        maxBunkers = c.maxBunkers;

        (, lastTick,,,,,) = pool.slot0();
        lastTickAt = uint64(block.timestamp);
    }

    // ---------------------------------------------------------------- views

    function state() public view override returns (State) {
        for (uint256 s = 3; s > 0; --s) {
            if (block.timestamp < _strictUntil[s]) return State(s);
        }
        return State.Dawn;
    }

    function relaxesAt() external view override returns (uint64) {
        State s = state();
        return s == State.Dawn ? 0 : _strictUntil[uint8(s)];
    }

    function strictUntil(State s) external view returns (uint64) {
        return _strictUntil[uint8(s)];
    }

    function quoteStable(uint256 riskAmount) public view override returns (uint256) {
        (uint160 sqrtPriceX96,,,,,,) = pool.slot0();
        // slot0 prices token1 in token0: sqrtPriceX96^2 / 2^192 = amount1 / amount0.
        if (_stableIsToken0) return Math.mulDiv(Math.mulDiv(riskAmount, Q96, sqrtPriceX96), Q96, sqrtPriceX96);
        return Math.mulDiv(Math.mulDiv(riskAmount, sqrtPriceX96, Q96), sqrtPriceX96, Q96);
    }

    function bunkerList() external view returns (address[] memory) {
        return _bunkerList;
    }

    /// @notice How many judges have voted each way on an Incursion.
    function votesFor(uint64 incursionId) external view returns (uint256 real, uint256 mirage) {
        uint8[2] storage t = _tally[incursionId];
        return (_popcount(t[0]), _popcount(t[1]));
    }

    function restrictionsLeft() external view returns (uint256 left) {
        uint256 day = block.timestamp > 1 days ? block.timestamp - 1 days : 0;
        for (uint256 i; i < maxRestrictionsPerDay; ++i) {
            if (_restrictions[i] == 0 || _restrictions[i] <= day) ++left;
        }
    }

    // ---------------------------------------------------------------- operator

    function bind(address bunker) external {
        if (msg.sender != operator) revert NotOperator();
        if (bunker == address(0)) revert ZeroAddress();
        Bunker storage b = bunkers[bunker];
        if (b.bound) revert AlreadyBound(bunker);
        if (_bunkerList.length >= maxBunkers) revert TooManyBunkers();
        b.bound = true;
        b.index = uint8(_bunkerList.length);
        _bunkerList.push(bunker);
        emit Bound(bunker);
    }

    function unbind(address bunker) external {
        if (msg.sender != operator) revert NotOperator();
        Bunker storage b = bunkers[bunker];
        if (!b.bound) revert NotBound(bunker);
        uint256 last = _bunkerList.length - 1;
        if (b.index != last) {
            address moved = _bunkerList[last];
            _bunkerList[b.index] = moved;
            bunkers[moved].index = b.index;
        }
        _bunkerList.pop();
        totalValue -= b.value;
        delete bunkers[bunker];
        emit Unbound(bunker);
    }

    // ---------------------------------------------------------------- bunkers

    function report(Direction direction, uint256 holdingsValue) external override returns (State s) {
        Bunker storage b = _setValue(holdingsValue);
        uint64 t = uint64(block.timestamp);
        if (direction == Direction.Increase) b.lastIncreaseAt = t;
        else b.lastReduceAt = t;

        _observePrice(t);
        _detectIncursion(direction, t);

        s = state();
        emit Reported(msg.sender, direction, holdingsValue, s);
    }

    function sync(uint256 holdingsValue) external override {
        _setValue(holdingsValue);
        emit Synced(msg.sender, holdingsValue);
    }

    /// @notice Refreshes the price observation. Anyone may call it; it can only tighten.
    function poke() external {
        _observePrice(uint64(block.timestamp));
    }

    // ---------------------------------------------------------------- tribunal

    /// @notice A judge's verdict on an Incursion. Two matching verdicts decide it.
    /// Mirage extends Midnight (within the cap and the daily budget). Real is logged only:
    /// nothing a judge says can end a halt early.
    function vote(uint64 incursionId, Verdict verdict) external {
        uint8 bit = _judgeBit(msg.sender);
        Incursion storage inc = incursions[incursionId];
        if (inc.trippedAt == 0) revert UnknownIncursion(incursionId);
        uint8 voted = _votedMask[incursionId];
        if (voted & bit != 0) revert AlreadyVoted(msg.sender);
        _votedMask[incursionId] = voted | bit;

        uint8 tally = _tally[incursionId][uint8(verdict)] | bit;
        _tally[incursionId][uint8(verdict)] = tally;
        emit Voted(msg.sender, incursionId, verdict);

        if (_popcount(tally) != 2) return;
        if (verdict == Verdict.Real) {
            emit VerdictReached(incursionId, verdict, false);
            return;
        }
        uint64 until = inc.trippedAt + maxMidnight;
        bool applied = until > block.timestamp && _takeRestriction();
        if (applied) _raiseMidnight(until, inc.trippedAt);
        emit VerdictReached(incursionId, verdict, applied);
    }

    /// @notice Two judges flagging the same subject (a headline hash) put the market in
    /// Eclipse for `alertDuration`, with no Incursion needed. Each subject counts once.
    function alert(bytes32 subject) external {
        uint8 bit = _judgeBit(msg.sender);
        uint8 mask = _alertMask[subject];
        if (mask & bit != 0) revert AlreadyVoted(msg.sender);
        mask |= bit;
        _alertMask[subject] = mask;
        emit AlertVoted(msg.sender, subject);

        if (_popcount(mask) != 2) return;
        bool applied = _takeRestriction();
        if (applied) _raise(State.Eclipse, uint64(block.timestamp) + alertDuration);
        emit AlertReached(subject, applied);
    }

    // ---------------------------------------------------------------- internals

    /// @dev The caller's Bunker, after recording its new holdings value.
    function _setValue(uint256 holdingsValue) private returns (Bunker storage b) {
        b = bunkers[msg.sender];
        if (!b.bound) revert NotBound(msg.sender);
        if (holdingsValue > type(uint128).max) revert ValueTooLarge(holdingsValue);
        totalValue = totalValue - b.value + holdingsValue;
        b.value = uint128(holdingsValue);
    }

    /// @dev `lastTick` is the last accepted price. A jump past `petrovTicks` must still be there on a
    /// later read (a later consensus second) before it counts, so one push on a thin pool can't halt
    /// the fleet. A read back inside the band cancels the pending jump.
    function _observePrice(uint64 t) private {
        (, int24 tick,,,,,) = pool.slot0();
        uint64 age = t - lastTickAt;
        lastTickAt = t;

        if (age > maxPriceAge) {
            // slot0 is always the live price; only our anchor is old. A move measured across a long
            // gap is not a jump, so re-anchor without the Petrov check (and without escalating:
            // being idle is not a risk signal).
            emit PriceReanchored(age);
            jumpSeenAt = 0;
            lastTick = tick;
            return;
        }

        if (_absDiff(tick, lastTick) <= petrovTicks) {
            jumpSeenAt = 0;
            lastTick = tick;
            return;
        }

        if (jumpSeenAt == 0) {
            jumpSeenAt = t;
            emit PetrovPending(lastTick, tick);
        } else if (t > jumpSeenAt) {
            emit PetrovSwitch(lastTick, tick);
            jumpSeenAt = 0;
            lastTick = tick;
            _raiseMidnight(t + pendingDuration, t);
        }
    }

    function _detectIncursion(Direction direction, uint64 t) private {
        uint256 d = uint8(direction);
        if (_lastTripAt[d] != 0 && t < _lastTripAt[d] + herdWindow) return;

        uint256 herd;
        uint256 herdValue;
        uint256 n = _bunkerList.length;
        for (uint256 i; i < n; ++i) {
            Bunker storage b = bunkers[_bunkerList[i]];
            uint64 last = direction == Direction.Increase ? b.lastIncreaseAt : b.lastReduceAt;
            if (last != 0 && t - last < herdWindow) {
                ++herd;
                herdValue += b.value;
            }
        }
        if (herd < herdMin || totalValue == 0) return;
        uint256 shareBps = herdValue * BPS / totalValue;
        if (shareBps < herdShareBps) return;

        _lastTripAt[d] = t;
        uint64 id = ++incursionCount;
        incursions[id] = Incursion(t, direction, uint8(herd), uint16(shareBps));
        emit IncursionTripped(id, direction, herd, shareBps);
        _raiseMidnight(t + pendingDuration, t);
    }

    /// @dev Starts or extends a Midnight run that began at `runStart`, never past runStart + maxMidnight.
    /// A brand-new run can't start within one relax step of the previous one ending, so the market
    /// can't be held at Midnight back to back; it gets Eclipse (exits still allowed) instead.
    function _raiseMidnight(uint64 until, uint64 runStart) private {
        uint64 t = uint64(block.timestamp);
        if (state() != State.Midnight) {
            uint64 lastEnd = _strictUntil[3];
            if (lastEnd != 0 && runStart >= lastEnd && t < lastEnd + relaxStep) {
                emit MidnightCooldown(lastEnd + relaxStep);
                _raise(State.Eclipse, until);
                return;
            }
            midnightStartedAt = runStart;
        }
        uint64 cap = midnightStartedAt + maxMidnight;
        if (until > cap) until = cap;
        if (until <= t) return;
        _raise(State.Midnight, until);
    }

    /// @dev Holds `level` until `until`, then lets it fall one level per relaxStep. Only ever raises.
    function _raise(State level, uint64 until) private {
        uint256 top = uint8(level);
        for (uint256 s = top; s > 0; --s) {
            uint64 u = until + uint64((top - s) * relaxStep);
            if (u > _strictUntil[s]) _strictUntil[s] = u;
        }
        emit Raised(level, until);
    }

    /// @dev Rolling 24h budget shared by Mirage extensions and alerts. The ring holds the last
    /// `maxRestrictionsPerDay` restriction times; the slot at the cursor is the oldest.
    function _takeRestriction() private returns (bool) {
        uint8 cursor = _restrictionCursor;
        uint64 oldest = _restrictions[cursor];
        if (oldest != 0 && block.timestamp < uint256(oldest) + 1 days) return false;
        _restrictions[cursor] = uint64(block.timestamp);
        _restrictionCursor = uint8((cursor + 1) % maxRestrictionsPerDay);
        return true;
    }

    function _judgeBit(address who) private view returns (uint8) {
        if (who == judgeA) return 1;
        if (who == judgeB) return 2;
        if (who == judgeC) return 4;
        revert NotJudge();
    }

    function _popcount(uint8 x) private pure returns (uint256 n) {
        for (; x != 0; x &= x - 1) {
            ++n;
        }
    }

    function _absDiff(int24 a, int24 b) private pure returns (uint256) {
        return a > b ? uint256(int256(a) - int256(b)) : uint256(int256(b) - int256(a));
    }
}
