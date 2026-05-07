import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import auctionRoutes from './routes/auctions.js';
import bidRoutes from './routes/bids.js';
import authRoutes from './routes/auth.js';
import ipfsRoutes from './routes/ipfs.js';
import oracleRoutes from './routes/oracle.js';
import { initSocketHandlers } from './socket/handler.js';
import { startContractListener } from './services/contractListener.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Socket.io
const io = new SocketIOServer(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use('/api/auctions', auctionRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/ipfs', ipfsRoutes);
app.use('/api/oracle', oracleRoutes);

app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Socket handlers
initSocketHandlers(io);

// Start
const PORT = process.env.PORT || 5000;

async function startServer() {
  console.log('✅ Using lightweight in-process store (no MongoDB needed)');

  server.listen(PORT, () => {
    console.log(`🚀 Backend running on http://localhost:${PORT}`);
  });

  // Start listening to blockchain events (if local node is running)
  try {
    await startContractListener(io);
  } catch (e) {
    console.warn('⚠️  Contract listener not started (local node may not be running):', e.message);
  }
}

startServer().catch(console.error);

export { io };
