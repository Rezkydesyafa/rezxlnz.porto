import { NextResponse } from 'next/server';
import { getAdminUser } from '@/lib/admin/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const BUCKET = 'portfolio-media';

const ALLOWED_IMAGES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
];
const ALLOWED_FOLDERS = new Set([
  'profile',
  'projects',
  'writings',
  'achievements',
  'uses',
  'resume',
  'misc',
]);
const ALLOWED_DELETE_FOLDERS = new Set([...ALLOWED_FOLDERS, 'seed']);

function sanitize(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '-')
    .replace(/-+/g, '-');
}

function validStoragePath(path: unknown): path is string {
  if (typeof path !== 'string') return false;
  const [folder, ...parts] = path.split('/');
  return (
    ALLOWED_DELETE_FOLDERS.has(folder) &&
    parts.length > 0 &&
    parts.every(Boolean) &&
    !path.includes('..')
  );
}

export async function POST(request: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  const folder = String(formData.get('folder') || 'misc');

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (!ALLOWED_FOLDERS.has(folder)) {
    return NextResponse.json({ error: 'Invalid folder' }, { status: 400 });
  }
  const isResume = folder === 'resume';
  if (isResume) {
    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json(
        { error: 'Resume must be a PDF file' },
        { status: 400 },
      );
    }
  } else if (!ALLOWED_IMAGES.includes(file.type)) {
    return NextResponse.json(
      { error: `Unsupported image type: ${file.type}` },
      { status: 400 },
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { error: 'File too large (max 5MB)' },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (isResume && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    return NextResponse.json(
      { error: 'The selected file is not a valid PDF' },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();
  const path = `${folder}/${Date.now()}-${sanitize(file.name)}`;
  const options: Parameters<ReturnType<typeof supabase.storage.from>['upload']>[2] = {
    contentType: file.type,
    upsert: false,
    ...(isResume && {
      headers: {
        contentDisposition: `attachment; filename="${sanitize(file.name)}"`,
      },
    }),
  } as typeof options;

  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, options);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(path);

  // Track in media_assets (best-effort).
  await supabase.from('media_assets').insert({
    file_name: file.name,
    url: publicUrl,
    bucket: BUCKET,
    path,
    mime_type: file.type,
  });

  return NextResponse.json({ url: publicUrl, path });
}

export async function DELETE(request: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { path?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const { path } = body;
  if (!validStoragePath(path)) {
    return NextResponse.json({ error: 'No path provided' }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  await supabase.from('media_assets').delete().eq('path', path);

  return NextResponse.json({ ok: true });
}
