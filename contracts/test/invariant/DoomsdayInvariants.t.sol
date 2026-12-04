// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {console2} from "forge-std/console2.sol";
import {DoomsdayBase} from "../utils/DoomsdayBase.sol";
import {DoomsdayClock} from "../../src/DoomsdayClock.sol";
import {BunkerVault} from "../../src/BunkerVault.sol";
import {IDoomsdayClock} from "../../src/interfaces/IDoomsdayClock.sol";
import {MockPool, MockToken} from "../utils/Mocks.sol";

/// Drives random sequences of trades, votes, alerts, price moves, time and exits, and records
/// anything that breaks one of the eight TRD invariants in a ghost flag.
contract Handler is Test {
    DoomsdayClock internal clock;
    MockPool internal pool;
    MockToken internal stable;
    BunkerVault[5] internal bunkers;
    address[5] internal owners;
    address[5] internal agents;
    address[3] internal judges;

    // I1, I2, I4, I6, I8 (mine) and I3, I5 (yours) read these.
    bool public riskIncreasedWhileSealed;
    bool public exitPaceBreached;
    bool public exitHatchFailed;
    bool public voteLoosenedClock;
    bool public singleJudgeMovedClock;
    bool public incursionWithoutReport;
    bool public agentReachedOwnerFunction;
    uint64[] public restrictionTimes;

    // Coverage: proof the fuzzer reached the states the invariants are about.
    uint256 public trips;
    uint256 public callsAtMidnight;
    uint256 public eclipseExits;
    uint256 public heldTrades;

    constructor(
        DoomsdayClock clock_,
        MockPool pool_,
        MockToken stable_,
        BunkerVault[5] memory bunkers_,
        address[5] memory owners_,
        address[5] memory agents_,
        address[3] memory judges_
    ) {
        clock = clock_;
        pool = pool_;
        stable = stable_;
        bunkers = bunkers_;
        owners = owners_;
        agents = agents_;
        judges = judges_;
    }

    // ------------------------------------------------------------ actions

    function buy(uint256 i, uint256 amount) external {
        i = bound(i, 0, 4);
        amount = bound(amount, 1e6, 40e6);
        uint64 incursions = clock.incursionCount();
        vm.prank(agents[i]);
        try bunkers[i].swap(bunkers[i].stable(), amount, 1) returns (uint256 out) {
            IDoomsdayClock.State s = clock.state();
            _count(incursions, out, s);
            if (out > 0 && s != IDoomsdayClock.State.Dawn && s != IDoomsdayClock.State.Dusk) {
                riskIncreasedWhileSealed = true;
            }
        } catch {}
    }

    function sell(uint256 i, uint256 pct) external {
        i = bound(i, 0, 4);
        BunkerVault v = bunkers[i];
        uint256 held = MockToken(v.risk()).balanceOf(address(v));
        if (held == 0) return;
        uint256 amount = held * bound(pct, 1, 100) / 100;
        if (amount == 0) return;
        bool eclipse = clock.state() == IDoomsdayClock.State.Eclipse;
        uint64 incursions = clock.incursionCount();
        vm.prank(agents[i]);
        try v.swap(v.risk(), amount, 1) returns (uint256 out) {
            _count(incursions, out, clock.state());
            if (eclipse && out > 0) ++eclipseExits;
            if (eclipse && out > 0 && v.exitedInWindow() > v.exitBase() * clock.exitPaceBps() / 10_000) {
                exitPaceBreached = true;
            }
        } catch {}
    }

    function vote(uint256 j, uint256 idSeed, bool mirage) external {
        uint64 count = clock.incursionCount();
        if (count == 0) return;
        uint64 id = uint64(bound(idSeed, 1, count));
        DoomsdayClock.Verdict verdict = mirage ? DoomsdayClock.Verdict.Mirage : DoomsdayClock.Verdict.Real;
        (uint8 real, uint8 mir) = clock.votesFor(id);
        bool wasEmpty = (mirage ? mir : real) == 0;

        (uint64[4] memory before, uint256 left, uint64 incursions) = _snapshot();
        vm.prank(judges[bound(j, 0, 2)]);
        try clock.vote(id, verdict) {
            _afterRestrictingCall(before, left, incursions, wasEmpty);
        } catch {}
    }

    function alert(uint256 j, uint8 subjectSeed) external {
        // A small subject space so pairs of judges actually agree sometimes.
        bytes32 subject = bytes32(uint256(subjectSeed % 4));
        (uint64[4] memory before, uint256 left, uint64 incursions) = _snapshot();
        vm.prank(judges[bound(j, 0, 2)]);
        try clock.alert(subject) {
            _afterRestrictingCall(before, left, incursions, false);
        } catch {}
    }

    /// The threat model itself: several agents rush the same way in the same minute.
    function stampede(uint256 seed, bool selling) external {
        uint256 herd = bound(seed, 3, 5);
        uint256 start = seed % 5;
        for (uint256 k; k < herd; ++k) {
            uint256 i = (start + k) % 5;
            BunkerVault v = bunkers[i];
            uint64 incursions = clock.incursionCount();
            IDoomsdayClock.State before = clock.state();
            address tokenIn = selling ? v.risk() : v.stable();
            uint256 amount = selling ? MockToken(tokenIn).balanceOf(address(v)) / 4 : 5e6;
            if (amount == 0) continue;
            vm.prank(agents[i]);
            try v.swap(tokenIn, amount, 1) returns (uint256 out) {
                IDoomsdayClock.State s = clock.state();
                _count(incursions, out, s);
                if (!selling && out > 0 && s != IDoomsdayClock.State.Dawn && s != IDoomsdayClock.State.Dusk) {
                    riskIncreasedWhileSealed = true;
                }
                if (selling && before == IDoomsdayClock.State.Eclipse && out > 0) {
                    ++eclipseExits;
                    if (v.exitedInWindow() > v.exitBase() * clock.exitPaceBps() / 10_000) exitPaceBreached = true;
                }
            } catch {}
        }
    }

    function movePrice(int24 delta) external {
        delta = int24(bound(delta, -6_000, 6_000));
        uint64 incursions = clock.incursionCount();
        pool.setTick(clock.lastTick() + delta);
        clock.poke();
        if (clock.incursionCount() != incursions) incursionWithoutReport = true;
    }

    function wait(uint256 secs) external {
        vm.warp(block.timestamp + bound(secs, 1, 240));
    }

    function ownerExits(uint256 i) external {
        i = bound(i, 0, 4);
        uint64 incursions = clock.incursionCount();
        vm.prank(owners[i]);
        try bunkers[i].exitHatch() {}
        catch {
            exitHatchFailed = true;
        }
        if (clock.incursionCount() != incursions) incursionWithoutReport = true;
        stable.mint(address(bunkers[i]), 1_000e6); // keep the herd trading
    }

    function agentTriesOwnerFunctions(uint256 i) external {
        i = bound(i, 0, 4);
        vm.startPrank(agents[i]);
        try bunkers[i].exitHatch() {
            agentReachedOwnerFunction = true;
        } catch {}
        try bunkers[i].setCaps(type(uint256).max, type(uint256).max) {
            agentReachedOwnerFunction = true;
        } catch {}
        try bunkers[i].associate() {
            agentReachedOwnerFunction = true;
        } catch {}
        vm.stopPrank();
    }

    function _count(uint64 incursionsBefore, uint256 out, IDoomsdayClock.State s) internal {
        if (clock.incursionCount() > incursionsBefore) ++trips;
        if (out == 0) ++heldTrades;
        if (s == IDoomsdayClock.State.Midnight) ++callsAtMidnight;
    }

    function restrictionCount() external view returns (uint256) {
        return restrictionTimes.length;
    }

    // ------------------------------------------------------------ bookkeeping

    function _snapshot() internal view returns (uint64[4] memory s, uint256 left, uint64 incursions) {
        for (uint8 k = 1; k < 4; ++k) {
            s[k] = clock.strictUntil(IDoomsdayClock.State(k));
        }
        left = clock.restrictionsLeft();
        incursions = clock.incursionCount();
    }

    function _afterRestrictingCall(uint64[4] memory before, uint256 left, uint64 incursions, bool firstVote) internal {
        bool moved;
        for (uint8 k = 1; k < 4; ++k) {
            uint64 nowUntil = clock.strictUntil(IDoomsdayClock.State(k));
            if (nowUntil < before[k]) voteLoosenedClock = true;
            if (nowUntil != before[k]) moved = true;
        }
        if (moved && firstVote) singleJudgeMovedClock = true;
        if (clock.restrictionsLeft() < left) restrictionTimes.push(uint64(block.timestamp));
        if (clock.incursionCount() != incursions) incursionWithoutReport = true;
    }
}

contract DoomsdayInvariants is DoomsdayBase {
    Handler internal handler;

    function setUp() public override {
        super.setUp();
        handler = new Handler(clock, pool, stable, bunkers, owners, agents, [judgeA, judgeB, judgeC]);
        targetContract(address(handler));
    }

    function afterInvariant() public view {
        console2.log("trips", handler.trips(), "held", handler.heldTrades());
        console2.log("callsAtMidnight", handler.callsAtMidnight(), "eclipseExits", handler.eclipseExits());
        console2.log("restrictions", handler.restrictionCount());
    }

    /// I1. No risk-increasing swap executes in Eclipse or Midnight.
    function invariant_I1_noRiskIncreaseWhileSealed() public view {
        assertFalse(handler.riskIncreasedWhileSealed());
    }

    /// I2. In Eclipse, exits per window never exceed the shared pace for any Bunker.
    function invariant_I2_exitsArePaced() public view {
        assertFalse(handler.exitPaceBreached());
    }

    /// I4. Tribunal votes and alerts only ever make the Clock stricter.
    function invariant_I4_votesOnlyTighten() public view {
        assertFalse(handler.voteLoosenedClock());
    }

    /// I6. Incursions come from Bunker reports only: no vote, alert, price move or exit creates one.
    function invariant_I6_incursionsComeFromReportsOnly() public view {
        assertFalse(handler.incursionWithoutReport());
    }

    /// I7. A Midnight run lasts at most maxMidnight, and the Tribunal restricts at most
    /// maxRestrictionsPerDay times in any 24 hours.
    function invariant_I7_midnightAndBudgetLimits() public view {
        uint64 started = clock.midnightStartedAt();
        if (started != 0) assertLe(clock.strictUntil(MIDNIGHT), started + clock.maxMidnight());

        uint256 n = handler.restrictionCount();
        for (uint256 a; a < n; ++a) {
            uint256 inWindow;
            for (uint256 b = a; b < n && handler.restrictionTimes(b) < handler.restrictionTimes(a) + 1 days; ++b) {
                ++inWindow;
            }
            assertLe(inWindow, clock.maxRestrictionsPerDay());
        }
    }

    /// I8. The agent key can call nothing but swap.
    function invariant_I8_agentCanOnlySwap() public view {
        assertFalse(handler.agentReachedOwnerFunction());
    }

    // ------------------------------------------------------------------------------------------
    // TODO(Nixon), PHASES 2.5: two invariants are yours to write. The handler already records
    // what you need, so each one is a few lines. Use the ones above as the pattern.
    //
    //   I3. "exitHatch always succeeds."
    //       handler.exitHatchFailed() is set if an owner's exitHatch ever reverted, in any state.
    //
    //   I5. "One judge alone can't change the state."
    //       handler.singleJudgeMovedClock() is set if a judge's vote moved the Clock while no
    //       other judge had voted the same way yet.
    //
    // Name them invariant_I3_... and invariant_I5_..., add a one-line /// comment saying the rule
    // in your own words, then run:
    //   forge test --match-contract DoomsdayInvariants -vv
    // ------------------------------------------------------------------------------------------
}
