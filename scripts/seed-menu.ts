import { config } from 'dotenv';
config({ path: '.env.local' });
import { PrismaClient } from '@prisma/client';
import { initialMenu, menuCategories } from '../src/lib/initial-menu';

const prisma = new PrismaClient();

async function main() {
  const expectedCategories = menuCategories.map(c => c._id);
  const priced = initialMenu.filter(item => item.price !== null);
  const expectedProducts = priced.map(p => p._id);

  const [categories, products, marker] = await Promise.all([
    prisma.category.findMany({ select: { id: true } }),
    prisma.product.findMany({ select: { id: true } }),
    prisma.settings.findUnique({ where: { key: 'initial-menu-seeded' } })
  ]);

  const categoryIds = new Set(categories.map(c => c.id));
  const productIds = new Set(products.map(p => p.id));
  const unexpectedCategories = categories.filter(c => !expectedCategories.includes(c.id));
  const unexpectedProducts = products.filter(p => !expectedProducts.includes(p.id));

  if (unexpectedCategories.length || unexpectedProducts.length) {
    throw new Error('Unexpected catalogue records found. Refusing to seed.');
  }

  if (marker && categories.length === expectedCategories.length && products.length === expectedProducts.length) {
    console.log('Initial menu already seeded and verified. No changes made.');
    return;
  }

  for (const { _id, ...category } of menuCategories) {
    if (!categoryIds.has(_id)) {
      await prisma.category.create({ data: { id: _id, ...category } });
    }
  }

  for (const item of priced) {
    if (!productIds.has(item._id)) {
      await prisma.product.create({
        data: {
          id: item._id,
          name: item.name,
          categoryId: item.category._id,
          price: item.price!,
          featured: Boolean(item.featured),
          nameNeedsVerification: Boolean(item.nameNeedsVerification),
          stock: 999,
          available: true
        }
      });
    }
  }

  const [finalCategories, finalProducts] = await Promise.all([
    prisma.category.count(),
    prisma.product.count()
  ]);

  if (finalCategories !== expectedCategories.length || finalProducts !== expectedProducts.length) {
    throw new Error(`Verification failed: categories=${finalCategories}, products=${finalProducts}`);
  }

  await prisma.settings.upsert({
    where: { key: 'initial-menu-seeded' },
    update: { value: true },
    create: { key: 'initial-menu-seeded', value: true }
  });

  console.log(`Verified ${finalCategories} categories and ${finalProducts} priced products.`);
}

main()
  .catch(error => {
    console.error('Menu seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
