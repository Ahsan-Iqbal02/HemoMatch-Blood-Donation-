// Live updates with Socket.io.
//
// Every logged-in browser opens one Socket.io connection, sending its login token. The server
// checks the token and puts the connection in a private "room" named after the user
// (user:<id>). To tell a user something, we send an event to their room — so each user
// only ever receives their own updates.
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const allowedOrigins = require('../utils/allowedOrigins');

let io = null; // stays null in tests that don't start a real server; then emits do nothing

const roomFor = (userId) => `user:${userId}`;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: allowedOrigins() },
  });

  // Runs before a connection is accepted: only valid, non-suspended users get in.
  io.use(async (socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (!user || user.isSuspended) return next(new Error('Not allowed.'));
      socket.data.userId = String(user._id);
      return next();
    } catch {
      return next(new Error('Please log in.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(roomFor(socket.data.userId));
  });

  return io;
}

// Send `event` with `payload` to every open tab of one user.
function emitToUser(userId, event, payload) {
  if (io) io.to(roomFor(String(userId))).emit(event, payload);
}

// Same, for several users at once.
function emitToUsers(userIds, event, payload) {
  if (io && userIds.length) io.to(userIds.map((id) => roomFor(String(id)))).emit(event, payload);
}

module.exports = { initSocket, emitToUser, emitToUsers };
