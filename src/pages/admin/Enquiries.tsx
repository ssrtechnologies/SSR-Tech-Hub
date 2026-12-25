import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Card, EmptyState, LoadError, Notice, PageLoader, inputClass } from '../../components/platform/ui';
import { api } from '../../lib/api';
import { downloadCsv } from '../../lib/csv';
import { dateTime } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { EnquiryStatus, StoredEnquiry } from '../../types/platform';
import { PageTitle } from './AdminLayout';

type Enquiry = Omit<StoredEnquiry, 'ipHash'>;
const statusLabel: Record<EnquiryStatus, string> = { new: 'New', contacted: 'Contacted', closed: 'Closed' };

/** WhatsApp needs the country code. A 10-digit number is taken as Indian. */
function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

export function Enquiries() {
  const { data, setData, error, loading, reload } = useLoad(() => api.get<{ enquiries: Enquiry[] }>('/admin/enquiries'), []);
  const [filter, setFilter] = useState<'all' | EnquiryStatus>('all');
  const action = useAction();
  const shown = useMemo(
    () => (data?.enquiries ?? []).filter((item) => filter === 'all' || item.status === filter),
    [data, filter]
  );
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;

  const setStatus = (enquiry: Enquiry, status: EnquiryStatus) =>
    action.run(async () => {
      await api.patch(`/admin/enquiries/${enquiry.id}`, { status });
      setData({ enquiries: data.enquiries.map((item) => (item.id === enquiry.id ? { ...item, status } : item)) });
    });

  const exportAll = () =>
    downloadCsv(
      'ssr-enquiries.csv',
      ['Reference', 'Date', 'Name', 'Phone', 'Email', 'Type', 'Course', 'Message', 'Status'],
      shown.map((item) => [
        item.referenceId, dateTime(item.submittedAt), item.fullName, item.phone, item.email,
        item.enquiryType, item.programTitle, item.message, statusLabel[item.status],
      ])
    );

  return (
    <>
      <PageTitle
        title="Enquiries"
        action={
          <div className="flex items-center gap-3">
            <div className="w-40">
              <select
                aria-label="Show enquiries"
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
                className={inputClass}
              >
                <option value="all">All enquiries</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <Button variant="outline" size="sm" onClick={exportAll} disabled={shown.length === 0}>
              <Download className="w-4 h-4" aria-hidden="true" /> Download
            </Button>
          </div>
        }
      />
      {action.error && <Notice tone="error" className="mb-4">{action.error}</Notice>}
      {shown.length === 0 ? (
        <EmptyState title="No enquiries here">Enquiries sent from the website will appear in this list.</EmptyState>
      ) : (
        <div className="space-y-3">
          {shown.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-[#0F273B]">{item.fullName}</h2>
                  <p className="text-xs text-[#526270] mt-0.5">
                    {dateTime(item.submittedAt)} · {item.referenceId}
                  </p>
                </div>
                <div className="w-36 shrink-0">
                  <select
                    aria-label={`Status for ${item.fullName}`}
                    value={item.status}
                    onChange={(e) => void setStatus(item, e.target.value as EnquiryStatus)}
                    className={inputClass}
                  >
                    {Object.entries(statusLabel).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="mt-3 text-sm text-[#202020]">
                {item.enquiryType}
                {item.programTitle && ` · ${item.programTitle}`}
              </p>
              {item.message && <p className="mt-1.5 text-sm text-[#526270] whitespace-pre-wrap break-words">{item.message}</p>}
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold text-[#04798C]">
                <a href={`tel:${item.phone.replace(/[^\d+]/g, '')}`} className="hover:underline">{item.phone}</a>
                <a href={`https://wa.me/${whatsappNumber(item.phone)}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  WhatsApp
                </a>
                <a href={`mailto:${item.email}`} className="hover:underline break-all">{item.email}</a>
              </p>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
