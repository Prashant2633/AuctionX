import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("Connecting to local Hardhat node...");
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Hardhat's default Account #0 private key
  const adminPrivateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  const deployer = new ethers.Wallet(adminPrivateKey, provider);

  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await provider.getBalance(deployer.address)).toString());

  // Load artifacts
  const factoryArtifactPath = path.join(__dirname, "../artifacts/contracts/AuctionFactory.sol/AuctionFactory.json");
  const oracleArtifactPath = path.join(__dirname, "../artifacts/contracts/MockPriceOracle.sol/MockPriceOracle.json");
  
  if (!fs.existsSync(factoryArtifactPath) || !fs.existsSync(oracleArtifactPath)) {
    console.error("\n❌ Error: Artifacts not found. Please wait for Hardhat to compile or run 'npx hardhat compile' first.");
    process.exit(1);
  }

  const factoryArtifact = JSON.parse(fs.readFileSync(factoryArtifactPath, "utf8"));
  const oracleArtifact = JSON.parse(fs.readFileSync(oracleArtifactPath, "utf8"));
  
  // Manually track nonces to prevent "nonce too low" errors on fast local networks
  let currentNonce = await provider.getTransactionCount(deployer.address);

  // Deploy MockPriceOracle
  console.log("\nDeploying MockPriceOracle...");
  const Oracle = new ethers.ContractFactory(oracleArtifact.abi, oracleArtifact.bytecode, deployer);
  // Initial price $3,450.00 with 8 decimals = 345000000000
  const oracle = await Oracle.deploy(345000000000n, { nonce: currentNonce++ });
  await oracle.waitForDeployment();
  const oracleAddress = await oracle.getAddress();
  console.log("✅ MockPriceOracle deployed to:", oracleAddress);

  // Deploy AuctionFactory
  console.log("\nDeploying AuctionFactory...");
  const Factory = new ethers.ContractFactory(factoryArtifact.abi, factoryArtifact.bytecode, deployer);
  const factory = await Factory.deploy({ nonce: currentNonce++ });
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  console.log("✅ AuctionFactory deployed to:", factoryAddress);

  // Set oracle in factory
  console.log("\nSetting oracle in Factory...");
  const setOracleTx = await factory.setPriceOracle(oracleAddress, { nonce: currentNonce++ });
  await setOracleTx.wait();
  console.log("✅ Oracle set in factory.");

  // Create sample auctions for demo
  console.log("\nCreating sample auctions...");

  // Dutch auction sample
  const dutchTx = await factory.createDutchAuction(
    "Cosmic Genesis NFT #001",
    "ipfs://QmSampleCID1",
    "", // ipfsHash
    ethers.parseEther("1.0"),    // 1 ETH start
    ethers.parseEther("0.1"),    // 0.1 ETH reserve
    3600,                         // 1 hour
    { nonce: currentNonce++ }
  );
  await dutchTx.wait();
  console.log("✅ Dutch auction created. TX:", dutchTx.hash);

  // Blind auction sample
  const blindTx = await factory.createBlindAuction(
    "Nebula Art Collection",
    "ipfs://QmSampleCID2",
    "", // ipfsHash
    1800,  // 30 min bidding
    900,   // 15 min reveal
    ethers.parseEther("0.05"),  // reserve
    { nonce: currentNonce++ }
  );
  await blindTx.wait();
  console.log("✅ Blind auction created. TX:", blindTx.hash);

  // Fractional auction sample
  const fracTx = await factory.createFractionalAuction(
    "Rare Picasso Sketch",
    "ipfs://QmSampleCID3",
    "", // ipfsHash
    ethers.parseEther("5.0"),  // target 5 ETH
    1000000,                    // 1M tokens
    7200,                       // 2 hours
    "PICASSO",
    "PCO",
    { nonce: currentNonce++ }
  );
  await fracTx.wait();
  console.log("✅ Fractional auction created. TX:", fracTx.hash);

  // Save addresses to file
  const addresses = {
    network: "localhost",
    chainId: "31337",
    factory: factoryAddress,
    oracle: oracleAddress,
    deployedAt: new Date().toISOString(),
  };

  // Write to contracts directory
  const contractsDir = path.join(__dirname, "../contracts");
  if (!fs.existsSync(contractsDir)) fs.mkdirSync(contractsDir, { recursive: true });
  fs.writeFileSync(
    path.join(contractsDir, "addresses.json"),
    JSON.stringify(addresses, null, 2)
  );

  // Also write to frontend
  const frontendDir = path.join(__dirname, "../frontend/src/contracts");
  if (!fs.existsSync(frontendDir)) fs.mkdirSync(frontendDir, { recursive: true });
  fs.writeFileSync(
    path.join(frontendDir, "addresses.json"),
    JSON.stringify(addresses, null, 2)
  );

  console.log("\n📝 Addresses saved to contracts/addresses.json and frontend/src/contracts/addresses.json");
  console.log("\n🎉 Deployment complete!");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
