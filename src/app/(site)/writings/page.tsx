import { getWritings } from '@/lib/content/writings';
import { getServerLocale } from '@/lib/i18n-server';
import WritingsClient from './WritingsClient';

export const metadata = {
  title: 'Writing - Mohamad Dwi Rezky Desyafa',
  description: 'Selected works and experiments.',
};

export const dynamic = 'force-dynamic';

export default async function WritingsPage() {
  const locale = await getServerLocale();
  const writings = await getWritings(locale);
  return <WritingsClient initialWritings={writings} />;
}
