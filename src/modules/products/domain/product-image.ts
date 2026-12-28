export const MAX_PRODUCT_IMAGES = 5;
export const THUMB_WIDTH = 400;
export const FULL_WIDTH = 1200;
export const IMAGE_WIDTHS = [THUMB_WIDTH, FULL_WIDTH] as const;

export interface StoredImage {
  id: number;
  fileKey: string;
}

export interface ProductImage {
  id: number;
  thumb: string;
  full: string;
}

export type ImageWidth = (typeof IMAGE_WIDTHS)[number];

export const imageFileName = (fileKey: string, width: ImageWidth): string =>
  `${fileKey}-${width}.webp`;

export const toProductImage = ({ id, fileKey }: StoredImage): ProductImage => ({
  id,
  thumb: `/images/${imageFileName(fileKey, THUMB_WIDTH)}`,
  full: `/images/${imageFileName(fileKey, FULL_WIDTH)}`,
});
