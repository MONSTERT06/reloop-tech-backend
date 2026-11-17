import { AdviceArticle } from "@/components/discovery/advice-library";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <AdviceArticle slug={slug} />;
}
