export type DocsChannel = "stable" | "beta";

export const docsChannels = {
  stable: {
    label: "Stable",
    version: "1.3.9",
    basePath: "/docs",
  },
  beta: {
    label: "Beta",
    version: "2.0.0-beta",
    basePath: "/docs/beta",
  },
} as const;

export function getDocsChannel(slug?: string[]): {
  channel: DocsChannel;
  pageSlug: string[];
} {
  if (slug?.[0] === "beta") return { channel: "beta", pageSlug: slug.slice(1) };
  return { channel: "stable", pageSlug: slug ?? [] };
}

export function docsHref(channel: DocsChannel, path = "introduction") {
  const basePath = docsChannels[channel].basePath;
  return path ? `${basePath}/${path}` : basePath;
}
