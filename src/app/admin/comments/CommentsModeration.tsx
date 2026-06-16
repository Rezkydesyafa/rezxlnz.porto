'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Check, Undo2, ExternalLink, Loader2 } from 'lucide-react';
import DeleteButton from '@/components/admin/DeleteButton';
import { EmptyState } from '@/components/admin/States';
import { useToast } from '@/components/admin/Toast';
import {
  approveComment,
  unapproveComment,
  deleteComment,
} from '@/lib/comments/actions';
import type { Comment } from '@/lib/content/types';

function formatDate(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCommentTarget(comment: Comment) {
  const slug = comment.writing?.slug || comment.writing_slug;
  return {
    slug,
    label: comment.writing?.title || comment.writing_slug,
    slugChanged: Boolean(comment.writing?.slug && comment.writing_slug !== slug),
  };
}

function CommentCard({ comment }: { comment: Comment }) {
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const target = getCommentTarget(comment);

  const toggle = () => {
    startTransition(async () => {
      try {
        if (comment.approved) {
          await unapproveComment(comment.id, target.slug);
          success('Comment hidden');
        } else {
          await approveComment(comment.id, target.slug);
          success('Comment approved');
        }
      } catch (e) {
        error(e instanceof Error ? e.message : 'Action failed');
      }
    });
  };

  return (
    <div className='flex flex-col gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-4'>
      <div className='flex items-start justify-between gap-3'>
        <div className='flex flex-col gap-0.5'>
          <div className='flex items-center gap-2'>
            <span className='text-sm font-medium text-gray-900 dark:text-gray-100'>
              {comment.author_name}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                comment.approved
                  ? 'bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400'
                  : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
              }`}
            >
              {comment.approved ? 'Approved' : 'Pending'}
            </span>
          </div>
          {comment.author_email && (
            <span className='text-[11px] text-gray-400'>
              {comment.author_email}
            </span>
          )}
        </div>
        <span className='shrink-0 text-[10px] font-mono uppercase tracking-widest text-gray-400'>
          {formatDate(comment.created_at)}
        </span>
      </div>

      <p className='text-sm text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line'>
        {comment.body}
      </p>

      <div className='flex items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-800/60 pt-3'>
        <Link
          href={`/writings/${target.slug}`}
          target='_blank'
          className='inline-flex items-center gap-1.5 text-[11px] font-mono text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors'
        >
          <ExternalLink className='h-3 w-3' />
          <span className='max-w-[220px] truncate'>{target.label}</span>
          {target.slugChanged && (
            <span className='rounded bg-amber-100 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'>
              slug updated
            </span>
          )}
        </Link>

        <div className='flex items-center gap-3'>
          <button
            type='button'
            onClick={toggle}
            disabled={pending}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
              comment.approved
                ? 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                : 'border-green-200 dark:border-green-900/50 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/30'
            }`}
          >
            {pending ? (
              <Loader2 className='h-3.5 w-3.5 animate-spin' />
            ) : comment.approved ? (
              <Undo2 className='h-3.5 w-3.5' />
            ) : (
              <Check className='h-3.5 w-3.5' />
            )}
            {comment.approved ? 'Hide' : 'Approve'}
          </button>

          <DeleteButton
            iconOnly
            confirmText={`Delete comment from "${comment.author_name}"?`}
            successMessage='Comment deleted'
            action={deleteComment.bind(null, comment.id, target.slug)}
          />
        </div>
      </div>
    </div>
  );
}

export default function CommentsModeration({
  comments,
}: {
  comments: Comment[];
}) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>(
    'pending',
  );

  const filtered = comments.filter((c) =>
    filter === 'all'
      ? true
      : filter === 'pending'
        ? !c.approved
        : c.approved,
  );

  const counts = {
    all: comments.length,
    pending: comments.filter((c) => !c.approved).length,
    approved: comments.filter((c) => c.approved).length,
  };

  return (
    <div className='flex flex-col gap-6'>
      {/* Filter tabs */}
      <div className='flex gap-2'>
        {(['pending', 'approved', 'all'] as const).map((key) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
              filter === key
                ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-black'
                : 'border border-gray-200 dark:border-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-900'
            }`}
          >
            {key}
            <span
              className={`rounded-full px-1.5 text-[10px] ${
                filter === key
                  ? 'bg-white/20 dark:bg-black/20'
                  : 'bg-gray-100 dark:bg-gray-800'
              }`}
            >
              {counts[key]}
            </span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={
            filter === 'pending'
              ? 'No comments waiting'
              : 'No comments'
          }
          description={
            filter === 'pending'
              ? 'New comments awaiting moderation will appear here.'
              : 'Nothing to show for this filter.'
          }
        />
      ) : (
        <div className='flex flex-col gap-3'>
          {filtered.map((c) => (
            <CommentCard key={c.id} comment={c} />
          ))}
        </div>
      )}
    </div>
  );
}
