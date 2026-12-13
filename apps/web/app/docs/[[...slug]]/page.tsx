import { notFound } from "next/navigation";

import { MDXContent } from "@content-collections/mdx/react";

import { AnchorProvider } from "~/components/toc";
import { TOCMobile } from "~/components/toc-mobile";
import { TOCDesktop } from "~/components/toc-desktop";
import { ScrollToAnchor } from "~/components/scroll-to-anchor";

import { components } from "~/components/mdx-components";
import { getDocsChannel } from "~/config/docs-channels";

import { allDocs } from "content-collections";

interface PageProps {
  params: Promise<{ slug?: string[] }>;
}

export async function generateStaticParams() {
  return allDocs.map((doc) => ({
    slug: doc.channel === "beta" ? ["beta", ...doc.slugs] : doc.slugs,
  }));
}

function findDoc(slug?: string[]) {
  const { channel, pageSlug } = getDocsChannel(slug);

  return allDocs.find(
    (doc) =>
      doc.channel === channel &&
      doc.slugs.length === pageSlug.length &&
      doc.slugs.every((value: string, index: number) => value === pageSlug[index]),
  );
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;

  if (!slug) return notFound();

  const doc = findDoc(slug);
  if (!doc) return notFound();

  return {
    title: doc.title,
    description: doc.description,
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;

  if (!slug) return notFound();

  const doc = findDoc(slug);
  if (!doc) return notFound();

  return (
    <AnchorProvider toc={doc.toc}>
      <div className="flex w-full min-w-0 flex-col">
        <TOCMobile />
        <div className="flex w-full max-w-215 min-w-0 grow flex-col gap-6 px-6 pt-8 pb-20 xl:mx-auto xl:px-12 xl:pt-10">
          {doc.channel === "beta" && (
            <div className="font-calling-code w-full border border-amber-200 bg-amber-100/70 px-4 py-3 text-sm text-amber-950">
              You are viewing beta documentation. Features may change before @snelusha/noto 2.0.
            </div>
          )}
          <h1 className="text-3xl font-medium">{doc.title}</h1>
          <article className="prose">
            <MDXContent code={doc.mdx} components={components} />
          </article>
        </div>
      </div>
      <TOCDesktop />
      <ScrollToAnchor />
    </AnchorProvider>
  );
}
