// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @notice The Doomsday Clock, as Bunkers and the dashboard see it.
interface IDoomsdayClock {
    /// Ordered from calm to strict, so "stricter" is a larger value.
    enum State {
        Dawn,
        Dusk,
        Eclipse,
        Midnight
    }

    /// Increase: stable -> risk asset. Reduce: risk asset -> stable.
    enum Direction {
        Increase,
        Reduce
    }

    /// @notice Current state, after any timed escalation has run down.
    function state() external view returns (State);

    /// @notice When the current state may drop one level (0 at Dawn).
    function relaxesAt() external view returns (uint64);

    /// @notice A bound Bunker announces a trade before making it.
    /// @param holdingsValue the Bunker's total holdings, in stable-token units.
    /// @return the state after this report, which may be stricter than before.
    function report(Direction direction, uint256 holdingsValue) external returns (State);

    /// @notice A bound Bunker refreshes its holdings without trading, so the herd share is
    /// measured against every bound Bunker's value, not only the ones that traded recently.
    function sync(uint256 holdingsValue) external;

    /// @notice Values `riskAmount` of the risk asset in stable-token units at the pool's spot price.
    function quoteStable(uint256 riskAmount) external view returns (uint256);

    function exitPaceBps() external view returns (uint16);
    function exitWindow() external view returns (uint32);
    function stableToken() external view returns (address);
    function riskToken() external view returns (address);
}
