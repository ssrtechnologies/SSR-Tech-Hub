import { categories } from '../../src/data/categories.ts';
import { programs } from '../../src/data/programs.ts';
import type { Program, ProgramCategory } from '../../src/types/index.ts';
import type { CategoryOverride, ProgramOverride } from '../../src/types/platform.ts';
import { mergeCategories, mergePrograms } from '../../src/utils/catalog.ts';
import type { AppContext } from '../context.ts';

export async function getAllCategories(ctx: AppContext): Promise<ProgramCategory[]> {
  return mergeCategories(categories, await ctx.db.list<CategoryOverride>('categoryOverrides'));
}

export async function getCatalog(ctx: AppContext): Promise<Program[]> {
  const [overrides, allCategories] = await Promise.all([
    ctx.db.list<ProgramOverride>('programOverrides'),
    getAllCategories(ctx),
  ]);
  return mergePrograms(programs, overrides, allCategories);
}
