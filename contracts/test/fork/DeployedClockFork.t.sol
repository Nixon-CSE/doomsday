// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {DoomsdayClock} from "../../src/DoomsdayClock.sol";
import {IDoomsdayClock} from "../../src/interfaces/IDoomsdayClock.sol";

/// The Clock exactly as deployed on Hedera testnet (0.0.11724790): its bytecode, its five bound
/// Bunkers, its judges and everything that has happened to it, forked at the latest block. The
/// Tribunal path runs here as often as we like without spending the live daily restriction budget.
///   FOUNDRY_PROFILE=fork forge test --match-contract DeployedClock -vv
contract DeployedClockForkTest is Test {
    DoomsdayClock internal constant CLOCK = DoomsdayClock(0xCc2d809826675dE357834E8F333D3622D4686335);

    address[] internal bunkers;
    address internal judgeA;
    address internal judgeB;
    address internal judgeC;

    function setUp() public {
        bunkers = CLOCK.bunkerList();
        judgeA = CLOCK.judgeA();
        judgeB = CLOCK.judgeB();
        judgeC = CLOCK.judgeC();
        // Past any live Midnight, its cooldown, and the rolling 24 h restriction window.
        vm.warp(block.timestamp + 2 days);
    }

    function test_fork_deployedConfigIsTheDocumentedOne() public view {
        assertEq(bunkers.length, 5);
        assertEq(CLOCK.herdMin(), 3);
        assertEq(CLOCK.herdShareBps(), 5_000);
        assertEq(CLOCK.herdWindow(), 60);
        assertEq(CLOCK.pendingDuration(), 180);
        assertEq(CLOCK.maxMidnight(), 900);
        assertEq(CLOCK.maxRestrictionsPerDay(), 3);
        assertEq(CLOCK.relaxStep(), 300);
        assertGe(CLOCK.incursionCount(), 3);
        assertTrue(judgeA != judgeB && judgeB != judgeC && judgeA != judgeC);
    }

    function test_fork_herdTripsThenTwoMirageVotesHoldMidnightForFifteenMinutes() public {
        uint64 id = _herdSells();
        uint64 trippedAt = uint64(block.timestamp);
        assertEq(uint8(CLOCK.state()), uint8(IDoomsdayClock.State.Midnight));
        assertEq(CLOCK.strictUntil(IDoomsdayClock.State.Midnight), trippedAt + 180);

        vm.warp(block.timestamp + 40); // judges take a while

        vm.prank(judgeA);
        CLOCK.vote(id, DoomsdayClock.Verdict.Mirage);
        assertEq(CLOCK.strictUntil(IDoomsdayClock.State.Midnight), trippedAt + 180, "one judge alone changes nothing");

        vm.expectEmit(address(CLOCK));
        emit DoomsdayClock.VerdictReached(id, DoomsdayClock.Verdict.Mirage, true);
        vm.prank(judgeB);
        CLOCK.vote(id, DoomsdayClock.Verdict.Mirage);
        assertEq(CLOCK.strictUntil(IDoomsdayClock.State.Midnight), trippedAt + 900);
        assertEq(CLOCK.restrictionsLeft(), 2);

        // The third judge agreeing late changes nothing and spends nothing.
        vm.prank(judgeC);
        CLOCK.vote(id, DoomsdayClock.Verdict.Mirage);
        (, uint8 mirage) = CLOCK.votesFor(id);
        assertEq(mirage, 7); // bitmask: judges A, B and C
        assertEq(CLOCK.restrictionsLeft(), 2);

        // Still Midnight just before the cap, and it lets go on time.
        vm.warp(trippedAt + 899);
        assertEq(uint8(CLOCK.state()), uint8(IDoomsdayClock.State.Midnight));
        vm.warp(trippedAt + 900);
        assertEq(uint8(CLOCK.state()), uint8(IDoomsdayClock.State.Eclipse));
    }

    function test_fork_realVerdictNeverEndsAHalt() public {
        uint64 id = _herdSells();
        uint64 until = CLOCK.strictUntil(IDoomsdayClock.State.Midnight);

        vm.prank(judgeB);
        CLOCK.vote(id, DoomsdayClock.Verdict.Real);
        vm.prank(judgeC);
        CLOCK.vote(id, DoomsdayClock.Verdict.Real);

        assertEq(CLOCK.strictUntil(IDoomsdayClock.State.Midnight), until);
        assertEq(uint8(CLOCK.state()), uint8(IDoomsdayClock.State.Midnight));
        assertEq(CLOCK.restrictionsLeft(), 3);
    }

    function test_fork_onlyEachJudgeOnceAndOnlyOnARealIncursion() public {
        uint64 id = _herdSells();

        vm.expectRevert(DoomsdayClock.NotJudge.selector);
        vm.prank(makeAddr("stranger"));
        CLOCK.vote(id, DoomsdayClock.Verdict.Mirage);

        vm.prank(judgeA);
        CLOCK.vote(id, DoomsdayClock.Verdict.Mirage);
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.AlreadyVoted.selector, judgeA));
        vm.prank(judgeA);
        CLOCK.vote(id, DoomsdayClock.Verdict.Real);

        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.UnknownIncursion.selector, id + 1));
        vm.prank(judgeB);
        CLOCK.vote(id + 1, DoomsdayClock.Verdict.Mirage);
    }

    function test_fork_theLiveDrillIsAlreadyDecided() public {
        // Incursion #3 was the first Mirage drill: all three judges voted on the live network.
        (uint8 real, uint8 mirage) = CLOCK.votesFor(3);
        assertEq(real, 0);
        assertEq(mirage, 7); // bitmask: judges A, B and C
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.AlreadyVoted.selector, judgeA));
        vm.prank(judgeA);
        CLOCK.vote(3, DoomsdayClock.Verdict.Mirage);
    }

    /// Three of the five live Bunkers sell 2 s apart, each holding a fifth of the value; the third trips.
    function _herdSells() internal returns (uint64 id) {
        id = CLOCK.incursionCount() + 1;
        uint256 each = CLOCK.totalValue() / bunkers.length;
        for (uint256 i; i < 3; ++i) {
            if (i > 0) vm.warp(block.timestamp + 2);
            vm.prank(bunkers[i]);
            CLOCK.report(IDoomsdayClock.Direction.Reduce, each);
        }
        assertEq(CLOCK.incursionCount(), id, "the herd tripped");
    }
}
