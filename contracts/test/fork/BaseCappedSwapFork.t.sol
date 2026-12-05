// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {CappedSwap, ISwapRouter02} from "../../src/port/CappedSwap.sol";

interface IERC20Min {
    function balanceOf(address) external view returns (uint256);
    function approve(address, uint256) external returns (bool);
}

/// CappedSwap against the real Uniswap v3 SwapRouter02 and the port's dRISK/dUSD pool on a Base
/// Sepolia fork (addresses from ports/bloxchain/base-sepolia.json). Plain JSON-RPC, nothing mocked:
///   FOUNDRY_PROFILE=fork forge test --match-contract BaseCappedSwap -vv
contract BaseCappedSwapForkTest is Test {
    address internal constant ROUTER = 0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4;

    address internal risk;
    address internal usd;
    address internal account;
    CappedSwap internal capped;

    function setUp() public {
        vm.createSelectFork("base_sepolia");
        string memory port = vm.readFile("../ports/bloxchain/base-sepolia.json");
        risk = vm.parseJsonAddress(port, ".tokens.risk");
        usd = vm.parseJsonAddress(port, ".tokens.usd");
        account = vm.parseJsonAddress(port, ".account");
        capped = new CappedSwap(ISwapRouter02(ROUTER), risk, usd, 3000, 25 ether, 100 ether, 1 hours);
    }

    function test_RealSwapPaysTheAccount() public {
        uint256 riskBefore = IERC20Min(risk).balanceOf(account);
        uint256 usdBefore = IERC20Min(usd).balanceOf(account);
        vm.startPrank(account);
        IERC20Min(risk).approve(address(capped), 10 ether);
        uint256 out = capped.swapExactIn(risk, 10 ether, 9.5 ether);
        vm.stopPrank();
        assertGt(out, 9.5 ether, "1:1 pool, 0.3% fee: about 9.97 back");
        assertEq(IERC20Min(risk).balanceOf(account), riskBefore - 10 ether);
        assertEq(IERC20Min(usd).balanceOf(account), usdBefore + out);
        assertEq(IERC20Min(risk).balanceOf(address(capped)) + IERC20Min(usd).balanceOf(address(capped)), 0);
    }

    function test_RealSwapOverTheCapIsRefused() public {
        vm.startPrank(account);
        IERC20Min(risk).approve(address(capped), 50 ether);
        vm.expectRevert(abi.encodeWithSelector(CappedSwap.OverSwapCap.selector, 50 ether, 25 ether));
        capped.swapExactIn(risk, 50 ether, 0);
        vm.stopPrank();
    }
}
