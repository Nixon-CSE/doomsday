// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {DoomsdayClock} from "../../src/DoomsdayClock.sol";
import {BunkerVault} from "../../src/BunkerVault.sol";
import {IDoomsdayClock} from "../../src/interfaces/IDoomsdayClock.sol";
import {MockHTS, MockPool, MockRouter, MockToken} from "./Mocks.sol";

/// Shared setup: USDC-like stable (6 dp), WHBAR-like risk asset (8 dp), 1 HBAR = $0.05,
/// five Bunkers bound to one Clock, each holding 1,000 stable.
abstract contract DoomsdayBase is Test {
    uint256 internal constant N = 5;
    uint256 internal constant START_BALANCE = 1_000e6;
    uint256 internal constant PER_TRADE_CAP = 100e6;
    uint256 internal constant DAILY_CAP = 300e6;
    /// 1 raw risk unit is worth 5e-4 raw stable units: 1e8 raw (1 HBAR) = 5e4 raw (0.05 USDC).
    uint256 internal constant STABLE_PER_RISK_WAD = 5e14;
    uint256 internal constant RISK_PER_STABLE = 2_000;

    IDoomsdayClock.State internal constant DAWN = IDoomsdayClock.State.Dawn;
    IDoomsdayClock.State internal constant DUSK = IDoomsdayClock.State.Dusk;
    IDoomsdayClock.State internal constant ECLIPSE = IDoomsdayClock.State.Eclipse;
    IDoomsdayClock.State internal constant MIDNIGHT = IDoomsdayClock.State.Midnight;
    IDoomsdayClock.Direction internal constant INCREASE = IDoomsdayClock.Direction.Increase;
    IDoomsdayClock.Direction internal constant REDUCE = IDoomsdayClock.Direction.Reduce;

    MockToken internal stable;
    MockToken internal risk;
    MockPool internal pool;
    MockRouter internal router;
    DoomsdayClock internal clock;

    address internal operator = makeAddr("operator");
    address internal judgeA = makeAddr("judgeA");
    address internal judgeB = makeAddr("judgeB");
    address internal judgeC = makeAddr("judgeC");

    BunkerVault[N] internal bunkers;
    address[N] internal owners;
    address[N] internal agents;

    function setUp() public virtual {
        vm.warp(1_800_000_000);
        stable = new MockToken(6);
        risk = new MockToken(8);
        pool = new MockPool();
        pool.set(_sqrtPrice(), 0);
        router = new MockRouter(address(stable), STABLE_PER_RISK_WAD);
        vm.etch(address(0x167), address(new MockHTS()).code);
        vm.store(address(0x167), bytes32(0), bytes32(uint256(22)));

        clock = new DoomsdayClock(defaultConfig());

        for (uint256 i; i < N; ++i) {
            owners[i] = makeAddr(string.concat("owner", vm.toString(i)));
            agents[i] = makeAddr(string.concat("agent", vm.toString(i)));
            bunkers[i] = new BunkerVault(
                BunkerVault.Params({
                    clock: address(clock),
                    router: address(router),
                    owner: owners[i],
                    agent: agents[i],
                    poolFee: 3000,
                    perTradeCap: PER_TRADE_CAP,
                    dailyCap: DAILY_CAP
                })
            );
            stable.mint(address(bunkers[i]), START_BALANCE);
            vm.prank(operator);
            clock.bind(address(bunkers[i]));
        }
    }

    function defaultConfig() internal view returns (DoomsdayClock.Config memory c) {
        c.operator = operator;
        c.pool = address(pool);
        c.stable = address(stable);
        c.risk = address(risk);
        c.judges = [judgeA, judgeB, judgeC];
        c.herdMin = 3;
        c.herdShareBps = 5_000;
        c.herdWindow = 60;
        c.pendingDuration = 180;
        c.maxMidnight = 900;
        c.maxRestrictionsPerDay = 3;
        c.relaxStep = 300;
        c.petrovTicks = 3_365; // ~40%: 1.0001^3365 ≈ 1.40
        c.maxPriceAge = 900;
        c.alertDuration = 1_800;
        c.exitPaceBps = 1_000;
        c.exitWindow = 300;
        c.maxBunkers = 10;
    }

    // ---------------------------------------------------------------- helpers

    /// sqrtPriceX96 for 2,000 raw risk per raw stable, in whichever token order the mocks landed.
    function _sqrtPrice() internal view returns (uint160) {
        if (address(stable) < address(risk)) return uint160(Math.sqrt(RISK_PER_STABLE << 192));
        return uint160(Math.sqrt((uint256(1) << 192) / RISK_PER_STABLE));
    }

    function _report(uint256 i, IDoomsdayClock.Direction d) internal returns (IDoomsdayClock.State) {
        uint256 holdings = bunkers[i].holdingsValue();
        vm.prank(address(bunkers[i]));
        return clock.report(d, holdings);
    }

    /// Three of five Bunkers (60% of value) buy within the herd window.
    function _trip() internal returns (uint64 id) {
        _report(0, INCREASE);
        _report(1, INCREASE);
        _report(2, INCREASE);
        id = clock.incursionCount();
        assertEq(uint8(clock.state()), uint8(MIDNIGHT), "trip should strike Midnight");
    }

    function _vote(address judge, uint64 id, DoomsdayClock.Verdict v) internal {
        vm.prank(judge);
        clock.vote(id, v);
    }

    function _buy(uint256 i, uint256 amount) internal returns (uint256) {
        vm.prank(agents[i]);
        return bunkers[i].swap(address(stable), amount, 1);
    }

    function _sell(uint256 i, uint256 amount) internal returns (uint256) {
        vm.prank(agents[i]);
        return bunkers[i].swap(address(risk), amount, 1);
    }

    function _assertState(IDoomsdayClock.State want) internal view {
        assertEq(uint8(clock.state()), uint8(want), "clock state");
    }
}
