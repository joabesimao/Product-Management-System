import { Logger } from '@nestjs/common';
import { ImageStorage } from '../domain/image-storage';

const logger = new Logger('ImageFiles');

export const deleteImageFiles = async (
  storage: ImageStorage,
  fileKeys: string[],
): Promise<void> => {
  try {
    await storage.delete(fileKeys);
  } catch (error) {
    logger.error(
      `Could not delete the image files of ${fileKeys.join(', ')}`,
      error instanceof Error ? error.stack : error,
    );
  }
};
