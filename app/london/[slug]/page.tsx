import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LocalServicePage, localPageMetadata } from "@/components/LocalServicePage";
import { getLondonPage, londonPages } from "@/lib/londonPages";

export const dynamicParams = false;

export function generateStaticParams() {
  return londonPages.map((page) => ({ slug: page.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getLondonPage((await params).slug);
  return page ? localPageMetadata(page, "london") : {};
}

export default async function Page({ params }: Props) {
  const page = getLondonPage((await params).slug);
  if (!page) notFound();
  return <LocalServicePage page={page} areaSlug="london" pages={londonPages} />;
}
