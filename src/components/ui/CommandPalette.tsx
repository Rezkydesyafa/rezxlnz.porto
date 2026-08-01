'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  FolderGit2,
  PenLine,
  Home,
  User,
  Award,
  FileText,
  Wrench,
  Mail,
  CornerDownLeft,
} from 'lucide-react';
import type { SearchItem } from '@/app/api/search/route';
import { useI18n } from '@/components/I18nProvider';
import { RESUME_ENABLED } from '@/lib/resume-config';

interface NavItem {
  type: 'nav';
  title: string;
  href: string;
  icon: React.ElementType;
}

type Result =
  | NavItem
  | (SearchItem & { icon: React.ElementType });

export default function CommandPalette() {
  const router = useRouter();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const NAV_ITEMS: NavItem[] = [
    { type: 'nav', title: t.sidebar.home, href: '/', icon: Home },
    { type: 'nav', title: t.sidebar.about, href: '/about', icon: User },
    {
      type: 'nav',
      title: t.sidebar.projects,
      href: '/projects',
      icon: FolderGit2,
    },
    {
      type: 'nav',
      title: t.sidebar.achievements,
      href: '/achievements',
      icon: Award,
    },
    {
      type: 'nav',
      title: t.sidebar.writings,
      href: '/writings',
      icon: PenLine,
    },
    ...(RESUME_ENABLED
      ? [{
          type: 'nav' as const,
          title: t.sidebar.resume,
          href: '/resume',
          icon: FileText,
        }]
      : []),
    { type: 'nav', title: t.sidebar.uses, href: '/uses', icon: Wrench },
    { type: 'nav', title: t.sidebar.contact, href: '/contact', icon: Mail },
  ];

  // SSR-safe "are we on the client?" flag without a setState-in-effect.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const openCmd = () => {
    setQuery('');
    setActive(0);
    setOpen(true);
  };

  // Global shortcut: Cmd/Ctrl+K toggles, "/" opens when not typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => {
          if (!o) {
            setQuery('');
            setActive(0);
          }
          return !o;
        });
      } else if (
        e.key === '/' &&
        !open &&
        !['INPUT', 'TEXTAREA'].includes(
          (e.target as HTMLElement)?.tagName ?? '',
        )
      ) {
        e.preventDefault();
        openCmd();
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Allow any element (e.g. the sidebar search button) to open the palette.
  useEffect(() => {
    const onOpen = () => openCmd();
    window.addEventListener('open-command-palette', onOpen);
    return () => window.removeEventListener('open-command-palette', onOpen);
  }, []);

  // Reload the search index every time the palette opens so admin edits are
  // reflected without waiting for a client-side cache to expire.
  useEffect(() => {
    let alive = true;

    if (open) {
      setLoaded(false);
      fetch('/api/search', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (alive) setItems(d.items ?? []);
        })
        .catch(() => {
          if (alive) setItems([]);
        })
        .finally(() => {
          if (alive) setLoaded(true);
        });
    }

    // Focus the input shortly after opening (DOM side effect, not state).
    if (open) {
      const id = setTimeout(() => inputRef.current?.focus(), 20);
      return () => {
        alive = false;
        clearTimeout(id);
      };
    }

    return () => {
      alive = false;
    };
  }, [open]);

  // Lock background scroll while open.
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    const content: Result[] = items.map((i) => ({
      ...i,
      icon: i.type === 'project' ? FolderGit2 : PenLine,
    }));
    const all: Result[] = [...NAV_ITEMS, ...content];
    if (!q) return all;
    return all.filter((r) => {
      const haystack =
        r.type === 'nav'
          ? r.title
          : `${r.title} ${r.description} ${r.tags.join(' ')}`;
      return haystack.toLowerCase().includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, query, t]);

  // Clamp the highlighted index during render instead of in an effect.
  const activeIndex =
    results.length === 0 ? 0 : Math.min(active, results.length - 1);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(Math.min(activeIndex + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const sel = results[activeIndex];
      if (sel) go(sel.href);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className='fixed inset-0 z-[100] flex items-start justify-center p-4 pt-[15vh]'>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className='absolute inset-0 bg-black/40 backdrop-blur-sm'
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className='relative w-full max-w-lg overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] shadow-2xl'
          >
            <div className='flex items-center gap-3 border-b border-gray-100 dark:border-gray-800 px-4'>
              <Search className='h-4 w-4 shrink-0 text-gray-400' />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onInputKey}
                placeholder='Search projects, writings, pages…'
                className='w-full bg-transparent py-3.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none'
              />
              <kbd className='hidden sm:block rounded border border-gray-200 dark:border-gray-700 px-1.5 py-0.5 text-[10px] font-mono text-gray-400'>
                ESC
              </kbd>
            </div>

            <div className='max-h-[50vh] overflow-y-auto p-2'>
              {!loaded ? (
                <p className='px-3 py-6 text-center text-xs text-gray-400'>
                  Loading…
                </p>
              ) : results.length === 0 ? (
                <p className='px-3 py-6 text-center text-xs text-gray-400'>
                  No results for &ldquo;{query}&rdquo;
                </p>
              ) : (
                results.map((r, i) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={`${r.href}-${i}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(r.href)}
                      className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                        activeIndex === i
                          ? 'bg-gray-100 dark:bg-gray-800'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-900'
                      }`}
                    >
                      <Icon className='h-4 w-4 shrink-0 text-gray-400' />
                      <span className='min-w-0 flex-1'>
                        <span className='block truncate text-sm text-gray-900 dark:text-gray-100'>
                          {r.title}
                        </span>
                        {r.type !== 'nav' && r.description && (
                          <span className='block truncate text-xs text-gray-400'>
                            {r.description}
                          </span>
                        )}
                      </span>
                      <span className='shrink-0 text-[10px] font-mono uppercase tracking-widest text-gray-300 dark:text-gray-600'>
                        {r.type}
                      </span>
                      {activeIndex === i && (
                        <CornerDownLeft className='h-3.5 w-3.5 shrink-0 text-gray-400' />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
