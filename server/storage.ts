import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

/**
 * Private file storage on this computer (storage/uploads, git-ignored, never served
 * as public files). Files are only read back through routes that check the owner.
 */
const ROOT = path.join(process.cwd(), 'storage', 'uploads');

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES = 6;

/** Detects the image type from its first bytes (the browser-sent type is not trusted). */
export function sniffImage(buf: Uint8Array): { mime: string; ext: string } | null {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { mime: 'image/png', ext: 'png' };
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (
    buf.length >= 12 &&
    String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) === 'RIFF' &&
    String.fromCharCode(buf[8], buf[9], buf[10], buf[11]) === 'WEBP'
  )
    return { mime: 'image/webp', ext: 'webp' };
  return null;
}

function safePath(fileName: string): string {
  const full = path.join(ROOT, fileName);
  if (!full.startsWith(ROOT + path.sep)) throw new Error('Invalid file name');
  return full;
}

export async function saveFile(folder: string, ext: string, data: Uint8Array): Promise<string> {
  const fileName = path.posix.join(folder.replace(/[^a-zA-Z0-9_-]/g, ''), `${randomBytes(12).toString('hex')}.${ext}`);
  const full = safePath(fileName);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data);
  return fileName;
}

export async function readStoredFile(fileName: string): Promise<Buffer> {
  return readFile(safePath(fileName));
}

export async function deleteStoredFile(fileName: string): Promise<void> {
  await unlink(safePath(fileName)).catch(() => undefined);
}
