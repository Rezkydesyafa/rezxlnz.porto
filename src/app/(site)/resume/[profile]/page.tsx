import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site-url';
import { ResumePageContent } from '../page';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ profile: string }>;
}): Promise<Metadata> {
  const { profile } = await params;

  return {
    title: `Resume - ${profile}`,
    alternates: {
      canonical: absoluteUrl(`/resume/${profile}`),
    },
  };
}

export default async function ResumeProfilePage({
  params,
}: {
  params: Promise<{ profile: string }>;
}) {
  const { profile } = await params;
  return <ResumePageContent profileSlug={profile} />;
}
