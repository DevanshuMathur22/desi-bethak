import nodemailer from 'nodemailer';
import { createHmac, randomInt } from 'node:crypto';
import { connectDB } from '@/lib/db';
import { OtpChallenge } from '@/lib/models';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

function hashOtp(phone: string, email: string, code: string) {
  const secret = process.env.SMTP_PASS;
  if (!secret) throw new Error('Email service is not configured.');
  return createHmac('sha256', secret).update(`${phone}:${email}:${code}`).digest('hex');
}

export async function sendCustomerOtp(phone: string, email: string, purpose: 'registration' | 'login', customerName?: string) {
  await connectDB();
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.SMTP_FROM) {
    throw new Error('Email service is not configured.');
  }

  const code = String(randomInt(100000, 1000000));
  const name = customerName?.trim() || 'Customer';
  const registration = purpose === 'registration';
  const challenge = await OtpChallenge.create({
    phone, email, purpose,
    codeHash: hashOtp(phone, email, code),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    attempts: 0
  });

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: registration ? 'Welcome to Desi Bethak – Verify Your Email' : 'Your Desi Bethak Login Verification Code',
      text: registration
        ? `Hi ${name}, welcome to Desi Bethak! Use OTP ${code} to verify your email and activate your account. It expires in 10 minutes. Do not share it with anyone.`
        : `Hi ${name}, a login verification code was requested for your Desi Bethak account. Your OTP is ${code}. It expires in 10 minutes. If you did not request it, ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#202622"><h2 style="color:#1D4033">${registration ? 'Welcome to Desi Bethak!' : 'Login Verification'}</h2><p>Hi ${name.replace(/[<>&"]/g, '')},</p><p>${registration ? 'Use this code to verify your email and activate your account.' : 'A login verification code was requested for your Desi Bethak account.'}</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#F0EBDD;text-align:center;color:#1D4033">${code}</div><p>This code expires in 10 minutes. Do not share it with anyone.</p>${registration ? '<p>We are glad to have you with us!</p>' : '<p>If you did not request this code, please ignore this email.</p>'}<p><b>Team Desi Bethak</b></p></div>`
    });
  } catch (error) {
    await OtpChallenge.deleteOne({ _id: challenge._id });
    throw error;
  }

}

export async function sendRegistrationOtp(phone: string, email: string, customerName?: string) {
  return sendCustomerOtp(phone, email, 'registration', customerName);
}

export function verifyOtpHash(phone: string, email: string, code: string) {
  return hashOtp(phone, email, code);
}
