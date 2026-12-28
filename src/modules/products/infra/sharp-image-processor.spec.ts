import { Logger } from '@nestjs/common';
import sharp from 'sharp';
import { InvalidImageError } from '../../../shared/errors';
import { SharpImageProcessor } from './sharp-image-processor';

const canvas = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: { r: 200, g: 0, b: 0 } },
  });

const sizesOf = async (content: Buffer) =>
  Promise.all(
    (await new SharpImageProcessor().process(content)).map(async (variant) => {
      const { format, width, height } = await sharp(variant.content).metadata();
      return { variant: variant.width, format, width, height };
    }),
  );

describe('SharpImageProcessor', () => {
  it.each(['jpeg', 'png', 'webp'] as const)(
    'turns a %s into the two webp widths',
    async (format) => {
      const content = await canvas(2000, 1000).toFormat(format).toBuffer();

      await expect(sizesOf(content)).resolves.toEqual([
        { variant: 400, format: 'webp', width: 400, height: 200 },
        { variant: 1200, format: 'webp', width: 1200, height: 600 },
      ]);
    },
  );

  it('never enlarges a small image', async () => {
    const content = await canvas(300, 200).png().toBuffer();

    const sizes = await sizesOf(content);

    expect(sizes.map(({ width, height }) => [width, height])).toEqual([
      [300, 200],
      [300, 200],
    ]);
  });

  it('applies the EXIF orientation and drops the metadata', async () => {
    const content = await canvas(1600, 800)
      .jpeg()
      .withExif({ IFD3: { GPSLatitudeRef: 'N' } })
      .withMetadata({ orientation: 6 })
      .toBuffer();
    expect((await sharp(content).metadata()).exif).toBeDefined();

    const [, full] = await new SharpImageProcessor().process(content);
    const metadata = await sharp(full.content).metadata();

    expect([metadata.width, metadata.height]).toEqual([800, 1600]);
    expect(metadata.exif).toBeUndefined();
    expect(metadata.orientation).toBeUndefined();
    expect(metadata.icc).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
  });

  it('keeps a very tall image within the webp limit', async () => {
    const content = await canvas(100, 20_000).png().toBuffer();

    const [thumb] = await sizesOf(content);

    expect(thumb.height).toBe(16_383);
  });

  it.each([
    ['text', Buffer.from('not an image')],
    ['an empty file', Buffer.alloc(0)],
    [
      'an svg',
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
      ),
    ],
    ['a gif', Buffer.from('R0lGODlhAQABAAAAACw=', 'base64')],
    ['a broken png', Buffer.from('\x89PNG\r\n\x1a\nbroken', 'latin1')],
  ])('rejects %s', async (_, content) => {
    await expect(new SharpImageProcessor().process(content)).rejects.toThrow(
      InvalidImageError,
    );
  });

  it('rejects a truncated jpeg', async () => {
    const content = await canvas(800, 800).jpeg().toBuffer();

    await expect(
      new SharpImageProcessor().process(content.subarray(0, 400)),
    ).rejects.toThrow(InvalidImageError);
  });

  it('rejects an image with too many pixels', async () => {
    const content = await canvas(8000, 7000).png().toBuffer();

    await expect(new SharpImageProcessor().process(content)).rejects.toThrow(
      InvalidImageError,
    );
  });

  it('keeps working after a broken image in the queue', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const sut = new SharpImageProcessor();
    const valid = await canvas(10, 10).png().toBuffer();

    const results = await Promise.allSettled([
      sut.process(valid.subarray(0, 20)),
      sut.process(valid),
    ]);

    expect(results.map(({ status }) => status)).toEqual([
      'rejected',
      'fulfilled',
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
