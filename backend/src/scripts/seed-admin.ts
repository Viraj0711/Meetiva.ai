import mongoose from 'mongoose';
import path from 'path';
import dotenv from 'dotenv';
import { hashPassword } from '../lib/password';
import User from '../models/User';

dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/meetiva';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function main() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env (or the environment).');
    console.error('Nothing was created or updated.');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected\n');

  const { salt, hashedPassword } = await hashPassword(ADMIN_PASSWORD);

  const result = await User.findOneAndUpdate(
    { email: ADMIN_EMAIL },
    {
      $set: {
        email: ADMIN_EMAIL,
        name: 'Meetiva Super Admin',
        hashedPassword,
        passwordSalt: salt,
        isActive: true,
        isVerified: true,
        forcePasswordChange: false,
        isRemoved: false,
        subscriptionTier: 'ENTERPRISE',
        accountType: 'self',
        orgRole: 'super_admin',
        organizationId: null,
        tokenVersion: 0,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  console.log(`Super-admin ready: ${result?.email}`);
  console.log(`  email:    ${ADMIN_EMAIL}`);
  console.log(`  role:     super_admin (full platform access)`);

  await mongoose.disconnect();
  console.log('Disconnected.');
}

main().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});