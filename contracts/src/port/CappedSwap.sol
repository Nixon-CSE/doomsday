// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// Uniswap v3's SwapRouter02, the one function this contract calls.
interface ISwapRouter02 {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(ExactInputSingleParams calldata params) external payable returns (uint256 amountOut);
}

/// @title CappedSwap
/// @notice The only swap a Doomsday agent's Bloxchain account may make (Bloxchain port, review R-3).
/// @dev Bloxchain whitelists a target and a function, not the arguments. With the bare router
/// whitelisted, an agent key could sign a swap of the whole balance with any recipient. This
/// contract fixes the arguments that matter instead:
/// - one pool: the two tokens and the fee are set at deploy;
/// - the output always goes back to the caller, the account that paid for it;
/// - each swap is capped, and so is each caller's total in a fixed window.
/// A stolen agent key can then lose at most the window cap per window to slippage, and can send
/// nothing anywhere else. The halt itself stays with Bloxchain: Midnight withdraws the agent's
/// grant on this function, so the account refuses before this contract is reached.
/// The contract has no owner and holds no funds between calls.
contract CappedSwap {
    using SafeERC20 for IERC20;

    ISwapRouter02 public immutable router;
    address public immutable tokenA;
    address public immutable tokenB;
    uint24 public immutable fee;
    uint256 public immutable maxPerSwap;
    uint256 public immutable maxPerWindow;
    uint256 public immutable window;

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

    constructor(
        ISwapRouter02 router_,
        address tokenA_,
        address tokenB_,
        uint24 fee_,
        uint256 maxPerSwap_,
        uint256 maxPerWindow_,
        uint256 window_
    ) {
        if (
            address(router_) == address(0) || tokenA_ == address(0) || tokenB_ == address(0) || tokenA_ == tokenB_
                || maxPerSwap_ == 0 || maxPerSwap_ > maxPerWindow_ || maxPerWindow_ > type(uint192).max || window_ == 0
        ) revert BadConfig();
        router = router_;
        tokenA = tokenA_;
        tokenB = tokenB_;
        fee = fee_;
        maxPerSwap = maxPerSwap_;
        maxPerWindow = maxPerWindow_;
        window = window_;
    }

    /// @notice Swaps `amountIn` of one pool token for the other, paid by and paid out to the caller.
    /// @param tokenIn Either pool token; the other one is bought.
    /// @param amountIn At most `maxPerSwap`, and within the caller's window cap.
    /// @param minOut The least the caller accepts back.
    function swapExactIn(address tokenIn, uint256 amountIn, uint256 minOut) external returns (uint256 amountOut) {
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
}
