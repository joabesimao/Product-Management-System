import type { ConfigService } from '@nestjs/config';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Env } from '../../../infra/config/env';
import { LocalImageStorage } from './local-image-storage';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

describe('LocalImageStorage', () => {
  let root: string;
  let directory: string;
  let sut: LocalImageStorage;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'images-'));
    directory = join(root, 'nested', 'uploads');
    sut = new LocalImageStorage({
      get: () => directory,
    } as unknown as ConfigService<Env, true>);
    await sut.onModuleInit();
  });

  afterEach(() => rm(root, { recursive: true, force: true }));

  const files = (key: string) =>
    [400, 1200].map((width) => ({
      name: `${key}-${width}.webp`,
      content: Buffer.from(`${key}-${width}`),
    }));

  it('saves and reads the files', async () => {
    await sut.save(files('a'));

    await expect(sut.read('a-400.webp')).resolves.toEqual(Buffer.from('a-400'));
  });

  it('returns null for a missing file', async () => {
    await expect(sut.read('a-400.webp')).resolves.toBeNull();
  });

  it('does not overwrite an existing file', async () => {
    await sut.save(files('a'));

    await expect(sut.save(files('a'))).rejects.toThrow('EEXIST');
  });

  it('deletes both sizes of the keys, ignoring missing files', async () => {
    await sut.save([...files('a'), ...files('b')]);

    await sut.delete(['a', 'missing']);

    await expect(readdir(directory)).resolves.toEqual([
      'b-1200.webp',
      'b-400.webp',
    ]);
  });
});
