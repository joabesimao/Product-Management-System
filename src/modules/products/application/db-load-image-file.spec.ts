import { NotFoundError } from '../../../shared/errors';
import { DbLoadImageFile } from './db-load-image-file';

const makeSut = (content: Buffer | null) =>
  new DbLoadImageFile({
    save: jest.fn(),
    delete: jest.fn(),
    read: jest.fn().mockResolvedValue(content),
  });

describe('DbLoadImageFile', () => {
  it('returns the content of the file', async () => {
    const content = Buffer.from('image');

    await expect(makeSut(content).load('any.webp')).resolves.toBe(content);
  });

  it('rejects a missing file', async () => {
    await expect(makeSut(null).load('any.webp')).rejects.toThrow(NotFoundError);
  });
});
