import { connection, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Category, Combo, Product, Settings } from '@/lib/models';
import { initialMenu, menuCategories } from '@/lib/initial-menu';

async function seedVerifiedMenuOnce() {
  const marker = await Settings.findOne({ key: 'initial-menu-seeded' }).lean();
  if (marker) return;
  const [categoryCount, productCount] = await Promise.all([Category.countDocuments(), Product.countDocuments()]);
  if (categoryCount === 0 && productCount === 0) {
    await Category.insertMany(menuCategories.map(({ _id, ...category }) => ({ _id, ...category })));
    const priced = initialMenu.filter(item => item.price !== null).map(({ _id, category, price, nameNeedsVerification, featured, ...item }) => ({
      _id, ...item, category: category._id, price, featured: Boolean(featured), nameNeedsVerification: Boolean(nameNeedsVerification), stock: 999, available: true
    }));
    await Product.insertMany(priced);
  }
  await Settings.updateOne({ key: 'initial-menu-seeded' }, { $set: { value: true } }, { upsert: true });
}

export async function GET() {
  await connection();
  try {
    await connectDB();
    await seedVerifiedMenuOnce();
    const [categories, products, combos] = await Promise.all([
      Category.find({ active: true }).sort('sortOrder').lean(),
      Product.find({ available: true }).populate('category', 'name slug').lean(),
      Combo.find({ available: true }).populate('productIds').lean()
    ]);
    const unpriced = initialMenu.filter(item => item.price === null);
    return NextResponse.json({ categories, products: [...products, ...unpriced], combos });
  } catch {
    return NextResponse.json({ categories: menuCategories, products: initialMenu, combos: [] });
  }
}
