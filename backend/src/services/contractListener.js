import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Auction from '../models/Auction.js';
import Bid from '../models/Bid.js';
import { broadcastBid, broadcastAuctionUpdate } from '../socket/handler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Minimal ABIs for event listening
const FACTORY_ABI = [
  "event AuctionCreated(uint256 indexed id, uint8 indexed auctionType, address indexed contractAddress, address creator, string assetName)"
];

const DUTCH_ABI = [
  "event Purchased(address indexed buyer, uint256 price)",
  "event AuctionCancelled()"
];

const BLIND_ABI = [
  "event BidCommitted(address indexed bidder)",
  "event BidRevealed(address indexed bidder, uint256 amount, bool valid)",
  "event AuctionSettled(address indexed winner, uint256 amount)"
];

const FRAC_ABI = [
  "event FractionBought(address indexed buyer, uint256 ethAmount, uint256 tokens)",
  "event AuctionFinalized(bool success, uint256 totalRaised)"
];

export async function startContractListener(io) {
  const addressFile = path.join(__dirname, '../../../contracts/addresses.json');
  if (!fs.existsSync(addressFile)) {
    throw new Error('addresses.json not found. Run deploy script first.');
  }

  const { factory: factoryAddress } = JSON.parse(fs.readFileSync(addressFile, 'utf8'));
  // Use WebSocketProvider to avoid Ethers v6 FilterIdEventSubscriber HTTP bugs ("results is not iterable")
  let provider;
  try {
    provider = new ethers.WebSocketProvider('ws://127.0.0.1:8545');
    provider.websocket.on('error', () => {}); // Catch ws errors to prevent crash
  } catch (err) {
    // Fallback to HTTP if WS fails, though WS is native to Hardhat
    provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
  }
  const factoryContract = new ethers.Contract(factoryAddress, FACTORY_ABI, provider);

  console.log('👂 Listening to AuctionFactory:', factoryAddress);

  // Listen for new auctions created via factory
  factoryContract.on('AuctionCreated', async (id, auctionType, contractAddress, creator, assetName) => {
    const typeMap = { 0: 'DUTCH', 1: 'BLIND', 2: 'FRACTIONAL' };
    const type = typeMap[Number(auctionType)] || 'DUTCH';

    try {
      await Auction.findOneAndUpdate(
        { contractAddress: contractAddress.toLowerCase() },
        { contractAddress: contractAddress.toLowerCase(), factoryId: Number(id), auctionType: type, assetName, creator: creator.toLowerCase(), status: 'ACTIVE' },
        { upsert: true, new: true }
      );
      console.log(`✅ New ${type} auction indexed: ${contractAddress}`);
      broadcastAuctionUpdate(io, contractAddress, { type: 'CREATED', auctionType: type, contractAddress, assetName });
    } catch (e) {
      console.error('Error indexing auction:', e);
    }

    // Attach event listeners for this auction
    attachAuctionListeners(io, provider, contractAddress, type);
  });
}

function attachAuctionListeners(io, provider, address, type) {
  if (type === 'DUTCH') {
    const contract = new ethers.Contract(address, DUTCH_ABI, provider);
    contract.on('Purchased', async (buyer, price) => {
      const bid = new Bid({ auctionAddress: address.toLowerCase(), bidder: buyer.toLowerCase(), amount: price.toString(), bidType: 'BUY' });
      await bid.save().catch(console.error);
      await Auction.findOneAndUpdate({ contractAddress: address.toLowerCase() }, { status: 'ENDED' });
      broadcastBid(io, address, { type: 'PURCHASED', buyer, price: price.toString() });
      broadcastAuctionUpdate(io, address, { type: 'ENDED' });
    });
  }

  if (type === 'BLIND') {
    const contract = new ethers.Contract(address, BLIND_ABI, provider);
    contract.on('BidCommitted', async (bidder) => {
      const bid = new Bid({ auctionAddress: address.toLowerCase(), bidder: bidder.toLowerCase(), amount: '0', bidType: 'COMMIT' });
      await bid.save().catch(console.error);
      broadcastBid(io, address, { type: 'COMMIT', bidder });
    });
    contract.on('BidRevealed', async (bidder, amount, valid) => {
      const bid = new Bid({ auctionAddress: address.toLowerCase(), bidder: bidder.toLowerCase(), amount: amount.toString(), bidType: 'REVEAL', metadata: { valid } });
      await bid.save().catch(console.error);
      broadcastBid(io, address, { type: 'REVEAL', bidder, amount: amount.toString(), valid });
    });
    contract.on('AuctionSettled', async (winner, amount) => {
      await Auction.findOneAndUpdate({ contractAddress: address.toLowerCase() }, { status: 'ENDED' });
      broadcastAuctionUpdate(io, address, { type: 'SETTLED', winner, amount: amount.toString() });
    });
  }

  if (type === 'FRACTIONAL') {
    const contract = new ethers.Contract(address, FRAC_ABI, provider);
    contract.on('FractionBought', async (buyer, ethAmount, tokens) => {
      const bid = new Bid({ auctionAddress: address.toLowerCase(), bidder: buyer.toLowerCase(), amount: ethAmount.toString(), bidType: 'CONTRIBUTE', metadata: { tokens: tokens.toString() } });
      await bid.save().catch(console.error);
      broadcastBid(io, address, { type: 'CONTRIBUTE', buyer, ethAmount: ethAmount.toString(), tokens: tokens.toString() });
    });
    contract.on('AuctionFinalized', async (success) => {
      await Auction.findOneAndUpdate({ contractAddress: address.toLowerCase() }, { status: 'ENDED' });
      broadcastAuctionUpdate(io, address, { type: 'FINALIZED', success });
    });
  }
}
