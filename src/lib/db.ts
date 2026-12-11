import mongoose from 'mongoose';
let cached = (globalThis as typeof globalThis & { mongooseCache?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } }).mongooseCache;
if (!cached) cached = (globalThis as typeof globalThis & { mongooseCache?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } }).mongooseCache = { conn: null, promise: null };
export async function connectDB() { const uri = process.env.MONGODB_URI; if (!uri) throw new Error('MONGODB_URI is required'); if (cached!.conn) return cached!.conn; if (!cached!.promise) cached!.promise = mongoose.connect(uri, { bufferCommands: false }); cached!.conn = await cached!.promise; return cached!.conn; }
