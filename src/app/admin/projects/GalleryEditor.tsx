'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  UploadCloud,
  Loader2,
  X,
  GripVertical,
  ImagePlus,
} from 'lucide-react';
import type { ProjectImage } from '@/lib/content/types';

const MAX_IMAGES = 6;

/**
 * Each gallery entry tracks a stable client-side id (for React keys + drag),
 * the optional persisted DB id (so the server action can diff and update),
 * the public image URL, and an editable caption.
 */
interface GalleryEntry {
  /** Stable client-side identifier; never sent to the server. */
  clientId: string;
  /** DB row id when this entry already exists in `project_images`. */
  id?: string;
  image_url: string;
  caption: string;
}

function makeClientId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function fromInitial(images: ProjectImage[] | undefined): GalleryEntry[] {
  if (!images?.length) return [];
  return [...images]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      clientId: makeClientId(),
      id: img.id,
      image_url: img.image_url,
      caption: img.caption ?? '',
    }));
}

/**
 * Inline gallery editor used inside ProjectForm.
 *
 * Stages up to MAX_IMAGES images in client state. Uploads each picked file to
 * Supabase Storage immediately so we get a permanent URL, but the DB row is
 * only written once the parent ProjectForm is submitted — that lets the same
 * editor work for both new and existing projects without a project_id.
 *
 * The full list (with each entry's optional DB id) is serialised into a hidden
 * `gallery_images` field. The `saveProject` server action then diffs that list
 * against `project_images` to insert/update/delete in one transaction.
 */
export default function GalleryEditor({
  initialImages,
  name = 'gallery_images',
}: {
  initialImages?: ProjectImage[];
  name?: string;
}) {
  const [entries, setEntries] = useState<GalleryEntry[]>(() =>
    fromInitial(initialImages),
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const remaining = MAX_IMAGES - entries.length;
  const atLimit = remaining <= 0;

  const serialised = useMemo(
    () =>
      JSON.stringify(
        entries.map((e, i) => ({
          id: e.id,
          image_url: e.image_url,
          caption: e.caption.trim() || null,
          sort_order: i,
        })),
      ),
    [entries],
  );

  const uploadFiles = async (files: FileList | File[]) => {
    setError(null);
    const list = Array.from(files);
    if (list.length === 0) return;

    const slotsLeft = MAX_IMAGES - entries.length;
    if (slotsLeft <= 0) {
      setError(`Maximum ${MAX_IMAGES} images.`);
      return;
    }

    const accepted = list.slice(0, slotsLeft);
    const skipped = list.length - accepted.length;

    setUploading(true);
    try {
      const uploaded: GalleryEntry[] = [];
      for (const file of accepted) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'projects');
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Upload failed');
        uploaded.push({
          clientId: makeClientId(),
          image_url: json.url as string,
          caption: '',
        });
      }
      setEntries((prev) => [...prev, ...uploaded]);
      if (skipped > 0) {
        setError(`Only ${accepted.length} added. Limit is ${MAX_IMAGES}.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const updateCaption = (clientId: string, caption: string) => {
    setEntries((prev) =>
      prev.map((e) => (e.clientId === clientId ? { ...e, caption } : e)),
    );
  };

  const remove = (clientId: string) => {
    setEntries((prev) => prev.filter((e) => e.clientId !== clientId));
  };

  const move = (clientId: string, direction: -1 | 1) => {
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.clientId === clientId);
      const target = idx + direction;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  return (
    <section className='flex flex-col gap-4 rounded-xl border border-gray-200 dark:border-gray-800 p-4'>
      {/* Hidden field that gets submitted with the parent form. */}
      <input type='hidden' name={name} value={serialised} />

      <header className='flex items-center justify-between gap-3'>
        <div>
          <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
            Gallery images
          </h2>
          <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
            Up to {MAX_IMAGES} screenshots shown below the project description
            on the public page. Captions appear under each image.
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest ${
            atLimit
              ? 'border-amber-300/60 text-amber-600 dark:text-amber-400'
              : 'border-gray-200 dark:border-gray-700 text-gray-500'
          }`}
        >
          {entries.length} / {MAX_IMAGES}
        </span>
      </header>

      {entries.length > 0 && (
        <ul className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
          {entries.map((entry, idx) => (
            <li
              key={entry.clientId}
              className='group relative overflow-hidden rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#0d0d0d]'
            >
              <div className='relative aspect-video bg-gray-100 dark:bg-gray-900'>
                <Image
                  src={entry.image_url}
                  alt={entry.caption || `Image ${idx + 1}`}
                  fill
                  className='object-cover'
                  sizes='(min-width: 1024px) 240px, (min-width: 640px) 33vw, 100vw'
                  unoptimized
                />
                <span className='absolute left-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-mono text-white'>
                  #{idx + 1}
                </span>
                <button
                  type='button'
                  onClick={() => remove(entry.clientId)}
                  className='absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white opacity-90 hover:bg-black'
                  aria-label='Remove image'
                >
                  <X className='h-3 w-3' />
                </button>
              </div>

              <div className='flex flex-col gap-1.5 p-2.5'>
                <input
                  type='text'
                  value={entry.caption}
                  onChange={(e) =>
                    updateCaption(entry.clientId, e.target.value)
                  }
                  placeholder='Caption (e.g. Dashboard view)'
                  maxLength={140}
                  className='w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-2.5 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600'
                />
                <div className='flex items-center justify-between text-[10px] text-gray-400 dark:text-gray-500'>
                  <span className='inline-flex items-center gap-1'>
                    <GripVertical className='h-3 w-3' />
                    Order
                  </span>
                  <div className='flex items-center gap-1'>
                    <button
                      type='button'
                      onClick={() => move(entry.clientId, -1)}
                      disabled={idx === 0}
                      className='rounded border border-gray-200 dark:border-gray-800 px-1.5 py-0.5 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-40'
                    >
                      ↑
                    </button>
                    <button
                      type='button'
                      onClick={() => move(entry.clientId, 1)}
                      disabled={idx === entries.length - 1}
                      className='rounded border border-gray-200 dark:border-gray-800 px-1.5 py-0.5 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-40'
                    >
                      ↓
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className='flex flex-wrap items-center gap-3'>
        <label
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-4 py-2 text-xs font-medium transition-colors ${
            atLimit
              ? 'cursor-not-allowed border-gray-200 dark:border-gray-800 text-gray-400'
              : 'border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900'
          }`}
        >
          {uploading ? (
            <Loader2 className='h-3.5 w-3.5 animate-spin' />
          ) : entries.length === 0 ? (
            <ImagePlus className='h-3.5 w-3.5' />
          ) : (
            <UploadCloud className='h-3.5 w-3.5' />
          )}
          {uploading
            ? 'Uploading…'
            : entries.length === 0
              ? 'Add gallery images'
              : 'Add more'}
          <input
            ref={fileInputRef}
            type='file'
            accept='image/*'
            multiple
            disabled={atLimit || uploading}
            className='hidden'
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                uploadFiles(e.target.files);
              }
            }}
          />
        </label>
        {!atLimit && (
          <span className='text-[11px] text-gray-400 dark:text-gray-500'>
            {remaining} slot{remaining === 1 ? '' : 's'} left
          </span>
        )}
      </div>

      {error && (
        <p className='text-[11px] text-red-500 dark:text-red-400'>{error}</p>
      )}
    </section>
  );
}
