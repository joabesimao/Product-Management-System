import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { ImageFile, ImageStorage } from '../domain/image-storage';
import { IMAGE_WIDTHS, imageFileName } from '../domain/product-image';

@Injectable()
export class DatabaseImageStorage implements ImageStorage {
  constructor(private readonly prisma: PrismaService) {}

  async save(files: ImageFile[]): Promise<void> {
    await this.prisma.imageFile.createMany({
      data: files.map(({ name, content }) => ({
        name,
        content: new Uint8Array(content),
      })),
    });
  }

  async read(name: string): Promise<Buffer | null> {
    const file = await this.prisma.imageFile.findUnique({ where: { name } });
    return file && Buffer.from(file.content);
  }

  async delete(fileKeys: string[]): Promise<void> {
    await this.prisma.imageFile.deleteMany({
      where: {
        name: {
          in: fileKeys.flatMap((fileKey) =>
            IMAGE_WIDTHS.map((width) => imageFileName(fileKey, width)),
          ),
        },
      },
    });
  }
}
