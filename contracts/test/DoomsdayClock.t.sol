// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {DoomsdayBase} from "./utils/DoomsdayBase.sol";
import {DoomsdayClock} from "../src/DoomsdayClock.sol";
import {IDoomsdayClock} from "../src/interfaces/IDoomsdayClock.sol";

contract DoomsdayClockTest is DoomsdayBase {
    DoomsdayClock.Verdict internal constant REAL = DoomsdayClock.Verdict.Real;
    DoomsdayClock.Verdict internal constant MIRAGE = DoomsdayClock.Verdict.Mirage;

    // ------------------------------------------------------------ setup and access

    function test_startsAtDawn() public view {
        _assertState(DAWN);
        assertEq(clock.relaxesAt(), 0);
        assertEq(clock.bunkerList().length, N);
    }

    function test_constructor_rejectsBadConfig() public {
        DoomsdayClock.Config memory c = defaultConfig();
        c.judges = [judgeA, judgeA, judgeC];
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.BadConfig.selector, "judges"));
        new DoomsdayClock(c);

        c = defaultConfig();
        c.herdMin = 1;
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.BadConfig.selector, "herdMin"));
        new DoomsdayClock(c);

        c = defaultConfig();
        c.pendingDuration = c.maxMidnight + 1;
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.BadConfig.selector, "pendingDuration"));
        new DoomsdayClock(c);

        c = defaultConfig();
        c.pool = address(0);
        vm.expectRevert(DoomsdayClock.ZeroAddress.selector);
        new DoomsdayClock(c);
    }

    function test_report_onlyBoundBunkers() public {
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.NotBound.selector, address(this)));
        clock.report(INCREASE, 1);
    }

    function test_report_rejectsOversizedValue() public {
        vm.prank(address(bunkers[0]));
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.ValueTooLarge.selector, uint256(type(uint128).max) + 1));
        clock.report(INCREASE, uint256(type(uint128).max) + 1);
    }

    function test_bind_onlyOperator() public {
        vm.expectRevert(DoomsdayClock.NotOperator.selector);
        clock.bind(address(0xBEEF));
        vm.expectRevert(DoomsdayClock.NotOperator.selector);
        clock.unbind(address(bunkers[0]));
    }

    function test_bind_rejectsDuplicatesAndOverflow() public {
        vm.startPrank(operator);
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.AlreadyBound.selector, address(bunkers[0])));
        clock.bind(address(bunkers[0]));
        for (uint160 i = 1; i <= 5; ++i) {
            clock.bind(address(i));
        }
        vm.expectRevert(DoomsdayClock.TooManyBunkers.selector);
        clock.bind(address(6));
        vm.stopPrank();
    }

    function test_unbind_keepsListAndTotalConsistent() public {
        _report(0, INCREASE);
        _report(4, REDUCE);
        assertEq(clock.totalValue(), 2 * START_BALANCE);

        vm.prank(operator);
        clock.unbind(address(bunkers[0]));

        assertEq(clock.totalValue(), START_BALANCE);
        address[] memory list = clock.bunkerList();
        assertEq(list.length, N - 1);
        assertEq(list[0], address(bunkers[4]), "last bunker moved into the gap");
        (, uint8 index,,,) = clock.bunkers(address(bunkers[4]));
        assertEq(index, 0);
    }

    // ------------------------------------------------------------ incursion meter

    function test_herd_tripsMidnight() public {
        _report(0, INCREASE);
        _report(1, INCREASE);
        vm.expectEmit(true, false, false, true, address(clock));
        emit DoomsdayClock.IncursionTripped(1, INCREASE, 3, 10_000);
        _report(2, INCREASE);

        _assertState(MIDNIGHT);
        (uint64 trippedAt, IDoomsdayClock.Direction d, uint8 herd, uint16 share) = clock.incursions(1);
        assertEq(trippedAt, block.timestamp);
        assertEq(uint8(d), uint8(INCREASE));
        assertEq(herd, 3);
        // Only the reporting Bunkers have registered value so far.
        assertEq(share, 10_000);
    }

    function test_herd_belowMinimumDoesNotTrip() public {
        _report(0, INCREASE);
        _report(1, INCREASE);
        _assertState(DAWN);
        assertEq(clock.incursionCount(), 0);
    }

    function test_herd_belowValueShareDoesNotTrip() public {
        // Register every Bunker's value one minute apart (five sells at once would be a stampede),
        // and make Bunker 3 big enough that any three of the others hold under half.
        stable.mint(address(bunkers[3]), 10 * START_BALANCE);
        for (uint256 i; i < N; ++i) {
            _report(i, REDUCE);
            vm.warp(block.timestamp + 61);
        }

        _report(0, INCREASE);
        _report(1, INCREASE);
        _report(2, INCREASE);
        // 3,000 of 15,000 total is a fifth.
        _assertState(DAWN);
    }

    function test_sync_countsEveryBoundVaultInTheHerdShare() public {
        // The same book as above, registered by sync instead of by trading.
        stable.mint(address(bunkers[3]), 10 * START_BALANCE);
        for (uint256 i; i < N; ++i) {
            bunkers[i].sync();
        }
        assertEq(clock.totalValue(), 15 * START_BALANCE);

        _report(0, INCREASE);
        _report(1, INCREASE);
        _report(2, INCREASE);
        _assertState(DAWN);
        assertEq(clock.incursionCount(), 0);
    }

    function test_sync_onlyBoundBunkersAndNoTradeIsRecorded() public {
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.NotBound.selector, address(this)));
        clock.sync(1);

        vm.expectEmit(address(clock));
        emit DoomsdayClock.Synced(address(bunkers[0]), START_BALANCE);
        bunkers[0].sync(); // anyone can ask; the vault computes the value itself

        (,, uint64 lastIncrease, uint64 lastReduce, uint128 value) = clock.bunkers(address(bunkers[0]));
        assertEq(value, START_BALANCE);
        assertEq(lastIncrease, 0);
        assertEq(lastReduce, 0);
        _assertState(DAWN);
    }

    function test_herd_ignoresReportsOutsideWindow() public {
        _report(0, INCREASE);
        _report(1, INCREASE);
        vm.warp(block.timestamp + 60);
        _report(2, INCREASE);
        _assertState(DAWN);
    }

    function test_herd_directionsDoNotMix() public {
        _report(0, INCREASE);
        _report(1, REDUCE);
        _report(2, INCREASE);
        _report(3, REDUCE);
        _assertState(DAWN);
    }

    function test_herd_sellStampedeAlsoTrips() public {
        _report(0, REDUCE);
        _report(1, REDUCE);
        _report(2, REDUCE);
        _assertState(MIDNIGHT);
        (, IDoomsdayClock.Direction d,,) = clock.incursions(1);
        assertEq(uint8(d), uint8(REDUCE));
    }

    function test_herd_oneWaveTripsOnce() public {
        _trip();
        _report(3, INCREASE);
        _report(4, INCREASE);
        assertEq(clock.incursionCount(), 1);
    }

    // ------------------------------------------------------------ timing

    function test_midnight_fallsOneLevelPerStep() public {
        _trip();
        uint256 t0 = block.timestamp;
        vm.warp(t0 + 179);
        _assertState(MIDNIGHT);
        vm.warp(t0 + 180);
        _assertState(ECLIPSE);
        vm.warp(t0 + 480);
        _assertState(DUSK);
        vm.warp(t0 + 780);
        _assertState(DAWN);
    }

    function test_relaxesAt_reportsCurrentLevelEnd() public {
        _trip();
        assertEq(clock.relaxesAt(), block.timestamp + 180);
        vm.warp(block.timestamp + 200);
        assertEq(clock.relaxesAt(), block.timestamp - 200 + 480);
    }

    // ------------------------------------------------------------ price

    function test_petrov_jumpHeldAcrossTwoReadsStrikesMidnight() public {
        pool.setTick(3_366);
        vm.expectEmit(address(clock));
        emit DoomsdayClock.PetrovPending(0, 3_366);
        clock.poke();
        _assertState(DAWN);

        vm.warp(block.timestamp + 1);
        vm.expectEmit(address(clock));
        emit DoomsdayClock.PetrovSwitch(0, 3_366);
        clock.poke();
        _assertState(MIDNIGHT);
    }

    function test_petrov_downwardJumpCounts() public {
        pool.setTick(-4_000);
        clock.poke();
        vm.warp(block.timestamp + 1);
        clock.poke();
        _assertState(MIDNIGHT);
    }

    function test_petrov_oneReadSpikeIsIgnored() public {
        // A griefer pushes the thin pool for one read, then the price comes back.
        pool.setTick(5_000);
        clock.poke();
        vm.warp(block.timestamp + 1);
        pool.setTick(100);
        clock.poke();
        _assertState(DAWN);
        assertEq(clock.jumpSeenAt(), 0);
        assertEq(clock.lastTick(), 100);
    }

    function test_petrov_secondReadMustBeLater() public {
        pool.setTick(5_000);
        clock.poke();
        clock.poke(); // same second: not a confirmation
        _assertState(DAWN);
        vm.warp(block.timestamp + 1);
        clock.poke();
        _assertState(MIDNIGHT);
    }

    function test_petrov_smallMoveIsIgnored() public {
        pool.setTick(3_365);
        clock.poke();
        _assertState(DAWN);
        assertEq(clock.lastTick(), 3_365);
    }

    function test_staleAnchor_reanchorsWithoutPetrovOrEscalation() public {
        vm.warp(block.timestamp + 901);
        pool.setTick(10_000);
        vm.expectEmit(address(clock));
        emit DoomsdayClock.PriceReanchored(901);
        clock.poke();
        _assertState(DAWN);
        assertEq(clock.lastTick(), 10_000, "anchor moved to the live price");
        assertEq(clock.jumpSeenAt(), 0);
    }

    // ------------------------------------------------------------ tribunal

    function test_vote_singleJudgeChangesNothing() public {
        uint64 id = _trip();
        uint64 before = clock.strictUntil(MIDNIGHT);
        _vote(judgeA, id, MIRAGE);
        assertEq(clock.strictUntil(MIDNIGHT), before);
    }

    function test_vote_mirageExtendsMidnightToCap() public {
        uint64 id = _trip();
        uint256 t0 = block.timestamp;
        vm.warp(t0 + 100);
        _vote(judgeA, id, MIRAGE);
        vm.expectEmit(true, false, false, true, address(clock));
        emit DoomsdayClock.VerdictReached(id, MIRAGE, true);
        _vote(judgeC, id, MIRAGE);

        assertEq(clock.strictUntil(MIDNIGHT), t0 + 900);
        vm.warp(t0 + 899);
        _assertState(MIDNIGHT);
        vm.warp(t0 + 900);
        _assertState(ECLIPSE);
    }

    function test_vote_mirageAfterPendingReStrikesMidnight() public {
        uint64 id = _trip();
        uint256 t0 = block.timestamp;
        vm.warp(t0 + 200);
        _assertState(ECLIPSE);
        _vote(judgeA, id, MIRAGE);
        _vote(judgeB, id, MIRAGE);
        _assertState(MIDNIGHT);
        assertEq(clock.midnightStartedAt(), t0, "the run is measured from the trip");
    }

    function test_vote_realIsLoggedOnly() public {
        uint64 id = _trip();
        uint64 before = clock.strictUntil(MIDNIGHT);
        _vote(judgeA, id, REAL);
        vm.expectEmit(true, false, false, true, address(clock));
        emit DoomsdayClock.VerdictReached(id, REAL, false);
        _vote(judgeB, id, REAL);
        assertEq(clock.strictUntil(MIDNIGHT), before, "real news can't end a halt early");
    }

    function test_votesFor_countsJudgesEachWay() public {
        uint64 id = _trip();
        _vote(judgeA, id, MIRAGE);
        _vote(judgeC, id, MIRAGE);
        _vote(judgeB, id, REAL);
        (uint256 real, uint256 mirage) = clock.votesFor(id);
        assertEq(real, 1);
        assertEq(mirage, 2);
    }

    function test_vote_oneVotePerJudgePerIncursion() public {
        uint64 id = _trip();
        _vote(judgeA, id, REAL);
        vm.prank(judgeA);
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.AlreadyVoted.selector, judgeA));
        clock.vote(id, MIRAGE);
    }

    function test_vote_rejectsStrangersAndUnknownIncursions() public {
        uint64 id = _trip();
        vm.expectRevert(DoomsdayClock.NotJudge.selector);
        clock.vote(id, MIRAGE);
        vm.prank(judgeA);
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.UnknownIncursion.selector, uint64(99)));
        clock.vote(99, MIRAGE);
    }

    function test_vote_lateMirageDoesNothing() public {
        uint64 id = _trip();
        vm.warp(block.timestamp + 900);
        _vote(judgeA, id, MIRAGE);
        vm.expectEmit(true, false, false, true, address(clock));
        emit DoomsdayClock.VerdictReached(id, MIRAGE, false);
        _vote(judgeB, id, MIRAGE);
        assertEq(clock.restrictionsLeft(), 3, "budget untouched");
    }

    function test_restrictionBudget_isShared_andRollsOver() public {
        _alert(keccak256("a"));
        _alert(keccak256("b"));
        _alert(keccak256("c"));
        assertEq(clock.restrictionsLeft(), 0);

        uint64 before = clock.strictUntil(ECLIPSE);
        vm.prank(judgeA);
        clock.alert(keccak256("d"));
        vm.expectEmit(true, false, false, true, address(clock));
        emit DoomsdayClock.AlertReached(keccak256("d"), false);
        vm.prank(judgeB);
        clock.alert(keccak256("d"));
        assertEq(clock.strictUntil(ECLIPSE), before, "fourth restriction in 24h is refused");

        vm.warp(block.timestamp + 1 days);
        assertEq(clock.restrictionsLeft(), 3);
        _alert(keccak256("e"));
        _assertState(ECLIPSE);
    }

    function test_alert_twoJudgesHoldEclipse() public {
        bytes32 subject = keccak256("BlackRock files for HBAR ETF");
        vm.prank(judgeB);
        clock.alert(subject);
        _assertState(DAWN);
        vm.prank(judgeC);
        clock.alert(subject);
        _assertState(ECLIPSE);
        vm.warp(block.timestamp + 1_799);
        _assertState(ECLIPSE);
        vm.warp(block.timestamp + 1);
        _assertState(DUSK);
    }

    function test_alert_sameJudgeTwiceReverts() public {
        vm.startPrank(judgeA);
        clock.alert(keccak256("x"));
        vm.expectRevert(abi.encodeWithSelector(DoomsdayClock.AlreadyVoted.selector, judgeA));
        clock.alert(keccak256("x"));
        vm.stopPrank();
    }

    // ------------------------------------------------------------ midnight limits

    function test_midnightRun_isCappedDespiteRepeatTrips() public {
        uint256 t0 = block.timestamp;
        _trip();
        for (uint256 k = 1; k <= 20; ++k) {
            vm.warp(t0 + k * 61);
            if (clock.state() != MIDNIGHT) break;
            _report(0, INCREASE);
            _report(1, INCREASE);
            _report(2, INCREASE);
        }
        assertLe(clock.strictUntil(MIDNIGHT), t0 + 900);
    }

    function test_midnight_cooldownBeforeNewRun() public {
        uint256 t0 = block.timestamp;
        _trip();
        vm.warp(t0 + 180 + 61); // Midnight over, inside the cooldown
        _report(0, REDUCE);
        _report(1, REDUCE);
        _report(2, REDUCE);
        assertEq(clock.incursionCount(), 2);
        _assertState(ECLIPSE);

        vm.warp(t0 + 180 + 300 + 61); // cooldown over
        _report(2, INCREASE);
        _report(3, INCREASE);
        _report(4, INCREASE);
        _assertState(MIDNIGHT);
    }

    // ------------------------------------------------------------ scale

    /// The meter loops over every bound Bunker, so check it at 30 (Hedera caps a transaction at 15M gas).
    function test_scale_thirtyBunkersFitHederaGasLimit() public {
        DoomsdayClock.Config memory c = defaultConfig();
        c.maxBunkers = 30;
        DoomsdayClock big = new DoomsdayClock(c);
        for (uint160 i = 1; i <= 30; ++i) {
            vm.prank(operator);
            big.bind(address(i));
        }
        uint256 worst;
        for (uint160 i = 1; i <= 30; ++i) {
            vm.prank(address(i));
            uint256 g = gasleft();
            big.report(INCREASE, 1_000e6);
            uint256 used = g - gasleft();
            if (used > worst) worst = used;
        }
        assertEq(uint8(big.state()), uint8(MIDNIGHT), "a 30-strong herd trips");
        assertLt(worst, 1_000_000, "worst report stays far under Hedera's 15M per-tx cap");
        emit log_named_uint("worst report gas with 30 bunkers", worst);
    }

    // ------------------------------------------------------------ pricing

    function test_quoteStable_matchesPoolPrice() public view {
        assertApproxEqAbs(clock.quoteStable(2_000e8), 100e6, 1, "2,000 HBAR = $100");
        assertApproxEqAbs(clock.quoteStable(1e8), 5e4, 1, "1 HBAR = $0.05");
        assertEq(clock.quoteStable(0), 0);
    }

    function testFuzz_quoteStable_isMonotonic(uint96 a, uint96 b) public view {
        (uint256 lo, uint256 hi) = a < b ? (uint256(a), uint256(b)) : (uint256(b), uint256(a));
        assertLe(clock.quoteStable(lo), clock.quoteStable(hi));
    }

    // ------------------------------------------------------------ helpers

    function _alert(bytes32 subject) internal {
        vm.prank(judgeA);
        clock.alert(subject);
        vm.prank(judgeB);
        clock.alert(subject);
    }
}
