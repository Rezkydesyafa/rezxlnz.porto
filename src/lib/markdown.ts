import { Marked } from 'marked';

/**
 * Convert a heading's text content into a URL-safe anchor slug.
 * Matches the logic used by the writings table-of-contents.
 */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}

function isSafeRenderedHref(href: string | null | undefined): boolean {
  if (!href) return false;
  const trimmed = href.trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function createMarked() {
  const marked = new Marked({ gfm: true, breaks: false });

  // Add id attributes to headings so the ToC anchors resolve,
  // strip raw HTML blocks, and neutralize unsafe link/image protocols.
  marked.use({
    renderer: {
      html({ text }) {
        return text.trim() ? '' : text;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        if (!isSafeRenderedHref(href)) {
          return text;
        }
        const safeHref = escapeAttr(href.trim());
        const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
        return `<a href="${safeHref}"${titleAttr}>${text}</a>`;
      },
      image({ href, title, text }) {
        if (!isSafeRenderedHref(href)) {
          return '';
        }
        const safeSrc = escapeAttr(href.trim());
        const safeAlt = escapeAttr(text ?? '');
        const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
        return `<img src="${safeSrc}" alt="${safeAlt}"${titleAttr} />`;
      },
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const raw = tokens
          .map((t) => ('text' in t ? (t.text as string) : ''))
          .join('');
        const id = slugifyHeading(raw);
        return `<h${depth} id="${id}" class="scroll-mt-24">${text}</h${depth}>`;
      },
    },
  });

  return marked;
}

/**
 * Render markdown to an HTML string.
 * Raw HTML is stripped and unsafe link/image protocols are neutralized.
 */
export function renderMarkdown(markdown: string): string {
  if (!markdown) return '';
  return createMarked().parse(markdown, { async: false }) as string;
}

export interface Heading {
  level: number;
  text: string;
  slug: string;
}

/**
 * Extract h1-h3 headings from a markdown string for a table of contents.
 */
export function extractHeadings(markdown: string): Heading[] {
  if (!markdown) return [];
  const headings: Heading[] = [];
  let inCodeBlock = false;

  for (const line of markdown.split('\n')) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(#{1,3})\s+(.*)/);
    if (match) {
      const text = match[2].trim();
      headings.push({
        level: match[1].length,
        text,
        slug: slugifyHeading(text),
      });
    }
  }
  return headings;
}
