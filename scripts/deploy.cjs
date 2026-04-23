const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

  // Deploy AuctionFactory
  const Factory = await ethers.getContractFactory("AuctionFactory");
  const factory = await Factory.deploy();
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  console.log("✅ AuctionFactory deployed to:", factoryAddress);

  // Create sample auctions for demo
  console.log("\nCreating sample auctions...");

  // Dutch auction sample
  const dutchTx = await factory.createDutchAuction(
    "Cosmic Genesis NFT #001",
    "ipfs://QmSampleCID1",
    ethers.parseEther("1.0"),    // 1 ETH start
    ethers.parseEther("0.1"),    // 0.1 ETH reserve
    3600                          // 1 hour
  );
  const dutchReceipt = await dutchTx.wait();
  console.log("✅ Dutch auction created. TX:", dutchTx.hash);

  // Blind auction sample
  const blindTx = await factory.createBlindAuction(
    "Nebula Art Collection",
    "ipfs://QmSampleCID2",
    1800,  // 30 min bidding
    900,   // 15 min reveal
    ethers.parseEther("0.05")  // reserve
  );
  await blindTx.wait();
  console.log("✅ Blind auction created. TX:", blindTx.hash);

  // Fractional auction sample
  const fracTx = await factory.createFractionalAuction(
    "Rare Picasso Sketch",
    "ipfs://QmSampleCID3",
    ethers.parseEther("5.0"),  // target 5 ETH
    1000000,                    // 1M tokens
    7200,                       // 2 hours
    "PICASSO",
    "PCO"
  );
  await fracTx.wait();
  console.log("✅ Fractional auction created. TX:", fracTx.hash);

  // Save addresses to file
  const addresses = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    factory: factoryAddress,
    deployedAt: new Date().toISOString(),
  };

  // Write to contracts directory
  fs.writeFileSync(
    path.join(__dirname, "../contracts/addresses.json"),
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
