import http from 'http';
import { Server as SocketServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { config } from './config/index.js';
import { initSockets } from './sockets/index.js';
import { releaseExpiredHolds } from './services/booking.service.js';

async function startServer() {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketServer(server, {
    cors: {
      origin: [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    },
  });

  initSockets(io);

  // Background Worker: Release expired holds every 60 seconds
  const holdCleanupInterval = setInterval(async () => {
    try {
      const released = await releaseExpiredHolds();
      if (released > 0) {
        console.log(`[Worker] Released ${released} expired booking hold night(s).`);
      }
    } catch (e) {
      console.error('[Worker] Error releasing expired holds:', e.message);
    }
  }, 60 * 1000);

  server.listen(config.port, () => {
    console.log(`[StayScape] Server running on http://localhost:${config.port} (${config.env})`);
    console.log(`[StayScape] API Docs available at http://localhost:${config.port}/api/docs`);
  });

  const shutdown = async () => {
    console.log('[StayScape] Shutting down server...');
    clearInterval(holdCleanupInterval);
    server.close(() => {
      console.log('[StayScape] HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('[StayScape] Fatal error starting server:', err);
  process.exit(1);
});
