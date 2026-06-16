import { listMediaAdmin } from '@/lib/admin/queries';
import MediaManager from './MediaManager';
import type { MediaAsset } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminMediaPage() {
  let assets: MediaAsset[] = [];
  let error: string | null = null;
  try {
    assets = await listMediaAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load media';
  }

  return (
    <div className='flex flex-col gap-6'>
      <h1 className='text-2xl font-bold tracking-tight'>Media</h1>
      {error && (
        <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {error}
        </div>
      )}
      <MediaManager assets={assets} />
    </div>
  );
}
