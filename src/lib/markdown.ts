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

function createMarked() {
  const marked = new Marked({ gfm: true, breaks: false });

  // Add id attributes to headings so the ToC anchors resolve.
  marked.use({
    renderer: {
      html({ text }) {
        return text.trim() ? '' : text;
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
 * Raw HTML is stripped before output; markdown syntax still renders normally.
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
