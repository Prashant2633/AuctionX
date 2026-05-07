// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./DutchAuction.sol";
import "./BlindAuction.sol";
import "./FractionalAuction.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AuctionFactory
 * @dev Single entry point for deploying all auction types.
 *      Maintains a registry of all deployed auctions.
 */
contract AuctionFactory is Ownable {

    address public priceOracle;

    enum AuctionType { DUTCH, BLIND, FRACTIONAL }

    struct AuctionRecord {
        address contractAddress;
        AuctionType auctionType;
        address creator;
        string  assetName;
        string  ipfsHash;
        uint256 createdAt;
    }

    AuctionRecord[] public auctions;
    mapping(address => uint256[]) public auctionsByCreator;

    // ─── Events ──────────────────────────────────────────────────────────────
    event AuctionCreated(
        uint256 indexed id,
        AuctionType indexed auctionType,
        address indexed contractAddress,
        address creator,
        string  assetName,
        string  ipfsHash
    );

    constructor() Ownable(msg.sender) {}

    function setPriceOracle(address _oracle) external onlyOwner {
        priceOracle = _oracle;
    }

    // ─── Dutch ────────────────────────────────────────────────────────────────
    function createDutchAuction(
        string  memory _assetName,
        string  memory _assetURI,
        string  memory _ipfsHash,
        uint256 _startPrice,
        uint256 _reservePrice,
        uint256 _duration
    ) external returns (address) {
        DutchAuction auction = new DutchAuction(
            msg.sender, _assetName, _assetURI,
            _startPrice, _reservePrice, _duration
        );
        _register(address(auction), AuctionType.DUTCH, _assetName, _ipfsHash);
        return address(auction);
    }

    // ─── Blind ────────────────────────────────────────────────────────────────
    function createBlindAuction(
        string  memory _assetName,
        string  memory _assetURI,
        string  memory _ipfsHash,
        uint256 _biddingDuration,
        uint256 _revealDuration,
        uint256 _reservePrice
    ) external returns (address) {
        BlindAuction auction = new BlindAuction(
            msg.sender, _assetName, _assetURI,
            _biddingDuration, _revealDuration, _reservePrice
        );
        _register(address(auction), AuctionType.BLIND, _assetName, _ipfsHash);
        return address(auction);
    }

    // ─── Fractional ──────────────────────────────────────────────────────────
    function createFractionalAuction(
        string  memory _assetName,
        string  memory _assetURI,
        string  memory _ipfsHash,
        uint256 _targetPrice,
        uint256 _totalTokens,
        uint256 _duration,
        string  memory _tokenName,
        string  memory _tokenSymbol
    ) external returns (address) {
        FractionalAuction auction = new FractionalAuction(
            msg.sender, _assetName, _assetURI,
            _targetPrice, _totalTokens, _duration,
            _tokenName, _tokenSymbol
        );
        _register(address(auction), AuctionType.FRACTIONAL, _assetName, _ipfsHash);
        return address(auction);
    }

    // ─── Views ────────────────────────────────────────────────────────────────
    function getAuctionCount() external view returns (uint256) {
        return auctions.length;
    }

    function getAuction(uint256 _id) external view returns (AuctionRecord memory) {
        require(_id < auctions.length, "Invalid ID");
        return auctions[_id];
    }

    function getAuctionsByCreator(address _creator) external view returns (uint256[] memory) {
        return auctionsByCreator[_creator];
    }

    // ─── Internal ────────────────────────────────────────────────────────────
    function _register(address _addr, AuctionType _type, string memory _name, string memory _ipfsHash) internal {
        uint256 id = auctions.length;
        auctions.push(AuctionRecord({
            contractAddress: _addr,
            auctionType:     _type,
            creator:         msg.sender,
            assetName:       _name,
            ipfsHash:        _ipfsHash,
            createdAt:       block.timestamp
        }));
        auctionsByCreator[msg.sender].push(id);
        emit AuctionCreated(id, _type, _addr, msg.sender, _name, _ipfsHash);
    }
}
