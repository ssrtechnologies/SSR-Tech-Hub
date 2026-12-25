import fs from 'node:fs';
import path from 'node:path';
import type { VideoSource } from '../src/types/platform.ts';
import { parseVideoLink } from '../src/utils/video.ts';
import { HttpError, newId, type AppContext } from './context.ts';

const FILE_ID = /^vid_[a-f0-9]{24}\.(mp4|webm)$/;
const UPLOAD_ID = /^upl_[a-f0-9]{24}$/;
export const CHUNK_LIMIT = 8 * 1024 * 1024;

function folder(ctx: AppContext): string {
  const dir = path.join(ctx.config.dataDir, 'videos');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Private files. They sit outside the public website folder and are served only after a check. */
export function videoPath(ctx: AppContext, fileId: string): string | null {
  return FILE_ID.test(fileId) ? path.join(folder(ctx), fileId) : null;
}

function partPath(ctx: AppContext, uploadId: string): string {
  if (!UPLOAD_ID.test(uploadId)) throw new HttpError(404, 'Upload not found.');
  return path.join(folder(ctx), `${uploadId}.part`);
}

export function startUpload(ctx: AppContext): string {
  // Clear uploads that were abandoned more than a day ago.
  for (const name of fs.readdirSync(folder(ctx))) {
    const file = path.join(folder(ctx), name);
    if (name.endsWith('.part') && Date.now() - fs.statSync(file).mtimeMs > 24 * 60 * 60 * 1000) fs.rmSync(file);
  }
  const id = newId('upl');
  fs.writeFileSync(partPath(ctx, id), '');
  return id;
}

export function appendChunk(ctx: AppContext, uploadId: string, offset: number, chunk: Buffer): number {
  const file = partPath(ctx, uploadId);
  if (!fs.existsSync(file)) throw new HttpError(404, 'Upload not found.');
  const size = fs.statSync(file).size;
  if (offset !== size) throw new HttpError(409, 'The upload was interrupted. Please upload the file again.');
  fs.appendFileSync(file, chunk);
  return size + chunk.length;
}

export function finishUpload(ctx: AppContext, uploadId: string, expectedSize: number): string {
  const file = partPath(ctx, uploadId);
  if (!fs.existsSync(file)) throw new HttpError(404, 'Upload not found.');
  const head = Buffer.alloc(12);
  const handle = fs.openSync(file, 'r');
  fs.readSync(handle, head, 0, 12, 0);
  fs.closeSync(handle);
  // Check what the file really is, not what its name says.
  const isMp4 = head.subarray(4, 8).toString('latin1') === 'ftyp';
  const isWebm = head.readUInt32BE(0) === 0x1a45dfa3;
  if (fs.statSync(file).size !== expectedSize || (!isMp4 && !isWebm)) {
    fs.rmSync(file);
    throw new HttpError(400, 'Please upload a complete MP4 or WebM video.');
  }
  const fileId = `${newId('vid')}.${isMp4 ? 'mp4' : 'webm'}`;
  fs.renameSync(file, path.join(folder(ctx), fileId));
  return fileId;
}

/** Turns what the admin typed into a known video source. */
export function parseVideo(ctx: AppContext, value: string): VideoSource {
  if (FILE_ID.test(value)) {
    if (!fs.existsSync(videoPath(ctx, value)!)) throw new HttpError(400, 'The uploaded video file is missing.');
    return { type: 'file', fileId: value };
  }
  const linked = parseVideoLink(value);
  if (linked) return linked;
  throw new HttpError(400, `Use a YouTube or Vimeo video link, or upload the file: "${value}"`);
}

/** The reverse of parseVideo, for the admin form. */
export function describeVideo(source: VideoSource): string {
  if (source.type === 'file') return source.fileId;
  if (source.type === 'youtube') return `https://youtu.be/${source.videoId}`;
  return `https://vimeo.com/${source.videoId}${source.hash ? `/${source.hash}` : ''}`;
}
