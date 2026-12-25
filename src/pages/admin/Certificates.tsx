import { useMemo, useState, type FormEvent } from 'react';
import { Download, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { ImageField } from '../../components/platform/ImageField';
import { Badge, BusyButton, Card, CheckField, EmptyState, inputClass, LoadError, Notice, PageLoader, tableClass, TableCard, TextField } from '../../components/platform/ui';
import { api } from '../../lib/api';
import { downloadCsv } from '../../lib/csv';
import { shortDate } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { CertificateSettings, CertificateView } from '../../types/platform';
import { PageTitle } from './AdminLayout';

export function Certificates() {
  const { data, setData, error, loading, reload } = useLoad(
    () => api.get<{ settings: CertificateSettings; certificates: CertificateView[] }>('/admin/certificates'),
    []
  );
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  return (
    <>
      <PageTitle
        title="Certificates"
        action={
          <Button size="sm" variant="outline" href="/api/admin/certificates/sample.pdf" target="_blank" rel="noopener">
            <Eye className="w-4 h-4" aria-hidden="true" /> See a sample
          </Button>
        }
      />
      <Settings settings={data.settings} onSaved={(settings) => setData({ ...data, settings })} />
      <Issued certificates={data.certificates} onChange={reload} />
    </>
  );
}

function Settings({ settings, onSaved }: { settings: CertificateSettings; onSaved: (settings: CertificateSettings) => void }) {
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const errors = action.fieldErrors;
  const change = (part: Partial<CertificateSettings>) => {
    setSaved(false);
    setForm((prev) => ({ ...prev, ...part }));
  };
  const approval = (part: Partial<CertificateSettings['approval']>) => change({ approval: { ...form.approval, ...part } });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(await action.run(async () => onSaved((await api.put<{ settings: CertificateSettings }>('/admin/certificates/settings', form)).settings)));
  };

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="space-y-5">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Printed on every certificate</h2>
            <TextField label="Institute name" value={form.issuerName} onChange={(issuerName) => change({ issuerName })} error={errors.issuerName} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <TextField label="Signed by" value={form.signatoryName} onChange={(signatoryName) => change({ signatoryName })} />
              <TextField label="Their post" placeholder="Director" value={form.signatoryTitle} onChange={(signatoryTitle) => change({ signatoryTitle })} />
            </div>
            <ImageField label="Signature" hint="A photo of the signature on white paper, or a clear PNG" value={form.signatureImage} onChange={(signatureImage) => change({ signatureImage })} uploadTo="/admin/images?secret=1" shape="logo" />
            <CheckField label="Print the final exam score" checked={form.showScore} onChange={(showScore) => change({ showScore })} />
          </section>
          <section className="space-y-5">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Approval line and logo</h2>
            <Notice tone="warning">
              Use this only with a letter that approves these courses and allows the logo on certificates. AICTE has publicly
              warned companies that use its logo without that.
            </Notice>
            <TextField label="Approving body" placeholder="As written in the approval letter" value={form.approval.name} onChange={(name) => approval({ name })} />
            <TextField label="Approval reference number" value={form.approval.reference} onChange={(reference) => approval({ reference })} />
            <ImageField label="Official logo" hint="The file given to you by the approving body" value={form.approval.logoImage} onChange={(logoImage) => approval({ logoImage })} uploadTo="/admin/images" shape="logo" />
            <CheckField
              label="We have this permission in writing"
              hint="Until this is on, certificates print without the approval line and logo"
              checked={form.approval.confirmed}
              onChange={(confirmed) => approval({ confirmed })}
            />
          </section>
        </div>
        {action.error && <Notice tone="error" className="mt-6">{action.error}</Notice>}
        {saved && <Notice tone="success" className="mt-6">Saved. New downloads use this design.</Notice>}
        <BusyButton busy={action.busy} type="submit" className="mt-6">Save certificate design</BusyButton>
      </form>
    </Card>
  );
}

function Issued({ certificates, onChange }: { certificates: CertificateView[]; onChange: () => Promise<void> }) {
  const [query, setQuery] = useState('');
  const action = useAction();
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return certificates.filter((item) => `${item.certificateNo} ${item.studentName} ${item.courseTitle}`.toLowerCase().includes(words));
  }, [certificates, query]);
  const { cell, head, headCell, row, table } = tableClass;
  const act = (item: CertificateView) => {
    if (!item.revoked && !window.confirm(`Withdraw the certificate of ${item.studentName}? Anyone who checks it will see that it was withdrawn.`)) return;
    void action.run(async () => {
      await api.post(`/admin/certificates/${item.certificateNo}/${item.revoked ? 'restore' : 'revoke'}`);
      await onChange();
    });
  };
  return (
    <section className="mt-9">
      <h2 className="mb-3 font-display text-lg font-extrabold text-[#0F273B]">Given certificates</h2>
      {certificates.length === 0 ? (
        <EmptyState title="No certificates yet">They are made by themselves when a student finishes a course.</EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <input type="search" aria-label="Search certificates" placeholder="Search by name, course or number" value={query} onChange={(e) => setQuery(e.target.value)} className={`${inputClass} max-w-md flex-1 basis-60`} />
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadCsv(
                  'ssr-certificates.csv',
                  ['Number', 'Student', 'Course', 'Mode', 'Date', 'Final exam %', 'Status'],
                  shown.map((item) => [item.certificateNo, item.studentName, item.courseTitle, item.mode, shortDate(item.issuedAt), item.percent, item.revoked ? 'Withdrawn' : 'Valid'])
                )
              }
            >
              <Download className="w-4 h-4" aria-hidden="true" /> Download
            </Button>
          </div>
          {action.error && <Notice tone="error" className="mb-4">{action.error}</Notice>}
          <TableCard label="Given certificates">
            <table className={table}>
              <thead className={head}>
                <tr>{['Student', 'Course', 'Date', 'Number', ''].map((label, index) => <th key={index} className={headCell}>{label}</th>)}</tr>
              </thead>
              <tbody>
                {shown.map((item) => (
                  <tr key={item.certificateNo} className={row}>
                    <td className={`${cell} font-semibold text-[#0F273B]`}>{item.studentName}</td>
                    <td className={cell}>{item.courseTitle}</td>
                    <td className={`${cell} whitespace-nowrap`}>{shortDate(item.issuedAt)}</td>
                    <td className={`${cell} whitespace-nowrap`}>
                      <Link to={`/verify/${item.certificateNo}`} target="_blank" className="font-mono text-[13px] text-[#04798C] hover:underline">{item.certificateNo}</Link>
                      {item.revoked && <span className="ml-2"><Badge tone="red">Withdrawn</Badge></span>}
                    </td>
                    <td className={`${cell} text-right`}>
                      <button type="button" disabled={action.busy} onClick={() => act(item)} className={`font-semibold hover:underline cursor-pointer ${item.revoked ? 'text-[#04798C]' : 'text-[#B42318]'}`}>
                        {item.revoked ? 'Restore' : 'Withdraw'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        </>
      )}
    </section>
  );
}
