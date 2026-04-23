// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title FractionalAuction
 * @dev Contributors fund an asset purchase collectively.
 *      Each contributor receives ERC-20 "fraction" tokens proportional to their ETH.
 *      Tokens represent ownership share of the underlying asset.
 *      If target not reached by deadline, everyone is refunded.
 */
contract FractionalAuction is ERC20, ReentrancyGuard, Ownable {

    // ─── State ───────────────────────────────────────────────────────────────
    string  public  assetName;
    string  public  assetURI;
    address public  seller;
    uint256 public  targetPrice;      // total ETH required
    uint256 public  totalTokens;      // total fraction tokens to mint
    uint256 public  deadline;         // funding deadline timestamp
    uint256 public  totalRaised;
    bool    public  finalized;
    bool    public  refundMode;       // true if deadline passed & target not met

    mapping(address => uint256) public contributions;
    address[] public contributors;

    // ─── Events ──────────────────────────────────────────────────────────────
    event FractionBought(address indexed buyer, uint256 ethAmount, uint256 tokens);
    event AuctionFinalized(bool success, uint256 totalRaised);
    event Refunded(address indexed contributor, uint256 amount);

    // ─── Constructor ─────────────────────────────────────────────────────────
    constructor(
        address _seller,
        string  memory _assetName,
        string  memory _assetURI,
        uint256 _targetPrice,
        uint256 _totalTokens,
        uint256 _duration,           // seconds until funding closes
        string  memory _tokenName,
        string  memory _tokenSymbol
    ) ERC20(_tokenName, _tokenSymbol) Ownable(_seller) {
        require(_targetPrice > 0, "Target must be > 0");
        require(_totalTokens > 0, "Tokens must be > 0");
        require(_duration > 0, "Duration must be > 0");

        seller      = _seller;
        assetName   = _assetName;
        assetURI    = _assetURI;
        targetPrice = _targetPrice;
        totalTokens = _totalTokens;
        deadline    = block.timestamp + _duration;
    }

    // ─── Contribute ──────────────────────────────────────────────────────────
    function contribute() external payable nonReentrant {
        require(block.timestamp < deadline, "Funding closed");
        require(!finalized, "Already finalized");
        require(msg.value > 0, "Must send ETH");
        require(totalRaised + msg.value <= targetPrice, "Exceeds target");

        if (contributions[msg.sender] == 0) {
            contributors.push(msg.sender);
        }
        contributions[msg.sender] += msg.value;
        totalRaised += msg.value;

        // Mint proportional tokens
        uint256 tokens = (msg.value * totalTokens) / targetPrice;
        _mint(msg.sender, tokens);

        emit FractionBought(msg.sender, msg.value, tokens);
    }

    // ─── Finalize ─────────────────────────────────────────────────────────────
    function finalize() external nonReentrant {
        require(block.timestamp >= deadline || totalRaised == targetPrice, "Not ready");
        require(!finalized, "Already finalized");

        finalized = true;

        if (totalRaised >= targetPrice) {
            // Success – pay seller
            (bool ok,) = payable(seller).call{value: totalRaised}("");
            require(ok, "Seller payment failed");
            emit AuctionFinalized(true, totalRaised);
        } else {
            // Failed – enable refunds
            refundMode = true;
            emit AuctionFinalized(false, totalRaised);
        }
    }

    // ─── Refund (if failed) ──────────────────────────────────────────────────
    function claimRefund() external nonReentrant {
        require(finalized && refundMode, "No refund available");
        uint256 amount = contributions[msg.sender];
        require(amount > 0, "Nothing to refund");

        contributions[msg.sender] = 0;
        // Burn their tokens
        uint256 tokenBal = balanceOf(msg.sender);
        if (tokenBal > 0) _burn(msg.sender, tokenBal);

        (bool ok,) = payable(msg.sender).call{value: amount}("");
        require(ok, "Refund failed");
        emit Refunded(msg.sender, amount);
    }

    // ─── Views ───────────────────────────────────────────────────────────────
    function ownershipPercentage(address _addr) public view returns (uint256) {
        if (totalSupply() == 0) return 0;
        return (balanceOf(_addr) * 10000) / totalSupply(); // basis points (100 = 1%)
    }

    function timeRemaining() public view returns (uint256) {
        if (block.timestamp >= deadline) return 0;
        return deadline - block.timestamp;
    }

    function fundingProgress() public view returns (uint256) {
        if (targetPrice == 0) return 0;
        return (totalRaised * 100) / targetPrice;
    }

    function getContributors() external view returns (address[] memory) {
        return contributors;
    }
}
