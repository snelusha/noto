import Link from "next/link";

import { DocsVersionSelector } from "~/components/docs-version-selector";
import { NavbarMobile, NavbarMobileButton } from "~/components/nav-mobile";
import { Logo } from "~/components/logo";

import type { DocsChannel } from "~/config/docs-channels";

export function Navbar({ channel, pageSlug }: { channel: DocsChannel; pageSlug: string[] }) {
  return (
    <div className="bg-background/90 fixed inset-x-0 top-0 z-50 flex flex-col backdrop-blur-md">
      <nav className="top-0 flex h-16 grid-cols-12 items-center justify-between md:grid md:border-b">
        <div className="flex h-full shrink-0 items-center px-6 md:col-span-2 md:w-[268px] md:border-r lg:w-[286px]">
          <Link href="/" className="text-muted-foreground text-lg">
            <div className="flex items-center gap-2.5 font-medium">
              <Logo className="text-foreground w-6" />
              <span>
                @snelusha/<span className="text-foreground">noto</span>
              </span>
            </div>
          </Link>
        </div>
        <div className="relative flex w-full items-center justify-end px-6 md:col-span-10">
          <div className="hidden md:block">
            <DocsVersionSelector channel={channel} pageSlug={pageSlug} />
          </div>
          <NavbarMobileButton />
        </div>
      </nav>
      <NavbarMobile channel={channel} pageSlug={pageSlug} />
    </div>
  );
}
