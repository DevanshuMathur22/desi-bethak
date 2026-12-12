import { connection, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { initialMenu, menuCategories } from '@/lib/initial-menu';

export async function GET() {
  await connection();

  try {

    const [categories, products, combos] = await Promise.all([
      prisma.category.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' }
      }),
      prisma.product.findMany({
        where: { available: true },
        include: { category: { select: { name: true, slug: true } } }
      }),
      prisma.combo.findMany({ where: { available: true } })
    ]);

    const comboProductIds = [...new Set(combos.flatMap(combo => combo.productIds))];
    const comboProducts = comboProductIds.length
      ? await prisma.product.findMany({ where: { id: { in: comboProductIds } } })
      : [];
    const productMap = new Map(comboProducts.map(product => [product.id, product]));
    const populatedCombos = combos.map(combo => ({
      ...combo,
      productIds: combo.productIds.map(id => productMap.get(id)).filter(Boolean)
    }));

    const unpriced = initialMenu.filter(item => item.price === null);

    return NextResponse.json({
      categories,
      products: [...products, ...unpriced],
      combos: populatedCombos
    });
  } catch {
    return NextResponse.json({
      categories: menuCategories,
      products: initialMenu,
      combos: []
    });
  }
}
