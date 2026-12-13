"use client";

import Link from "next/link";

import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { docsChannels, docsHref } from "~/config/docs-channels";

import type { DocsChannel } from "~/config/docs-channels";

const channelOrder: DocsChannel[] = ["stable", "beta"];

export function DocsVersionSelector({
  channel,
  pageSlug,
}: {
  channel: DocsChannel;
  pageSlug: string[];
}) {
  const pagePath = pageSlug.join("/") || "introduction";
  const current = docsChannels[channel];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex items-center gap-1 rounded-sm text-sm transition-colors outline-none focus-visible:ring-[3px]">
        <span>v{current.version}</span>
        <HugeiconsIcon className="size-3.5" icon={ArrowDown01Icon} strokeWidth={1.5} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {channelOrder.map((key) => {
          const item = docsChannels[key];
          const active = key === channel;

          return (
            <DropdownMenuItem key={key} asChild>
              <Link className="flex w-full items-center gap-2" href={docsHref(key, pagePath)}>
                <HugeiconsIcon
                  className={active ? "size-4" : "size-4 opacity-0"}
                  icon={Tick02Icon}
                  strokeWidth={1.5}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm">v{item.version}</span>
                  <span
                    className={
                      key === "beta" ? "text-xs text-amber-700" : "text-muted-foreground text-xs"
                    }
                  >
                    {key === "beta" ? "Prerelease" : "Latest stable"}
                  </span>
                </span>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
