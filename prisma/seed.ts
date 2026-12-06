import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const categories = [
  { key: 'grains', nameEn: 'Grains', nameSi: 'ධාන්‍ය' },
  { key: 'veg', nameEn: 'Fruits & Veg', nameSi: 'පලතුරු සහ එළවළු' },
  { key: 'dairy', nameEn: 'Dairy', nameSi: 'කිරි නිෂ්පාදන' },
  { key: 'bakery', nameEn: 'Bakery', nameSi: 'බේකරි' },
  { key: 'drinks', nameEn: 'Beverages', nameSi: 'බීම' },
];

type Seed = {
  cat: string;
  nameEn: string;
  nameSi: string;
  saleType: 'unit' | 'weight';
  price: string; // Rs. per unit, or per kg for weight items
  stock: number; // units, or grams for weight items
  max: number; // maximum per order, same unit as stock
};

const products: Seed[] = [
  { cat: 'grains', nameEn: 'Basmati rice', nameSi: 'බාස්මති සහල්', saleType: 'weight', price: '325.00', stock: 48500, max: 5000 },
  { cat: 'grains', nameEn: 'Samba rice', nameSi: 'සම්බා සහල්', saleType: 'weight', price: '270.00', stock: 40000, max: 5000 },
  { cat: 'grains', nameEn: 'Red lentils', nameSi: 'රතු පරිප්පු', saleType: 'weight', price: '310.00', stock: 31000, max: 5000 },
  { cat: 'veg', nameEn: 'Bananas', nameSi: 'කෙසෙල්', saleType: 'weight', price: '240.00', stock: 9000, max: 5000 },
  { cat: 'veg', nameEn: 'Tomatoes', nameSi: 'තක්කාලි', saleType: 'weight', price: '380.00', stock: 22000, max: 5000 },
  { cat: 'veg', nameEn: 'Pineapple', nameSi: 'අන්නාසි', saleType: 'unit', price: '350.00', stock: 12, max: 6 },
  { cat: 'dairy', nameEn: 'Milk 1 L', nameSi: 'කිරි 1 L', saleType: 'unit', price: '280.00', stock: 24, max: 10 },
  { cat: 'dairy', nameEn: 'Cheese slices', nameSi: 'චීස් පෙති', saleType: 'unit', price: '540.00', stock: 16, max: 6 },
  { cat: 'bakery', nameEn: 'Bread loaf', nameSi: 'පාන්', saleType: 'unit', price: '160.00', stock: 0, max: 10 }, // out of stock on purpose
  { cat: 'bakery', nameEn: 'Fish bun', nameSi: 'මාළු පාන්', saleType: 'unit', price: '80.00', stock: 30, max: 10 },
  { cat: 'drinks', nameEn: 'Orange juice 1 L', nameSi: 'දොඩම් යුෂ 1 L', saleType: 'unit', price: '450.00', stock: 5, max: 6 }, // low stock
  { cat: 'drinks', nameEn: 'Tea leaves 100 g', nameSi: 'තේ කොළ 100 g', saleType: 'unit', price: '320.00', stock: 40, max: 10 },
];

async function main() {
  if ((await prisma.category.count()) > 0) {
    console.log('Seed skipped: categories already exist.');
    return;
  }
  const ids = new Map<string, string>();
  for (const c of categories) {
    const row = await prisma.category.create({ data: { nameEn: c.nameEn, nameSi: c.nameSi } });
    ids.set(c.key, row.id);
  }
  for (const p of products) {
    await prisma.product.create({
      data: {
        categoryId: ids.get(p.cat)!,
        nameEn: p.nameEn,
        nameSi: p.nameSi,
        saleType: p.saleType,
        price: p.price,
        stockQty: p.stock,
        maxOrderQty: p.max,
      },
    });
  }
  console.log(`Seeded ${categories.length} categories and ${products.length} products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());