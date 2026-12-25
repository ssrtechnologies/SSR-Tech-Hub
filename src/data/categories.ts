import type { ProgramCategory } from '../types/index.ts';
import type { CategoryOverride } from '../types/platform.ts';
import { mergeCategories } from '../utils/catalog.ts';

export const categories: ProgramCategory[] = [
  {
    id: 'cat-fullstack',
    slug: 'full-stack-development',
    name: 'Full-Stack Web Development',
    shortName: 'Full-Stack',
    description: 'End-to-end web application engineering across frontend interfaces, backend APIs, and relational databases.',
    longDescription:
      'Build complete browser-to-database web applications using structured component architecture, REST APIs, authentication workflows, and modern deployment pipelines.',
    accentTheme: 'teal',
    image: '/src/assets/images/track_fullstack_1798029902459.jpg',
    highlights: ['Component UI engineering', 'REST API design', 'Database modeling & deployment'],
    iconName: 'Code2',
    published: true,
    displayOrder: 1,
  },
  {
    id: 'cat-data-ai',
    slug: 'data-and-ai',
    name: 'Data Science & Applied AI',
    shortName: 'Data & AI',
    description: 'Data wrangling, exploratory analytics, SQL querying, and practical machine learning foundations.',
    longDescription:
      'Progress from structured spreadsheets and SQL databases to Python-based data analysis, visualization, and core statistical modeling workflows.',
    accentTheme: 'emerald',
    image: '/src/assets/images/track_data_ai_1798029904100.jpg',
    highlights: ['Python & SQL analytics', 'Data cleaning & visualization', 'Applied modeling fundamentals'],
    iconName: 'Database',
    published: true,
    displayOrder: 2,
  },
  {
    id: 'cat-cloud-devops',
    slug: 'cloud-and-devops',
    name: 'Cloud & DevOps',
    shortName: 'Cloud & DevOps',
    description: 'Linux administration, containerization, CI/CD automation, and cloud infrastructure fundamentals.',
    longDescription:
      'Learn how production applications are packaged, automated, deployed, and monitored reliably across cloud environments using repeatable engineering practices.',
    accentTheme: 'navy',
    image: '/src/assets/images/track_cloud_devops_1798029905523.jpg',
    highlights: ['Linux & shell scripting', 'Docker & container basics', 'CI/CD pipelines & cloud core'],
    iconName: 'Cloud',
    published: true,
    displayOrder: 3,
  },
  {
    id: 'cat-programming',
    slug: 'programming-foundations',
    name: 'Programming Foundations',
    shortName: 'Programming',
    description: 'Core programming logic, object-oriented design, and problem solving with Python and Java.',
    longDescription:
      'Ideal starting tracks for students and beginners seeking structured clarity on syntax, data structures, debugging discipline, and clean coding habits.',
    accentTheme: 'cyan',
    image: '/src/assets/images/track_python_coding_1798045586427.jpg',
    highlights: ['Algorithmic thinking', 'Object-oriented principles', 'Guided coding exercises'],
    iconName: 'Terminal',
    published: true,
    displayOrder: 4,
  },
  {
    id: 'cat-enterprise',
    slug: 'enterprise-systems',
    name: 'Backend & Enterprise Systems',
    shortName: 'Backend',
    description: 'Server-side architecture, Java Spring Boot services, SQL performance, and API testing.',
    longDescription:
      'Focus on maintainable backend engineering practices tailored for business systems: layered services, validation, transactional integrity, and automated API testing.',
    accentTheme: 'slate',
    image: '/src/assets/images/track_java_backend_1798029904676.jpg',
    highlights: ['Layered service architecture', 'Relational transactions', 'API validation & testing'],
    iconName: 'Layers',
    published: true,
    displayOrder: 5,
  },
  {
    id: 'cat-uiux-frontend',
    slug: 'ui-ux-and-frontend',
    name: 'UI/UX & Frontend Engineering',
    shortName: 'UI/UX & Frontend',
    description: 'Responsive interface systems, accessible markup, React state patterns, and usability thinking.',
    longDescription:
      'Combine clear visual hierarchy and usability principles with production frontend engineering to craft responsive interfaces across mobile, tablet, and desktop screens.',
    accentTheme: 'mint',
    image: '/src/assets/images/track_uiux_frontend_1798029905469.jpg',
    highlights: ['Responsive CSS layouts', 'Accessibility fundamentals', 'Interactive React workflows'],
    iconName: 'Palette',
    published: true,
    displayOrder: 6,
  },
];

let current: ProgramCategory[] = categories;

/** Loads the categories edited in the admin area on top of the built-in list above. */
export function applyCategoryOverrides(overrides: CategoryOverride[]): void {
  current = mergeCategories(categories, overrides);
}

export function getCategories(): ProgramCategory[] {
  return current.filter((cat) => cat.published);
}

export function getCategoryBySlug(slug: string): ProgramCategory | undefined {
  return getCategories().find((cat) => cat.slug === slug);
}
