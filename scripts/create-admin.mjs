import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const rl = readline.createInterface({ input: stdin, output: stdout });
const ask = q => rl.question(q);
async function hidden(q) {
  stdout.write(q);
  stdin.setRawMode(true);
  stdin.resume();
  let value = '';
  try {
    return await new Promise((resolve, reject) => {
      const onData = data => {
        for (const c of data.toString()) {
          if (c === '\u0003') { reject(new Error('Cancelled')); return; }
          if (c === '\r' || c === '\n') { stdout.write('\n'); stdin.off('data', onData); resolve(value); return; }
          if (c === '\u007f' || c === '\b') value = value.slice(0, -1);
          else if (c >= ' ') value += c;
        }
      };
      stdin.on('data', onData);
    });
  } finally {
    stdin.setRawMode(false);
  }
}
try {
  const name = (await ask('Admin name: ')).trim();
  const email = (await ask('Admin email: ')).trim().toLowerCase();
  rl.close();
  const password = await hidden('Admin password (hidden): ');
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) throw new Error('Invalid name, email or password length.');
  await mongoose.connect(process.env.MONGODB_URI);
  const Admin = mongoose.model('Admin', new mongoose.Schema({ email: { type: String, unique: true, required: true }, passwordHash: { type: String, required: true }, name: String, role: { type: String, default: 'admin' } }, { timestamps: true }));
  const Settings = mongoose.model('Settings', new mongoose.Schema({ key: { type: String, unique: true }, value: mongoose.Schema.Types.Mixed }, { timestamps: true }));
  if (await Admin.exists({}) || await Settings.exists({ key: 'admin_setup_completed' })) throw new Error('Admin setup has already been completed.');
  await Settings.create({ key: 'admin_setup_completed', value: true });
  try {
    await Admin.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: 'admin' });
  } catch (error) {
    await Settings.deleteOne({ key: 'admin_setup_completed' });
    throw error;
  }
  console.log('ADMIN_CREATED:', email);
} finally {
  rl.close();
  await mongoose.disconnect().catch(() => {});
}
