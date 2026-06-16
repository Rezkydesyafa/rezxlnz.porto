import type {
  Project,
  ProjectTranslation,
  Writing,
  WritingTranslation,
} from './types';

function textOr(value: string | null | undefined, fallback: string): string;
function textOr(
  value: string | null | undefined,
  fallback: string | null,
): string | null;
function textOr(value: string | null | undefined, fallback: string | null) {
  return value && value.trim() ? value : fallback;
}

function tagsOr(value: string[] | null | undefined, fallback: string[]) {
  return value && value.length > 0 ? value : fallback;
}

export function applyProjectTranslation(
  project: Project,
  translation?: ProjectTranslation | null,
): Project {
  if (!translation) return project;

  return {
    ...project,
    title: textOr(translation.title, project.title),
    description: textOr(translation.description, project.description),
    body_markdown: textOr(translation.body_markdown, project.body_markdown),
    category: textOr(translation.category, project.category),
    role: textOr(translation.role, project.role),
    tags: tagsOr(translation.tags, project.tags),
  };
}

export function applyWritingTranslation(
  writing: Writing,
  translation?: WritingTranslation | null,
): Writing {
  if (!translation) return writing;

  return {
    ...writing,
    title: textOr(translation.title, writing.title),
    description: textOr(translation.description, writing.description),
    body_markdown: textOr(translation.body_markdown, writing.body_markdown),
    tags: tagsOr(translation.tags, writing.tags),
  };
}
