// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";
import {IDoomsdayClock} from "./interfaces/IDoomsdayClock.sol";
import {IHRC719, IHtsToken, ISaucerSwapV2Router} from "./interfaces/ISaucerSwapV2.sol";

/// @title BunkerVault
/// @notice One per AI agent. Holds the agent's two tokens and lets the agent do exactly one thing:
/// `swap` between them, inside limits set by its owner and by the Doomsday Clock. The owner can
/// always take everything out through the Exit Hatch, whatever the Clock says.
contract BunkerVault is ReentrancyGuardTransient {
    enum Reason {
        None,
        Midnight,
        RiskIncreaseSealed,
        OverTradeCap,
        OverDailyCap,
        OverExitPace
    }

    struct Params {
        address clock;
        address router;
        address owner;
        address agent;
        uint24 poolFee;
        uint256 perTradeCap; // stable units
        uint256 dailyCap; // stable units, risk-increasing only
    }

    uint256 private constant BPS = 10_000;
    uint256 private constant DUSK_CAP_BPS = 2_500;
    uint256 private constant SWAP_DEADLINE = 60;

    IDoomsdayClock public immutable clock;
    ISaucerSwapV2Router public immutable router;
    address public immutable owner;
    address public immutable agent;
    address public immutable stable;
    address public immutable risk;
    uint24 public immutable poolFee;

    uint256 public perTradeCap;
    uint256 public dailyCap;
    uint64 public dayStart;
    uint256 public spentToday;
    uint64 public exitWindowStart;
    uint256 public exitBase;
    uint256 public exitedInWindow;

    event Swapped(IDoomsdayClock.Direction direction, uint256 amountIn, uint256 amountOut, IDoomsdayClock.State state);
    /// Refused without reverting: this trade's own report tightened the Clock, and reverting would erase that.
    event Held(IDoomsdayClock.Direction direction, uint256 amountIn, IDoomsdayClock.State state, Reason reason);
    event CapsSet(uint256 perTradeCap, uint256 dailyCap);
    event Associated(address indexed token);
    event ExitHatch(address indexed token, uint256 amount);

    error ZeroAddress();
    error OwnerIsAgent();
    error NotOwner();
    error NotAgent();
    error ZeroAmount();
    error UnknownToken(address token);
    error Sealed(IDoomsdayClock.State state, uint64 relaxesAt, Reason reason);
    error AssociateFailed(address token);
    error TokenCallFailed(address token);
    error HbarTransferFailed();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(Params memory p) {
        if (p.clock == address(0) || p.router == address(0) || p.owner == address(0) || p.agent == address(0)) {
            revert ZeroAddress();
        }
        if (p.owner == p.agent) revert OwnerIsAgent();
        clock = IDoomsdayClock(p.clock);
        router = ISaucerSwapV2Router(p.router);
        owner = p.owner;
        agent = p.agent;
        poolFee = p.poolFee;
        stable = clock.stableToken();
        risk = clock.riskToken();
        perTradeCap = p.perTradeCap;
        dailyCap = p.dailyCap;
        emit CapsSet(p.perTradeCap, p.dailyCap);
    }

    // ---------------------------------------------------------------- agent

    /// @notice The agent's only entry point. Refusals before the Clock is consulted revert with
    /// `Sealed`; a refusal caused by this trade's own report emits `Held` and returns 0.
    function swap(address tokenIn, uint256 amountIn, uint256 minOut) external nonReentrant returns (uint256 amountOut) {
        if (msg.sender != agent) revert NotAgent();
        if (amountIn == 0 || minOut == 0) revert ZeroAmount();
        if (tokenIn != stable && tokenIn != risk) revert UnknownToken(tokenIn);

        IDoomsdayClock.Direction direction = _direction(tokenIn);
        address tokenOut = tokenIn == stable ? risk : stable;
        uint256 holdings = holdingsValue();
        uint256 value = tokenIn == stable ? amountIn : clock.quoteStable(amountIn);

        IDoomsdayClock.State before = clock.state();
        Reason why = _check(before, direction, value, holdings);
        if (why != Reason.None) revert Sealed(before, clock.relaxesAt(), why);

        // The Clock and router are fixed at deploy and swap is nonReentrant, so the writes after
        // these calls can't be reached by a re-entrant call.
        // forge-lint: disable-next-line(reentrancy-no-eth)
        IDoomsdayClock.State current = clock.report(direction, holdings);
        why = _check(current, direction, value, holdings);
        if (why != Reason.None) {
            // forge-lint: disable-next-line(reentrancy-events)
            emit Held(direction, amountIn, current, why);
            return 0;
        }

        _book(direction, value, holdings);
        if (!IHtsToken(tokenIn).approve(address(router), amountIn)) revert TokenCallFailed(tokenIn);
        amountOut = router.exactInput(
            ISaucerSwapV2Router.ExactInputParams({
                path: abi.encodePacked(tokenIn, poolFee, tokenOut),
                recipient: address(this),
                deadline: block.timestamp + SWAP_DEADLINE,
                amountIn: amountIn,
                amountOutMinimum: minOut
            })
        );
        // forge-lint: disable-next-line(reentrancy-events)
        emit Swapped(direction, amountIn, amountOut, current);
    }

    // ---------------------------------------------------------------- owner

    /// @notice Associates both tokens with this vault (Hedera, HIP-719). Safe to call again.
    function associate() external onlyOwner {
        _associate(stable);
        _associate(risk);
    }

    function setCaps(uint256 perTradeCap_, uint256 dailyCap_) external onlyOwner {
        perTradeCap = perTradeCap_;
        dailyCap = dailyCap_;
        emit CapsSet(perTradeCap_, dailyCap_);
    }

    /// @notice Sends all of one asset to the owner: `stable`, `risk`, or address(0) for HBAR.
    /// Never consults the Clock. One asset per call, so a token that can't move (frozen, paused,
    /// or not associated with the owner) can't trap the other.
    function exitHatch(address token) external nonReentrant onlyOwner {
        if (token == address(0)) {
            uint256 hbar = address(this).balance;
            if (hbar == 0) return;
            (bool ok,) = owner.call{value: hbar}("");
            if (!ok) revert HbarTransferFailed();
            // forge-lint: disable-next-line(reentrancy-events)
            emit ExitHatch(address(0), hbar);
            return;
        }
        if (token != stable && token != risk) revert UnknownToken(token);
        uint256 bal = IHtsToken(token).balanceOf(address(this));
        if (bal == 0) return;
        if (!IHtsToken(token).transfer(owner, bal)) revert TokenCallFailed(token);
        // forge-lint: disable-next-line(reentrancy-events)
        emit ExitHatch(token, bal);
    }

    receive() external payable {}

    // ---------------------------------------------------------------- anyone

    /// @notice Tells the Clock what this vault holds now, without trading. Run after funding, so the
    /// herd share counts this vault from the start. The value is computed here, not supplied.
    function sync() external {
        clock.sync(holdingsValue());
    }

    // ---------------------------------------------------------------- views

    function holdingsValue() public view returns (uint256) {
        uint256 riskBal = IHtsToken(risk).balanceOf(address(this));
        return IHtsToken(stable).balanceOf(address(this)) + (riskBal == 0 ? 0 : clock.quoteStable(riskBal));
    }

    /// @notice What the vault would do with this trade right now, without the Clock report.
    function preview(address tokenIn, uint256 amountIn) external view returns (IDoomsdayClock.State, Reason) {
        if (tokenIn != stable && tokenIn != risk) revert UnknownToken(tokenIn);
        uint256 value = tokenIn == stable ? amountIn : clock.quoteStable(amountIn);
        IDoomsdayClock.State s = clock.state();
        return (s, _check(s, _direction(tokenIn), value, holdingsValue()));
    }

    // ---------------------------------------------------------------- internals

    function _check(IDoomsdayClock.State s, IDoomsdayClock.Direction direction, uint256 value, uint256 holdings)
        private
        view
        returns (Reason)
    {
        if (s == IDoomsdayClock.State.Midnight) return Reason.Midnight;

        if (direction == IDoomsdayClock.Direction.Increase) {
            if (s == IDoomsdayClock.State.Eclipse) return Reason.RiskIncreaseSealed;
            uint256 cap = s == IDoomsdayClock.State.Dusk ? perTradeCap * DUSK_CAP_BPS / BPS : perTradeCap;
            if (value > cap) return Reason.OverTradeCap;
            if (_spentToday() + value > dailyCap) return Reason.OverDailyCap;
            return Reason.None;
        }

        if (s == IDoomsdayClock.State.Eclipse) {
            (uint256 base, uint256 exited) = _exitWindow(holdings);
            if (exited + value > base * clock.exitPaceBps() / BPS) return Reason.OverExitPace;
        }
        return Reason.None;
    }

    function _book(IDoomsdayClock.Direction direction, uint256 value, uint256 holdings) private {
        if (direction == IDoomsdayClock.Direction.Increase) {
            if (block.timestamp >= uint256(dayStart) + 1 days) {
                dayStart = uint64(block.timestamp);
                spentToday = 0;
            }
            spentToday += value;
            return;
        }
        // Exits are booked in every state, so a window that started before Eclipse still counts.
        if (block.timestamp >= uint256(exitWindowStart) + clock.exitWindow()) {
            exitWindowStart = uint64(block.timestamp);
            exitBase = holdings;
            exitedInWindow = 0;
        }
        exitedInWindow += value;
    }

    function _spentToday() private view returns (uint256) {
        return block.timestamp >= uint256(dayStart) + 1 days ? 0 : spentToday;
    }

    function _exitWindow(uint256 holdings) private view returns (uint256 base, uint256 exited) {
        if (block.timestamp >= uint256(exitWindowStart) + clock.exitWindow()) return (holdings, 0);
        return (exitBase, exitedInWindow);
    }

    function _direction(address tokenIn) private view returns (IDoomsdayClock.Direction) {
        return tokenIn == stable ? IDoomsdayClock.Direction.Increase : IDoomsdayClock.Direction.Reduce;
    }

    /// @dev Checks the outcome rather than the return value: response codes differ between the
    /// network and emulators, while isAssociated() means the same thing everywhere.
    function _associate(address token) private {
        if (IHRC719(token).isAssociated()) return;
        IHRC719(token).associate();
        if (!IHRC719(token).isAssociated()) revert AssociateFailed(token);
        // forge-lint: disable-next-line(reentrancy-events)
        emit Associated(token);
    }
}
