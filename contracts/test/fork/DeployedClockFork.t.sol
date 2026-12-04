// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {DoomsdayClock} from "../../src/DoomsdayClock.sol";
import {IDoomsdayClock} from "../../src/interfaces/IDoomsdayClock.sol";

/// The Clock exactly as deployed on Hedera testnet (the one in deployments/hedera-testnet.json):
/// its bytecode, its five bound Bunkers, its judges and everything that has happened to it, forked
/// at the latest block. The Tribunal path runs here as often as we like without spending the live
/// daily restriction budget. HTS calls can't run in a plain EVM fork, so the Bunkers are pranked.
///   FOUNDRY_PROFILE=fork forge test --match-contract DeployedClock -vv
contract DeployedClockForkTest is Test {
    uint256 internal constant BOOK = 2e6; // 2 DUSD per Bunker

    DoomsdayClock internal clock;
    address[] internal bunkers;
    address internal judgeA;
    address internal judgeB;
    address internal judgeC;

    function setUp() public {
        clock = DoomsdayClock(vm.parseJsonAddress(vm.readFile("deployments/hedera-testnet.json"), ".clock"));
        bunkers = clock.bunkerList();
        judgeA = clock.judgeA();
        judgeB = clock.judgeB();
        judgeC = clock.judgeC();
        // Past any live Midnight, its cooldown, and the rolling 24 h restriction window.
        vm.warp(block.timestamp + 2 days);
    }

    function test_fork_deployedConfigIsTheDocumentedOne() public view {
        assertEq(bunkers.length, 5);
        assertEq(clock.herdMin(), 3);
        assertEq(clock.herdShareBps(), 5_000);
        assertEq(clock.herdWindow(), 60);
        assertEq(clock.pendingDuration(), 180);
        assertEq(clock.maxMidnight(), 900);
        assertEq(clock.maxRestrictionsPerDay(), 3);
        assertEq(clock.relaxStep(), 300);
        assertTrue(judgeA != judgeB && judgeB != judgeC && judgeA != judgeC);
    }

    function test_fork_herdShareCountsEverySyncedBunker() public {
        _syncAll(BOOK);
        // Bunker 4 grows to eight books: the other four hold 8 of 16, so three of them aren't a herd.
        vm.prank(bunkers[4]);
        clock.sync(8 * BOOK);
        uint64 before = clock.incursionCount();
        for (uint256 i; i < 3; ++i) {
            vm.prank(bunkers[i]);
            clock.report(IDoomsdayClock.Direction.Reduce, BOOK);
        }
        assertEq(clock.incursionCount(), before, "3 of 16 books is not a herd");
    }

    function test_fork_herdTripsThenTwoMirageVotesHoldMidnightForFifteenMinutes() public {
        uint64 id = _herdSells();
        uint64 trippedAt = uint64(block.timestamp);
        assertEq(uint8(clock.state()), uint8(IDoomsdayClock.State.Midnight));
        assertEq(clock.strictUntil(IDoomsdayClock.State.Midnight), trippedAt + 180);

        vm.warp(block.timestamp + 40); // judges take a while

        vm.prank(judgeA);
        clock.vote(id, DoomsdayClock.Verdict.Mirage);
        assertEq(clock.strictUntil(IDoomsdayClock.State.Midnight), trippedAt + 180, "one judge alone changes nothing");

        vm.expectEmit(address(clock));
        emit DoomsdayClock.VerdictReached(id, DoomsdayClock.Verdict.Mirage, true);
        vm.prank(judgeB);
        clock.vote(id, DoomsdayClock.Verdict.Mirage);
        assertEq(clock.strictUntil(IDoomsdayClock.State.Midnight), trippedAt + 900);
        uint256 left = clock.restrictionsLeft();

        // The third judge agreeing late changes nothing and spends nothing.
        vm.prank(judgeC);
        clock.vote(id, DoomsdayClock.Verdict.Mirage);
        (uint256 real, uint256 mirage) = clock.votesFor(id);
        assertEq(real, 0);
        assertEq(mirage, 3);
        assertEq(clock.restrictionsLeft(), left);

        // Still Midnight just before the cap, and it lets go on time.
        vm.warp(trippedAt + 899);
        assertEq(uint8(clock.state()), uint8(IDoomsdayClock.State.Midnight));
        vm.warp(trippedAt + 900);
        assertEq(uint8(clock.state()), uint8(IDoomsdayClock.State.Eclipse));
    }

    function test_fork_realVerdictNeverEndsAHalt() public {
        uint64 id = _herdSells();
        uint64 until = clock.strictUntil(IDoomsdayClock.State.Midnight);
        uint256 left = clock.restrictionsLeft();

        vm.prank(judgeB);
        clock.vote(id, DoomsdayClock.Verdict.Real);
        vm.prank(judgeC);
        clock.vote(id, DoomsdayClock.Verdict.Real);

        assertEq(clock.strictUntil(IDoomsdayClock.State.Midnight), until);
        assertEq(uint8(clock.state()), uint8(IDoomsdayClock.State.Midnight));
        assertEq(clock.restrictionsLeft(), left);
    }

    function test_fork_onlyEachJudgeOnceAndOnlyOnARealIncursion() public {
        uint64 id = _herdSells();

        vm.expectRevert(DoomsdayClock.NotJudge.selector);
        vm.prank(makeAddr("stranger"));
        clock.vote(id, DoomsdayClock.Verdict.Mirage);

        vm.prank(judgeA);
        clock.vote(id, DoomsdayClock.Verdict.Mirage);
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.AlreadyVoted.selector, judgeA));
        vm.prank(judgeA);
        clock.vote(id, DoomsdayClock.Verdict.Real);

        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.UnknownIncursion.selector, id + 1));
        vm.prank(judgeB);
        clock.vote(id + 1, DoomsdayClock.Verdict.Mirage);
    }

    /// Every Bunker syncs an equal book; three sell 2 s apart, and the third trips.
    function _herdSells() internal returns (uint64 id) {
        _syncAll(BOOK);
        id = clock.incursionCount() + 1;
        for (uint256 i; i < 3; ++i) {
            if (i > 0) vm.warp(block.timestamp + 2);
            vm.prank(bunkers[i]);
            clock.report(IDoomsdayClock.Direction.Reduce, BOOK);
        }
        assertEq(clock.incursionCount(), id, "the herd tripped");
    }

    function _syncAll(uint256 value) internal {
        for (uint256 i; i < bunkers.length; ++i) {
            vm.prank(bunkers[i]);
            clock.sync(value);
        }
    }
}
