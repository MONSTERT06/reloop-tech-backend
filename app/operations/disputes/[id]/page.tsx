import { DisputeView } from "@/components/community/disputes";
export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DisputeView id={id} mode="inspector" />;
}
