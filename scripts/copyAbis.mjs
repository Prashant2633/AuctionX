/**
 * copyAbis.mjs
 * Copies compiled ABIs from Hardhat artifacts to frontend/src/contracts/abis/
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const CONTRACTS = ['AuctionFactory', 'DutchAuction', 'BlindAuction', 'FractionalAuction', 'MockPriceOracle'];
const artifactsDir = path.join(root, 'artifacts', 'contracts');
const outDir       = path.join(root, 'frontend', 'src', 'contracts', 'abis');

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

for (const name of CONTRACTS) {
  // Find artifact JSON
  const dirs = fs.readdirSync(artifactsDir);
  let found = false;
  for (const dir of dirs) {
    const file = path.join(artifactsDir, dir, `${name}.json`);
    if (fs.existsSync(file)) {
      const artifact = JSON.parse(fs.readFileSync(file, 'utf8'));
      const abiPath  = path.join(outDir, `${name}.json`);
      fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));
      console.log(`✅ ABI copied: ${name} → ${abiPath}`);
      found = true;
      break;
    }
  }
  if (!found) console.warn(`⚠️  Artifact not found for: ${name}`);
}

console.log('\n✅ All ABIs copied to frontend/src/contracts/abis/');
