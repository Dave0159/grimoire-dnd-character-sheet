import { Sheet } from '@/components/Sheet';

export default async function CharacterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Sheet mode="owner" characterId={id} />;
}
