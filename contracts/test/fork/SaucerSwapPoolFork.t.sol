// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {DoomsdayClock} from "../../src/DoomsdayClock.sol";
import {IDoomsdayClock} from "../../src/interfaces/IDoomsdayClock.sol";
import {ISaucerSwapV2Pool} from "../../src/interfaces/ISaucerSwapV2.sol";

/// The Clock against the real SaucerSwap V2 USDC/WHBAR pool on a Hedera testnet fork. Plain
/// JSON-RPC, nothing emulated:
///   FOUNDRY_PROFILE=fork forge test -vv
contract SaucerSwapPoolForkTest is Test {
    address internal constant POOL = 0x914B98992d7eD602D1f5d9084ECe8160Fc0e741a; // 0.0.9283328
    address internal constant USDC = 0x0000000000000000000000000000000000001549; // 0.0.5449, 6 dp
    address internal constant WHBAR = 0x0000000000000000000000000000000000003aD2; // 0.0.15058, 8 dp

    DoomsdayClock internal clock;

    function setUp() public {
        DoomsdayClock.Config memory c;
        c.operator = address(this);
        c.pool = POOL;
        c.stable = USDC;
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
        (, int24 tick,,,,,) = ISaucerSwapV2Pool(POOL).slot0();
        assertEq(clock.lastTick(), tick);
        assertEq(uint8(clock.state()), uint8(IDoomsdayClock.State.Dawn));
    }

    function test_fork_quoteMatchesTheRealPoolPrice() public {
        // USDC (0x...1549) sorts before WHBAR (0x...3ad2), so the pool prices WHBAR per USDC:
        // 1 HBAR in USDC = 1e8 * 2^192 / sqrtP^2, scaled from raw units.
        (uint160 sqrtP,,,,,,) = ISaucerSwapV2Pool(POOL).slot0();
        uint256 expected = (uint256(1e8) << 96) / sqrtP;
        expected = (expected << 96) / sqrtP;
        uint256 quoted = clock.quoteStable(1e8);
        assertApproxEqAbs(quoted, expected, 1);
        assertGt(quoted, 0);
        emit log_named_decimal_uint("real pool price of 1 HBAR in USDC", quoted, 6);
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
