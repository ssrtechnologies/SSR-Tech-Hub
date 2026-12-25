import { api } from '../../lib/api';
import { useLoad } from '../../lib/hooks';
import { SectionHeading } from '../common/SectionHeading';

interface Trainer {
  id: string;
  name: string;
  specialization: string;
  qualification: string;
  bio: string;
  photo: string;
}

/** Shows only the faculty that the admin has chosen to show on the website. */
export function TrainersSection() {
  const { data } = useLoad(() => api.get<{ trainers: Trainer[] }>('/trainers'), []);
  const trainers = data?.trainers ?? [];
  if (trainers.length === 0) return null;

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-white">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        <SectionHeading
          kicker="Faculty & mentors"
          title="Learn from [experienced practitioners]"
          description="Meet the faculty who guide our online and classroom students."
          className="mb-10"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trainers.map((trainer) => (
            <article
              key={trainer.id}
              className="rounded-[24px] bg-white border border-[#E2EBEF] overflow-hidden shadow-[0_12px_32px_-16px_rgba(15,39,59,0.16)] transition-transform duration-200 hover:-translate-y-1"
            >
              {trainer.photo && (
                <div className="aspect-[4/3] bg-[#F4F8FA] overflow-hidden">
                  <img
                    src={trainer.photo}
                    alt={trainer.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}
              <div className="p-6">
                <h3 className="font-display text-lg font-extrabold text-[#0F273B]">
                  {trainer.name}
                </h3>
                <p className="text-sm font-semibold text-[#04798C]">{trainer.specialization}</p>
                {trainer.qualification && <p className="mt-0.5 text-sm text-[#526270]">{trainer.qualification}</p>}
                <p className="mt-2.5 text-sm text-[#526270] leading-relaxed">{trainer.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
