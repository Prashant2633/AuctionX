# Master Installation Guide: AuctionX
*How to set up the AuctionX Decentralized Platform on a brand new system from scratch.*

This guide explains how to take this project and successfully launch it on a completely different computer with zero prior setup.

---

## 🛠️ Step 1: System Prerequisites
Before doing absolutely anything, the new computer must have these two core technologies installed:

1. **Install Node.js (Version 18+):** 
   - Go to [NodeJS.org](https://nodejs.org/) and download the LTS version. This is the engine that actually runs the servers and scripts.
2. **Install MetaMask (Browser Wallet):**
   - Go to [MetaMask.io](https://metamask.io/) and install it as an extension on Chrome or Firefox. Follow the prompts to create your first wallet password.

## 📂 Step 2: Download & Install Dependencies
You need to transfer the code folder to the new system (via flash drive, ZIP, or GitHub) and install all the required libraries.

1. Unzip/Clone the project folder (`NEW_SDP_NEW`) onto the new computer.
2. Open a **Terminal window (Command Prompt / PowerShell / Mac Terminal)** inside the main project root folder.
3. Run the master dependency installation command:
   ```bash
   npm install
   ```
   *This single command will automatically travel into both the `/frontend` and `/backend` folders and download every single required module the code needs to run.*

## ⛓️ Step 3: Boot The Local Blockchain Node
Instead of paying real money on Ethereum, we create our own fake Ethereum node running directly on the computer.

1. Inside that same terminal, run:
   ```bash
   npm run chain
   ```
2. **STOP! Do not close this terminal.** Let it run. It will output a massive list of fake accounts with `Private Keys`. 

## 🦊 Step 4: Configure MetaMask for Local Testing
MetaMask naturally looks for the real Ethereum network. We must force it to look at your computer instead.

1. Click the MetaMask fox icon in your browser.
2. Click the Network Dropdown at the very top-left (it usually says "Ethereum Mainnet").
3. Click **Add Network** -> **Add a Network Manually** at the bottom.
4. Input these exact exact values:
   - **Network Name:** `Hardhat Localhost`
   - **New RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `31337`
   - **Currency Symbol:** `ETH`
5. Click **Save** and make sure you switch to that Network.

**Give yourself Fake Money:**
1. Open the terminal running the blockchain (from Step 3). Copy the `Private Key` specifically for `Account #0` (this is the Admin account).
2. Go to MetaMask -> Click the "Profile Icon" in the top right or "Account dropdown" -> Select **Import Account**.
3. Paste the Private Key. You will now magically have 10,000 fake test ETH!

## 🚀 Step 5: Deploy the Smart Contracts & Start Servers
Now that the blockchain works and you have a wallet, you must push the smart contracts onto the chain and launch the websites.

1. Open a **Brand New Terminal** window (leaving the blockchain terminal running).
2. Ensure you are in the root project folder.
3. Deploy the contracts by running:
   ```bash
   npm run deploy:local
   ```
   *(This tells the system to push the Solidity code onto the node, taking a few seconds).*
   
4. Finally, boot the actual websites! Run:
   ```bash
   npm run dev
   ```

**🌟 SUCCESS!** 
The terminal will announce that the frontend is ready at `http://localhost:3000` and the backend is running at `http://localhost:5000`. Simply open `localhost:3000` in Google Chrome and click **Login (SIWE)** to begin using your completely localized decentralized application!
