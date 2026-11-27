import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { MIME_TO_EXT } from './imagenes.dto';

export interface IImageStorage {
  save(buffer: Buffer, mimeType: string): Promise<string>;
  resolveAbsolutePath(relativePath: string): string;
  exists(relativePath: string): Promise<boolean>;
  delete(relativePath: string): Promise<void>;
}

export class LocalDiskImageStorage implements IImageStorage {
  private readonly baseDir: string;

  constructor(baseDir = path.resolve(process.cwd(), 'uploads')) {
    this.baseDir = baseDir;
  }

  async save(buffer: Buffer, mimeType: string): Promise<string> {
    await fs.mkdir(this.baseDir, { recursive: true });
    const ext = MIME_TO_EXT[mimeType] ?? '';
    const filename = `${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(this.baseDir, filename);
    await fs.writeFile(fullPath, buffer);
    return filename;
  }

  resolveAbsolutePath(relativePath: string): string {
    const safeName = path.basename(relativePath);
    return path.join(this.baseDir, safeName);
  }

  async exists(relativePath: string): Promise<boolean> {
    try {
      await fs.access(this.resolveAbsolutePath(relativePath));
      return true;
    } catch {
      return false;
    }
  }

  async delete(relativePath: string): Promise<void> {
    try {
      await fs.unlink(this.resolveAbsolutePath(relativePath));
    } catch (err: any) {
      if (err?.code !== 'ENOENT') {
        throw err;
      }
    }
  }
}
