import type { Metadata } from 'next';
import { Sheet } from '@/components/Sheet';

export const metadata: Metadata = {
  title: 'Shared Character Sheet — Grimoire',
  robots: { index: false, follow: false },
};

export default async function SharedCharacterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <Sheet mode="shared" shareToken={token} />;
}
