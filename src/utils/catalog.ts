import type { Program, ProgramCategory } from '../types/index.ts';
import type { CategoryOverride, ProgramOverride } from '../types/platform.ts';

/** Puts the admin's category edits and new categories on top of the built-in ones. */
export function mergeCategories(base: ProgramCategory[], overrides: CategoryOverride[]): ProgramCategory[] {
  const bySlug = new Map(overrides.map((item) => [item.slug, item]));
  const themes = base.map((item) => item.accentTheme);
  const merged = base.map((category) => {
    const override = bySlug.get(category.slug);
    bySlug.delete(category.slug);
    if (!override) return category;
    const { name, shortName, description, iconName, highlights, published } = override;
    return { ...category, name, shortName, description, iconName, highlights, published, image: override.image || category.image };
  });
  for (const override of bySlug.values()) {
    merged.push({
      id: `cat-${override.slug}`,
      slug: override.slug,
      name: override.name,
      shortName: override.shortName,
      description: override.description,
      longDescription: override.description,
      accentTheme: themes[merged.length % themes.length],
      image: override.image || undefined,
      highlights: override.highlights,
      iconName: override.iconName,
      published: override.published,
      displayOrder: merged.length + 1,
    });
  }
  return merged;
}

/** Puts the admin's course edits on top of the built-in catalogue. Used by the server and browser. */
export function mergePrograms(
  base: Program[],
  overrides: ProgramOverride[],
  categories: ProgramCategory[]
): Program[] {
  const bySlug = new Map(overrides.map((item) => [item.slug, item]));
  const result: Program[] = base.map((program) => {
    const override = bySlug.get(program.slug);
    bySlug.delete(program.slug);
    return override ? applyOverride(program, override, categories) : program;
  });

  let order = base.length;
  for (const override of bySlug.values()) {
    const category = categories.find((item) => item.slug === override.categorySlug);
    if (!category) continue;
    order += 1;
    result.push(
      applyOverride(
        {
          id: `prog-${override.slug}`,
          slug: override.slug,
          title: override.title,
          categorySlug: category.slug,
          categoryName: category.name,
          shortDescription: '',
          fullDescription: '',
          technologies: [],
          outcomes: [],
          curriculum: [],
          practicalLearning: [],
          careerRelevance: [],
          accentTheme: category.accentTheme,
          image: category.image,
          featured: false,
          published: false,
          displayOrder: order,
          contentStatus: 'configurable',
        },
        override,
        categories
      )
    );
  }
  return result;
}

function applyOverride(
  program: Program,
  override: ProgramOverride,
  categories: ProgramCategory[]
): Program {
  const category = categories.find((item) => item.slug === override.categorySlug);
  const sameTechnologies = override.technologies.join('|') === program.technologies.join('|');
  return {
    ...program,
    title: override.title,
    image: override.image || program.image,
    categorySlug: category?.slug ?? program.categorySlug,
    categoryName: category?.name ?? program.categoryName,
    shortDescription: override.shortDescription,
    fullDescription: override.fullDescription,
    level: override.level,
    learningMode: override.learningMode,
    duration: override.duration || undefined,
    fee: override.fee || undefined,
    technologies: override.technologies,
    technologyGroups: sameTechnologies ? program.technologyGroups : undefined,
    eligibility: override.eligibility.length > 0 ? override.eligibility : undefined,
    outcomes: override.outcomes,
    curriculum: override.curriculum.map((module, index) => ({ ...module, moduleNumber: index + 1 })),
    published: override.published,
    featured: override.featured,
  };
}
