'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  getDictionary,
  type Dictionary,
  type Locale,
} from '@/lib/dictionaries';

export const LOCALE_COOKIE = 'locale';
const LOCALE_STORAGE = 'locale';

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: Dictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function persist(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_STORAGE, locale);
  } catch {
    // localStorage may be unavailable (private mode) — ignore.
  }
  // Cookie lets the server render the right language on the next request.
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${
    60 * 60 * 24 * 365
  }; samesite=lax`;
}

/**
 * Provides the active locale + its dictionary to the client tree.
 *
 * `initialLocale` comes from the server (read from the cookie) so the first
 * render already matches the user's choice and there is no hydration flash.
 */
export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // Keep <html lang> in sync for accessibility / SEO.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      persist(next);
      // Server components (home/about/uses/contact/detail pages) read the
      // locale from the cookie at request time. Refresh re-renders them with
      // the new language without a full page reload.
      router.refresh();
    },
    [router],
  );

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === 'en' ? 'id' : 'en';
      persist(next);
      router.refresh();
      return next;
    });
  }, [router]);

  return (
    <I18nContext.Provider
      value={{ locale, setLocale, toggleLocale, t: getDictionary(locale) }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an <I18nProvider>');
  }
  return ctx;
}
