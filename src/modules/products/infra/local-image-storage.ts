import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Env } from '../../../infra/config/env';
import { ImageFile, ImageStorage } from '../domain/image-storage';
import { IMAGE_WIDTHS, imageFileName } from '../domain/product-image';

const settle = async (operations: Promise<void>[]): Promise<void> => {
  const results = await Promise.allSettled(operations);
  const failure = results.find((result) => result.status === 'rejected');
  if (failure) {
    throw failure.reason;
  }
};

@Injectable()
export class LocalImageStorage implements ImageStorage, OnModuleInit {
  private readonly directory: string;

  constructor(config: ConfigService<Env, true>) {
    this.directory = resolve(config.get('IMAGES_DIR', { infer: true }));
  }

  async onModuleInit(): Promise<void> {
    await mkdir(this.directory, { recursive: true });
  }

  save(files: ImageFile[]): Promise<void> {
    return settle(
      files.map(({ name, content }) =>
        writeFile(join(this.directory, name), content, { flag: 'wx' }),
      ),
    );
  }

  async read(name: string): Promise<Buffer | null> {
    try {
      return await readFile(join(this.directory, name));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  delete(fileKeys: string[]): Promise<void> {
    return settle(
      fileKeys.flatMap((fileKey) =>
        IMAGE_WIDTHS.map((width) =>
          rm(join(this.directory, imageFileName(fileKey, width)), {
            force: true,
          }),
        ),
      ),
    );
  }
}
