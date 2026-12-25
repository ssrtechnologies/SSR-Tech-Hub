import { useRef } from 'react';
import { ImagePlus } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { useAction } from '../../lib/hooks';
import { shrinkImage } from '../../lib/images';
import { BusyButton } from './ui';

interface ImageFieldProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  uploadTo: string;
  shape?: 'wide' | 'round' | 'logo';
}

const frames = {
  wide: 'w-40 aspect-[16/10] object-cover',
  round: 'w-24 h-24 rounded-full object-cover object-top',
  logo: 'w-40 h-20 object-contain p-2',
};

export function ImageField({ label, hint, value, onChange, uploadTo, shape = 'wide' }: ImageFieldProps) {
  const picker = useRef<HTMLInputElement>(null);
  const action = useAction();

  const upload = (file: File) =>
    action.run(async () => {
      const small = await shrinkImage(file, shape === 'wide' ? 1200 : 800, shape === 'logo').catch((reason: Error) => {
        throw new ApiError(400, reason.message);
      });
      onChange((await api.post<{ image: string }>(uploadTo, small)).image);
      if (picker.current) picker.current.value = '';
    });

  return (
    <div role="group" aria-label={label}>
      <p className="text-sm font-semibold text-[#0F273B] mb-1.5">{label}</p>
      <div className="flex flex-wrap items-center gap-4">
        {value ? (
          <img src={value} alt="" className={`rounded-2xl border border-[#D3E0E8] bg-white ${frames[shape]}`} />
        ) : (
          <div className={`rounded-2xl border border-dashed border-[#B9CBD6] bg-[#F9FCFD] text-[#7C909E] flex items-center justify-center ${frames[shape]}`}>
            <ImagePlus className="w-6 h-6" aria-hidden="true" />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={picker}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label={`${label}: choose a picture`}
            className="hidden"
            onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])}
          />
          <BusyButton busy={action.busy} variant="outline" size="sm" onClick={() => picker.current?.click()}>
            {value ? 'Change picture' : 'Upload picture'}
          </BusyButton>
          {value && (
            <button type="button" onClick={() => onChange('')} className="text-sm font-semibold text-[#B42318] hover:underline cursor-pointer min-h-[36px]">
              Remove
            </button>
          )}
        </div>
      </div>
      {(action.error || hint) && (
        <p className={`mt-1.5 text-xs ${action.error ? 'font-semibold text-[#B42318]' : 'text-[#526270]'}`}>{action.error || hint}</p>
      )}
    </div>
  );
}
