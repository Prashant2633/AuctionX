// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title BlindAuction
 * @dev Sealed-bid (commit-reveal) auction.
 *      Phase 1 – BIDDING: bidders commit keccak256(abi.encodePacked(amount, nonce))
 *      Phase 2 – REVEAL : bidders reveal their plaintext bid; highest valid bid wins.
 *      Anti-front-running: bids are hashed off-chain; no plaintext in mempool.
 */
contract BlindAuction is ReentrancyGuard, Ownable {

    // ─── Phases ──────────────────────────────────────────────────────────────
    enum Phase { BIDDING, REVEAL, ENDED }

    // ─── State ───────────────────────────────────────────────────────────────
    string  public  assetName;
    string  public  assetURI;
    address public  seller;
    uint256 public  biddingEnd;   // timestamp
    uint256 public  revealEnd;    // timestamp
    uint256 public  reservePrice; // wei

    struct Bid {
        bytes32 commitment;  // keccak256(amount, nonce)
        uint256 deposit;     // ETH locked as collateral
        bool    revealed;
        bool    refunded;
    }

    mapping(address => Bid) public bids;
    address[] public bidderList;

    address public  highestBidder;
    uint256 public  highestBid;
    bool    public  settled;

    // ─── Events ──────────────────────────────────────────────────────────────
    event BidCommitted(address indexed bidder);
    event BidRevealed(address indexed bidder, uint256 amount, bool valid);
    event AuctionSettled(address indexed winner, uint256 amount);
    event Refunded(address indexed bidder, uint256 amount);

    // ─── Constructor ─────────────────────────────────────────────────────────
    constructor(
        address _seller,
        string  memory _assetName,
        string  memory _assetURI,
        uint256 _biddingDuration,     // seconds for commit phase
        uint256 _revealDuration,      // seconds for reveal phase
        uint256 _reservePrice
    ) Ownable(_seller) {
        require(_biddingDuration > 0 && _revealDuration > 0, "Invalid durations");

        seller       = _seller;
        assetName    = _assetName;
        assetURI     = _assetURI;
        biddingEnd   = block.timestamp + _biddingDuration;
        revealEnd    = biddingEnd + _revealDuration;
        reservePrice = _reservePrice;
    }

    // ─── Phase Helper ────────────────────────────────────────────────────────
    function currentPhase() public view returns (Phase) {
        if (block.timestamp < biddingEnd) return Phase.BIDDING;
        if (block.timestamp < revealEnd)  return Phase.REVEAL;
        return Phase.ENDED;
    }

    // ─── Commit ──────────────────────────────────────────────────────────────
    /**
     * @param _commitment keccak256(abi.encodePacked(bidAmount, nonce))
     *        computed off-chain. msg.value must be >= bidAmount as collateral.
     */
    function commitBid(bytes32 _commitment) external payable {
        require(currentPhase() == Phase.BIDDING, "Not in bidding phase");
        require(bids[msg.sender].commitment == bytes32(0), "Already committed");
        require(msg.value > 0, "Deposit required");

        bids[msg.sender] = Bid({
            commitment: _commitment,
            deposit:    msg.value,
            revealed:   false,
            refunded:   false
        });
        bidderList.push(msg.sender);

        emit BidCommitted(msg.sender);
    }

    // ─── Reveal ───────────────────────────────────────────────────────────────
    function revealBid(uint256 _amount, bytes32 _nonce) external nonReentrant {
        require(currentPhase() == Phase.REVEAL, "Not in reveal phase");
        Bid storage b = bids[msg.sender];
        require(b.commitment != bytes32(0), "No commitment found");
        require(!b.revealed, "Already revealed");

        bytes32 check = keccak256(abi.encodePacked(_amount, _nonce));
        b.revealed = true;

        if (check != b.commitment || _amount > b.deposit || _amount < reservePrice) {
            // Invalid reveal – refund deposit
            _refund(msg.sender);
            emit BidRevealed(msg.sender, _amount, false);
            return;
        }

        emit BidRevealed(msg.sender, _amount, true);

        if (_amount > highestBid) {
            // Refund previous highest bidder
            if (highestBidder != address(0)) {
                _refund(highestBidder);
            }
            highestBid    = _amount;
            highestBidder = msg.sender;
        } else {
            _refund(msg.sender);
        }
    }

    // ─── Settle ──────────────────────────────────────────────────────────────
    function settle() external nonReentrant {
        require(currentPhase() == Phase.ENDED, "Reveal phase not over");
        require(!settled, "Already settled");

        settled = true;

        if (highestBidder != address(0)) {
            // Pay seller
            (bool ok,) = payable(seller).call{value: highestBid}("");
            require(ok, "Seller payment failed");

            // Refund overpayment to winner
            uint256 deposit = bids[highestBidder].deposit;
            if (deposit > highestBid) {
                uint256 over = deposit - highestBid;
                bids[highestBidder].refunded = true;
                (bool r,) = payable(highestBidder).call{value: over}("");
                require(r, "Winner refund failed");
            }
        }
        emit AuctionSettled(highestBidder, highestBid);
    }

    // ─── Withdraw unrevealed deposit (after reveal phase) ────────────────────
    function withdrawUnrevealed() external nonReentrant {
        require(currentPhase() == Phase.ENDED, "Reveal phase not over");
        Bid storage b = bids[msg.sender];
        require(!b.revealed && !b.refunded, "Nothing to withdraw");
        _refund(msg.sender);
    }

    // ─── Internal ────────────────────────────────────────────────────────────
    function _refund(address _to) internal {
        Bid storage b = bids[_to];
        if (b.refunded || b.deposit == 0) return;
        b.refunded = true;
        uint256 amt = b.deposit;
        (bool ok,) = payable(_to).call{value: amt}("");
        require(ok, "Refund failed");
        emit Refunded(_to, amt);
    }

    function timeUntilReveal() public view returns (uint256) {
        if (block.timestamp >= biddingEnd) return 0;
        return biddingEnd - block.timestamp;
    }

    function timeUntilEnd() public view returns (uint256) {
        if (block.timestamp >= revealEnd) return 0;
        return revealEnd - block.timestamp;
    }
}
