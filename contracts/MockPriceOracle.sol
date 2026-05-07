// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockPriceOracle
 * @dev Simulates a Chainlink AggregatorV3Interface for local testing.
 *      Provides ETH/USD price feed with 8 decimals.
 */
contract MockPriceOracle is Ownable {
    int256 private currentPrice;
    uint8 public constant decimals = 8;
    string public constant description = "ETH / USD";
    uint256 public lastUpdateTimestamp;
    uint80 public latestRoundId;

    event PriceUpdated(int256 oldPrice, int256 newPrice, uint256 timestamp);

    constructor(int256 _initialPrice) Ownable(msg.sender) {
        currentPrice = _initialPrice;
        lastUpdateTimestamp = block.timestamp;
        latestRoundId = 1;
    }

    function updatePrice(int256 _newPrice) external onlyOwner {
        int256 oldPrice = currentPrice;
        currentPrice = _newPrice;
        lastUpdateTimestamp = block.timestamp;
        latestRoundId++;
        emit PriceUpdated(oldPrice, _newPrice, lastUpdateTimestamp);
    }

    function latestRoundData() external view returns (
        uint80 roundId,
        int256 answer,
        uint256 startedAt,
        uint256 updatedAt,
        uint80 answeredInRound
    ) {
        return (
            latestRoundId,
            currentPrice,
            lastUpdateTimestamp,
            lastUpdateTimestamp,
            latestRoundId
        );
    }
}
