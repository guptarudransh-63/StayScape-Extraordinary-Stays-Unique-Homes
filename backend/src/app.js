import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';
import fs from 'fs';

import { config } from './config/index.js';
import { errorHandler } from './middleware/errorHandler.js';

// Route imports
import authRoutes from './routes/auth.routes.js';
import listingRoutes from './routes/listing.routes.js';
import availabilityRoutes from './routes/availability.routes.js';
import pricingRoutes from './routes/pricing.routes.js';
import bookingRoutes from './routes/booking.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import hostRoutes from './routes/host.routes.js';
import reviewRoutes from './routes/review.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';
import conversationRoutes from './routes/conversation.routes.js';
import adminRoutes from './routes/admin.routes.js';
import uploadRoutes from './routes/upload.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  // Basic security and logging
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  if (config.env !== 'test') {
    app.use(morgan('dev'));
  }

  // CORS configuration
  app.use(
    cors({
      origin: [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'stripe-signature'],
    })
  );

  // Preserve rawBody for Stripe webhook signature verification
  app.use(
    express.json({
      verify: (req, res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Static uploads directory
  app.use('/uploads', express.static(config.uploadDir));

  // Swagger Documentation
  try {
    const swaggerDocPath = path.resolve(__dirname, './swagger.json');
    if (fs.existsSync(swaggerDocPath)) {
      const swaggerDocument = JSON.parse(fs.readFileSync(swaggerDocPath, 'utf8'));
      app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
    }
  } catch (e) {
    console.warn('[Swagger] Swagger doc load skipped:', e.message);
  }

  // Health check
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Mount API v1 routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/listings', listingRoutes);
  app.use('/api/v1/availability', availabilityRoutes);
  app.use('/api/v1/pricing', pricingRoutes);
  app.use('/api/v1/bookings', bookingRoutes);
  app.use('/api/v1/payments', paymentRoutes);
  app.use('/api/v1/host', hostRoutes);
  app.use('/api/v1/reviews', reviewRoutes);
  app.use('/api/v1/wishlists', wishlistRoutes);
  app.use('/api/v1/conversations', conversationRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/upload', uploadRoutes);

  // 404 Handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} not found` },
    });
  });

  // Central error handler
  app.use(errorHandler);

  return app;
}
