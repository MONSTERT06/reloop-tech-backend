import { DisputeView } from "@/components/community/disputes";
import { CustomerGate } from "@/components/community/customer-nav";
export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerGate><DisputeView id={id} mode="buyer" /></CustomerGate>;
}
