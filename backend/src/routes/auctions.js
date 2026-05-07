import express from 'express';
import Auction from '../models/Auction.js';
import Bid from '../models/Bid.js';

const router = express.Router();

// GET /api/auctions
router.get('/', async (req, res) => {
  try {
    const { type, status, creator, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (type)    filter.auctionType = type.toUpperCase();
    if (status)  filter.status = status.toUpperCase();
    if (creator) filter.creator = creator.toLowerCase();

    const auctions = await Auction.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Auction.countDocuments(filter);

    res.json({ auctions, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auctions/:address
router.get('/:address', async (req, res) => {
  try {
    const auction = await Auction.findOne({ contractAddress: req.params.address.toLowerCase() });
    if (!auction) return res.status(404).json({ error: 'Auction not found' });

    const bids = await Bid.find({ auctionAddress: req.params.address.toLowerCase() })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ auction, bids });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auctions – register a newly deployed auction
router.post('/', async (req, res) => {
  try {
    const { contractAddress, factoryId, auctionType, assetName, assetURI, assetImage, ipfsHash, creator, metadata } = req.body;
    const auction = await Auction.create({
      contractAddress: contractAddress.toLowerCase(),
      factoryId,
      auctionType: auctionType.toUpperCase(),
      assetName,
      assetURI:   assetURI   || '',
      assetImage: assetImage || '',
      ipfsHash:   ipfsHash   || '',
      creator:    creator.toLowerCase(),
      metadata:   metadata   || {},
    });
    res.status(201).json(auction);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Auction already registered' });
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/auctions/:address – update status
router.patch('/:address', async (req, res) => {
  try {
    const { status } = req.body;
    const auction = await Auction.findOneAndUpdate(
      { contractAddress: req.params.address.toLowerCase() },
      { status },
      { new: true }
    );
    if (!auction) return res.status(404).json({ error: 'Not found' });
    res.json(auction);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
