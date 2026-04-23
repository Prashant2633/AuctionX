# AuctionX: High-Performance Web3 Marketplace 🚀

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Ethereum](https://img.shields.io/badge/Network-Ethereum-3c3c3d.svg)
![Status](https://img.shields.io/badge/Status-Production_Ready-success.svg)

AuctionX is an enterprise-grade, decentralized multi-auction ecosystem. Evolving beyond theoretical academic models, this platform bridges the gap between trustless Web3 security and fluid, high-speed Web2 User Experiences.

## 🌟 Enterprise Features

Built with real-world scalability in mind, AuctionX successfully solves major vulnerabilities found in centralized architectures (such as DDoS susceptibility and Database server MITM hacking) natively at the protocol layer.

- **Unbreakable Cryptographic Identity (SIWE):** Complete absence of vulnerable password databases. Identity verification occurs securely and gaslessly via Sign-In With Ethereum.
- **DeFi Interoperability (Fractionalization):** Go beyond standard purchasing. Instantly split high-cap assets into thousands of tradable ERC-20 tokens directly within the dApp.
- **DDoS/MITM Immunity:** Financial processing and asset escrows run natively within Ethereum Smart Contracts, protecting your marketplace from traffic flooding and intermediary manipulation.
- **Live Gas Analytics:** The platform provides institutional-grade transaction forecasting. Utilizing live Oracles, users view immediate deployment and bidding cost thresholds before MetaMask even launches.

## 🛠 Tech Stack

**Frontend:** React `18`, Vite, Ethers.js `^6`, Context API, Tailwind/Vanilla CSS (Glassmorphism UI)
**Backend:** Node.js, Express, Socket.io (for real-world UI tracking/caching without spamming RPC nodes).
**Blockchain:** Solidity `0.8.x`, Hardhat (for localized pipeline testing).

## 🚀 Quick Start

Ensure you have Node.js and MetaMask installed.

```bash
# 1. Start the blockchain node map
npm run chain

# 2. Deploy the core architecture in a new terminal
npm run deploy:local

# 3. Spin up the Node.js indexer & React UI simultaneously
npm run dev
```

Navigate to `http://localhost:3000` to dive into the platform.

---

*Authored for the next generation of Decentralized Commerce.*
