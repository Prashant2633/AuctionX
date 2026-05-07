import express from 'express';
import multer from 'multer';
import { ipfsService } from '../services/ipfsService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }
    
    const result = await ipfsService.uploadToIPFS(
      req.file.buffer, 
      req.file.originalname,
      req.file.mimetype
    );
    
    res.status(201).json({
      hash: result.cid,
      url: `ipfs://${result.cid}`,
      ...result.metadata
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:hash', async (req, res) => {
  try {
    const { buffer, metadata } = await ipfsService.getFromIPFS(req.params.hash);
    
    if (metadata.mimetype) {
      res.setHeader('Content-Type', metadata.mimetype);
    }
    res.setHeader('Content-Disposition', `inline; filename="${metadata.filename || req.params.hash}"`);
    res.send(buffer);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

router.get('/:hash/metadata', async (req, res) => {
  try {
    const { metadata } = await ipfsService.getFromIPFS(req.params.hash);
    res.json(metadata);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

export default router;
