import 'server-only';

import { cookies } from 'next/headers';
import { getDictionary, type Dictionary, type Locale } from '@/lib/dictionaries';
import { DEFAULT_LOCALE, I18N_ENABLED } from '@/lib/i18n-config';

export const LOCALE_COOKIE = 'locale';

/** Reads the active locale from the request cookie (defaults to 'en'). */
export async function getServerLocale(): Promise<Locale> {
  if (!I18N_ENABLED) return DEFAULT_LOCALE;
  const store = await cookies();
  return store.get(LOCALE_COOKIE)?.value === 'id' ? 'id' : 'en';
}

/** Returns the dictionary for the current request's locale. */
export async function getServerDictionary(): Promise<Dictionary> {
  return getDictionary(await getServerLocale());
}
