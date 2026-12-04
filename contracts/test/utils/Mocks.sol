// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// Minimal ERC-20 standing in for an HTS token's facade.
contract MockToken {
    uint8 public immutable decimals;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => bool) public associated;
    bool public failTransfers;
    bool public ignoreAssociate;

    constructor(uint8 decimals_) {
        decimals = decimals_;
    }

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function setFailTransfers(bool fail) external {
        failTransfers = fail;
    }

    function setIgnoreAssociate(bool ignore) external {
        ignoreAssociate = ignore;
    }

    /// HIP-719, acting on msg.sender like the real token facade.
    function associate() external returns (uint256) {
        if (!ignoreAssociate) associated[msg.sender] = true;
        return 22;
    }

    function isAssociated() external view returns (bool) {
        return associated[msg.sender];
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        if (failTransfers) return false;
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

/// slot0 with a settable price and tick. The two are independent here on purpose, so tests can
/// move the Petrov tick without disturbing valuations.
contract MockPool {
    uint160 public sqrtPriceX96;
    int24 public tick;

    function set(uint160 sqrtPriceX96_, int24 tick_) external {
        sqrtPriceX96 = sqrtPriceX96_;
        tick = tick_;
    }

    function setTick(int24 tick_) external {
        tick = tick_;
    }

    function slot0() external view returns (uint160, int24, uint16, uint16, uint16, uint8, bool) {
        return (sqrtPriceX96, tick, 0, 1, 1, 0, true);
    }
}

/// Swaps at a fixed rate: 1 risk unit (raw) = `stablePerRisk` / 1e18 stable units (raw).
contract MockRouter {
    struct ExactInputParams {
        bytes path;
        address recipient;
        uint256 deadline;
        uint256 amountIn;
        uint256 amountOutMinimum;
    }

    address public immutable stable;
    uint256 public immutable stablePerRiskWad;
    uint256 public calls;

    constructor(address stable_, uint256 stablePerRiskWad_) {
        stable = stable_;
        stablePerRiskWad = stablePerRiskWad_;
    }

    function exactInput(ExactInputParams calldata p) external payable returns (uint256 out) {
        require(block.timestamp <= p.deadline, "expired");
        bytes calldata path = p.path;
        require(path.length == 43, "path");
        address tokenIn = address(bytes20(path[0:20]));
        address tokenOut = address(bytes20(path[23:43]));

        MockToken(tokenIn).transferFrom(msg.sender, address(this), p.amountIn);
        out = tokenIn == stable ? p.amountIn * 1e18 / stablePerRiskWad : p.amountIn * stablePerRiskWad / 1e18;
        require(out >= p.amountOutMinimum, "slippage");
        MockToken(tokenOut).mint(p.recipient, out);
        ++calls;
    }
}
