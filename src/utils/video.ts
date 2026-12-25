import type { VideoSource } from '../types/platform.ts';

/** Reads the video number from a YouTube or Vimeo link. Null when it is neither. */
export function parseVideoLink(value: string): Exclude<VideoSource, { type: 'file' }> | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const videoId = host === 'youtu.be' ? parts[0] : (url.searchParams.get('v') ?? parts[1]);
    if (videoId && /^[\w-]{11}$/.test(videoId)) return { type: 'youtube', videoId };
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const [videoId, hash] = parts[0] === 'video' ? [parts[1], url.searchParams.get('h')] : [parts[0], parts[1]];
    if (videoId && /^\d{5,15}$/.test(videoId)) {
      return { type: 'vimeo', videoId, hash: hash && /^[a-f0-9]{6,20}$/i.test(hash) ? hash : undefined };
    }
  }
  return null;
}
