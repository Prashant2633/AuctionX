import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ORACLE_ABI = [
  "function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)"
];

let cachedPrice = 3450.00; // Default fallback
let lastFetchTime = 0;
const CACHE_TTL = 30000; // 30 seconds

export const oracleService = {
  getLatestPrice: async () => {
    const now = Date.now();
    if (now - lastFetchTime < CACHE_TTL) {
      return cachedPrice;
    }

    try {
      const addressFile = path.join(__dirname, '../../../contracts/addresses.json');
      if (!fs.existsSync(addressFile)) {
        return cachedPrice;
      }

      const { oracle: oracleAddress } = JSON.parse(fs.readFileSync(addressFile, 'utf8'));
      if (!oracleAddress) return cachedPrice;

      const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
      const oracle = new ethers.Contract(oracleAddress, ORACLE_ABI, provider);

      const [, answer] = await oracle.latestRoundData();
      
      // Oracle returns 8 decimals
      cachedPrice = Number(answer) / 1e8;
      lastFetchTime = now;
      
      return cachedPrice;
    } catch (err) {
      console.error('Error fetching oracle price:', err.message);
      return cachedPrice;
    }
  }
};
