import mongoose, { Schema } from 'mongoose';
import { createHash } from 'node:crypto';
import { connectDB } from '@/lib/db';

const schema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, required: true, default: 0 },
  expiresAt: { type: Date, required: true }
}, { collection: 'customerauthratelimits', versionKey: false });

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RateLimit = mongoose.models.CustomerAuthRateLimit ||
  mongoose.model('CustomerAuthRateLimit', schema);

export async function consumeCustomerAuthLimit(
  scope: string,
  subject: string,
  max: number,
  windowMs: number
) {
  await connectDB();
  await RateLimit.init();

  const now = Date.now();
  const bucket = Math.floor(now / windowMs) * windowMs;
  const resetAt = bucket + windowMs;
  const key = createHash('sha256')
    .update(`${scope}:${subject}:${bucket}`)
    .digest('hex');

  const result = await RateLimit.findOneAndUpdate(
    { _id: key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date(resetAt + windowMs) }
    },
    { upsert: true, new: true }
  ).lean();

  return {
    allowed: (result?.count ?? max + 1) <= max,
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000))
  };
}
