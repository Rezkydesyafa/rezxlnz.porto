'use client';

import { Plus, Save } from 'lucide-react';
import {
  saveUsesGroup,
  deleteUsesGroup,
  saveUsesItem,
  deleteUsesItem,
} from '@/lib/admin/actions';
import DeleteButton from '@/components/admin/DeleteButton';
import type { UsesGroup } from '@/lib/content/types';

const iconOptions = [
  { value: 'monitor', label: 'Monitor' },
  { value: 'terminal', label: 'Terminal' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'code', label: 'Code' },
  { value: 'database', label: 'Database' },
  { value: 'server', label: 'Server' },
  { value: 'shield', label: 'Security' },
  { value: 'cpu', label: 'Hardware' },
  { value: 'wrench', label: 'Tools' },
];

function IconSelect({
  defaultValue,
  className = '',
}: {
  defaultValue?: string | null;
  className?: string;
}) {
  return (
    <select
      name='icon'
      defaultValue={defaultValue || iconOptions[0].value}
      className={`rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 dark:border-gray-800 dark:bg-[#111] ${className}`}
    >
      {iconOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export default function UsesManager({ groups }: { groups: UsesGroup[] }) {
  const nextSortOrder =
    groups.length > 0
      ? Math.max(...groups.map((group) => group.sort_order ?? 0)) + 1
      : 0;

  return (
    <div className='flex flex-col gap-6'>
      {/* Add group */}
      <form
        action={saveUsesGroup}
        className='grid grid-cols-1 items-end gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800 sm:grid-cols-[1fr_160px_auto]'
      >
        <div>
          <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
            New group
          </label>
          <input
            name='category'
            required
            placeholder='e.g. Hardware'
            className='mt-1.5 w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400'
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
            Icon
          </label>
          <IconSelect />
        </div>
        <input type='hidden' name='sort_order' value={nextSortOrder} />
        <button
          type='submit'
          className='inline-flex items-center gap-1.5 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-xs font-medium text-white dark:text-black hover:opacity-90'
        >
          <Plus className='h-3.5 w-3.5' /> Add group
        </button>
      </form>

      {groups.map((group) => {
        const nextItemSortOrder =
          group.items.length > 0
            ? Math.max(...group.items.map((item) => item.sort_order ?? 0)) + 1
            : 0;

        return (
        <div
          key={group.id}
          className='flex flex-col gap-4 rounded-xl border border-gray-200 dark:border-gray-800 p-5'
        >
          <div className='flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between'>
            <form
              action={saveUsesGroup}
              className='grid flex-1 grid-cols-1 gap-2 sm:grid-cols-[1fr_150px_100px_auto]'
            >
              <input type='hidden' name='id' value={group.id} />
              <div className='flex flex-col gap-1.5'>
                <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
                  Group
                </label>
                <input
                  name='category'
                  required
                  defaultValue={group.category}
                  className='rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 dark:border-gray-800 dark:bg-[#111]'
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
                  Icon
                </label>
                <IconSelect defaultValue={group.icon} />
              </div>
              <div className='flex flex-col gap-1.5'>
                <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
                  Order
                </label>
                <input
                  name='sort_order'
                  type='number'
                  defaultValue={group.sort_order ?? 0}
                  className='rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 dark:border-gray-800 dark:bg-[#111]'
                />
              </div>
              <button
                type='submit'
                className='inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-xs font-medium hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900 sm:self-end'
              >
                <Save className='h-3.5 w-3.5' /> Save
              </button>
            </form>
            <DeleteButton
              label='Delete group'
              confirmText={`Delete "${group.category}" and all its items?`}
              action={deleteUsesGroup.bind(null, group.id)}
            />
          </div>

          {/* Items */}
          <div className='flex flex-col gap-2'>
            {group.items.length === 0 && (
              <p className='text-xs text-gray-400'>No items in this group.</p>
            )}
            {group.items.map((item) => (
              <div
                key={item.id}
                className='flex items-center justify-between gap-3 rounded-md border border-gray-100 dark:border-gray-800/60 px-3 py-2'
              >
                <div>
                  <div className='text-sm font-medium text-gray-900 dark:text-gray-100'>
                    {item.name}
                  </div>
                  {item.description && (
                    <div className='text-xs text-gray-500'>
                      {item.description}
                    </div>
                  )}
                </div>
                <DeleteButton
                  iconOnly
                  confirmText={`Delete "${item.name}"?`}
                  action={deleteUsesItem.bind(null, item.id)}
                />
              </div>
            ))}
          </div>

          {/* Add item */}
          <form
            action={saveUsesItem}
            className='flex flex-col sm:flex-row sm:items-end gap-2 border-t border-gray-100 dark:border-gray-800/60 pt-4'
          >
            <input type='hidden' name='group_id' value={group.id} />
            <input type='hidden' name='published' value='true' />
            <input type='hidden' name='sort_order' value={nextItemSortOrder} />
            <div className='flex-1'>
              <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
                Item name
              </label>
              <input
                name='name'
                required
                className='mt-1.5 w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400'
              />
            </div>
            <div className='flex-[2]'>
              <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500'>
                Description
              </label>
              <input
                name='description'
                className='mt-1.5 w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400'
              />
            </div>
            <button
              type='submit'
              className='rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-900'
            >
              Add item
            </button>
          </form>
        </div>
        );
      })}
    </div>
  );
}
