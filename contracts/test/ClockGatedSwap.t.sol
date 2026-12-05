// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ClockGatedSwap} from "../src/port/ClockGatedSwap.sol";
import {ISwapRouter02} from "../src/port/CappedSwap.sol";
import {DrillToken} from "../src/spike/DrillToken.sol";
import {MockSwapRouter} from "./CappedSwap.t.sol";

contract ClockGatedSwapTest is Test {
    uint256 internal constant PER_SWAP = 25 ether;
    uint256 internal constant PER_WINDOW = 100 ether;
    uint256 internal constant WINDOW = 1 hours;
    uint256 internal constant PROOF_S = 30; // what the attester signs

    DrillToken internal risk;
    DrillToken internal usd;
    MockSwapRouter internal router;
    ClockGatedSwap internal gated;
    address internal account = makeAddr("account");
    address internal attester;
    uint256 internal attesterKey;

    function setUp() public {
        vm.warp(1_800_000_000);
        (attester, attesterKey) = makeAddrAndKey("attester");
        router = new MockSwapRouter();
        risk = new DrillToken("Risk", "dRISK", address(this), 1_000_000 ether);
        usd = new DrillToken("Dollar", "dUSD", address(this), 1_000_000 ether);
        risk.transfer(address(router), 100_000 ether);
        usd.transfer(address(router), 100_000 ether);
        gated = new ClockGatedSwap(
            ISwapRouter02(address(router)), address(risk), address(usd), 3000, PER_SWAP, PER_WINDOW, WINDOW, attester
        );
        risk.transfer(account, 1000 ether);
        usd.transfer(account, 1000 ether);
        vm.startPrank(account);
        risk.approve(address(gated), type(uint256).max);
        usd.approve(address(gated), type(uint256).max);
        vm.stopPrank();
    }

    /// The EIP-712 digest the attester signs, built by hand so the test checks the contract's own.
    function digest(uint256 validUntil) internal view returns (bytes32) {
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
        return keccak256(abi.encodePacked("\x19\x01", domain, structHash));
    }

    function sign(uint256 key, uint256 validUntil) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, digest(validUntil));
        return abi.encodePacked(r, s, v);
    }

    function dawn() internal view returns (uint256 validUntil, bytes memory sig) {
        validUntil = block.timestamp + PROOF_S;
        sig = sign(attesterKey, validUntil);
    }

    function test_SwapsWithALiveDawnProof() public {
        (uint256 until, bytes memory sig) = dawn();
        vm.prank(account);
        uint256 out = gated.swapExactIn(address(risk), 10 ether, 9 ether, until, sig);
        assertEq(out, 10 ether);
        assertEq(router.lastRecipient(), account, "output goes to the caller");
        assertEq(usd.balanceOf(account), 1010 ether);
        assertEq(risk.balanceOf(address(gated)) + usd.balanceOf(address(gated)), 0, "holds nothing");
    }

    function test_RefusesAnExpiredProof() public {
        (uint256 until, bytes memory sig) = dawn();
        vm.warp(until + 1);
        vm.prank(account);
        vm.expectRevert(abi.encodeWithSelector(ClockGatedSwap.DawnExpired.selector, until));
        gated.swapExactIn(address(risk), 10 ether, 0, until, sig);
    }

    function test_AProofIsGoodUpToItsLastSecond() public {
        (uint256 until, bytes memory sig) = dawn();
        vm.warp(until);
        vm.prank(account);
        gated.swapExactIn(address(risk), 10 ether, 0, until, sig);
    }

    function test_RefusesAProofThatRunsTooFarAhead() public {
        uint256 until = block.timestamp + gated.MAX_VALIDITY() + 1;
        bytes memory sig = sign(attesterKey, until);
        vm.prank(account);
        vm.expectRevert(
            abi.encodeWithSelector(ClockGatedSwap.DawnTooFar.selector, until, block.timestamp + gated.MAX_VALIDITY())
        );
        gated.swapExactIn(address(risk), 10 ether, 0, until, sig);
    }

    /// The agent can't vouch for the Clock itself: only the attester's key counts.
    function test_RefusesAProofFromAnyoneElse() public {
        (address forger, uint256 forgerKey) = makeAddrAndKey("agent");
        uint256 until = block.timestamp + PROOF_S;
        bytes memory sig = sign(forgerKey, until);
        vm.prank(account);
        vm.expectRevert(abi.encodeWithSelector(ClockGatedSwap.NotDawnAttester.selector, forger));
        gated.swapExactIn(address(risk), 10 ether, 0, until, sig);
    }

    /// A proof binds its expiry: moving it later breaks the signature.
    function test_RefusesAProofWithItsExpiryChanged() public {
        (uint256 until, bytes memory sig) = dawn();
        vm.prank(account);
        vm.expectRevert();
        gated.swapExactIn(address(risk), 10 ether, 0, until + 10, sig);
    }

    function test_RefusesGarbage() public {
        uint256 until = block.timestamp + PROOF_S;
        vm.prank(account);
        vm.expectRevert(abi.encodeWithSelector(ClockGatedSwap.NotDawnAttester.selector, address(0)));
        gated.swapExactIn(address(risk), 10 ether, 0, until, hex"1234");
    }

    /// A proof for one ClockGatedSwap can't be replayed on another (the EIP-712 domain binds the contract).
    function test_RefusesAProofForAnotherDeployment() public {
        ClockGatedSwap other = new ClockGatedSwap(
            ISwapRouter02(address(router)), address(risk), address(usd), 3000, PER_SWAP, PER_WINDOW, WINDOW, attester
        );
        (uint256 until, bytes memory sig) = dawn();
        vm.expectRevert();
        other.checkDawn(until, sig);
    }

    function test_CapsStillHold() public {
        (uint256 until, bytes memory sig) = dawn();
        vm.prank(account);
        vm.expectRevert(abi.encodeWithSelector(ClockGatedSwap.OverSwapCap.selector, PER_SWAP + 1, PER_SWAP));
        gated.swapExactIn(address(risk), PER_SWAP + 1, 0, until, sig);
    }

    function test_WindowCapThenReset() public {
        vm.startPrank(account);
        for (uint256 i; i < 4; i++) {
            (uint256 until, bytes memory sig) = dawn();
            gated.swapExactIn(address(risk), PER_SWAP, 0, until, sig);
        }
        (uint256 u, bytes memory s) = dawn();
        vm.expectRevert(abi.encodeWithSelector(ClockGatedSwap.OverWindowCap.selector, PER_WINDOW + 1 ether, PER_WINDOW));
        gated.swapExactIn(address(risk), 1 ether, 0, u, s);
        vm.warp(block.timestamp + WINDOW);
        (u, s) = dawn();
        gated.swapExactIn(address(risk), PER_SWAP, 0, u, s);
        vm.stopPrank();
        (, uint192 used) = gated.spent(account);
        assertEq(used, PER_SWAP);
    }

    function test_RefusesATokenOutsideThePool() public {
        DrillToken stray = new DrillToken("Stray", "X", account, 1 ether);
        (uint256 until, bytes memory sig) = dawn();
        vm.prank(account);
        vm.expectRevert(abi.encodeWithSelector(ClockGatedSwap.NotPoolToken.selector, address(stray)));
        gated.swapExactIn(address(stray), 1 ether, 0, until, sig);
    }

    function test_ConstructorRefusesNoAttester() public {
        vm.expectRevert(ClockGatedSwap.BadConfig.selector);
        new ClockGatedSwap(ISwapRouter02(address(router)), address(risk), address(usd), 3000, 1, 1, 1, address(0));
    }

    /// Whatever the expiry, a proof is accepted only while it is live and no more than MAX_VALIDITY out.
    function testFuzz_ExpiryWindow(uint256 offset) public {
        offset = bound(offset, 0, 600);
        uint256 until = block.timestamp - 300 + offset; // from 5 min ago to 5 min ahead
        bytes memory sig = sign(attesterKey, until);
        bool live = until >= block.timestamp && until <= block.timestamp + gated.MAX_VALIDITY();
        if (!live) vm.expectRevert();
        gated.checkDawn(until, sig);
    }
}
