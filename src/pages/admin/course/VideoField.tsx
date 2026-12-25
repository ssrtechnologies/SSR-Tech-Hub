import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { readVideoLength } from '../../../components/platform/TrackedPlayer';
import { TextField } from '../../../components/platform/ui';
import { api, errorText } from '../../../lib/api';
import { parseVideoLink } from '../../../utils/video';

/** "12:30" or "1:05:00" becomes seconds. A plain number is taken as minutes. */
export function readLength(value: string): number {
  const parts = value.trim().split(':').map(Number);
  if (value.trim() === '' || parts.some((part) => !Number.isFinite(part) || part < 0) || parts.length > 3) return 0;
  return Math.round(parts.length === 1 ? parts[0] * 60 : parts.reduce((total, part) => total * 60 + part, 0));
}
export function showLength(seconds: number): string {
  if (!seconds) return '';
  const rest = [Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
  return seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${rest}` : rest;
}

interface VideoFieldProps {
  video: string;
  length: string;
  onChange: (change: { video?: string; length?: string }) => void;
  videoError?: string;
  lengthError?: string;
}

/** A YouTube or Vimeo link, or a file. The length is measured from the real video. */
export function VideoField({ video, length, onChange, videoError, lengthError }: VideoFieldProps) {
  const [percent, setPercent] = useState<number | null>(null);
  const [failure, setFailure] = useState('');
  const [measuring, setMeasuring] = useState<'no' | 'yes' | 'failed'>('no');
  const picker = useRef<HTMLInputElement>(null);
  const change = useRef(onChange);
  change.current = onChange;
  const measured = useRef(length ? video : '');

  useEffect(() => {
    if (!video || measured.current === video) return;
    const link = parseVideoLink(video);
    if (!link) return;
    let current = true;
    const timer = window.setTimeout(() => {
      measured.current = video;
      setMeasuring('yes');
      readVideoLength(link.type === 'youtube' ? { kind: 'youtube', videoId: link.videoId } : { kind: 'vimeo', videoId: link.videoId, hash: link.hash })
        .then((seconds) => {
          if (!current) return;
          if (seconds > 0) change.current({ length: showLength(seconds) });
          setMeasuring(seconds > 0 ? 'no' : 'failed');
        })
        .catch(() => current && setMeasuring('failed'));
    }, 600);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [video]);

  const upload = async (file: File) => {
    setFailure('');
    setPercent(0);
    const local = URL.createObjectURL(file);
    try {
      const seconds = await readVideoLength({ kind: 'file', url: local }).catch(() => 0);
      const { uploadId, chunkSize } = await api.post<{ uploadId: string; chunkSize: number }>('/admin/uploads', { size: file.size });
      for (let offset = 0; offset < file.size; offset += chunkSize) {
        await api.put(`/admin/uploads/${uploadId}?offset=${offset}`, file.slice(offset, offset + chunkSize));
        setPercent(Math.round((Math.min(file.size, offset + chunkSize) / file.size) * 100));
      }
      const { fileId } = await api.post<{ fileId: string }>(`/admin/uploads/${uploadId}/finish`, { size: file.size });
      measured.current = fileId;
      setMeasuring(seconds > 0 ? 'no' : 'failed');
      change.current(seconds > 0 ? { video: fileId, length: showLength(seconds) } : { video: fileId });
    } catch (reason) {
      setFailure(errorText(reason));
    } finally {
      URL.revokeObjectURL(local);
      setPercent(null);
      if (picker.current) picker.current.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_130px] gap-3 items-start">
      <TextField
        label="Video"
        placeholder="https://youtu.be/…"
        value={video}
        onChange={(value) => onChange({ video: value.trim() })}
        error={failure || videoError}
        hint={video.startsWith('vid_') ? 'Uploaded file' : 'Unlisted YouTube link, Vimeo link or a file'}
      />
      <div className="sm:pt-[26px]">
        <input ref={picker} type="file" accept="video/mp4,video/webm" aria-label="Choose a video file" className="hidden" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
        <Button variant="outline" size="md" disabled={percent !== null} onClick={() => picker.current?.click()}>
          <Upload className="w-4 h-4" aria-hidden="true" />
          {percent === null ? 'Upload' : `${percent}%`}
        </Button>
      </div>
      <TextField
        label="Length"
        placeholder="12:30"
        value={length}
        onChange={(value) => onChange({ length: value })}
        error={lengthError}
        hint={measuring === 'yes' ? 'Measuring…' : measuring === 'failed' ? 'Type it: min:sec' : 'min:sec'}
      />
    </div>
  );
}
