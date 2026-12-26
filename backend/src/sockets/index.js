let ioInstance = null;

export function initSockets(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    // Client joins their user-specific notification room
    socket.on('join_user', (userId) => {
      if (userId) {
        socket.join(`user_${userId}`);
      }
    });

    // Client joins conversation room
    socket.on('join_conversation', (conversationId) => {
      if (conversationId) {
        socket.join(`conversation_${conversationId}`);
      }
    });

    socket.on('leave_conversation', (conversationId) => {
      if (conversationId) {
        socket.leave(`conversation_${conversationId}`);
      }
    });

    socket.on('typing', ({ conversationId, userName }) => {
      socket.to(`conversation_${conversationId}`).emit('user_typing', { userName });
    });

    socket.on('stop_typing', ({ conversationId }) => {
      socket.to(`conversation_${conversationId}`).emit('user_stop_typing');
    });

    socket.on('disconnect', () => {
      // Clean up
    });
  });

  return io;
}

export function getIO() {
  return ioInstance;
}
