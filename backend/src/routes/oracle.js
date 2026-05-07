import express from 'express';
import { oracleService } from '../services/oracleService.js';

const router = express.Router();

router.get('/price', async (req, res) => {
  try {
    const price = await oracleService.getLatestPrice();
    res.json({
      asset: 'ETH',
      currency: 'USD',
      price: price,
      source: 'MockChainlinkOracle',
      timestamp: Date.now()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
