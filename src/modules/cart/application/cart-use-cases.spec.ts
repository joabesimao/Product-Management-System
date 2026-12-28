import { InsufficientStockError, NotFoundError } from '../../../shared/errors';
import { DbLoadOneProduct } from '../../products/application/db-load-one-product';
import { CartRepository } from '../domain/cart.repository';
import { DbLoadCart } from './db-load-cart';
import { DbRemoveCartItem } from './db-remove-cart-item';
import { DbSetCartItem } from './db-set-cart-item';

const line = {
  productId: 2,
  name: 'any_name',
  price: 1.5,
  stock: 3,
  active: true,
  quantity: 3,
  image: { id: 4, thumb: '/images/a-400.webp', full: '/images/a-1200.webp' },
};
const cart = {
  items: [
    {
      productId: 2,
      name: 'any_name',
      price: 1.5,
      stock: 3,
      quantity: 3,
      subtotal: 4.5,
      available: true,
      image: line.image,
    },
  ],
  total: 4.5,
};

const makeRepository = () =>
  ({
    load: jest.fn().mockResolvedValue([line]),
    setItem: jest.fn().mockResolvedValue(true),
    removeItem: jest.fn().mockResolvedValue(true),
  }) satisfies CartRepository;

describe('DbLoadCart', () => {
  it('returns the cart of the account', async () => {
    const repository = makeRepository();

    await expect(new DbLoadCart(repository).load(1)).resolves.toEqual(cart);
    expect(repository.load).toHaveBeenCalledWith(1);
  });
});

describe('DbSetCartItem', () => {
  const makeSut = () => {
    const repository = makeRepository();
    const loadOne = jest.fn().mockResolvedValue({ id: 2, stock: 3 });
    const sut = new DbSetCartItem(
      { loadOne } as unknown as DbLoadOneProduct,
      repository,
    );
    return { sut, repository, loadOne };
  };

  it('saves the quantity up to the stock and returns the cart', async () => {
    const { sut, repository, loadOne } = makeSut();

    await expect(sut.set(1, 2, 3)).resolves.toEqual(cart);
    expect(loadOne).toHaveBeenCalledWith(2);
    expect(repository.setItem).toHaveBeenCalledWith(1, 2, 3);
  });

  it('rejects a quantity above the stock', async () => {
    const { sut, repository } = makeSut();

    await expect(sut.set(1, 2, 4)).rejects.toThrow(InsufficientStockError);
    expect(repository.setItem).not.toHaveBeenCalled();
  });

  it('rejects a product that is missing or inactive', async () => {
    const { sut, repository, loadOne } = makeSut();
    loadOne.mockRejectedValueOnce(new NotFoundError('Product'));

    await expect(sut.set(1, 2, 1)).rejects.toThrow('Product not found');
    expect(repository.setItem).not.toHaveBeenCalled();
  });

  it('rejects a product deleted before the item is saved', async () => {
    const { sut, repository } = makeSut();
    repository.setItem.mockResolvedValueOnce(false);

    await expect(sut.set(1, 2, 1)).rejects.toThrow('Product not found');
  });
});

describe('DbRemoveCartItem', () => {
  it('removes the item of the account', async () => {
    const repository = makeRepository();

    await new DbRemoveCartItem(repository).remove(1, 2);

    expect(repository.removeItem).toHaveBeenCalledWith(1, 2);
  });

  it('rejects an item that is not in the cart', async () => {
    const repository = makeRepository();
    repository.removeItem.mockResolvedValueOnce(false);

    await expect(new DbRemoveCartItem(repository).remove(1, 2)).rejects.toThrow(
      'Cart item not found',
    );
  });
});
