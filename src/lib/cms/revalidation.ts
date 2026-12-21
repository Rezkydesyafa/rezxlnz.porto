import { revalidatePath, updateTag } from 'next/cache';

export interface RevalidationResult {
  ok: boolean;
  paths: string[];
  error?: string;
}

/**
 * Shared cache revalidation helpers for CMS content mutations.
 * Never throws: returns a structured result so committed DB writes can
 * record a retryable failure instead of falsely reporting rollback.
 */
export function revalidateProjectPaths(slugs: Array<string | null | undefined>, entityId?: string | null): RevalidationResult {
  const uniqueSlugs = [...new Set(slugs.map((s) => s?.trim()).filter((s): s is string => Boolean(s)))];
  const paths = [
    '/',
    '/projects',
    ...uniqueSlugs.map((slug) => `/projects/${slug}`),
    '/admin/projects',
    ...(entityId ? [`/admin/projects/${entityId}`] : []),
    '/admin/changes',
  ];

  try {
    for (const p of paths) {
      revalidatePath(p);
    }
    updateTag('projects');
    return { ok: true, paths };
  } catch (err) {
    return {
      ok: false,
      paths,
      error: err instanceof Error ? err.message : 'Project revalidation failed',
    };
  }
}

export function revalidateWritingPaths(slugs: Array<string | null | undefined>, entityId?: string | null): RevalidationResult {
  const uniqueSlugs = [...new Set(slugs.map((s) => s?.trim()).filter((s): s is string => Boolean(s)))];
  const paths = [
    '/',
    '/writings',
    ...uniqueSlugs.map((slug) => `/writings/${slug}`),
    '/admin/writings',
    ...(entityId ? [`/admin/writings/${entityId}`] : []),
    '/admin/changes',
  ];

  try {
    for (const p of paths) {
      revalidatePath(p);
    }
    updateTag('writings');
    return { ok: true, paths };
  } catch (err) {
    return {
      ok: false,
      paths,
      error: err instanceof Error ? err.message : 'Writing revalidation failed',
    };
  }
}
