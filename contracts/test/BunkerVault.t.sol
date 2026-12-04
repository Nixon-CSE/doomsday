// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {DoomsdayBase} from "./utils/DoomsdayBase.sol";
import {BunkerVault} from "../src/BunkerVault.sol";
import {IDoomsdayClock} from "../src/interfaces/IDoomsdayClock.sol";

contract BunkerVaultTest is DoomsdayBase {
    BunkerVault internal vault;

    function setUp() public override {
        super.setUp();
        vault = bunkers[0];
    }

    // ------------------------------------------------------------ construction and access

    function test_constructor_ownerCannotBeAgent() public {
        vm.expectRevert(BunkerVault.OwnerIsAgent.selector);
        new BunkerVault(
            BunkerVault.Params({
                clock: address(clock),
                router: address(router),
                owner: owners[0],
                agent: owners[0],
                poolFee: 3000,
                perTradeCap: 1,
                dailyCap: 1
            })
        );
    }

    function test_constructor_readsTokensFromClock() public view {
        assertEq(vault.stable(), address(stable));
        assertEq(vault.risk(), address(risk));
    }

    function test_swap_onlyAgent() public {
        vm.prank(owners[0]);
        vm.expectRevert(BunkerVault.NotAgent.selector);
        vault.swap(address(stable), 1e6, 1);
    }

    function test_agentCannotTouchOwnerFunctions() public {
        vm.startPrank(agents[0]);
        vm.expectRevert(BunkerVault.NotOwner.selector);
        vault.exitHatch(address(stable));
        vm.expectRevert(BunkerVault.NotOwner.selector);
        vault.setCaps(type(uint256).max, type(uint256).max);
        vm.expectRevert(BunkerVault.NotOwner.selector);
        vault.associate();
        vm.stopPrank();
    }

    function test_swap_rejectsBadInput() public {
        vm.startPrank(agents[0]);
        vm.expectRevert(BunkerVault.ZeroAmount.selector);
        vault.swap(address(stable), 0, 1);
        vm.expectRevert(BunkerVault.ZeroAmount.selector);
        vault.swap(address(stable), 1e6, 0);
        vm.expectRevert(abi.encodeWithSelector(BunkerVault.UnknownToken.selector, address(0xBAD)));
        vault.swap(address(0xBAD), 1e6, 1);
        vm.stopPrank();
    }

    // ------------------------------------------------------------ dawn and dusk

    function test_dawn_buyWithinCapsSettles() public {
        uint256 out = _buy(0, 50e6);
        assertEq(out, 50e6 * RISK_PER_STABLE);
        assertEq(risk.balanceOf(address(vault)), out);
        assertEq(stable.balanceOf(address(vault)), START_BALANCE - 50e6);
        assertEq(vault.spentToday(), 50e6);
        assertEq(stable.allowance(address(vault), address(router)), 0, "approval is exact and fully used");
    }

    function test_dawn_overTradeCapIsSealed() public {
        vm.prank(agents[0]);
        vm.expectRevert(abi.encodeWithSelector(BunkerVault.Sealed.selector, DAWN, 0, BunkerVault.Reason.OverTradeCap));
        vault.swap(address(stable), PER_TRADE_CAP + 1, 1);
    }

    function test_dawn_dailyCapAndRollover() public {
        _buy(0, 100e6);
        _buy(0, 100e6);
        _buy(0, 100e6);
        vm.prank(agents[0]);
        vm.expectRevert(abi.encodeWithSelector(BunkerVault.Sealed.selector, DAWN, 0, BunkerVault.Reason.OverDailyCap));
        vault.swap(address(stable), 1e6, 1);

        vm.warp(block.timestamp + 1 days);
        _buy(0, 1e6);
        assertEq(vault.spentToday(), 1e6);
    }

    function test_dusk_capsBuysAtAQuarter() public {
        _trip(); // Midnight for 180 s, then Eclipse for one step, then Dusk
        vm.warp(block.timestamp + 180 + 300);
        _assertState(DUSK);
        _buy(4, 25e6);
        uint64 relaxesAt = clock.relaxesAt(); // read before prank: prank covers only the next call
        vm.prank(agents[4]);
        vm.expectRevert(
            abi.encodeWithSelector(BunkerVault.Sealed.selector, DUSK, relaxesAt, BunkerVault.Reason.OverTradeCap)
        );
        bunkers[4].swap(address(stable), 25e6 + 1, 1);
    }

    // ------------------------------------------------------------ eclipse and midnight

    function test_eclipse_sealsBuysButPacesExits() public {
        uint256 bought = _buy(0, 100e6); // 200,000 HBAR worth $100
        _enterEclipse();
        uint64 relaxesAt = clock.relaxesAt();

        vm.prank(agents[0]);
        vm.expectRevert(
            abi.encodeWithSelector(
                BunkerVault.Sealed.selector, ECLIPSE, relaxesAt, BunkerVault.Reason.RiskIncreaseSealed
            )
        );
        vault.swap(address(stable), 1e6, 1);

        // Holdings are worth $1,000; 10% per window is $100. Sell $60, then $40, then nothing more.
        _sell(0, bought * 60 / 100);
        _sell(0, bought * 40 / 100 - 2_000);
        vm.prank(agents[0]);
        vm.expectRevert(
            abi.encodeWithSelector(BunkerVault.Sealed.selector, ECLIPSE, relaxesAt, BunkerVault.Reason.OverExitPace)
        );
        vault.swap(address(risk), 1e8, 1);
    }

    function test_midnight_sealsBothDirections() public {
        uint256 bought = _buy(0, 50e6);
        _trip();
        vm.startPrank(agents[0]);
        vm.expectRevert(
            abi.encodeWithSelector(
                BunkerVault.Sealed.selector, MIDNIGHT, clock.relaxesAt(), BunkerVault.Reason.Midnight
            )
        );
        vault.swap(address(stable), 1e6, 1);
        vm.expectRevert(
            abi.encodeWithSelector(
                BunkerVault.Sealed.selector, MIDNIGHT, clock.relaxesAt(), BunkerVault.Reason.Midnight
            )
        );
        vault.swap(address(risk), bought, 1);
        vm.stopPrank();
    }

    function test_trippingTrade_isHeldAndTheTripPersists() public {
        _buy(1, 10e6);
        _buy(2, 10e6);
        assertEq(router.calls(), 2);

        // The third buy completes the herd. It must not revert, or the Incursion would vanish with it.
        vm.expectEmit(address(bunkers[3]));
        emit BunkerVault.Held(INCREASE, 10e6, MIDNIGHT, BunkerVault.Reason.Midnight);
        uint256 out = _buy(3, 10e6);

        assertEq(out, 0);
        assertEq(router.calls(), 2, "no swap happened");
        assertEq(clock.incursionCount(), 1, "the trip is on-chain");
        _assertState(MIDNIGHT);
        assertEq(stable.balanceOf(address(bunkers[3])), START_BALANCE);
        assertEq(risk.balanceOf(address(bunkers[3])), 0, "a held trade moves no tokens");
    }

    function test_halt_persistsForOtherVaultsInLaterBlocks() public {
        _buy(1, 10e6);
        _buy(2, 10e6);
        _buy(3, 10e6); // held: completes the herd

        // A different vault, a separate transaction in a later block, reads Midnight and obeys.
        vm.roll(block.number + 1);
        vm.warp(block.timestamp + 2);
        uint256 stableBefore = stable.balanceOf(address(bunkers[4]));
        uint64 relaxesAt = clock.relaxesAt();
        vm.prank(agents[4]);
        vm.expectRevert(
            abi.encodeWithSelector(BunkerVault.Sealed.selector, MIDNIGHT, relaxesAt, BunkerVault.Reason.Midnight)
        );
        bunkers[4].swap(address(stable), 10e6, 1);

        assertEq(stable.balanceOf(address(bunkers[4])), stableBefore, "a refusal moves no tokens");
        assertEq(risk.balanceOf(address(bunkers[4])), 0);
        assertEq(router.calls(), 2);
    }

    // ------------------------------------------------------------ exit hatch

    function test_exitHatch_worksAtMidnight() public {
        uint256 bought = _buy(0, 50e6);
        vm.deal(address(vault), 3 ether);
        _trip();

        vm.startPrank(owners[0]);
        vault.exitHatch(address(stable));
        vault.exitHatch(address(risk));
        vault.exitHatch(address(0));
        vm.stopPrank();

        assertEq(stable.balanceOf(owners[0]), START_BALANCE - 50e6);
        assertEq(risk.balanceOf(owners[0]), bought);
        assertEq(owners[0].balance, 3 ether);
        assertEq(vault.holdingsValue(), 0);
    }

    function test_exitHatch_aTokenThatRefusesCannotTrapTheOther() public {
        uint256 bought = _buy(0, 50e6);
        stable.setFailTransfers(true);

        vm.startPrank(owners[0]);
        vm.expectRevert(abi.encodeWithSelector(BunkerVault.TokenCallFailed.selector, address(stable)));
        vault.exitHatch(address(stable));
        vault.exitHatch(address(risk));
        vm.stopPrank();

        assertEq(risk.balanceOf(owners[0]), bought);
        assertEq(stable.balanceOf(address(vault)), START_BALANCE - 50e6, "the stuck token stays put, safe");
    }

    function test_exitHatch_onlyTheVaultsOwnAssets() public {
        vm.prank(owners[0]);
        vm.expectRevert(abi.encodeWithSelector(BunkerVault.UnknownToken.selector, address(0xBEEF)));
        vault.exitHatch(address(0xBEEF));
    }

    function test_exitHatch_emptyAssetIsANoOp() public {
        vm.startPrank(owners[0]);
        vault.exitHatch(address(risk));
        vault.exitHatch(address(0));
        vm.stopPrank();
        assertEq(risk.balanceOf(owners[0]), 0);
    }

    // ------------------------------------------------------------ hedera association

    function test_associate_isIdempotentAndVerified() public {
        vm.startPrank(owners[0]);
        vm.expectEmit(true, false, false, false, address(vault));
        emit BunkerVault.Associated(address(stable));
        vault.associate();
        vault.associate(); // already associated: a no-op, not a revert
        vm.stopPrank();
        vm.prank(address(vault));
        assertTrue(risk.isAssociated());
    }

    function test_associate_revertsIfTheTokenDidNotAssociate() public {
        risk.setIgnoreAssociate(true);
        vm.prank(owners[0]);
        vm.expectRevert(abi.encodeWithSelector(BunkerVault.AssociateFailed.selector, address(risk)));
        vault.associate();
    }

    function test_setCaps_ownerOnlyAndApplies() public {
        vm.prank(owners[0]);
        vault.setCaps(10e6, 10e6);
        vm.prank(agents[0]);
        vm.expectRevert(abi.encodeWithSelector(BunkerVault.Sealed.selector, DAWN, 0, BunkerVault.Reason.OverTradeCap));
        vault.swap(address(stable), 10e6 + 1, 1);
    }

    function test_preview_matchesSwapDecision() public view {
        (IDoomsdayClock.State s, BunkerVault.Reason r) = vault.preview(address(stable), PER_TRADE_CAP + 1);
        assertEq(uint8(s), uint8(DAWN));
        assertEq(uint8(r), uint8(BunkerVault.Reason.OverTradeCap));
        (, r) = vault.preview(address(stable), 1e6);
        assertEq(uint8(r), uint8(BunkerVault.Reason.None));
    }

    // ------------------------------------------------------------ helpers

    /// Two judges flag a headline: Eclipse for the alert duration, no Incursion needed.
    function _enterEclipse() internal {
        vm.prank(judgeA);
        clock.alert(keccak256("drill"));
        vm.prank(judgeB);
        clock.alert(keccak256("drill"));
        _assertState(ECLIPSE);
    }
}
