# AuctionX: Absolute Codebase & Architecture Manual

This manual serves as the definitive guide to every single file, folder, and architectural decision within the AuctionX platform. It is designed to act as an offline encyclopedia that answers exactly *what* everything does and *why* it is there.

---

## 🏗️ Part 1: Root Configurations & General Setup

These files manage how the enormous project is built, formatted, and networked together on your local machine.

### `package.json` & `package-lock.json`
- **What is its function?** These are the core Node.js management files. They list all the external libraries the project needs to run (like React, Express, or Ethers.js). The `package.json` contains custom "scripts" (e.g., `npm run dev`) that let you launch complex multi-terminal commands instantly. 
- **What is the lock file?** The `package-lock.json` guarantees that if you install this project five years from now, it downloads the exact specific versions of the libraries ensuring no updates break the code.

### `eslint.config.js` 
- **What is its function?** ESLint is a "linter"—a strict code police robot. This configuration file tells the code editor exactly which Javascript rules to enforce. It ensures every developer writing code follows the exact same style (e.g., catching unused variables, preventing bad formatting, and enforcing React hooks rules) so the code never gets messy.

### `hardhat.config.js`
- **What is its function?** Hardhat is the Ethereum development environment. This specific file serves as the control center for your simulated blockchain. It tells the compiler to use Solidity version `0.8.24` and strictly defines network settings so your local node (`localhost:8545`) knows how to launch itself with fake ETH accounts.

---

## 🔗 Part 2: Smart Contracts (`/contracts`)

This folder contains all the permanent, unalterable logic of the marketplace written in Solidity. This is the absolute source of truth for all value transfers.

### `AuctionFactory.sol`
- **Function:** This is the master deployer. Instead of manually writing a new contract every time someone creates an auction, the frontend talks to this Factory. The Factory then uses "Blueprint" contracts to automatically stamp out and deploy brand new identical auction contracts instantly.

### `DutchAuction.sol`
- **Function:** Handles the Descending Price auction logic entirely on-chain. It checks the current time, calculates the active lowered price, and ensures that when a user calls `buy()`, they send the exact current ETH threshold requested.

### `BlindAuction.sol`
- **Function:** Executed over two distinct phases to prevent front-running. It manages a cryptographic "Commitment Phase" where bids are hashed (hidden), and a "Reveal Phase" where users prove their hashes and the highest mathematical bidder is determined and rewarded cleanly.

### `FractionalAuction.sol`
- **Function:** Turns highly expensive assets into fluid ERC-20 tokens. It holds contributed ETH in escrow. If the goal is met, it "mints" (creates) standard tokens sharing ownership.

---

## 🖥️ Part 3: The Web2 Backend (`/backend`)

The backend is built using Node.js and Express processing fast, non-financial logic (like User UI states, caching, and chat/socket updates) to spare the blockchain from dealing with mundane website tasks.

### `/backend/src/server.js`
- **Function:** The master entry point for the backend. It launches the Express API routing port (`localhost:5000`) and concurrently starts the local WebSocket server (`Socket.io`) which beams instantaneous real-time UI updates to every user without them having to refresh the page.

### `/backend/src/models/` (`User.js`, `Auction.js`, `Bid.js`)
- **Function:** Originally designed for MongoDB, these files were re-architected into blazing-fast **In-Memory Maps**. When the backend is running, these files act as a lightning-fast temporary database that index and remember active users, bids, and auctions. This makes the frontend load instantly instead of constantly bottlenecking by waiting for the blockchain to answer heavy queries.

### `/backend/src/routes/` (`auth.js`, `auctions.js`, `bids.js`)
- **Function:** The connection endpoints. For example, `auth.js` manages issuing cryptographic Sign-In With Ethereum nonces and verifying them.

### `/backend/src/services/contractListener.js`
- **Function:** A crucial automated script that acts like a radar. It constantly listens to the Hardhat blockchain. If someone across the world deploys an auction to the blockchain natively, this listener instantly detects the `AuctionCreated` event and caches it into the backend database maps.

---

## 🎨 Part 4: The Frontend Framework (`/frontend`)

The frontend uses React and Vite to provide an insanely fast, visually stunning interface.

### `vite.config.js`
- **Function:** Vite is the engine building the React app. This config file is vital because it establishes a **Proxy**. It tells the frontend that anytime it asks for `/api`, completely reroute secretly to `localhost:5000` (our backend) protecting users from tricky CORS security errors.

### `/frontend/src/index.css`
- **Function:** Defines the raw aesthetic rules. It imports modern typography (Google Fonts) and utilizes TailwindCSS directives to manage the deep "glassmorphism" neon-glow aesthetic of the application.

### `/frontend/src/context/WalletContext.jsx`
- **Function:** A master web state manager. It wraps the entire visual application so that every button and page universally knows if the user is logged in, what their wallet address is, and whether they are an Admin or a Client.

### `/frontend/src/components/GasEstimator.jsx`
- **Function:** An advanced UI analytics tool derived directly from empirical research logic. It isolates exact transaction costs before deployment so sellers and bidders can view estimated fast/slow network USD fees live.

---

## ❓ Part 5: Frequently Asked Technical Questions (FAQ)

### How is the blockchain actually "implemented" in the web page?
Blockchain is not built *into* the webpage; the webpage acts as a remote control. We use a Javascript library called **Ethers.js**. It translates user actions (clicks and text inputs) into Hexadecimal code. Ethers.js then locates MetaMask inside your browser, hands it the hexadecimal code, and asks MetaMask to push that data into the blockchain. 

### How do you connect Ethereum to your website?
By utilizing **RPC Nodes** (Remote Procedure Calls) combined with **ABIs**. 
1. The **ABI** is essentially a "translation dictionary"—a JSON file that teaches the website what functions the smart contract understands (like `createAuction`). 
2. When the website calls one of those functions, Ethers.js routes it locally to MetaMask. MetaMask then acts as the central router, sending an internet network ping out to the Ethereum Blockchain node (`localhost:8545` for Hardhat) authorizing the change.

### How does the site secure user login without passwords?
Using the **SIWE (Sign In With Ethereum)** standard. The server hands your browser a completely random set of letters (a Nonce). You click "Sign" in MetaMask, which mathematically combines that Nonce with your private key to generate a unique Signature. The server checks the math; because nobody but you owns the private key, nobody but you could have generated that perfect mathematical signature. Thus, the server logs you in completely securely without ever storing or knowing a password!
