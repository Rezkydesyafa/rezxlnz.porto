import { listCommentsAdmin } from '@/lib/admin/queries';
import CommentsModeration from './CommentsModeration';
import type { Comment } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminCommentsPage() {
  let comments: Comment[] = [];
  let error: string | null = null;
  try {
    comments = await listCommentsAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load comments';
  }

  return (
    <div className='flex flex-col gap-6'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Comments</h1>
        <p className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
          Moderate comments submitted on your writings.
        </p>
      </div>

      {error && (
        <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {error}
        </div>
      )}

      <CommentsModeration comments={comments} />
    </div>
  );
}
