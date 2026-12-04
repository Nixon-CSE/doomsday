// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @dev The slice of SaucerSwap V2 (a Uniswap v3 fork) that Doomsday uses. The router's
/// struct carries a deadline, unlike Uniswap's SwapRouter02.
interface ISaucerSwapV2Router {
    struct ExactInputParams {
        bytes path;
        address recipient;
        uint256 deadline;
        uint256 amountIn;
        uint256 amountOutMinimum;
    }

    function exactInput(ExactInputParams calldata params) external payable returns (uint256 amountOut);
}

interface ISaucerSwapV2Pool {
    function slot0()
        external
        view
        returns (
            uint160 sqrtPriceX96,
            int24 tick,
            uint16 observationIndex,
            uint16 observationCardinality,
            uint16 observationCardinalityNext,
            uint8 feeProtocol,
            bool unlocked
        );
}

/// @dev HTS tokens expose an ERC-20 facade at their long-zero address.
interface IHtsToken {
    function balanceOf(address account) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
}

/// @dev HIP-719: association methods exposed on each HTS token's own address. They act on msg.sender.
interface IHRC719 {
    function associate() external returns (uint256 responseCode);
    function isAssociated() external view returns (bool);
}
