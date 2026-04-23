// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title DutchAuction
 * @dev A Dutch (descending-price) auction contract.
 *      Price decreases linearly from startPrice to reservePrice over duration.
 *      First buyer to call buy() at the current price wins instantly.
 */
contract DutchAuction is ReentrancyGuard, Ownable {
    // ─── State ───────────────────────────────────────────────────────────────
    string  public  assetName;
    string  public  assetURI;      // IPFS CID or metadata URI
    uint256 public  startPrice;    // wei
    uint256 public  reservePrice;  // wei – floor, must be <= startPrice
    uint256 public  startTime;
    uint256 public  duration;      // seconds
    address public  seller;
    address public  winner;
    uint256 public  finalPrice;
    bool    public  settled;

    // ─── Events ──────────────────────────────────────────────────────────────
    event AuctionCreated(
        address indexed seller,
        string  assetName,
        uint256 startPrice,
        uint256 reservePrice,
        uint256 duration
    );
    event Purchased(address indexed buyer, uint256 price);
    event AuctionCancelled();

    // ─── Modifiers ───────────────────────────────────────────────────────────
    modifier auctionActive() {
        require(!settled, "Auction already settled");
        require(block.timestamp >= startTime, "Auction not started");
        require(block.timestamp <= startTime + duration, "Auction expired");
        _;
    }

    // ─── Constructor ─────────────────────────────────────────────────────────
    constructor(
        address _seller,
        string  memory _assetName,
        string  memory _assetURI,
        uint256 _startPrice,
        uint256 _reservePrice,
        uint256 _duration
    ) Ownable(_seller) {
        require(_startPrice > _reservePrice, "startPrice must exceed reservePrice");
        require(_duration > 0, "Duration must be > 0");

        seller       = _seller;
        assetName    = _assetName;
        assetURI     = _assetURI;
        startPrice   = _startPrice;
        reservePrice = _reservePrice;
        duration     = _duration;
        startTime    = block.timestamp;

        emit AuctionCreated(_seller, _assetName, _startPrice, _reservePrice, _duration);
    }

    // ─── View: Current Price ──────────────────────────────────────────────────
    function currentPrice() public view returns (uint256) {
        if (block.timestamp <= startTime) return startPrice;
        if (block.timestamp >= startTime + duration) return reservePrice;

        uint256 elapsed  = block.timestamp - startTime;
        uint256 priceDrop = ((startPrice - reservePrice) * elapsed) / duration;
        return startPrice - priceDrop;
    }

    function timeRemaining() public view returns (uint256) {
        uint256 end = startTime + duration;
        if (block.timestamp >= end) return 0;
        return end - block.timestamp;
    }

    // ─── Buy ─────────────────────────────────────────────────────────────────
    function buy() external payable auctionActive nonReentrant {
        uint256 price = currentPrice();
        require(msg.value >= price, "Insufficient ETH sent");

        settled    = true;
        winner     = msg.sender;
        finalPrice = price;

        // Refund overpayment
        uint256 refund = msg.value - price;
        if (refund > 0) {
            (bool ok,) = payable(msg.sender).call{value: refund}("");
            require(ok, "Refund failed");
        }

        // Pay seller
        (bool paid,) = payable(seller).call{value: price}("");
        require(paid, "Payment to seller failed");

        emit Purchased(msg.sender, price);
    }

    // ─── Cancel (seller only, before settlement) ─────────────────────────────
    function cancel() external onlyOwner {
        require(!settled, "Already settled");
        settled = true;
        emit AuctionCancelled();
    }
}
