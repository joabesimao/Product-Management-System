import { Prisma } from '@prisma/client';

export const STORED_IMAGES = {
  select: { id: true, fileKey: true },
  orderBy: [{ position: 'asc' }, { id: 'asc' }],
} satisfies Prisma.ProductImageFindManyArgs;
