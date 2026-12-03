// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// Throwaway spike for PHASES 1.1-1.2. Not part of Doomsday.
/// Proves, on Hedera testnet, that a contract can:
///   1. associate HTS tokens through the HTS system contract (0x167),
///   2. swap HBAR -> USDC and USDC -> WHBAR through the SaucerSwap V2 router,
///   3. read the pool's slot0,
///   4. land a refused call with a readable custom error.

interface IHederaTokenService {
    function associateTokens(address account, address[] memory tokens) external returns (int64 responseCode);
}

interface IERC20Facade {
    function approve(address spender, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
}

interface ISaucerSwapV2Router {
    struct ExactInputParams {
        bytes path;
        address recipient;
        uint256 deadline;
        uint256 amountIn;
        uint256 amountOutMinimum;
    }

    function exactInput(ExactInputParams calldata params) external payable returns (uint256 amountOut);
    function multicall(bytes[] calldata data) external payable returns (bytes[] memory results);
    function refundETH() external payable;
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

contract SwapSpike {
    address internal constant HTS = address(0x167);
    int64 internal constant HTS_SUCCESS = 22;
    uint24 internal constant FEE = 3000;

    address public immutable owner;
    address public immutable router;
    address public immutable pool;
    address public immutable usdc;
    address public immutable whbar;

    event Associated(int64 responseCode);
    event Swapped(address tokenIn, address tokenOut, uint256 amountIn, uint256 amountOut);
    event PoolPrice(uint160 sqrtPriceX96, int24 tick);

    error NotOwner();
    error AssociateFailed(int64 responseCode);
    /// Same shape the real BunkerVault will use, so we can see how HashScan shows it.
    error Sealed(uint8 state, uint64 secondsToMidnight, string reason);

    constructor(address router_, address pool_, address usdc_, address whbar_) {
        owner = msg.sender;
        router = router_;
        pool = pool_;
        usdc = usdc_;
        whbar = whbar_;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    receive() external payable {}

    /// Step 1: associate USDC and WHBAR with this contract.
    function associate() external onlyOwner {
        address[] memory tokens = new address[](2);
        tokens[0] = usdc;
        tokens[1] = whbar;
        (bool ok, bytes memory ret) =
            HTS.call(abi.encodeWithSelector(IHederaTokenService.associateTokens.selector, address(this), tokens));
        int64 rc = ok && ret.length >= 32 ? abi.decode(ret, (int64)) : int64(-1);
        // 194 = TOKEN_ALREADY_ASSOCIATED_TO_ACCOUNT, fine for a re-run.
        if (rc != HTS_SUCCESS && rc != 194) revert AssociateFailed(rc);
        emit Associated(rc);
    }

    /// Step 2a: spend the HBAR sent with this call on USDC (WHBAR -> USDC path; the router wraps).
    function buyUsdc(uint256 minOut) external payable onlyOwner returns (uint256 out) {
        bytes[] memory calls = new bytes[](2);
        calls[0] = abi.encodeWithSelector(
            ISaucerSwapV2Router.exactInput.selector,
            ISaucerSwapV2Router.ExactInputParams({
                path: abi.encodePacked(whbar, FEE, usdc),
                recipient: address(this),
                deadline: block.timestamp + 300,
                amountIn: msg.value, // tinybars inside the Hedera EVM; WHBAR has 8 decimals
                amountOutMinimum: minOut
            })
        );
        calls[1] = abi.encodeWithSelector(ISaucerSwapV2Router.refundETH.selector);
        bytes[] memory results = ISaucerSwapV2Router(router).multicall{value: msg.value}(calls);
        out = abi.decode(results[0], (uint256));
        emit Swapped(whbar, usdc, msg.value, out);
    }

    /// Step 2b: the vault's real pattern. Approve the router on the HTS facade, then exactInput.
    function sellUsdc(uint256 amountIn, uint256 minOut) external onlyOwner returns (uint256 out) {
        IERC20Facade(usdc).approve(router, amountIn);
        out = ISaucerSwapV2Router(router).exactInput(
            ISaucerSwapV2Router.ExactInputParams({
                path: abi.encodePacked(usdc, FEE, whbar),
                recipient: address(this),
                deadline: block.timestamp + 300,
                amountIn: amountIn,
                amountOutMinimum: minOut
            })
        );
        emit Swapped(usdc, whbar, amountIn, out);
    }

    /// Step 3: record the pool price on-chain (a tx, so it has an ID).
    function recordPrice() external returns (uint160 sqrtPriceX96, int24 tick) {
        (sqrtPriceX96, tick,,,,,) = ISaucerSwapV2Pool(pool).slot0();
        emit PoolPrice(sqrtPriceX96, tick);
    }

    /// Step 4: a refusal, sent with a fixed gas limit so it lands on-chain.
    function forceSealed() external pure {
        revert Sealed(3, 180, "Midnight: incursion open, risk-increasing trades sealed");
    }

    /// Cleanup: send tokens and HBAR back to the owner.
    function sweep() external onlyOwner {
        uint256 u = IERC20Facade(usdc).balanceOf(address(this));
        if (u > 0) IERC20Facade(usdc).transfer(owner, u);
        uint256 w = IERC20Facade(whbar).balanceOf(address(this));
        if (w > 0) IERC20Facade(whbar).transfer(owner, w);
        if (address(this).balance > 0) {
            (bool ok,) = payable(owner).call{value: address(this).balance}("");
            require(ok, "hbar sweep failed");
        }
    }
}
