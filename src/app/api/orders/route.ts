import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Address, Coupon, Customer, Order, Product, Settings } from '@/lib/models';
import { getCustomerSession } from '@/lib/customer-auth/session';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
const schema = z.object({
  name: z.string().trim().min(2).max(100), phone: z.string().transform(value => value.replace(/\D/g, '')).refine(value => /^[6-9]\d{9}$/.test(value), 'Enter a valid 10-digit Indian mobile number.'),
  items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), quantity: z.number().int().min(1).max(50) })).min(1).max(60),
  fulfillment: z.enum(['pickup', 'delivery']), savedAddressId: z.string().regex(/^[a-f\d]{24}$/i).optional(), email: z.string().email().max(254).optional(), instructions: z.string().max(500).optional(), address: z.object({ label: z.string().optional(), line1: z.string().min(3), line2: z.string().optional(), city: z.string().min(2), pincode: z.string().regex(/^\d{6}$/), landmark: z.string().optional() }).optional(),
  paymentMethod: z.enum(['cash', 'upi', 'razorpay']), couponCode: z.string().optional()
}).refine(d => d.fulfillment !== 'delivery' || !!d.address, { path: ['address'], message: 'Delivery address is required' });
type Reserved = { id: string; quantity: number };
export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Please check your order details', details: parsed.error.flatten() }, { status: 400 });
  const d = parsed.data;
  if (d.paymentMethod === 'razorpay') {
    return NextResponse.json({ error: 'Online card payments are not currently available. Select cash or UPI.' }, { status: 400 });
  }
  const reserved: Reserved[] = [];
  let createdOrderId: string | null = null;
  let createdAddressId: string | null = null;
  let customerId: string | null = null;
  let couponId: string | undefined;
  let couponIncremented = false;
  try {
    await connectDB();
    const ids = d.items.map(x => x.productId);
    if (new Set(ids).size !== ids.length) return NextResponse.json({ error: 'Remove duplicate items and try again' }, { status: 400 });
    const products = await Product.find({ _id: { $in: ids }, available: true }).lean();
    if (products.length !== ids.length) return NextResponse.json({ error: 'A selected item is no longer available' }, { status: 409 });
    const lines = d.items.map(i => { const p = products.find(p => String(p._id) === i.productId)!; return { product: p._id, name: p.name, quantity: i.quantity, unitPrice: p.price, total: p.price * i.quantity }; });
    const subtotal = lines.reduce((sum, i) => sum + i.total, 0); let discount = 0;
    if (d.couponCode) {
      const coupon = await Coupon.findOne({ code: d.couponCode.toUpperCase(), active: true, $or: [{ startsAt: null }, { startsAt: { $lte: new Date() } }], $and: [{ $or: [{ endsAt: null }, { endsAt: { $gte: new Date() } }] }, { $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] }] });
      if (coupon && subtotal >= (coupon.minOrder || 0)) { discount = coupon.kind === 'percent' ? subtotal * coupon.value / 100 : coupon.value; if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount); discount = Math.min(subtotal, discount); couponId = String(coupon._id); }
    }
    const auth = await getCustomerSession(req);
    const submittedPhone = d.phone.replace(/\D/g, '');
    if (auth && (!auth.customer.emailVerifiedAt || String(auth.customer.phone).replace(/\D/g, '') !== submittedPhone)) {
      return NextResponse.json({ error: 'Your signed-in account details do not match this checkout. Please use your account mobile number.' }, { status: 403 });
    }
    const phone = auth ? String(auth.customer.phone).replace(/\D/g, '').slice(-10) : submittedPhone;
    let orderAddress = d.address;
    if (d.savedAddressId) {
      if (!auth || d.fulfillment !== 'delivery') return NextResponse.json({ error: 'A saved address requires a signed-in account.' }, { status: 403 });
      const saved = await Address.findOne({ _id: d.savedAddressId, customer: auth.customer._id }).lean();
      if (!saved) return NextResponse.json({ error: 'The selected saved address could not be verified.' }, { status: 403 });
      orderAddress = { label: saved.label, line1: saved.line1, line2: saved.line2, city: saved.city, pincode: saved.pincode, landmark: saved.landmark };
    }
    const customer = auth
      ? await Customer.findById(auth.customer._id)
      : await Customer.findOneAndUpdate({ phone }, { $setOnInsert: { name: d.name, phone } }, { upsert: true, new: true });
    if (!customer) throw new Error('Customer account could not be verified.');
    customerId = String(customer._id);
    const customerName = auth ? auth.customer.name : d.name;
    for (const line of lines) {
      const updated = await Product.updateOne({ _id: line.product, available: true, stock: { $gte: line.quantity } }, { $inc: { stock: -line.quantity } });
      if (!updated.modifiedCount) throw new Error(`${line.name} just sold out. Please update your cart.`);
      reserved.push({ id: String(line.product), quantity: line.quantity });
    }
    const orderId = `DB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const fee = 0; // Delivery fees are confirmed by the restaurant before preparation.
    const order = await Order.create({ orderId, customer: customer._id, customerName, phone, email: d.email?.toLowerCase(), instructions: d.instructions, accountOwnershipVerified: Boolean(auth), items: lines, subtotal, discount, deliveryFee: fee, total: subtotal - discount + fee, couponCode: d.couponCode?.toUpperCase(), fulfillment: d.fulfillment, address: orderAddress, paymentMethod: d.paymentMethod, paymentStatus: 'pending' });
    createdOrderId = order.orderId;
    if (d.fulfillment === 'delivery' && orderAddress && !d.savedAddressId) {
      const addr = await Address.create({ ...orderAddress, customer: customer._id });
      createdAddressId = String(addr._id);
      await Customer.updateOne({ _id: customer._id }, { $addToSet: { addresses: addr._id } });
    }
    if (couponId) {
      const couponUpdate = await Coupon.updateOne({ _id: couponId, active: true }, { $inc: { usedCount: 1 } });
      if (!couponUpdate.modifiedCount) throw new Error('The coupon could not be reserved. Please try again.');
      couponIncremented = true;
    }
    const settings = await Settings.findOne({ key: 'whatsappNumber' }).lean() as { value?: string } | null;
    return NextResponse.json({ order: { orderId: order.orderId, items: order.items, total: order.total, fulfillment: order.fulfillment, email: order.email, instructions: order.instructions, address: order.address }, whatsappNumber: settings?.value || process.env.WHATSAPP_BUSINESS_NUMBER || '918002011603' }, { status: 201 });
  } catch (e) {
    let rollbackFailed = false;
    let orderRemoved = !createdOrderId;

    if (createdOrderId) {
      try {
        const deleted = await Order.deleteOne({ orderId: createdOrderId });
        orderRemoved = deleted.deletedCount === 1;
        if (!orderRemoved) rollbackFailed = true;
      } catch {
        rollbackFailed = true;
      }
    }

    if (orderRemoved) {
      if (createdAddressId && customerId) {
        try {
          await Address.deleteOne({ _id: createdAddressId, customer: customerId });
          await Customer.updateOne({ _id: customerId }, { $pull: { addresses: createdAddressId } });
        } catch {
          rollbackFailed = true;
        }
      }

      if (couponIncremented && couponId) {
        try {
          const reversed = await Coupon.updateOne(
            { _id: couponId, usedCount: { $gt: 0 } },
            { $inc: { usedCount: -1 } }
          );
          if (!reversed.modifiedCount) rollbackFailed = true;
        } catch {
          rollbackFailed = true;
        }
      }

      for (const item of reserved) {
        try {
          const restored = await Product.updateOne(
            { _id: item.id },
            { $inc: { stock: item.quantity } }
          );
          if (!restored.modifiedCount) rollbackFailed = true;
        } catch {
          rollbackFailed = true;
        }
      }
    }

    if (rollbackFailed) {
      console.error('Order rollback incomplete; manual reconciliation required.', {
        orderId: createdOrderId,
        customerId,
        reservedCount: reserved.length,
        couponIncremented
      });
      return NextResponse.json(
        { error: 'Order processing failed and requires support review. Please contact the restaurant before placing another order.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Unable to place your order' },
      { status: 409 }
    );
  }
}
