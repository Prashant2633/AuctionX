/**
 * Socket.io event handlers
 * Clients can subscribe to auction rooms to get real-time bid updates
 */
export function initSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join an auction room
    socket.on('join_auction', (auctionAddress) => {
      socket.join(auctionAddress.toLowerCase());
      console.log(`Socket ${socket.id} joined auction: ${auctionAddress}`);
    });

    // Leave an auction room
    socket.on('leave_auction', (auctionAddress) => {
      socket.leave(auctionAddress.toLowerCase());
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
}

/**
 * Broadcast a bid event to all clients in an auction room
 */
export function broadcastBid(io, auctionAddress, bidData) {
  io.to(auctionAddress.toLowerCase()).emit('new_bid', bidData);
}

/**
 * Broadcast auction status change
 */
export function broadcastAuctionUpdate(io, auctionAddress, updateData) {
  io.to(auctionAddress.toLowerCase()).emit('auction_update', updateData);
}
