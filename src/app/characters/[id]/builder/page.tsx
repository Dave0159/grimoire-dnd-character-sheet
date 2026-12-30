import type { Metadata } from 'next';
import { CharacterBuilder } from '@/components/CharacterBuilder';

export const metadata: Metadata = {
  title: 'Character Builder — Grimoire',
  robots: { index: false, follow: false },
};

/** Owner-only route: the builder loads the character through the owner-only RLS policy. */
export default async function CharacterBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CharacterBuilder characterId={id} />;
}
