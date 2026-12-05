// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ISwapRouter02} from "./CappedSwap.sol";

/// @title ClockGatedSwap
/// @notice CappedSwap's swap, which also needs a fresh proof that the Hedera Clock is at Dawn.
/// @dev The Bloxchain account can't read Hedera, so until now the halt depended on a watcher being
/// online to withdraw the agent's grant at Midnight: a watcher that was off left the agent trading.
/// Here the default is the other way round. An attester reads the Clock and, only while it is at
/// Dawn, signs "Dawn until t" (EIP-712, valid at most MAX_VALIDITY). Every swap must carry one that
/// hasn't expired. At Midnight, or if the attester or its Clock read goes down, no new proof exists,
/// and every swap fails within one proof's lifetime: the halt no longer needs anyone to act.
/// The attester's key can only say "Dawn"; it can't move funds or change any grant. The watcher's
/// grant withdrawal stays as a second, faster layer.
/// Everything else is CappedSwap: one pool, output to the caller, per-swap and per-window caps per
/// caller, no owner, no funds held between calls.
contract ClockGatedSwap is EIP712 {
    using SafeERC20 for IERC20;

    bytes32 public constant DAWN_TYPEHASH = keccak256("Dawn(uint256 validUntil)");
    /// The longest a Dawn proof may still have to run. The attester signs 30 s; the rest is slack for
    /// the attester's clock against the chain's.
    uint256 public constant MAX_VALIDITY = 60;

    ISwapRouter02 public immutable router;
    address public immutable tokenA;
    address public immutable tokenB;
    uint24 public immutable fee;
    uint256 public immutable maxPerSwap;
    uint256 public immutable maxPerWindow;
    uint256 public immutable window;
    address public immutable attester;

    struct Spend {
        uint64 start;
        uint192 used;
    }

    /// What each caller has swapped in its current window.
    mapping(address caller => Spend) public spent;

    event Swapped(address indexed caller, address indexed tokenIn, uint256 amountIn, uint256 amountOut);

    error BadConfig();
    error NotPoolToken(address token);
    error ZeroAmount();
    error OverSwapCap(uint256 amountIn, uint256 cap);
    error OverWindowCap(uint256 wouldUse, uint256 cap);
    error DawnExpired(uint256 validUntil);
    error DawnTooFar(uint256 validUntil, uint256 latest);
    /// `signer` is who signed the proof, or zero when the signature can't be read at all.
    error NotDawnAttester(address signer);

    constructor(
        ISwapRouter02 router_,
        address tokenA_,
        address tokenB_,
        uint24 fee_,
        uint256 maxPerSwap_,
        uint256 maxPerWindow_,
        uint256 window_,
        address attester_
    ) EIP712("ClockGatedSwap", "1") {
        if (
            address(router_) == address(0) || tokenA_ == address(0) || tokenB_ == address(0) || tokenA_ == tokenB_
                || maxPerSwap_ == 0 || maxPerSwap_ > maxPerWindow_ || maxPerWindow_ > type(uint192).max || window_ == 0
                || attester_ == address(0)
        ) revert BadConfig();
        router = router_;
        tokenA = tokenA_;
        tokenB = tokenB_;
        fee = fee_;
        maxPerSwap = maxPerSwap_;
        maxPerWindow = maxPerWindow_;
        window = window_;
        attester = attester_;
    }

    /// @notice Swaps `amountIn` of one pool token for the other, paid by and paid out to the caller,
    /// if the attester has said the Clock is at Dawn until at least now.
    /// @param tokenIn Either pool token; the other one is bought.
    /// @param amountIn At most `maxPerSwap`, and within the caller's window cap.
    /// @param minOut The least the caller accepts back.
    /// @param validUntil The Dawn proof's expiry, a unix time.
    /// @param dawnSig The attester's EIP-712 signature over `Dawn(validUntil)`.
    function swapExactIn(address tokenIn, uint256 amountIn, uint256 minOut, uint256 validUntil, bytes calldata dawnSig)
        external
        returns (uint256 amountOut)
    {
        checkDawn(validUntil, dawnSig);
        address tokenOut;
        if (tokenIn == tokenA) tokenOut = tokenB;
        else if (tokenIn == tokenB) tokenOut = tokenA;
        else revert NotPoolToken(tokenIn);
        if (amountIn == 0) revert ZeroAmount();
        if (amountIn > maxPerSwap) revert OverSwapCap(amountIn, maxPerSwap);

        Spend memory s = spent[msg.sender];
        // A caller's first swap opens its first window; until then `start` is 0, not a time.
        if (s.start == 0 || block.timestamp >= uint256(s.start) + window) {
            s.start = uint64(block.timestamp);
            s.used = 0;
        }
        uint256 used = uint256(s.used) + amountIn;
        if (used > maxPerWindow) revert OverWindowCap(used, maxPerWindow);
        // `used` is at most maxPerWindow, which the constructor keeps within uint192.
        // forge-lint: disable-next-line(unsafe-typecast)
        spent[msg.sender] = Spend({start: s.start, used: uint192(used)});

        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        IERC20(tokenIn).forceApprove(address(router), amountIn);
        amountOut = router.exactInputSingle(
            ISwapRouter02.ExactInputSingleParams({
                tokenIn: tokenIn,
                tokenOut: tokenOut,
                fee: fee,
                recipient: msg.sender,
                amountIn: amountIn,
                amountOutMinimum: minOut,
                sqrtPriceLimitX96: 0
            })
        );
        emit Swapped(msg.sender, tokenIn, amountIn, amountOut);
    }

    /// @notice Reverts unless `dawnSig` is the attester's live proof that the Clock is at Dawn.
    function checkDawn(uint256 validUntil, bytes calldata dawnSig) public view {
        if (validUntil < block.timestamp) revert DawnExpired(validUntil);
        // Any one proof is usable for at most MAX_VALIDITY, whatever expiry it carries: a proof that
        // runs further than that is refused until its expiry comes within range.
        if (validUntil > block.timestamp + MAX_VALIDITY) revert DawnTooFar(validUntil, block.timestamp + MAX_VALIDITY);
        (address signer, ECDSA.RecoverError err,) =
            ECDSA.tryRecover(_hashTypedDataV4(keccak256(abi.encode(DAWN_TYPEHASH, validUntil))), dawnSig);
        if (err != ECDSA.RecoverError.NoError) signer = address(0);
        if (signer != attester) revert NotDawnAttester(signer);
    }
}
