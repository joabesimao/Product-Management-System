import { DbReorderProductImages } from './db-reorder-product-images';

describe('DbReorderProductImages', () => {
  it('returns the images in the new order with their paths', async () => {
    const reorder = jest.fn().mockResolvedValue([
      { id: 2, fileKey: 'b' },
      { id: 1, fileKey: 'a' },
    ]);
    const sut = new DbReorderProductImages({
      reorder,
      add: jest.fn(),
      remove: jest.fn(),
    });

    await expect(sut.reorder(7, [2, 1])).resolves.toEqual([
      { id: 2, thumb: '/images/b-400.webp', full: '/images/b-1200.webp' },
      { id: 1, thumb: '/images/a-400.webp', full: '/images/a-1200.webp' },
    ]);
    expect(reorder).toHaveBeenCalledWith(7, [2, 1]);
  });
});
