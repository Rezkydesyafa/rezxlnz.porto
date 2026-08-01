'use client';

import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);

const defaultWords = [
  'backend engineering',
  'AI engineering',
  'fullstack development',
  'selected projects',
  'technical writings',
  'digital solutions',
];

const splitIntoGraphemes = (word: string) =>
  Array.from(
    new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word),
    ({ segment }) => segment,
  );

interface WordLoaderProps {
  words?: string[];
  className?: string;
}

const WordLoader: React.FC<WordLoaderProps> = ({
  words = defaultWords,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const timeline = gsap.timeline({ repeat: -1 });
      const wordDelay = 0.3;
      const wordDuration = 0.8;

      words.forEach((_, index) => {
        const startTime = index * (wordDuration + wordDelay);
        const characters = `.word-${index} .char`;

        timeline.fromTo(
          characters,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.4,
            stagger: 0.04,
            ease: 'power2.out',
          },
          startTime,
        );

        timeline.to(
          characters,
          {
            opacity: 0,
            y: -5,
            duration: 0.4,
            stagger: 0.04,
            ease: 'power2.in',
          },
          startTime + 0.5,
        );
      });
    },
    { scope: containerRef, dependencies: [words] },
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex w-full flex-col items-center justify-center gap-y-6',
        className,
      )}
    >
      <div
        className='relative flex h-12 w-full max-w-full items-center justify-center overflow-hidden px-4'
        aria-live='polite'
        aria-label='Loading portfolio'
      >
        {words.map((word, index) => (
          <span
            key={`${word}-${index}`}
            className={`word-${index} pointer-events-none absolute flex max-w-full gap-x-1 whitespace-nowrap text-center text-xl font-bold tracking-wider text-gray-900 dark:text-gray-100`}
          >
            {splitIntoGraphemes(word).map((char, charIndex) => (
              <span
                key={`${char}-${charIndex}`}
                className='char opacity-0'
              >
                {char}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
};

export default WordLoader;
