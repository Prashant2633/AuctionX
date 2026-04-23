# AuctionX: Enterprise Web3 Auction Platform

Welcome to **AuctionX**, a production-ready, decentralized auction platform built on Ethereum. This platform integrates multiple distinct auction mechanisms into a high-performance unified experience. By coupling a cutting-edge Node.js backend to provide real-time bidding interfaces with secure, trustless Solidity smart contracts for financial resolution, AuctionX represents a leap forward in decentralized marketplace infrastructure.

---

## 📖 Platform Overview

AuctionX is a full-stack Web3 application designed to scale high-value trading while maintaining absolute cryptographic security and transparency. 

Traditional Web2 platforms suffer from single-point-of-failure vulnerabilities (DDoS attacks) and data tampering risks (MITM attacks, database manipulation). AuctionX entirely mitigates these risks by storing financial settlements immutably on the Ethereum blockchain, guaranteeing transparency, data integrity, and untamperable bid histories.

### Key Enterprise Features
- **Uncompromising Security & Data Integrity:** Smart contracts handle all value transfers. Hackers cannot spoof bids or MITM attack transactions since every action requires a cryptographic signature from your non-custodial wallet (MetaMask).
- **DDoS Resiliency:** The core financial logic is decentralized. Even if the web server goes offline, the auction state continues flawlessly on the blockchain.
- **Privacy (SIWE Integration):** The platform separates "Hosts" (Admins) from "Clients" (Users) without storing passwords. Logging in utilizes gasless Sign-In With Ethereum (SIWE), protecting identity data while adhering to strict zero-knowledge principles.
- **Real-Time Gas Analytics:** Integrated live network modeling actively predicts execution costs (Fastest, Fast, Average, Slow) against a live oracle, maximizing capital efficiency for institutional buyers.

---

## ⚙️ How It Works (The Auction Types)

The platform supports three unique types of on-chain auctions:

1. **Dutch Auction (Descending Price):**
   - **How it works:** The seller sets a high starting price and a low reserve price. Over the duration of the auction, the price drops linearly.
   - **Winning:** The first person to click "Buy Now" and pay the *current* price immediately wins the asset. If they overpay, the contract automatically refunds the difference.

2. **Sealed-Bid (Commit-Reveal):**
   - **How it works:** To prevent front-running (bots stealing bids), this auction happens in two phases. In the *Commit Phase*, users submit a mathematically hashed version of their bid (they send a deposit, but their exact bid amount remains secret).
   - **Winning:** During the *Reveal Phase*, users reveal their secret bids. The contract verifies the hashes, declares the highest bidder the winner, and refunds all losing deposits.

3. **Fractional Ownership:**
   - **How it works:** High-value assets (like expensive NFTs or real estate) are broken into thousands of smaller ERC-20 tokens.
   - **Winning:** Users contribute ETH towards a target funding goal. If the goal is met within the deadline, users successfully co-own the asset and trade their ERC-20 fraction tokens. If the goal fails, users can claim a full refund.

---

## 🚀 Step-by-Step Setup Guide

Follow these steps to run the platform locally on your machine.

### Prerequisites
- [Node.js](https://nodejs.org/en/) installed
- [MetaMask](https://metamask.io/) browser extension installed

### 1. Start the Local Blockchain
Open a terminal in the root directory of the project and start your local Hardhat Ethereum network:
```bash
npm run chain
```
*Leave this terminal running. It will output 20 test accounts with private keys.*

### 2. Connect MetaMask to Localhost
Before using the app, you must configure MetaMask to talk to your local blockchain.
1. Open MetaMask and click the network dropdown at the top.
2. Select **Add Network** -> **Add a network manually**.
3. Enter the following details:
   - **Network Name:** Hardhat Localhost
   - **New RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `31337`
   - **Currency Symbol:** `ETH`
4. Click **Save** and switch to this network.

### 3. Import Test Accounts into MetaMask
To interact with the application, you need funds (ETH).
1. In the terminal where `npm run chain` is running, copy the `Private Key` for **Account #0** (this will be your Admin account).
2. Open MetaMask, click the Account icon, and select **Import Account**.
3. Paste the private key and click **Import**.
4. (Optional) Repeat the process for **Account #1** (this will be your Standard User account).

### 4. Deploy the Smart Contracts
Open a *new* terminal in the project root and deploy the contracts to your local network:
```bash
npm run deploy:local
```
*This will deploy the platform and automatically create 3 test auctions.*

### 5. Start the Application
Finally, start the frontend React app and the backend Node.js server:
```bash
npm run dev
```

---

## 🔒 Testing the Login System

The application is now running at `http://localhost:3000`. Here is how you test the privacy and role system:

### Logging in as an Admin (Host)
1. In MetaMask, ensure you are using **Account #0** (the one you imported first).
2. Click **Login (SIWE)** in the top right corner of the application.
3. MetaMask will pop up asking you to **Sign** a message. Click **Sign**.
4. **Success!** You will see a purple `ADMIN` badge next to your address. The **Create** and **Admin** tabs will now appear in the navigation bar.

### Logging in as a Standard User (Client)
1. Open MetaMask and switch to **Account #1**.
2. Refresh the page or click **Login (SIWE)** again.
3. Sign the message.
4. **Success!** You are now logged in as a standard user. Notice that the `ADMIN` badge is gone, and you can only see the Home, Explore, and Portfolio tabs. You are restricted from accessing host controls.
