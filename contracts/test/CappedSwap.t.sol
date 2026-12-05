// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {CappedSwap, ISwapRouter02} from "../src/port/CappedSwap.sol";
import {DrillToken} from "../src/spike/DrillToken.sol";

/// Stands in for SwapRouter02: pulls tokenIn from the caller and pays tokenOut 1:1 to whoever the
/// params name as recipient, so a test can see exactly where the output went.
contract MockSwapRouter {
    address public lastRecipient;
    uint256 public lastMinOut;

    function exactInputSingle(ISwapRouter02.ExactInputSingleParams calldata p) external payable returns (uint256) {
        lastRecipient = p.recipient;
        lastMinOut = p.amountOutMinimum;
        DrillToken(p.tokenIn).transferFrom(msg.sender, address(this), p.amountIn);
        DrillToken(p.tokenOut).transfer(p.recipient, p.amountIn);
        return p.amountIn;
    }
}

contract CappedSwapTest is Test {
    uint256 internal constant PER_SWAP = 25 ether;
    uint256 internal constant PER_WINDOW = 100 ether;
    uint256 internal constant WINDOW = 1 hours;

    DrillToken internal risk;
    DrillToken internal usd;
    MockSwapRouter internal router;
    CappedSwap internal capped;
    address internal account = makeAddr("account");
    address internal other = makeAddr("other");

    function setUp() public {
        router = new MockSwapRouter();
        risk = new DrillToken("Risk", "dRISK", address(this), 1_000_000 ether);
        usd = new DrillToken("Dollar", "dUSD", address(this), 1_000_000 ether);
        // The router's side of the pool.
        risk.transfer(address(router), 100_000 ether);
        usd.transfer(address(router), 100_000 ether);
        capped = new CappedSwap(
            ISwapRouter02(address(router)), address(risk), address(usd), 3000, PER_SWAP, PER_WINDOW, WINDOW
        );
        address[2] memory holders = [account, other];
        for (uint256 i; i < holders.length; i++) {
            address who = holders[i];
            risk.transfer(who, 1000 ether);
            usd.transfer(who, 1000 ether);
            vm.startPrank(who);
            risk.approve(address(capped), type(uint256).max);
            usd.approve(address(capped), type(uint256).max);
            vm.stopPrank();
        }
    }

    function test_SwapPaysTheCallerAndKeepsNothing() public {
        vm.prank(account);
        uint256 out = capped.swapExactIn(address(risk), 10 ether, 9 ether);
        assertEq(out, 10 ether);
        assertEq(router.lastRecipient(), account, "output goes to the caller");
        assertEq(router.lastMinOut(), 9 ether);
        assertEq(risk.balanceOf(account), 990 ether);
        assertEq(usd.balanceOf(account), 1010 ether);
        assertEq(risk.balanceOf(address(capped)), 0, "holds nothing after a swap");
        assertEq(usd.balanceOf(address(capped)), 0);
        assertEq(risk.allowance(address(capped), address(router)), 0, "leaves no allowance behind");
    }

    function test_BothDirections() public {
        vm.startPrank(account);
        capped.swapExactIn(address(risk), 10 ether, 0);
        capped.swapExactIn(address(usd), 10 ether, 0);
        vm.stopPrank();
        assertEq(risk.balanceOf(account), 1000 ether);
        assertEq(usd.balanceOf(account), 1000 ether);
    }

    function test_RefusesATokenOutsideThePool() public {
        DrillToken stray = new DrillToken("Stray", "X", account, 1 ether);
        vm.prank(account);
        vm.expectRevert(abi.encodeWithSelector(CappedSwap.NotPoolToken.selector, address(stray)));
        capped.swapExactIn(address(stray), 1 ether, 0);
    }

    function test_RefusesZero() public {
        vm.prank(account);
        vm.expectRevert(CappedSwap.ZeroAmount.selector);
        capped.swapExactIn(address(risk), 0, 0);
    }

    function test_RefusesOverTheSwapCap() public {
        vm.prank(account);
        vm.expectRevert(abi.encodeWithSelector(CappedSwap.OverSwapCap.selector, PER_SWAP + 1, PER_SWAP));
        capped.swapExactIn(address(risk), PER_SWAP + 1, 0);
    }

    function test_RefusesOverTheWindowCapThenResets() public {
        vm.startPrank(account);
        for (uint256 i; i < 4; i++) {
            capped.swapExactIn(address(risk), PER_SWAP, 0);
        }
        vm.expectRevert(abi.encodeWithSelector(CappedSwap.OverWindowCap.selector, PER_WINDOW + 1 ether, PER_WINDOW));
        capped.swapExactIn(address(risk), 1 ether, 0);

        vm.warp(block.timestamp + WINDOW - 1);
        vm.expectRevert(abi.encodeWithSelector(CappedSwap.OverWindowCap.selector, PER_WINDOW + 1 ether, PER_WINDOW));
        capped.swapExactIn(address(risk), 1 ether, 0);

        vm.warp(block.timestamp + 1);
        capped.swapExactIn(address(risk), PER_SWAP, 0);
        vm.stopPrank();
        (, uint192 used) = capped.spent(account);
        assertEq(used, PER_SWAP, "a new window starts from zero");
    }

    function test_EachCallerHasItsOwnWindow() public {
        vm.startPrank(account);
        for (uint256 i; i < 4; i++) {
            capped.swapExactIn(address(risk), PER_SWAP, 0);
        }
        vm.stopPrank();
        vm.prank(other);
        capped.swapExactIn(address(risk), PER_SWAP, 0);
        assertEq(router.lastRecipient(), other);
    }

    function test_SpendsOnlyTheCallersOwnFunds() public {
        // Another address can't make the account swap: it can only spend what it holds itself.
        address thief = makeAddr("thief");
        vm.prank(thief);
        vm.expectRevert();
        capped.swapExactIn(address(risk), 1 ether, 0);
        assertEq(risk.balanceOf(account), 1000 ether);
    }

    function test_ConstructorRefusesBadConfig() public {
        ISwapRouter02 r = ISwapRouter02(address(router));
        vm.expectRevert(CappedSwap.BadConfig.selector);
        new CappedSwap(ISwapRouter02(address(0)), address(risk), address(usd), 3000, 1, 1, 1);
        vm.expectRevert(CappedSwap.BadConfig.selector);
        new CappedSwap(r, address(risk), address(risk), 3000, 1, 1, 1);
        vm.expectRevert(CappedSwap.BadConfig.selector);
        new CappedSwap(r, address(risk), address(0), 3000, 1, 1, 1);
        vm.expectRevert(CappedSwap.BadConfig.selector);
        new CappedSwap(r, address(risk), address(usd), 3000, 0, 1, 1);
        vm.expectRevert(CappedSwap.BadConfig.selector);
        new CappedSwap(r, address(risk), address(usd), 3000, 2, 1, 1);
        vm.expectRevert(CappedSwap.BadConfig.selector);
        new CappedSwap(r, address(risk), address(usd), 3000, 1, 1, 0);
        vm.expectRevert(CappedSwap.BadConfig.selector);
        new CappedSwap(r, address(risk), address(usd), 3000, 1, uint256(type(uint192).max) + 1, 1);
    }

    /// Whatever the amount, a swap that goes through pays the caller and leaves the contract empty.
    function testFuzz_OutputAlwaysReturnsToTheCaller(uint256 amount, bool fromRisk) public {
        amount = bound(amount, 1, PER_SWAP);
        DrillToken tin = fromRisk ? risk : usd;
        DrillToken tout = fromRisk ? usd : risk;
        uint256 before = tout.balanceOf(account);
        vm.prank(account);
        capped.swapExactIn(address(tin), amount, 0);
        assertEq(router.lastRecipient(), account);
        assertEq(tout.balanceOf(account), before + amount);
        assertEq(tin.balanceOf(address(capped)) + tout.balanceOf(address(capped)), 0);
    }
}
