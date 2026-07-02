/**
 * Seed Supabase from the existing local content.
 *
 *   node scripts/seed.mjs            # seed everything
 *   node scripts/seed.mjs projects   # seed only projects
 *   node scripts/seed.mjs writings achievements
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.
 * Idempotent: upserts by slug (projects/writings) and skips duplicates.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

// --- load .env manually (no dotenv dependency) ---
function loadEnv() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
  for (const line of lines) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env',
  );
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function parseValue(value) {
  const trimmed = value.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((item) => parseValue(item))
      .filter((item) => typeof item === 'string' && item);
  }
  return trimmed.replace(/^['"]|['"]$/g, '');
}

function parseFrontmatter(raw) {
  if (!raw.startsWith('---')) return { data: {}, content: raw };

  const end = raw.indexOf('\n---', 3);
  if (end === -1) return { data: {}, content: raw };

  const data = {};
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

function readMdxDir(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.mdx'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
      const { data, content } = parseFrontmatter(raw);
      return { slug: path.basename(file, '.mdx'), metadata: data, content };
    });
}

function toDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

async function seedProjects() {
  const entries = readMdxDir(path.join(root, 'content', 'projects'));
  console.log(`\n→ Projects: found ${entries.length} MDX files`);
  let i = 0;
  for (const e of entries) {
    const m = e.metadata;
    const row = {
      slug: e.slug,
      title: m.title ?? e.slug,
      description: m.description ?? null,
      body_markdown: e.content ?? null,
      date: toDate(m.date),
      category: m.category ?? null,
      role: m.role ?? null,
      tags: m.tags ?? [],
      image_url: m.image ?? null,
      github_url: m.githubUrl ?? null,
      live_url: m.liveUrl ?? null,
      featured: m.featured ?? i < 5,
      sort_order: i,
      published: true,
    };
    const { error } = await supabase
      .from('projects')
      .upsert(row, { onConflict: 'slug' });
    if (error) console.error(`  ✗ ${e.slug}: ${error.message}`);
    else console.log(`  ✓ ${e.slug}`);
    i++;
  }
}

async function seedWritings() {
  const entries = readMdxDir(path.join(root, 'content', 'writings'));
  console.log(`\n→ Writings: found ${entries.length} MDX files`);
  let i = 0;
  for (const e of entries) {
    const m = e.metadata;
    const row = {
      slug: e.slug,
      title: m.title ?? e.slug,
      description: m.description ?? null,
      body_markdown: e.content ?? null,
      date: toDate(m.date),
      tags: m.tags ?? [],
      featured: m.featured ?? i < 2,
      published: true,
    };
    const { error } = await supabase
      .from('writings')
      .upsert(row, { onConflict: 'slug' });
    if (error) console.error(`  ✗ ${e.slug}: ${error.message}`);
    else console.log(`  ✓ ${e.slug}`);
    i++;
  }
}

async function seedAchievements() {
  // Migrate any rows from the legacy `certificates` table.
  console.log('\n→ Achievements: migrating from legacy certificates table');
  const { data, error } = await supabase.from('certificates').select('*');
  if (error) {
    console.log(`  (skipped: ${error.message})`);
    return;
  }
  if (!data || data.length === 0) {
    console.log('  (no legacy certificates found)');
    return;
  }
  let i = 0;
  for (const c of data) {
    const row = {
      title: c.title,
      issuer: c.issuer ?? null,
      image_url: c.image_url ?? null,
      issued_at: toDate(c.issued_at),
      description: c.description ?? null,
      skills: c.skills ?? [],
      type: 'Certificate',
      category: 'General',
      sort_order: i,
      published: true,
    };
    const { error: insErr } = await supabase.from('achievements').insert(row);
    if (insErr) console.error(`  ✗ ${c.title}: ${insErr.message}`);
    else console.log(`  ✓ ${c.title}`);
    i++;
  }
}

const tasks = {
  projects: seedProjects,
  writings: seedWritings,
  achievements: seedAchievements,
};

const args = process.argv.slice(2);
const selected = args.length ? args : Object.keys(tasks);

for (const name of selected) {
  const fn = tasks[name];
  if (!fn) {
    console.warn(`Unknown task "${name}" — valid: ${Object.keys(tasks).join(', ')}`);
    continue;
  }
  await fn();
}

console.log('\nDone.');
process.exit(0);
