// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ClockGatedSwap} from "../../src/port/ClockGatedSwap.sol";
import {ISwapRouter02} from "../../src/port/CappedSwap.sol";

interface IERC20Min {
    function balanceOf(address) external view returns (uint256);
    function approve(address, uint256) external returns (bool);
}

/// ClockGatedSwap against the real Uniswap v3 SwapRouter02 and the port's dRISK/dUSD pool on a Base
/// Sepolia fork (addresses from ports/bloxchain/base-sepolia.json), with a real EIP-712 Dawn proof:
///   FOUNDRY_PROFILE=fork forge test --match-contract BaseClockGatedSwap -vv
contract BaseClockGatedSwapForkTest is Test {
    address internal constant ROUTER = 0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4;

    address internal risk;
    address internal usd;
    address internal account;
    address internal attester;
    uint256 internal attesterKey;
    ClockGatedSwap internal gated;

    function setUp() public {
        vm.createSelectFork("base_sepolia");
        string memory port = vm.readFile("../ports/bloxchain/base-sepolia.json");
        risk = vm.parseJsonAddress(port, ".tokens.risk");
        usd = vm.parseJsonAddress(port, ".tokens.usd");
        account = vm.parseJsonAddress(port, ".account");
        (attester, attesterKey) = makeAddrAndKey("attester");
        gated = new ClockGatedSwap(ISwapRouter02(ROUTER), risk, usd, 3000, 25 ether, 100 ether, 1 hours, attester);
    }

    function proof(uint256 key) internal view returns (uint256 validUntil, bytes memory sig) {
        validUntil = block.timestamp + 30;
        bytes32 domain = keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256("ClockGatedSwap"),
                keccak256("1"),
                block.chainid,
                address(gated)
            )
        );
        bytes32 structHash = keccak256(abi.encode(keccak256("Dawn(uint256 validUntil)"), validUntil));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, keccak256(abi.encodePacked("\x19\x01", domain, structHash)));
        sig = abi.encodePacked(r, s, v);
    }

    function test_RealSwapWithADawnProof() public {
        uint256 usdBefore = IERC20Min(usd).balanceOf(account);
        (uint256 until, bytes memory sig) = proof(attesterKey);
        vm.startPrank(account);
        IERC20Min(risk).approve(address(gated), 10 ether);
        uint256 out = gated.swapExactIn(risk, 10 ether, 9.5 ether, until, sig);
        vm.stopPrank();
        assertGt(out, 9.5 ether);
        assertEq(IERC20Min(usd).balanceOf(account), usdBefore + out);
    }

    function test_RealSwapWithAStaleProofIsRefused() public {
        (uint256 until, bytes memory sig) = proof(attesterKey);
        vm.warp(until + 1);
        vm.startPrank(account);
        IERC20Min(risk).approve(address(gated), 10 ether);
        vm.expectRevert(abi.encodeWithSelector(ClockGatedSwap.DawnExpired.selector, until));
        gated.swapExactIn(risk, 10 ether, 0, until, sig);
        vm.stopPrank();
    }
}
