import { notFound } from "next/navigation";
import { CaseView } from "@/components/CaseView";
import { CASES, getCase } from "@/lib/engine";
export const generateStaticParams = () => CASES.map((c) => ({ id: c.case_id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) { return { title: `${(await params).id} case` }; }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getCase(id)) notFound();
  return <CaseView id={id} />;
}
