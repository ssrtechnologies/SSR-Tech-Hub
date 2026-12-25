import { HttpError, iso, newId, type AppContext } from '../context.ts';
import type { Doc } from '../db.ts';

/** Small pictures live in the database, so they survive on hosts that erase their disk. */
export interface ImageDoc extends Doc {
  type: 'image/png' | 'image/jpeg';
  data: string;
  /** Signatures are shown only on certificates and to admins. */
  secret: boolean;
  createdAt: string;
}

/** One Firestore record holds 1 MB, and base64 makes a file a third larger. */
export const IMAGE_LIMIT = 700 * 1024;
const PATH = /^\/api\/images\/(img_[a-f0-9]{24})$/;

export async function saveImage(ctx: AppContext, bytes: Buffer, secret: boolean): Promise<string> {
  if (bytes.length > IMAGE_LIMIT) throw new HttpError(413, 'This picture is too large. Please use a smaller one.');
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isPng && !isJpeg) throw new HttpError(400, 'Please choose a JPG or PNG picture.');
  const image: ImageDoc = {
    id: newId('img'),
    type: isPng ? 'image/png' : 'image/jpeg',
    data: bytes.toString('base64'),
    secret,
    createdAt: iso(ctx.now()),
  };
  await ctx.db.set('images', image);
  return `/api/images/${image.id}`;
}

export async function findImage(ctx: AppContext, path: string): Promise<ImageDoc | null> {
  const id = PATH.exec(path)?.[1];
  return id ? ctx.db.get<ImageDoc>('images', id) : null;
}
