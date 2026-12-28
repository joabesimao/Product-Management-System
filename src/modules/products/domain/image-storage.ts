export interface ImageFile {
  name: string;
  content: Buffer;
}

export abstract class ImageStorage {
  abstract save(files: ImageFile[]): Promise<void>;
  abstract read(name: string): Promise<Buffer | null>;
  abstract delete(fileKeys: string[]): Promise<void>;
}
