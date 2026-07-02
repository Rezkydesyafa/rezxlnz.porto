import fs from 'fs';
import path from 'path';

export interface MDXMetadata {
  title: string;
  date?: string;
  description?: string;
  tags?: string[];
  [key: string]: unknown;
}

function parseValue(value: string): unknown {
  const trimmed = value.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((item) => parseValue(item))
      .filter((item): item is string => typeof item === 'string' && !!item);
  }
  return trimmed.replace(/^['"]|['"]$/g, '');
}

function parseFrontmatter(raw: string) {
  if (!raw.startsWith('---')) return { data: {}, content: raw };

  const end = raw.indexOf('\n---', 3);
  if (end === -1) return { data: {}, content: raw };

  const data: Record<string, unknown> = {};
  const block = raw.slice(3, end).trim();
  for (const line of block.split(/\r?\n/)) {
    const match = line.match(/^([\w-]+):\s*(.*)$/);
    if (match) data[match[1]] = parseValue(match[2]);
  }

  const contentStart = raw.indexOf('\n', end + 4);
  return {
    data,
    content: contentStart === -1 ? '' : raw.slice(contentStart + 1),
  };
}

export function getMDXFiles(dir: string) {
  try {
    return fs.readdirSync(dir).filter((file) => path.extname(file) === '.mdx');
  } catch {
    return [];
  }
}

export function readMDXFile(filePath: string) {
  const rawContent = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = parseFrontmatter(rawContent);
  return { metadata: data as MDXMetadata, content };
}

export function getMDXData(dir: string) {
  const mdxFiles = getMDXFiles(dir);
  return mdxFiles.map((file) => {
    const { metadata, content } = readMDXFile(path.join(dir, file));
    const slug = path.basename(file, path.extname(file));
    return {
      metadata,
      slug,
      content,
    };
  });
}

// Optimization: Get only metadata to save memory when listing files
export function getMDXMetadataOnly(dir: string) {
  const mdxFiles = getMDXFiles(dir);
  return mdxFiles.map((file) => {
    const rawContent = fs.readFileSync(path.join(dir, file), 'utf-8');
    const { data } = parseFrontmatter(rawContent);
    const slug = path.basename(file, path.extname(file));
    return {
      metadata: data as MDXMetadata,
      slug,
    };
  });
}

export function getProjects() {
  return getMDXData(path.join(process.cwd(), 'content', 'projects'));
}

export function getWritings() {
  return getMDXData(path.join(process.cwd(), 'content', 'writings'));
}

export function getWritingsMetadata() {
  return getMDXMetadataOnly(path.join(process.cwd(), 'content', 'writings'));
}
