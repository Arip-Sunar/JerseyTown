import mongoose from 'mongoose';
import { env } from './config/env.js';
import { createApp } from './app.js';

try {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
} catch (err) {
  console.error('Could not connect to MongoDB. Check MONGODB_URI in server/.env.', (err as Error).message);
  process.exit(1);
}
createApp().listen(env.port, () => console.log(`JerseyTown API on http://localhost:${env.port}`));
