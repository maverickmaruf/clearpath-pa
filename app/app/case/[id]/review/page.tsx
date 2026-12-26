import { notFound } from "next/navigation";
import { Review } from "@/components/CaseSteps";
import { CASES, getCase } from "@/lib/engine";
export const generateStaticParams = () => CASES.map((c) => ({ id: c.case_id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) { return { title: `${(await params).id} review` }; }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getCase(id)) notFound();
  return <Review id={id} />;
}
