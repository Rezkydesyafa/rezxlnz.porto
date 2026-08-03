'use client';

import type { FormEventHandler, RefObject } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BriefcaseBusiness,
  ChartNetwork,
  ExternalLink,
  FolderKanban,
  Mail,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import type {
  ChatbotCopy,
  ChatbotLink,
  ChatbotMenuId,
} from '@/data/chatbot';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export type AiAssistantMessage = {
  id: string;
  role: 'bot' | 'user';
  text: string;
  links?: ChatbotLink[];
  thinking?: boolean;
};

export function AiMascot({ compact = false }: { compact?: boolean }) {
  return (
    <motion.div
      className={cn(
        'relative flex items-center justify-center',
        compact ? 'size-12' : 'size-14',
      )}
      animate={{ y: [0, -5, 0], rotate: [0, 1.5, 0, -1.5, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      aria-hidden='true'
    >
      <span
        className={cn(
          'absolute rounded-full bg-gray-400 dark:bg-gray-500',
          compact ? '-top-0.5 size-1.5' : '-top-1 size-2',
        )}
      />
      <span
        className={cn(
          'absolute w-px bg-gray-400 dark:bg-gray-500',
          compact ? '-top-1.5 h-2' : '-top-2 h-3',
        )}
      />
      <div
        className={cn(
          'relative flex flex-col items-center justify-center border border-gray-300 bg-gray-900 shadow-lg dark:border-gray-700 dark:bg-gray-100',
          compact
            ? 'size-10 gap-1.5 rounded-[0.9rem]'
            : 'size-12 gap-2 rounded-[1.1rem]',
        )}
      >
        <div className='flex items-center gap-2'>
          {[0, 1].map((eye) => (
            <motion.span
              key={eye}
              className={cn(
                'rounded-full bg-white dark:bg-gray-900',
                compact ? 'size-1.5' : 'size-2',
              )}
              animate={{ scaleY: [1, 1, 0.15, 1, 1] }}
              transition={{ duration: 3.8, repeat: Infinity, delay: eye * 0.05 }}
            />
          ))}
        </div>
        <span
          className={cn(
            'rounded-full bg-gray-400 dark:bg-gray-500',
            compact ? 'h-0.5 w-4' : 'h-1 w-5',
          )}
        />
      </div>
    </motion.div>
  );
}

const menuIcons: Record<ChatbotMenuId, LucideIcon> = {
  about: UserRound,
  skills: ChartNetwork,
  projects: FolderKanban,
  experience: BriefcaseBusiness,
  certifications: Award,
  contact: Mail,
  hire: Sparkles,
};

function MessageBubble({
  message,
  thinkingLabel,
}: {
  message: AiAssistantMessage;
  thinkingLabel: string;
}) {
  const isUser = message.role === 'user';

  return (
    <div className={isUser ? 'flex justify-end' : 'flex justify-start'}>
      <div
        className={
          isUser
            ? 'max-w-[86%] rounded-xl rounded-br-sm bg-gray-900 px-3 py-2 text-sm leading-relaxed text-white dark:bg-gray-100 dark:text-black'
            : 'max-w-[86%] rounded-xl rounded-bl-sm border border-gray-200 bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-700 dark:border-gray-800 dark:bg-[#171717] dark:text-gray-200'
        }
      >
        {message.thinking ? (
          <div className='flex items-center gap-2 text-gray-500 dark:text-gray-400' role='status'>
            <span>{thinkingLabel}</span>
            <span className='flex items-center gap-1' aria-hidden='true'>
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  className='size-1 rounded-full bg-current'
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: dot * 0.15 }}
                />
              ))}
            </span>
          </div>
        ) : (
          <p className='whitespace-pre-line'>{message.text}</p>
        )}
        {message.links && message.links.length > 0 && (
          <div className='mt-2 flex flex-wrap gap-1.5'>
            {message.links.map((link) => {
              const external = link.href.startsWith('http');

              return (
                <a
                  key={`${message.id}-${link.href}`}
                  href={link.href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noreferrer' : undefined}
                  className='inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-[#101010] dark:text-gray-200 dark:hover:bg-gray-800'
                >
                  {link.label}
                  {external && <ExternalLink aria-hidden='true' className='size-3' />}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function AiAssistantCard({
  copy,
  messages,
  input,
  introGreeting,
  introTitle,
  introDescription,
  thinkingLabel,
  bodyRef,
  onInputChange,
  onMenuSelect,
  onReset,
  onClose,
  onSubmit,
  submitting = false,
}: {
  copy: ChatbotCopy;
  messages: AiAssistantMessage[];
  input: string;
  introGreeting: string;
  introTitle: string;
  introDescription: string;
  thinkingLabel: string;
  bodyRef: RefObject<HTMLDivElement | null>;
  onInputChange: (value: string) => void;
  onMenuSelect: (id: ChatbotMenuId) => void;
  onReset: () => void;
  onClose: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitting?: boolean;
}) {
  const isIntroduction = messages.length === 1;

  const quickActions = (
    <div className='flex flex-wrap items-center justify-center gap-2'>
      {copy.menus.map((menu) => {
        const Icon = menuIcons[menu.id];

        return (
          <Button
            key={menu.id}
            type='button'
            variant='secondary'
            size='sm'
            onClick={() => onMenuSelect(menu.id)}
            className='h-7 gap-1.5 rounded-md px-2.5 text-xs'
          >
            <Icon aria-hidden='true' data-icon='inline-start' className='size-3.5' />
            {menu.label}
          </Button>
        );
      })}
    </div>
  );

  return (
    <Card
      className={cn(
        'flex w-[calc(100vw-24px)] max-w-[350px] flex-col gap-3 overflow-hidden p-3 shadow-2xl shadow-black/10 dark:shadow-black/40',
        isIntroduction
          ? 'max-h-[calc(100dvh-88px)]'
          : 'h-[min(520px,calc(100dvh-104px))] min-h-[390px]',
      )}
    >
      <CardHeader className='flex-row items-center justify-between p-0'>
        <Badge variant='secondary' className='gap-1.5 font-medium'>
          <Sparkles aria-hidden='true' className='size-3' />
          {copy.assistantName}
        </Badge>
        <div className='flex items-center gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='size-8 text-gray-500'
            onClick={onReset}
            aria-label={copy.resetLabel}
          >
            <RotateCcw aria-hidden='true' className='size-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='size-8 text-gray-500'
            onClick={onClose}
            aria-label={copy.closeLabel}
          >
            <X aria-hidden='true' className='size-4' />
          </Button>
        </div>
      </CardHeader>

      <CardContent className='flex min-h-0 flex-1 flex-col overflow-y-auto p-0'>
        {isIntroduction ? (
          <div className='flex flex-col items-center gap-3 px-1 py-2 text-center sm:px-4'>
            <AiMascot />

            <div className='flex max-w-sm flex-col gap-2.5'>
              <div className='flex flex-col gap-1'>
                <h2 className='text-lg font-medium text-gray-500 dark:text-gray-400'>
                  {introGreeting}
                </h2>
                <h3 className='text-lg font-semibold tracking-tight text-gray-950 dark:text-gray-50'>
                  {introTitle}
                </h3>
              </div>
              <p className='text-sm leading-relaxed text-gray-500 dark:text-gray-400'>
                {introDescription}
              </p>
            </div>

            {quickActions}
          </div>
        ) : (
          <div
            ref={bodyRef}
            className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 py-2'
            aria-live='polite'
          >
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                thinkingLabel={thinkingLabel}
              />
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className='flex-col items-stretch gap-3 p-0'>
        {!isIntroduction && quickActions}

        <form
          onSubmit={onSubmit}
          className='overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#101010]'
        >
          <div className='relative'>
            <Textarea
              value={input}
              onChange={(event) => onInputChange(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={copy.inputPlaceholder}
              className='min-h-20 resize-none rounded-none border-0 py-3 pr-14 shadow-none focus-visible:ring-0'
            />
            <Button
              type='submit'
              size='icon'
              className='absolute bottom-3 right-3 size-8'
              disabled={!input.trim() || submitting}
              aria-label={copy.sendLabel}
            >
              <Send aria-hidden='true' className='size-4' />
            </Button>
          </div>

        </form>
      </CardFooter>
    </Card>
  );
}
