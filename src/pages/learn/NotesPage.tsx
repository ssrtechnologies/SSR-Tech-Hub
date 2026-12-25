import { ExternalLink, Printer } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Button } from '../../components/common/Button';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { LoadError, PageLoader } from '../../components/platform/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { api } from '../../lib/api';
import { useLoad } from '../../lib/hooks';
import type { Notes } from '../../types/platform';

export function NotesPage() {
  usePageMeta({ title: 'Notes | SSR Tech Hub', description: 'Module notes.' });
  return (
    <RequireAuth>
      <NotesView />
    </RequireAuth>
  );
}

function NotesView() {
  const { slug = '', moduleId = '' } = useParams();
  const { data, error, loading, reload } = useLoad(
    () => api.get<{ title: string; notes: Notes }>(`/learn/${slug}/modules/${moduleId}/notes`),
    [slug, moduleId]
  );
  if (loading) return <PageLoader label="Opening your notes" />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { title, notes } = data;
  return (
    <article className="max-w-[780px] mx-auto px-5 sm:px-8 py-8 sm:py-12">
      <div className="print:hidden">
        <Breadcrumb items={[{ label: 'My course', to: `/learn/${slug}` }, { label: 'Notes' }]} />
      </div>
      <h1 className="mt-5 font-display text-2xl sm:text-[32px] font-extrabold leading-tight text-[#0F273B]">{title}</h1>
      {notes.definitions.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-extrabold text-[#0F273B]">Standard definitions</h2>
          <dl className="mt-4 space-y-4">
            {notes.definitions.map((item) => (
              <div key={item.term} className="rounded-2xl bg-[#F4F8FA] px-5 py-4 break-inside-avoid">
                <dt className="font-display text-[17px] font-bold text-[#04798C]">{item.term}</dt>
                <dd className="mt-1 text-base text-[#202020] leading-[1.7] whitespace-pre-wrap">{item.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {notes.body && (
        <section className="mt-9">
          <h2 className="font-display text-xl font-extrabold text-[#0F273B]">Explanation</h2>
          <p className="mt-3 text-[17px] text-[#202020] leading-[1.75] whitespace-pre-wrap break-words">{notes.body}</p>
        </section>
      )}
      {notes.links.length > 0 && (
        <section className="mt-9 print:hidden">
          <h2 className="font-display text-xl font-extrabold text-[#0F273B]">Material</h2>
          <ul className="mt-3 space-y-2">
            {notes.links.map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 min-h-[44px] font-semibold text-[#04798C] hover:underline">
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" /> {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-10 flex flex-wrap gap-3 print:hidden">
        <Button to={`/learn/${slug}`}>Back to the course</Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="w-4 h-4" aria-hidden="true" /> Print
        </Button>
      </div>
    </article>
  );
}
