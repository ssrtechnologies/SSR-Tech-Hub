export interface ProgramModule {
  moduleNumber: number;
  title: string;
  description: string;
  topics: string[];
  estimatedHours?: string;
}

export interface ProgramProject {
  title: string;
  description: string;
  technologies: string[];
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: 'Programs' | 'Admissions' | 'Learning' | 'Support' | 'Contact';
  programId?: string;
  displayOrder: number;
  published: boolean;
}

export interface Program {
  id: string;
  slug: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  shortDescription: string;
  fullDescription: string;
  technologies: string[];
  technologyGroups?: { group: string; items: string[] }[];
  duration?: string;
  fee?: string;
  level?: 'Beginner' | 'Intermediate' | 'Beginner to Intermediate';
  learningMode?: 'Instructor-Led' | 'Guided Hybrid' | 'Practical Workshop';
  eligibility?: string[];
  outcomes: string[];
  curriculum: ProgramModule[];
  practicalLearning: string[];
  projects?: ProgramProject[];
  careerRelevance: string[];
  accentTheme: 'teal' | 'emerald' | 'navy' | 'cyan' | 'slate' | 'mint';
  image?: string;
  featured: boolean;
  published: boolean;
  displayOrder: number;
  contentStatus: 'configurable';
}

export interface ProgramCategory {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  longDescription: string;
  accentTheme: 'teal' | 'emerald' | 'navy' | 'cyan' | 'slate' | 'mint';
  image?: string;
  highlights: string[];
  iconName: 'Code2' | 'Database' | 'Cloud' | 'Terminal' | 'Layers' | 'Palette';
  published: boolean;
  displayOrder: number;
}
