/**
 * Seed Supabase from the existing local content.
 *
 *   node scripts/seed.mjs
 *   node scripts/seed.mjs projects writings
 *   node scripts/seed.mjs --replace projects
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.
 * The default mode only fills missing values. Use --replace deliberately when
 * the local files should replace existing CMS values.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function loadEnv() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const replaceExisting = process.argv.includes('--replace');
const mediaBucket = 'portfolio-media';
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
      .map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean);
  }
  return trimmed.replace(/^['"]|['"]$/g, '');
}

function parseFrontmatter(raw) {
  if (!raw.startsWith('---')) return { data: {}, content: raw };
  const end = raw.indexOf('\n---', 3);
  if (end === -1) return { data: {}, content: raw };

  const data = {};
  for (const line of raw.slice(3, end).trim().split(/\r?\n/)) {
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
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const { data, content } = parseFrontmatter(
        fs.readFileSync(path.join(dir, file), 'utf-8'),
      );
      return { slug: path.basename(file, '.mdx'), metadata: data, content };
    });
}

function toDate(value) {
  if (!value) return null;
  const text = String(value).trim();
  if (/^\d{4}$/.test(text)) return `${text}-01-01`;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function normalizeIdentity(value) {
  return String(value ?? '').trim().toLocaleLowerCase();
}

function compoundIdentity(...values) {
  return values.map(normalizeIdentity).join('|');
}

function isMissing(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

function patchMissing(existing, incoming) {
  if (replaceExisting) return { ...incoming };
  const patch = {};
  for (const [key, value] of Object.entries(incoming)) {
    if (isMissing(existing[key]) && !isMissing(value)) patch[key] = value;
  }
  return patch;
}

async function syncRows(table, sources, identity, label) {
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw new Error(`${table}: ${error.message}`);
  const rows = [...(data ?? [])];

  for (const source of sources) {
    const existing = rows.find((row) => identity(row) === identity(source));
    if (existing) {
      const patch = patchMissing(existing, source);
      if (Object.keys(patch).length > 0) {
        const { error: updateError } = await supabase
          .from(table)
          .update(patch)
          .eq('id', existing.id);
        if (updateError) throw new Error(`${table}: ${updateError.message}`);
      }
      console.log(`  ${replaceExisting ? 'replaced' : 'checked'} ${label(source)}`);
      continue;
    }

    const { data: inserted, error: insertError } = await supabase
      .from(table)
      .insert(source)
      .select('*')
      .single();
    if (insertError) throw new Error(`${table}: ${insertError.message}`);
    rows.push(inserted);
    console.log(`  added ${label(source)}`);
  }
  return rows;
}

function stripGalleryTags(content) {
  return content
    .replace(/<ProjectImage\b[\s\S]*?\/\s*>/gi, '')
    .replace(/<ImageGrid\b[^>]*>/gi, '')
    .replace(/<\/ImageGrid>/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseGallery(content) {
  const images = [];
  const pattern = /<ProjectImage\b([\s\S]*?)\/\s*>/gi;
  let match;
  while ((match = pattern.exec(content))) {
    const attributes = match[1];
    const src = attributes.match(/\bsrc\s*=\s*(['"])(.*?)\1/i)?.[2]?.trim();
    if (!src) continue;
    const caption =
      attributes.match(/\bcaption\s*=\s*(['"])(.*?)\1/i)?.[2]?.trim() || null;
    images.push({ image_url: src, caption, sort_order: images.length });
  }
  return images;
}

const settingsSource = {
  name: 'Mohamad Dwi Rezky Desyafa',
  subtitle: 'Backend & AI Engineer',
  location: 'Sleman, Daerah Istimewa Yogyakarta',
  summary:
    'Information Technology undergraduate building reliable backend applications and AI-supported digital products.',
  description:
    'Information Technology undergraduate with experience developing backend applications and AI-supported digital products through academic, organizational, and independent projects.',
  email: 'rezkydesyafa@gmail.com',
  github_url: 'https://github.com/Rezkydesyafa',
  linkedin_url: 'https://www.linkedin.com/in/rezkydesyafa/',
  instagram_url: 'https://www.instagram.com/rezxlnz/?hl=id',
  availability_text: 'Available For hire !',
  profile_image_url: '/assets/profile-pictureweb.jpg',
  about_title: 'Who am I?',
  about_subtitle: 'Backend & AI Engineer',
  about_p1:
    'Information Technology undergraduate with experience developing backend applications and AI-supported digital products through academic, organizational, and independent projects.',
  about_p2:
    'I enjoy turning complex requirements into reliable digital solutions by combining backend engineering, data workflows, system design, and practical AI integration.',
  skills: [
    { category: 'Programming Languages', details: 'TypeScript, JavaScript, Python, PHP.' },
    { category: 'Frontend', details: 'React, Next.js, Tailwind CSS, Figma.' },
    { category: 'Backend', details: 'Node.js, NestJS, Express.js, FastAPI, Laravel, REST APIs.' },
    { category: 'Databases & ORM', details: 'PostgreSQL, MySQL, MongoDB, Redis, Prisma ORM.' },
    { category: 'AI & Data', details: 'Machine Learning, RAG, LLM Integration, OCR Integration.' },
    { category: 'DevOps & Monitoring', details: 'Docker, CI/CD, Linux, Nginx, Prometheus, Grafana.' },
  ],
  uses_title: 'Uses',
  uses_subtitle:
    'A documented list of all the hardware and software I use to build things.',
  uses_image_url: '/assets/setup.png',
  content_initialized: true,
};

const resumeSource = {
  resume_url: null,
  resume_phone: '+62 813-8304-0350',
  resume_target_role: 'Backend & AI Engineer',
  resume_headline: 'Backend & AI Engineer',
  resume_summary: settingsSource.description,
  resume_education: {
    campus: "Universitas 'Aisyiyah Yogyakarta",
    program: 'Bachelor of Information Technology',
    period: 'Sep 2024 - Present',
    gpa: null,
    coursework: null,
  },
  resume_skill_groups: [
    { category: 'Programming Languages', details: 'TypeScript, JavaScript, Python, PHP' },
    { category: 'Frontend', details: 'React, Next.js, Tailwind CSS, Figma' },
    { category: 'Backend', details: 'Node.js, NestJS, Express.js, FastAPI, Laravel, REST APIs' },
    { category: 'Databases & ORM', details: 'PostgreSQL, MySQL, MongoDB, Redis, Prisma ORM' },
    { category: 'AI & Data', details: 'Machine Learning, RAG, LLM Integration, OCR Integration' },
    { category: 'DevOps & Monitoring', details: 'Docker, CI/CD, Linux, Nginx, Prometheus, Grafana' },
  ],
  resume_ats_keywords: ['Backend Engineering', 'AI Engineering', 'TypeScript', 'Python', 'FastAPI', 'Node.js', 'REST APIs', 'PostgreSQL', 'Machine Learning', 'RAG', 'Docker'],
  resume_linkedin_about: null,
  resume_github_suggestions: null,
  resume_sections: [
    { id: 'summary', kind: 'summary', title: 'Professional Summary', enabled: true, sort_order: 0, limit: null, content: null, items: [] },
    { id: 'skills', kind: 'skills', title: 'Technical Skills', enabled: true, sort_order: 1, limit: null, content: null, items: [] },
    { id: 'projects', kind: 'projects', title: 'Projects', enabled: true, sort_order: 2, limit: 3, content: null, items: [] },
    { id: 'experience', kind: 'experience', title: 'Experience / Organization', enabled: true, sort_order: 3, limit: 3, content: null, items: [] },
    { id: 'education', kind: 'education', title: 'Education', enabled: true, sort_order: 4, limit: null, content: null, items: [] },
    { id: 'achievements', kind: 'achievements', title: 'Certifications & Achievements', enabled: true, sort_order: 5, limit: 4, content: null, items: [] },
  ],
  resume_profiles: [],
};

const stackSource = [
  'TypeScript', 'JavaScript', 'Python', 'PHP', 'React', 'Next.js',
  'Tailwind CSS', 'Figma', 'Node.js', 'NestJS', 'Express.js', 'FastAPI',
  'Laravel', 'REST APIs', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis',
  'Prisma ORM', 'Machine Learning', 'RAG', 'LLM Integration',
  'OCR Integration', 'Docker', 'CI/CD', 'Linux', 'Nginx', 'Prometheus',
  'Grafana',
].map((label, sort_order) => ({ label, sort_order, published: true }));

const experiencesSource = [
  {
    company: 'IBM SkillsBuild & Dicoding Indonesia', status: 'Completed',
    date_label: 'Feb 2026 - Jul 2026', role: 'AI Engineer Cohort',
    description: 'Completed a 924-hour AI Engineer program with an average score of 92/100 across 10 learning activities and 97/100 for the capstone project.',
    responsibilities: ['Collaborated on BaliNavi, an AI-powered travel-planning MVP with content-based recommendations and explainable budget allocation', 'Engineered a data pipeline for 1,452 raw destination records, producing 1,443 validated records across 27 features', 'Reduced identical TF-IDF similarity pairs by 97.4% through data preparation and model-oriented analysis'],
    sort_order: 0, is_featured: true, published: true,
  },
  {
    company: 'Information Technology Student Association (ITECH)', status: null, date_label: 'May 2025 - May 2026',
    role: 'Human Resources Development Staff (PSDM)', description: 'Student organization leadership and event development.',
    responsibilities: ['Coordinated Konsolidasi - Informind across event preparation, team communication, and on-site execution', 'Led FastCamp: Hack A Day Camp as Organizing Committee Chair for a cybersecurity mini bootcamp', 'Oversaw educational activities focused on ethical hacking and security testing'],
    sort_order: 1, is_featured: true, published: true,
  },
];

const usesSource = [
  { category: 'Hardware', items: [
    { name: 'Lenovo Ideapad Slim 3 15ALC6', description: 'My reliable daily driver for all coding and AI tasks.' },
    { name: 'Reddragon K617RGB 60%', description: 'Mechanical keyboard with Red switches for an optimal typing experience.' },
  ] },
  { category: 'Software & Editor', items: [
    { name: 'VS Code', description: 'My primary editor with a customized dark theme and strictly curated extensions.' },
    { name: 'Windows Subsystem for Linux (WSL2)', description: 'For seamless Linux development within the Windows ecosystem.' },
    { name: 'Docker Desktop', description: 'Essential for containerizing my backend applications and running local databases.' },
    { name: 'Google Chrome', description: 'Main browser for development with critical React/Next.js dev tools.' },
  ] },
  { category: 'Design', items: [
    { name: 'Figma', description: 'Used for system architecture diagrams, basic UI wireframing, and inspecting design tokens.' },
  ] },
];

function projectRow(entry, index) {
  const m = entry.metadata;
  return {
    slug: entry.slug, title: m.title || entry.slug, description: m.description || null,
    body_markdown: stripGalleryTags(entry.content || ''), date: toDate(m.date || m.year),
    category: m.category || null, role: m.role || null, tags: m.tags || [],
    image_url: m.image || null, github_url: m.githubUrl || null, live_url: m.liveUrl || null,
    featured: typeof m.featured === 'boolean' ? m.featured : index < 5,
    sort_order: index, published: true,
  };
}

function writingRow(entry, index) {
  const m = entry.metadata;
  return {
    slug: entry.slug, title: m.title || entry.slug, description: m.description || null,
    body_markdown: entry.content || null, date: toDate(m.date || m.year), tags: m.tags || [],
    featured: typeof m.featured === 'boolean' ? m.featured : index < 2, published: true,
  };
}

async function seedProjects() {
  const entries = readMdxDir(path.join(root, 'content', 'projects'));
  console.log(`\n-> Projects: found ${entries.length} MDX files`);
  await syncRows('projects', entries.map(projectRow), (row) => row.slug, (row) => row.slug);
}

async function seedWritings() {
  const entries = readMdxDir(path.join(root, 'content', 'writings'));
  console.log(`\n-> Writings: found ${entries.length} MDX files`);
  await syncRows('writings', entries.map(writingRow), (row) => row.slug, (row) => row.slug);
}

async function seedSettings() {
  console.log('\n-> Site settings');
  const rows = await syncRows(
    'site_settings',
    [settingsSource],
    () => 'singleton',
    () => 'singleton',
  );
  const row = rows[0];
  if (row && row.content_initialized !== true) {
    const { error } = await supabase
      .from('site_settings')
      .update({ content_initialized: true })
      .eq('id', row.id);
    if (error) throw new Error(`site_settings: ${error.message}`);
  }
}

async function seedResume() {
  console.log('\n-> Resume fields');
  await syncRows('site_settings', [resumeSource], () => 'singleton', () => 'resume fields');
}

async function seedExperiences() {
  console.log('\n-> Experiences');
  await syncRows(
    'experiences', experiencesSource,
    (row) => compoundIdentity(row.company, row.role, row.date_label),
    (row) => row.company,
  );
}

async function seedStack() {
  console.log('\n-> Stack');
  await syncRows('stack_items', stackSource, (row) => normalizeIdentity(row.label), (row) => row.label);
}

async function seedUses() {
  console.log('\n-> Uses groups and items');
  const { data: existingGroups, error: groupError } = await supabase.from('uses_groups').select('*');
  if (groupError) throw new Error(`uses_groups: ${groupError.message}`);
  const groups = [...(existingGroups || [])];
  for (let index = 0; index < usesSource.length; index++) {
    const source = { category: usesSource[index].category, icon: null, sort_order: index };
    let group = groups.find((row) => normalizeIdentity(row.category) === normalizeIdentity(source.category));
    if (!group) {
      const { data, error } = await supabase.from('uses_groups').insert(source).select('*').single();
      if (error) throw new Error(`uses_groups: ${error.message}`);
      group = data;
      groups.push(group);
      console.log(`  added ${source.category}`);
    } else {
      const patch = patchMissing(group, source);
      if (Object.keys(patch).length) {
        const { error } = await supabase.from('uses_groups').update(patch).eq('id', group.id);
        if (error) throw new Error(`uses_groups: ${error.message}`);
      }
      console.log(`  checked ${source.category}`);
    }

    const items = usesSource[index].items.map((item, itemIndex) => ({
      group_id: group.id, name: item.name, description: item.description,
      sort_order: itemIndex, published: true,
    }));
    await syncRows(
      'uses_items', items,
      (row) => `${row.group_id}|${normalizeIdentity(row.name)}`,
      (row) => row.name,
    );
  }
}

function translationValue(metadata, names) {
  for (const name of names) {
    if (Object.prototype.hasOwnProperty.call(metadata, name)) return metadata[name];
  }
  return undefined;
}

function projectTranslation(entry, projectId) {
  const m = entry.metadata;
  const values = {
    project_id: projectId, locale: 'id',
    title: translationValue(m, ['idTitle', 'titleId', 'title_id', 'id_title']),
    description: translationValue(m, ['idDescription', 'descriptionId', 'description_id', 'id_description']),
    body_markdown: translationValue(m, ['idBody', 'bodyId', 'idContent', 'contentId', 'body_markdown_id', 'id_body_markdown', 'content_id', 'id_content']),
    category: translationValue(m, ['idCategory', 'categoryId', 'category_id', 'id_category']),
    role: translationValue(m, ['idRole', 'roleId', 'role_id', 'id_role']),
    tags: translationValue(m, ['idTags', 'tagsId', 'tags_id', 'id_tags']),
  };
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
}

function writingTranslation(entry, writingId) {
  const m = entry.metadata;
  const values = {
    writing_id: writingId, locale: 'id',
    title: translationValue(m, ['idTitle', 'titleId', 'title_id', 'id_title']),
    description: translationValue(m, ['idDescription', 'descriptionId', 'description_id', 'id_description']),
    body_markdown: translationValue(m, ['idBody', 'bodyId', 'idContent', 'contentId', 'body_markdown_id', 'id_body_markdown', 'content_id', 'id_content']),
    tags: translationValue(m, ['idTags', 'tagsId', 'tags_id', 'id_tags']),
  };
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
}

function hasTranslation(row) {
  return Object.keys(row).some((key) => !['project_id', 'writing_id', 'locale'].includes(key) && !isMissing(row[key]));
}

async function seedTranslations() {
  console.log('\n-> Indonesian translations');
  const projects = readMdxDir(path.join(root, 'content', 'projects'));
  const writings = readMdxDir(path.join(root, 'content', 'writings'));
  const { data: projectRows, error: projectError } = await supabase.from('projects').select('id,slug');
  if (projectError) throw new Error(`projects: ${projectError.message}`);
  const { data: writingRows, error: writingError } = await supabase.from('writings').select('id,slug');
  if (writingError) throw new Error(`writings: ${writingError.message}`);
  const projectIds = new Map((projectRows || []).map((row) => [row.slug, row.id]));
  const writingIds = new Map((writingRows || []).map((row) => [row.slug, row.id]));
  const projectTranslations = projects.map((entry) => projectTranslation(entry, projectIds.get(entry.slug))).filter((row) => row.project_id && hasTranslation(row));
  const writingTranslations = writings.map((entry) => writingTranslation(entry, writingIds.get(entry.slug))).filter((row) => row.writing_id && hasTranslation(row));
  if (projectTranslations.length) {
    await syncRows('project_translations', projectTranslations, (row) => `${row.project_id}|${row.locale}`, (row) => row.project_id);
  }
  if (writingTranslations.length) {
    await syncRows('writing_translations', writingTranslations, (row) => `${row.writing_id}|${row.locale}`, (row) => row.writing_id);
  }
  console.log(`  found ${projectTranslations.length + writingTranslations.length} translation frontmatter entries`);
}

async function seedGalleries() {
  console.log('\n-> Project galleries');
  const entries = readMdxDir(path.join(root, 'content', 'projects'));
  const { data: projects, error } = await supabase.from('projects').select('id,slug');
  if (error) throw new Error(`projects: ${error.message}`);
  const ids = new Map((projects || []).map((row) => [row.slug, row.id]));
  for (const entry of entries) {
    const images = parseGallery(entry.content);
    const projectId = ids.get(entry.slug);
    if (!projectId || !images.length) continue;
    await syncRows(
      'project_images', images.map((image) => ({ ...image, project_id: projectId })),
      (row) => `${row.project_id}|${assetIdentity(row.image_url)}`,
      (row) => `${entry.slug}: ${row.image_url}`,
    );
  }
}

function localAssetFile(publicUrl) {
  if (typeof publicUrl !== 'string' || !publicUrl.startsWith('/assets/')) {
    return null;
  }

  const publicRoot = path.resolve(root, 'public');
  const filePath = path.resolve(publicRoot, publicUrl.replace(/^\/+/, ''));
  if (!filePath.startsWith(`${publicRoot}${path.sep}`) || !fs.existsSync(filePath)) {
    return null;
  }
  return filePath;
}

function storagePathForAsset(publicUrl) {
  if (!localAssetFile(publicUrl)) return null;
  return `seed/${publicUrl.replace(/^\/+/, '').replace(/\\/g, '/')}`;
}

function assetIdentity(url) {
  const localPath = storagePathForAsset(url);
  if (localPath) return localPath;
  const marker = `/storage/v1/object/public/${mediaBucket}/`;
  if (typeof url === 'string' && url.includes(marker)) {
    return url.slice(url.indexOf(marker) + marker.length);
  }
  return normalizeIdentity(url);
}

function mimeType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  return {
    '.gif': 'image/gif',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
  }[extension] || 'application/octet-stream';
}

async function uploadLocalAsset(publicUrl) {
  const filePath = localAssetFile(publicUrl);
  if (!filePath) return null;

  const storagePath = storagePathForAsset(publicUrl);
  if (!storagePath) return null;
  const contentType = mimeType(filePath);
  const { error } = await supabase.storage
    .from(mediaBucket)
    .upload(storagePath, fs.readFileSync(filePath), {
      contentType,
      upsert: replaceExisting,
    });

  if (error && !/already exists|duplicate/i.test(error.message)) {
    throw new Error(`${mediaBucket}/${storagePath}: ${error.message}`);
  }

  const { data } = supabase.storage.from(mediaBucket).getPublicUrl(storagePath);
  return {
    localUrl: publicUrl,
    publicUrl: data.publicUrl,
    asset: {
      file_name: path.basename(filePath),
      url: data.publicUrl,
      bucket: mediaBucket,
      path: storagePath,
      mime_type: contentType,
    },
  };
}

async function seedMedia() {
  console.log('\n-> Media assets');
  const referenceQueries = await Promise.all([
    supabase
      .from('site_settings')
      .select('id,profile_image_url,uses_image_url,resume_url'),
    supabase.from('projects').select('id,image_url'),
    supabase.from('project_images').select('id,image_url'),
    supabase.from('achievements').select('id,image_url'),
  ]);
  const queryNames = [
    'site_settings',
    'projects',
    'project_images',
    'achievements',
  ];

  referenceQueries.forEach((result, index) => {
    if (result.error) {
      throw new Error(`${queryNames[index]}: ${result.error.message}`);
    }
  });

  const references = [
    ...(referenceQueries[0].data || []).flatMap((row) =>
      ['profile_image_url', 'uses_image_url', 'resume_url'].map((column) => ({
        table: 'site_settings',
        id: row.id,
        column,
        value: row[column],
      })),
    ),
    ...(referenceQueries[1].data || []).map((row) => ({
      table: 'projects', id: row.id, column: 'image_url', value: row.image_url,
    })),
    ...(referenceQueries[2].data || []).map((row) => ({
      table: 'project_images', id: row.id, column: 'image_url', value: row.image_url,
    })),
    ...(referenceQueries[3].data || []).map((row) => ({
      table: 'achievements', id: row.id, column: 'image_url', value: row.image_url,
    })),
  ].filter((reference) => localAssetFile(reference.value));

  const uploads = new Map();
  for (const localUrl of [...new Set(references.map((reference) => reference.value))]) {
    const uploaded = await uploadLocalAsset(localUrl);
    if (uploaded) {
      uploads.set(localUrl, uploaded);
      console.log(`  uploaded ${localUrl}`);
    }
  }

  if (uploads.size > 0) {
    await syncRows(
      'media_assets',
      [...uploads.values()].map((upload) => upload.asset),
      (row) => row.path,
      (row) => row.path,
    );
  }

  for (const reference of references) {
    const upload = uploads.get(reference.value);
    if (!upload) continue;
    const { error } = await supabase
      .from(reference.table)
      .update({ [reference.column]: upload.publicUrl })
      .eq('id', reference.id)
      .eq(reference.column, reference.value);
    if (error) throw new Error(`${reference.table}: ${error.message}`);
  }

  console.log(`  migrated ${references.length} local references`);
}

function isMissingOptionalTable(error) {
  return ['42P01', 'PGRST205'].includes(error?.code) || /relation .* does not exist|could not find the table/i.test(error?.message || '');
}

async function seedAchievements() {
  console.log('\n-> Achievements');
  const sources = [];
  const { data: certificates, error } = await supabase.from('certificates').select('*');
  if (error && !isMissingOptionalTable(error)) throw new Error(`certificates: ${error.message}`);
  if (certificates) {
    for (const certificate of certificates) {
      sources.push({
        title: certificate.title, issuer: certificate.issuer || null,
        image_url: certificate.image_url || null,
        issued_at: toDate(certificate.issued_at || certificate.date || certificate.year),
        description: certificate.description || null, skills: certificate.skills || [],
        verify_url: certificate.verify_url || null, cert_number: certificate.cert_number || null,
        type: certificate.type || 'Certificate', category: certificate.category || 'General',
        sort_order: sources.length, published: certificate.published !== false,
      });
    }
  }
  const honors = [
    { title: '1st Place - National Research Idea Poster Competition', issuer: 'APSI-PTMA, 2026', verify_url: null },
    { title: '3rd Place - Innovation Category, Festival Ormawa', issuer: 'Festival Ormawa, 2026', verify_url: null },
    { title: 'AI Engineer - Full Program Completion', issuer: 'Pijak, IBM SkillsBuild & Dicoding Indonesia, 2026', verify_url: null },
    { title: 'Microsoft Fabric & Azure Generative AI', issuer: 'Microsoft Elevate Training Center, May 2026', verify_url: null },
    { title: 'Alibaba Cloud Certified Developer', issuer: 'Alibaba Cloud', verify_url: 'https://www.alibabacloud.com/support/certification' },
  ];
  for (const honor of honors) {
    sources.push({ ...honor, image_url: null, issued_at: null, description: null, skills: [], cert_number: null, type: 'Achievement', category: 'General', sort_order: sources.length, published: true });
  }
  await syncRows(
    'achievements', sources,
    (row) => compoundIdentity(row.title, row.issuer, row.issued_at),
    (row) => row.title,
  );
}

const taskFns = {
  projects: seedProjects,
  writings: seedWritings,
  achievements: seedAchievements,
  settings: seedSettings,
  site_settings: seedSettings,
  resume: seedResume,
  experiences: seedExperiences,
  stack: seedStack,
  uses: seedUses,
  translations: seedTranslations,
  galleries: seedGalleries,
  media: seedMedia,
};
const defaultTasks = ['settings', 'resume', 'experiences', 'stack', 'uses', 'projects', 'writings', 'translations', 'galleries', 'achievements', 'media'];
const selected = process.argv.slice(2).filter((arg) => arg !== '--replace');
const taskNames = selected.length ? [...selected] : [...defaultTasks];
if (taskNames.includes('projects') && !taskNames.includes('galleries')) {
  taskNames.push('galleries');
}
if (taskNames.includes('galleries') && !taskNames.includes('media')) {
  taskNames.push('media');
}

for (const name of taskNames) {
  const task = taskFns[name];
  if (!task) {
    console.warn(`Unknown task "${name}" - valid: ${Object.keys(taskFns).join(', ')}`);
    continue;
  }
  await task();
}

console.log('\nDone.');
