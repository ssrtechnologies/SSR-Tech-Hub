import { useState, type FormEvent } from 'react';
import { BadgeCheck, Download, Share2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card, EmptyState, LoadError, Notice, PageLoader, TextField } from '../components/platform/ui';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { api } from '../lib/api';
import { shortDate } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { CertificateView } from '../types/platform';

/** Opened by the student, and by anyone who scans the QR code on a certificate. */
export function CertificatePage() {
  usePageMeta({ title: 'Certificate | SSR Tech Hub', description: 'Check a certificate from SSR Technologies.' });
  const { id } = useParams();
  return (
    <div className="bg-[#F4F8FA] min-h-[70vh]">
      <div className="max-w-[760px] mx-auto px-5 sm:px-8 py-10 sm:py-14">{id ? <Certificate key={id} id={id} /> : <Search />}</div>
    </div>
  );
}

function Search() {
  const navigate = useNavigate();
  const [number, setNumber] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (number.trim()) navigate(`/verify/${encodeURIComponent(number.trim().toUpperCase())}`);
  };
  return (
    <Card className="p-6 sm:p-9">
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F273B]">
        Check a <span className="text-[#04798C]">certificate</span>
      </h1>
      <p className="mt-2 text-[15px] text-[#526270]">Type the number printed on the certificate, or scan its QR code.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <TextField label="Certificate number" placeholder="SSR-2027-XXXXXXXX" autoCapitalize="characters" autoComplete="off" value={number} onChange={setNumber} />
        <Button type="submit">Check certificate</Button>
      </form>
    </Card>
  );
}

function Certificate({ id }: { id: string }) {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const { data, error, loading, reload } = useLoad(
    () => api.get<{ certificate: CertificateView; mine: boolean }>(`/certificates/${encodeURIComponent(id)}`),
    [id, user?.id]
  );
  if (loading) return <PageLoader label="Checking the certificate" />;
  if (error?.status === 404) {
    return (
      <EmptyState title="Certificate not found" action={<Button to="/verify">Try another number</Button>}>
        {error.message}
      </EmptyState>
    );
  }
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { certificate, mine } = data;

  const share = async () => {
    const url = `${window.location.origin}/verify/${certificate.certificateNo}`;
    try {
      if (navigator.share) await navigator.share({ title: `Certificate: ${certificate.courseTitle}`, url });
      else {
        await navigator.clipboard.writeText(url);
        setMessage('Link copied. Paste it in LinkedIn or your resume.');
      }
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === 'AbortError')) setMessage(`Copy this link: ${url}`);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className={`px-6 sm:px-9 py-5 ${certificate.revoked ? 'bg-[#FBDCDC] text-[#8F2424]' : 'bg-navy-circuit text-white'}`}>
        <p className="flex items-center gap-2.5 font-semibold">
          <BadgeCheck className={`w-6 h-6 shrink-0 ${certificate.revoked ? '' : 'text-[#6BD38B]'}`} aria-hidden="true" />
          {certificate.revoked ? 'This certificate was withdrawn by SSR Technologies' : 'Genuine certificate from SSR Technologies'}
        </p>
      </div>
      <div className="p-6 sm:p-9">
        {mine && !certificate.revoked && <p className="mb-1 text-[15px] font-semibold text-[#13753F]">Congratulations! You finished it.</p>}
        <h1 className="font-display text-2xl sm:text-[34px] font-extrabold leading-tight text-[#0F273B]">{certificate.studentName}</h1>
        <p className="mt-2 text-lg text-[#04798C] font-semibold">{certificate.courseTitle}</p>
        <dl className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 text-[15px]">
          {[
            ['Certificate number', certificate.certificateNo],
            ['Date', shortDate(certificate.issuedAt)],
            ['Study mode', certificate.mode === 'online' ? 'Online' : 'Classroom'],
            ['Final exam', `${certificate.percent}%`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-[#526270]">{label}</dt>
              <dd className="font-semibold text-[#0F273B]">{value}</dd>
            </div>
          ))}
        </dl>
        {mine && !certificate.revoked && (
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href={`/api/certificates/${certificate.certificateNo}/pdf`} target="_blank" rel="noopener">
              <Download className="w-4 h-4" aria-hidden="true" /> Download PDF
            </Button>
            <Button variant="outline" onClick={() => void share()}>
              <Share2 className="w-4 h-4" aria-hidden="true" /> Share
            </Button>
          </div>
        )}
        {message && <Notice className="mt-5">{message}</Notice>}
      </div>
    </Card>
  );
}
