import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProductDto } from './product.dto';

const base = {
  category_id: '3f1c9a52-0d3e-4c7e-9a41-6b7d2e1a5500',
  name_en: 'Rice',
  name_si: 'සහල්',
  sale_type: 'unit',
  stock_qty: 5,
  max_order_qty: 5,
};

const priceErrors = async (price: unknown) =>
  (
    await validate(plainToInstance(CreateProductDto, { ...base, price }))
  ).filter((e) => e.property === 'price');

describe('CreateProductDto price', () => {
  it.each(['0', '0.00', '-5', '12.345', 'abc', ''])(
    'rejects %j',
    async (price) => {
      expect(await priceErrors(price)).not.toHaveLength(0);
    },
  );

  it.each(['325', '325.5', '0.50', 325, 0.5])('accepts %j', async (price) => {
    expect(await priceErrors(price)).toHaveLength(0);
  });
});
