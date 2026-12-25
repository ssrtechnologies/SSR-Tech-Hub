import { useEffect, useRef, useState } from 'react';
import { loadScript } from '../../lib/checkout';
import type { LessonPlayback } from '../../types/platform';

/** The few controls this site needs from any video player. */
interface Player {
  time: () => number | Promise<number>;
  playing: () => boolean | Promise<boolean>;
  /** Jumps to a second and plays from there. */
  playFrom: (seconds: number) => void;
  destroy: () => void;
}

interface YouTubePlayer {
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
  destroy: () => void;
}
interface VimeoPlayer {
  getCurrentTime: () => Promise<number>;
  getDuration: () => Promise<number>;
  getPaused: () => Promise<boolean>;
  setCurrentTime: (seconds: number) => Promise<number>;
  play: () => Promise<void>;
  ready: () => Promise<void>;
  destroy: () => Promise<void>;
}
declare global {
  interface Window {
    YT?: { Player: new (element: HTMLElement, options: Record<string, unknown>) => YouTubePlayer; ready: (run: () => void) => void };
    onYouTubeIframeAPIReady?: () => void;
    Vimeo?: { Player: new (element: HTMLElement, options: Record<string, unknown>) => VimeoPlayer };
  }
}

let youTubeReady: Promise<void> | null = null;
function loadYouTube(): Promise<void> {
  youTubeReady ??= new Promise<void>((resolve, reject) => {
    if (window.YT) return window.YT.ready(resolve);
    window.onYouTubeIframeAPIReady = () => resolve();
    loadScript('https://www.youtube.com/iframe_api').catch((error) => {
      youTubeReady = null;
      reject(error);
    });
  });
  return youTubeReady;
}

async function openPlayer(
  holder: HTMLElement,
  playback: LessonPlayback,
  startAt: number,
  onDuration: (seconds: number) => void
): Promise<Player> {
  const box = document.createElement('div');
  holder.replaceChildren(box);

  if (playback.kind === 'file') {
    const video = document.createElement('video');
    video.src = playback.url;
    video.controls = true;
    video.playsInline = true;
    video.setAttribute('controlsList', 'nodownload');
    video.className = 'w-full h-full';
    holder.replaceChildren(video);
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('The video file could not be opened.'));
    });
    if (startAt > 0) video.currentTime = startAt;
    onDuration(video.duration);
    return {
      time: () => video.currentTime,
      playing: () => !video.paused && !video.ended && video.readyState > 2,
      playFrom: (seconds) => {
        video.currentTime = seconds;
        void video.play().catch(() => undefined);
      },
      destroy: () => video.remove(),
    };
  }

  if (playback.kind === 'youtube') {
    await loadYouTube();
    const player = await new Promise<YouTubePlayer>((resolve, reject) => {
      const made = new window.YT!.Player(box, {
        host: 'https://www.youtube-nocookie.com',
        videoId: playback.videoId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, playsinline: 1, start: Math.floor(startAt) },
        events: { onReady: () => resolve(made), onError: () => reject(new Error('YouTube could not open this video.')) },
      });
    });
    onDuration(player.getDuration());
    return {
      time: () => player.getCurrentTime(),
      playing: () => player.getPlayerState() === 1,
      playFrom: (seconds) => {
        player.seekTo(seconds, true);
        player.playVideo();
      },
      destroy: () => player.destroy(),
    };
  }

  if (!window.Vimeo) await loadScript('https://player.vimeo.com/api/player.js');
  box.className = 'w-full h-full [&>iframe]:w-full [&>iframe]:h-full';
  const url = `https://vimeo.com/${playback.videoId}${playback.hash ? `/${playback.hash}` : ''}`;
  const player = new window.Vimeo!.Player(box, { url, responsive: false });
  await player.ready();
  if (startAt > 0) await player.setCurrentTime(startAt);
  onDuration(await player.getDuration());
  return {
    time: () => player.getCurrentTime(),
    playing: async () => !(await player.getPaused()),
    playFrom: (seconds) => void player.setCurrentTime(seconds).then(() => player.play()).catch(() => undefined),
    destroy: () => void player.destroy(),
  };
}

/** Asks a player how long a video is, for the admin form. */
export async function readVideoLength(playback: LessonPlayback): Promise<number> {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-2000px;width:320px;height:180px';
  document.body.appendChild(holder);
  try {
    let seconds = 0;
    const opened = openPlayer(holder, playback, 0, (value) => (seconds = value));
    const timeout = new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('Timed out')), 15_000));
    (await Promise.race([opened, timeout])).destroy();
    return Math.round(seconds);
  } finally {
    holder.remove();
  }
}

interface TrackedPlayerProps {
  playback: LessonPlayback;
  startAt?: number;
  title: string;
  /** Gets each piece of video that was really played, in seconds. */
  onPiece?: (piece: { from: number; to: number }) => void;
  /** Change this object to jump to a second and play from there. */
  jump?: { to: number } | null;
}

const REPORT_EVERY = 10;

export function TrackedPlayer({ playback, startAt = 0, title, onPiece, jump }: TrackedPlayerProps) {
  const holder = useRef<HTMLDivElement>(null);
  const current = useRef<Player | null>(null);
  const report = useRef(onPiece);
  report.current = onPiece;
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const source = JSON.stringify(playback);

  useEffect(() => {
    if (!holder.current) return;
    let active = true;
    let player: Player | null = null;
    let timer = 0;
    let from: number | null = null;
    let last = 0;
    let lastTick = 0;
    let checking = false;

    const flush = () => {
      if (from !== null && last - from >= 1) report.current?.({ from, to: last });
      from = null;
    };
    const tick = async () => {
      if (!player || checking) return;
      checking = true;
      const [time, playing] = [await player.time(), await player.playing()];
      checking = false;
      if (!active) return;
      const now = performance.now();
      const passed = (now - lastTick) / 1000;
      lastTick = now;
      if (!playing) {
        // The last second before a pause still counts.
        if (from !== null && time > last && time - last <= passed * 2.2 + 0.5) last = time;
        flush();
        return;
      }
      // A jump means the student moved the slider, so a new piece starts here.
      const jumped = time < last - 0.3 || time - last > passed * 2.2 + 0.5;
      if (from !== null && jumped) flush();
      from ??= time;
      last = time;
      if (last - from >= REPORT_EVERY) {
        report.current?.({ from, to: last });
        from = last;
      }
    };

    openPlayer(holder.current, JSON.parse(source) as LessonPlayback, startAt, () => undefined)
      .then((made) => {
        if (!active) return made.destroy();
        player = made;
        current.current = made;
        lastTick = performance.now();
        setState('ready');
        timer = window.setInterval(() => void tick(), 500);
      })
      .catch(() => active && setState('failed'));

    return () => {
      active = false;
      window.clearInterval(timer);
      flush();
      current.current = null;
      player?.destroy();
    };
    // "startAt" is only where the video opens. Later changes must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  useEffect(() => {
    if (jump) current.current?.playFrom(jump.to);
  }, [jump]);

  return (
    <div role="group" aria-label={title} className="relative aspect-video rounded-[18px] sm:rounded-[24px] overflow-hidden bg-[#0F273B] text-white">
      <div ref={holder} className="absolute inset-0 [&_iframe]:w-full [&_iframe]:h-full" />
      {state !== 'ready' && (
        <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm bg-[#0F273B]">
          {state === 'loading' ? 'Opening video…' : 'This video could not be opened. Check your internet and reload the page.'}
        </p>
      )}
    </div>
  );
}
