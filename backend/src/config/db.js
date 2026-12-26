import mongoose from 'mongoose';
import { config } from './index.js';

export async function connectDB(uriOverride = null) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const defaultUri = process.env.NODE_ENV === 'test'
    ? 'mongodb://127.0.0.1:27017/stayscape_test'
    : config.mongoUri;

  const targetUri = uriOverride || defaultUri;

  await mongoose.connect(targetUri, {
    serverSelectionTimeoutMS: 5000,
  });

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
