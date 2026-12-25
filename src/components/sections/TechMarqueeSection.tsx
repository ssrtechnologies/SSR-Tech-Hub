import {
  Braces,
  Cloud,
  Code2,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Layers,
  Layout,
  Server,
  Terminal,
  Workflow,
} from 'lucide-react';

const technologies = [
  { name: 'React', Icon: Code2 },
  { name: 'TypeScript', Icon: FileCode2 },
  { name: 'Node.js', Icon: Server },
  { name: 'Express', Icon: Workflow },
  { name: 'Python', Icon: Terminal },
  { name: 'Java', Icon: Braces },
  { name: 'Spring Boot', Icon: Layers },
  { name: 'SQL', Icon: Database },
  { name: 'PostgreSQL', Icon: Database },
  { name: 'Pandas & NumPy', Icon: Cpu },
  { name: 'Scikit-Learn', Icon: Cpu },
  { name: 'Docker', Icon: Cloud },
  { name: 'Linux', Icon: Terminal },
  { name: 'CI/CD', Icon: Workflow },
  { name: 'Git & GitHub', Icon: GitBranch },
  { name: 'Tailwind CSS', Icon: Layout },
] as const;

export function TechMarqueeSection() {
  const repeated = [...technologies, ...technologies];

  return (
    <section
      aria-label="Technologies taught"
      className="py-10 sm:py-12 bg-white border-b border-[#E5EEF3] overflow-hidden"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="font-display text-sm font-bold text-[#0F273B]">
          Technologies <span className="text-[#04798C]">taught across our tracks</span>
        </p>
        <p className="text-xs text-[#526270]">Hover to pause</p>
      </div>

      <div className="ssr-marquee-wrap relative w-full overflow-hidden">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 bg-gradient-to-r from-white to-transparent z-10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 bg-gradient-to-l from-white to-transparent z-10"
          aria-hidden="true"
        />

        <div className="ssr-marquee-track flex items-center gap-4 px-2">
          {repeated.map((tech, idx) => {
            const Icon = tech.Icon;
            return (
              <div
                key={`${tech.name}-${idx}`}
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#F4F8FA] border border-[#DDE6EC] text-sm font-semibold text-[#0F273B] whitespace-nowrap shrink-0 hover:border-[#04798C] hover:text-[#04798C] transition-colors"
              >
                <Icon className="w-4 h-4 text-[#04798C] shrink-0" aria-hidden="true" />
                <span>{tech.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
