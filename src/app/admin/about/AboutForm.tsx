'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { TextInput, Textarea } from '@/components/admin/fields';
import SubmitButton from '@/components/admin/SubmitButton';
import ActionForm from '@/components/admin/ActionForm';
import { saveSiteSettings } from '@/lib/admin/actions';
import type { SiteSettings, SkillGroup } from '@/lib/content/types';

export default function AboutForm({ settings }: { settings: SiteSettings }) {
  const [skills, setSkills] = useState<SkillGroup[]>(settings.skills ?? []);

  const update = (i: number, key: keyof SkillGroup, value: string) => {
    setSkills((prev) =>
      prev.map((s, idx) => (idx === i ? { ...s, [key]: value } : s)),
    );
  };

  return (
    <ActionForm
      action={saveSiteSettings}
      successMessage='About saved'
      className='flex flex-col gap-8'
    >
      {settings.id && <input type='hidden' name='id' value={settings.id} />}

      {/* Skills serialised */}
      <input type='hidden' name='skills' value={JSON.stringify(skills)} />

      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>About</h1>
        <SubmitButton />
      </div>

      <div className='flex flex-col gap-5 max-w-2xl'>
        <TextInput label='Title' name='about_title' defaultValue={settings.about_title ?? ''} />
        <TextInput label='Subtitle' name='about_subtitle' defaultValue={settings.about_subtitle ?? ''} />
        <Textarea label='Paragraph 1' name='about_p1' defaultValue={settings.about_p1 ?? ''} rows={4} />
        <Textarea label='Paragraph 2' name='about_p2' defaultValue={settings.about_p2 ?? ''} rows={4} />
      </div>

      <div className='flex flex-col gap-4 rounded-xl border border-gray-200 dark:border-gray-800 p-5 max-w-2xl'>
        <div className='flex items-center justify-between'>
          <h2 className='text-sm font-semibold'>Skills & expertise</h2>
          <button
            type='button'
            onClick={() => setSkills([...skills, { category: '', details: '' }])}
            className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 dark:border-gray-800 px-3 py-1.5 text-xs hover:bg-gray-50 dark:hover:bg-gray-900'
          >
            <Plus className='h-3.5 w-3.5' /> Add
          </button>
        </div>

        {skills.length === 0 && (
          <p className='text-xs text-gray-400'>No skill groups yet.</p>
        )}

        {skills.map((skill, i) => (
          <div key={i} className='flex items-start gap-2'>
            <input
              value={skill.category}
              onChange={(e) => update(i, 'category', e.target.value)}
              placeholder='Category (e.g. Languages)'
              className='w-44 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400'
            />
            <input
              value={skill.details}
              onChange={(e) => update(i, 'details', e.target.value)}
              placeholder='Details (e.g. Go, Python, Java)'
              className='flex-1 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400'
            />
            <button
              type='button'
              onClick={() => setSkills(skills.filter((_, idx) => idx !== i))}
              className='p-2 text-red-500 hover:text-red-600'
            >
              <Trash2 className='h-4 w-4' />
            </button>
          </div>
        ))}
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </ActionForm>
  );
}
