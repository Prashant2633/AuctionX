import express from 'express';
import Bid from '../models/Bid.js';

const router = express.Router();

// GET /api/bids?auction=0x...&bidder=0x...
router.get('/', async (req, res) => {
  try {
    const { auction, bidder, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (auction) filter.auctionAddress = auction.toLowerCase();
    if (bidder)  filter.bidder = bidder.toLowerCase();

    const bids = await Bid.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ bids, total: await Bid.countDocuments(filter) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/bids – record a bid event
router.post('/', async (req, res) => {
  try {
    const { auctionAddress, bidder, amount, txHash, bidType, metadata } = req.body;
    const bid = new Bid({
      auctionAddress: auctionAddress.toLowerCase(),
      bidder:         bidder.toLowerCase(),
      amount,
      txHash:   txHash   || '',
      bidType:  bidType.toUpperCase(),
      metadata: metadata || {},
    });
    await bid.save();
    res.status(201).json(bid);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
