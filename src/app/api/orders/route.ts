import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Address, Coupon, Customer, Order, Product, Settings } from '@/lib/models';
const schema = z.object({
  name: z.string().trim().min(2).max(100), phone: z.string().regex(/^\+?[0-9\s()-]{8,18}$/),
  items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), quantity: z.number().int().min(1).max(50) })).min(1).max(60),
  fulfillment: z.enum(['pickup', 'delivery']), address: z.object({ label: z.string().optional(), line1: z.string().min(3), line2: z.string().optional(), city: z.string().min(2), pincode: z.string().min(4), landmark: z.string().optional() }).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'razorpay']), couponCode: z.string().optional()
}).refine(d => d.fulfillment !== 'delivery' || !!d.address, { path: ['address'], message: 'Delivery address is required' });
type Reserved = { id: string; quantity: number };
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Please check your order details', details: parsed.error.flatten() }, { status: 400 });
  const d = parsed.data; const reserved: Reserved[] = [];
  try {
    await connectDB();
    const ids = d.items.map(x => x.productId);
    if (new Set(ids).size !== ids.length) return NextResponse.json({ error: 'Remove duplicate items and try again' }, { status: 400 });
    const products = await Product.find({ _id: { $in: ids }, available: true }).lean();
    if (products.length !== ids.length) return NextResponse.json({ error: 'A selected item is no longer available' }, { status: 409 });
    const lines = d.items.map(i => { const p = products.find(p => String(p._id) === i.productId)!; return { product: p._id, name: p.name, quantity: i.quantity, unitPrice: p.price, total: p.price * i.quantity }; });
    const subtotal = lines.reduce((sum, i) => sum + i.total, 0); let discount = 0; let couponId: string | undefined;
    if (d.couponCode) {
      const coupon = await Coupon.findOne({ code: d.couponCode.toUpperCase(), active: true, $or: [{ startsAt: null }, { startsAt: { $lte: new Date() } }], $and: [{ $or: [{ endsAt: null }, { endsAt: { $gte: new Date() } }] }, { $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] }] });
      if (coupon && subtotal >= (coupon.minOrder || 0)) { discount = coupon.kind === 'percent' ? subtotal * coupon.value / 100 : coupon.value; if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount); discount = Math.min(subtotal, discount); couponId = String(coupon._id); }
    }
    const phone = d.phone.replace(/\D/g, '');
    const customer = await Customer.findOneAndUpdate({ phone }, { $set: { name: d.name, phone } }, { upsert: true, new: true });
    for (const line of lines) {
      const updated = await Product.updateOne({ _id: line.product, available: true, stock: { $gte: line.quantity } }, { $inc: { stock: -line.quantity } });
      if (!updated.modifiedCount) throw new Error(`${line.name} just sold out. Please update your cart.`);
      reserved.push({ id: String(line.product), quantity: line.quantity });
    }
    const orderId = `DB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const fee = 0; // Delivery fees are confirmed by the restaurant before preparation.
    const order = await Order.create({ orderId, customer: customer._id, customerName: d.name, phone, items: lines, subtotal, discount, deliveryFee: fee, total: subtotal - discount + fee, couponCode: d.couponCode?.toUpperCase(), fulfillment: d.fulfillment, address: d.address, paymentMethod: d.paymentMethod, paymentStatus: 'pending' });
    if (d.fulfillment === 'delivery' && d.address) { const addr = await Address.create({ ...d.address, customer: customer._id }); await Customer.updateOne({ _id: customer._id }, { $addToSet: { addresses: addr._id } }); }
    if (couponId) await Coupon.updateOne({ _id: couponId, active: true }, { $inc: { usedCount: 1 } });
    const settings = await Settings.findOne({ key: 'whatsappNumber' }).lean() as { value?: string } | null;
    return NextResponse.json({ order: { orderId: order.orderId, items: order.items, total: order.total, fulfillment: order.fulfillment }, whatsappNumber: settings?.value || process.env.WHATSAPP_BUSINESS_NUMBER || '918002011603' }, { status: 201 });
  } catch (e) {
    await Promise.all(reserved.map(item => Product.updateOne({ _id: item.id }, { $inc: { stock: item.quantity } }).catch(() => null)));
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Unable to place your order' }, { status: 409 });
  }
}
