// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {DoomsdayClock} from "../../src/DoomsdayClock.sol";
import {IDoomsdayClock} from "../../src/interfaces/IDoomsdayClock.sol";
import {ISaucerSwapV2Pool} from "../../src/interfaces/ISaucerSwapV2.sol";

/// A fresh Clock against our real SaucerSwap V2 drill pool (WHBAR/DUSD, deployments/drill-pool.json)
/// on a Hedera testnet fork. Plain JSON-RPC, nothing emulated:
///   FOUNDRY_PROFILE=fork forge test -vv
contract SaucerSwapPoolForkTest is Test {
    address internal constant WHBAR = 0x0000000000000000000000000000000000003aD2; // 0.0.15058, 8 dp

    address internal pool;
    address internal dusd; // 6 dp
    DoomsdayClock internal clock;

    function setUp() public {
        string memory drill = vm.readFile("deployments/drill-pool.json");
        pool = vm.parseJsonAddress(drill, ".pool.address");
        dusd = vm.parseJsonAddress(drill, ".dusd.address");

        DoomsdayClock.Config memory c;
        c.operator = address(this);
        c.pool = pool;
        c.stable = dusd;
        c.risk = WHBAR;
        c.judges = [makeAddr("judgeA"), makeAddr("judgeB"), makeAddr("judgeC")];
        c.herdMin = 3;
        c.herdShareBps = 5_000;
        c.herdWindow = 60;
        c.pendingDuration = 180;
        c.maxMidnight = 900;
        c.maxRestrictionsPerDay = 3;
        c.relaxStep = 300;
        c.petrovTicks = 3_365;
        c.maxPriceAge = 900;
        c.alertDuration = 1_800;
        c.exitPaceBps = 1_000;
        c.exitWindow = 300;
        c.maxBunkers = 10;
        clock = new DoomsdayClock(c);
    }

    function test_fork_clockAnchorsToTheRealPoolTick() public view {
        (, int24 tick,,,,,) = ISaucerSwapV2Pool(pool).slot0();
        assertEq(clock.lastTick(), tick);
        assertEq(uint8(clock.state()), uint8(IDoomsdayClock.State.Dawn));
    }

    function test_fork_quoteMatchesTheRealPoolPrice() public {
        // WHBAR (0x...3ad2) sorts before DUSD, so the pool prices DUSD per WHBAR (token1 per token0):
        // 1 HBAR in DUSD = 1e8 * sqrtP^2 / 2^192, in raw units. This is the Clock's other branch from
        // the old USDC pool, where the stable sorted first.
        (uint160 sqrtP,,,,,,) = ISaucerSwapV2Pool(pool).slot0();
        uint256 expected = (uint256(1e8) * sqrtP) >> 96;
        expected = (expected * sqrtP) >> 96;
        uint256 quoted = clock.quoteStable(1e8);
        assertApproxEqAbs(quoted, expected, 1);
        assertGt(quoted, 0);
        emit log_named_decimal_uint("drill pool price of 1 HBAR in DUSD", quoted, 6);
    }

    function test_fork_quietPoolDoesNotTripPetrov() public {
        vm.warp(block.timestamp + 5);
        clock.poke();
        vm.warp(block.timestamp + 5);
        clock.poke();
        assertEq(uint8(clock.state()), uint8(IDoomsdayClock.State.Dawn));
        assertEq(clock.jumpSeenAt(), 0);
    }
}
