import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_DIR = path.join(__dirname, '../../ipfs-store');

// Ensure directory exists
if (!fs.existsSync(STORE_DIR)) {
  fs.mkdirSync(STORE_DIR, { recursive: true });
}

export const ipfsService = {
  uploadToIPFS: async (buffer, filename, mimetype) => {
    // Generate a CID-like hash (SHA-256 for local simulation)
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');
    // Using Qm prefix just to make it look like IPFS v0 CID
    const cid = `Qm${hash.substring(0, 44)}`;
    
    const filePath = path.join(STORE_DIR, cid);
    fs.writeFileSync(filePath, buffer);

    // Save metadata
    const metadataPath = path.join(STORE_DIR, `${cid}.meta.json`);
    const metadata = {
      filename,
      mimetype,
      size: buffer.length,
      uploadedAt: new Date().toISOString(),
      pinned: true
    };
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

    return { cid, metadata };
  },

  getFromIPFS: async (cid) => {
    const filePath = path.join(STORE_DIR, cid);
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found in IPFS store');
    }
    
    const metadataPath = path.join(STORE_DIR, `${cid}.meta.json`);
    let metadata = {};
    if (fs.existsSync(metadataPath)) {
      metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    }

    const buffer = fs.readFileSync(filePath);
    return { buffer, metadata };
  }
};
