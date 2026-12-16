import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LocalServicePage, localPageMetadata } from "@/components/LocalServicePage";
import { getPrestonPage, prestonPages } from "@/lib/prestonPages";

export const dynamicParams = false;

export function generateStaticParams() {
  return prestonPages.map((page) => ({ slug: page.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getPrestonPage((await params).slug);
  return page ? localPageMetadata(page, "preston") : {};
}

export default async function Page({ params }: Props) {
  const page = getPrestonPage((await params).slug);
  if (!page) notFound();
  return <LocalServicePage page={page} areaSlug="preston" pages={prestonPages} />;
}
