'use client';

import { useActionState, useState } from 'react';
import { Loader2, PlugZap } from 'lucide-react';
import ActionForm from '@/components/admin/ActionForm';
import SubmitButton from '@/components/admin/SubmitButton';
import { PublishToggle, Textarea, TextInput } from '@/components/admin/fields';
import {
  saveAiChatbotSettings,
  testAiChatbotProvider,
} from '@/lib/admin/actions';
import type { AiChatbotSettingsView, AiProvider } from '@/lib/ai/types';

export default function AiSettingsForm({ settings }: { settings: AiChatbotSettingsView }) {
  const [provider, setProvider] = useState<AiProvider>(settings.provider);
  const [testState, testAction, testing] = useActionState(testAiChatbotProvider, {});

  return (
    <div className='flex max-w-3xl flex-col gap-5 border-t border-gray-200 pt-8 dark:border-gray-800'>
      <div>
        <h2 className='text-lg font-semibold'>AI Chatbot</h2>
        <p className='mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400'>
          Use Gemini&apos;s free API tier or an OpenAI-compatible provider. The API key
          is encrypted before it is stored and is never sent to the browser.
        </p>
      </div>

      <ActionForm
        action={saveAiChatbotSettings}
        successMessage='AI chatbot settings saved'
        className='flex flex-col gap-6 rounded-lg border border-gray-200 p-5 dark:border-gray-800'
      >
        <PublishToggle
          name='enabled'
          label='Enable AI answers for unmatched questions'
          defaultChecked={settings.enabled}
        />

        <div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
          <div className='flex flex-col gap-1.5'>
            <label
              htmlFor='provider'
              className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'
            >
              Provider
            </label>
            <select
              id='provider'
              name='provider'
              value={provider}
              onChange={(event) => setProvider(event.target.value as AiProvider)}
              className='w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:border-gray-800 dark:bg-[#111] dark:text-gray-100 dark:focus:ring-gray-600'
            >
              <option value='gemini'>Google Gemini</option>
              <option value='custom'>Custom (OpenAI-compatible)</option>
            </select>
          </div>

          <TextInput
            label='Model'
            name='model'
            defaultValue={settings.model}
            required
            hint={
              provider === 'gemini'
                ? 'Default: gemini-2.5-flash-lite'
                : 'Example: llama-3.3-70b-versatile'
            }
          />
        </div>

        {provider === 'custom' && (
          <TextInput
            label='Base URL'
            name='base_url'
            type='url'
            defaultValue={settings.baseUrl}
            placeholder='https://api.example.com/v1'
            required
            hint='The app appends /chat/completions. HTTPS is required except localhost.'
          />
        )}

        <TextInput
          label='API key'
          name='api_key'
          type='password'
          placeholder={settings.hasApiKey ? 'Key saved — leave blank to keep it' : 'Enter API key'}
          hint={
            settings.hasApiKey
              ? 'A key is already stored. Enter a new value only to replace it.'
              : 'Stored encrypted with AI_SETTINGS_ENCRYPTION_KEY.'
          }
        />

        <TextInput
          label='Temperature'
          name='temperature'
          type='number'
          defaultValue={String(settings.temperature)}
          min={0}
          max={1}
          step={0.1}
          hint='0 = focused, 1 = more varied. Recommended: 0.4.'
        />

        <Textarea
          label='Custom system prompt (optional)'
          name='system_prompt'
          defaultValue={settings.systemPrompt}
          rows={5}
          placeholder='Leave blank to use the secure portfolio grounding prompt.'
        />

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <button
            type='submit'
            formAction={testAction}
            disabled={testing}
            className='inline-flex items-center justify-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-900'
          >
            {testing ? <Loader2 className='size-4 animate-spin' /> : <PlugZap className='size-4' />}
            {testing ? 'Testing…' : 'Test connection'}
          </button>
          <SubmitButton label='Save AI settings' />
        </div>

        {testState.message && (
          <p
            className={`text-xs ${
              testState.ok ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
            }`}
            role='status'
          >
            {testState.message}
          </p>
        )}
      </ActionForm>
    </div>
  );
}
