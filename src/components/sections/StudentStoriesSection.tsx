import { Quote } from 'lucide-react';
import { SectionHeading } from '../common/SectionHeading';

export interface StudentStory {
  id: string;
  studentName: string;
  programTitle: string;
  quote: string;
  outcome?: string;
  photoUrl?: string;
}

interface StudentStoriesSectionProps {
  /** Keep empty and visible={false} until verified student stories are approved by SSR Technologies. */
  stories?: StudentStory[];
  visible?: boolean;
}

export function StudentStoriesSection({ stories = [], visible = false }: StudentStoriesSectionProps) {
  if (!visible || stories.length === 0) {
    return null;
  }

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8FA]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        <SectionHeading
          kicker="Learner feedback"
          title="Stories from [our learners]"
          description="Verified experiences shared by students who trained with SSR Technologies."
          className="mb-10"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stories.map((story) => (
            <article
              key={story.id}
              className="rounded-[24px] bg-white border border-[#E2EBEF] p-6 sm:p-7 shadow-[0_12px_32px_-16px_rgba(15,39,59,0.16)] flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                <Quote className="w-7 h-7 text-[#00ABC4] mb-4" aria-hidden="true" />
                <p className="text-[15px] text-[#202020] leading-relaxed">{story.quote}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#EDF2F5] flex items-center gap-3">
                {story.photoUrl && (
                  <img
                    src={story.photoUrl}
                    alt={story.studentName}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover shrink-0 bg-[#F4F8FA]"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#0F273B] truncate">
                    {story.studentName}
                  </p>
                  <p className="text-xs text-[#04798C] truncate">{story.programTitle}</p>
                  {story.outcome && (
                    <p className="text-xs text-[#526270] truncate mt-0.5">{story.outcome}</p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
