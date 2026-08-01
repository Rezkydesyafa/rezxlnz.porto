'use client';

import { useEffect, useState } from 'react';
import BrandedLoader from '@/components/ui/BrandedLoader';

const englishWelcomeWords = [
  'welcome',
  'hola!',
  'Haii 🖐️',
  'AI engineering',
  'digital solutions',
];

const indonesianWelcomeWords = [
  'selamat datang',
  'hola!',
  'Haii 🖐️',
  'AI engineering',
  'solusi digital',
];

export default function WelcomeLoader({ label }: { label: string }) {
  const [mounted, setMounted] = useState(true);
  const [visible, setVisible] = useState(true);
  const words = label === 'Selamat datang'
    ? indonesianWelcomeWords
    : englishWelcomeWords;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const hideTimer = window.setTimeout(() => setVisible(false), 3000);
    const removeTimer = window.setTimeout(() => {
      setMounted(false);
      document.body.style.overflow = previousOverflow;
    }, 3350);

    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(removeTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-[200] bg-white text-gray-900 transition-opacity duration-300 dark:bg-[#0a0a0a] dark:text-gray-100 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!visible}
    >
      <BrandedLoader label={label} words={words} fullScreen />
    </div>
  );
}
