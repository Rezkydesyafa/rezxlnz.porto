import { notFound } from 'next/navigation';
import {
  getWritingAdmin,
  getWritingTranslationAdmin,
} from '@/lib/admin/queries';
import WritingForm from '../WritingForm';

export const dynamic = 'force-dynamic';

export default async function EditWritingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const writing = await getWritingAdmin(id);
  if (!writing) notFound();
  const translation = await getWritingTranslationAdmin(id);

  return <WritingForm writing={writing} translation={translation} />;
}
