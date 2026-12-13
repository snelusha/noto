"use client";

import * as React from "react";

import Link from "next/link";

import { AnimatePresence, MotionConfig, motion } from "motion/react";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Menu11Icon } from "@hugeicons/core-free-icons";

import { usePathname } from "next/navigation";
import { useHotkeys } from "react-hotkeys-hook";

import { AsideLink } from "~/components/aside-link";

import { config } from "~/config";
import { docsChannels, docsHref } from "~/config/docs-channels";

import { cn } from "~/styles/utils";

import type { DocsChannel } from "~/config/docs-channels";

export interface NavbarMobileContextProps {
  isOpen: boolean;
  toggle: () => void;
}

export const NavbarMobileContext = React.createContext<NavbarMobileContextProps | undefined>(
  undefined,
);

export function NavbarMobileProvider({ children }: React.PropsWithChildren) {
  const [isOpen, setIsOpen] = React.useState(false);

  const toggle = React.useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  useHotkeys("escape", () => isOpen && setIsOpen(false));

  return (
    <NavbarMobileContext.Provider value={{ isOpen, toggle }}>
      {children}
    </NavbarMobileContext.Provider>
  );
}

export function useNavbarMobile() {
  const context = React.useContext(NavbarMobileContext);
  if (!context) throw new Error("useNavbarMobile must be used within a NavbarMobileProvider");
  return context;
}

export function NavbarMobileButton() {
  const { toggle } = useNavbarMobile();

  return (
    <button className="block overflow-hidden outline-none md:hidden" type="button" onClick={toggle}>
      <HugeiconsIcon className="size-4" icon={Menu11Icon} strokeWidth={1.5} />
    </button>
  );
}

function getDefaultOpenSections(
  pathname: string,
  contents: typeof config.docs.contents,
): Set<number> {
  const defaultValue = contents.findIndex((content) =>
    content.list.some((item) => item.href === pathname),
  );
  return defaultValue === -1 ? new Set() : new Set([defaultValue]);
}

export function NavbarMobile({ channel, pageSlug }: { channel: DocsChannel; pageSlug: string[] }) {
  const pathname = usePathname();
  const pagePath = pageSlug.join("/") || "introduction";
  const contents = React.useMemo(
    () =>
      config.docs.contents.map((content) => ({
        ...content,
        list: content.list.map((item) => ({
          ...item,
          href: docsHref(channel, item.href.replace(/^\/docs\//, "")),
        })),
      })),
    [channel],
  );

  const { isOpen, toggle } = useNavbarMobile();

  const [openSections, setOpenSections] = React.useState<Set<number>>(() =>
    getDefaultOpenSections(pathname, contents),
  );

  const toggleSection = (index: number) =>
    setOpenSections((prev) => {
      const set = new Set(prev);
      if (set.has(index)) {
        set.delete(index);
      } else {
        set.add(index);
      }
      return set;
    });

  return (
    <div
      className={cn(
        "bg-background fixed inset-x-0 top-[50px] z-100 grid transform-gpu grid-rows-[0fr] transition-all duration-300 md:hidden",
        isOpen && "grid-rows-[1fr] border-b shadow-lg",
      )}
    >
      <div
        className={cn(
          "no-scrollbar flex max-h-[80vh] min-h-0 flex-col gap-4 overflow-y-auto mask-[linear-gradient(to_top,transparent,white_40px)] transition-all duration-300",
          isOpen ? "pt-5 pb-2" : "invisible",
        )}
      >
        <MotionConfig transition={{ duration: 0.4, type: "spring", bounce: 0 }}>
          <div className="flex flex-col divide-y">
            <div className="flex items-center justify-between px-6 py-4">
              <div className="flex gap-2 text-sm">
                <Link
                  className={channel === "stable" ? "text-foreground" : "text-muted-foreground"}
                  href={docsHref("stable", pagePath)}
                  onClick={toggle}
                >
                  [stable]
                </Link>
                <Link
                  className={channel === "beta" ? "text-foreground" : "text-muted-foreground"}
                  href={docsHref("beta", pagePath)}
                  onClick={toggle}
                >
                  [beta]
                </Link>
              </div>
              <span className="text-muted-foreground text-sm">
                v{docsChannels[channel].version}
              </span>
            </div>
            {contents.map((content, index) => (
              <div key={content.title} className="px-6 py-4">
                <button
                  className="flex w-full items-center text-start hover:underline"
                  type="button"
                  onClick={() => toggleSection(index)}
                >
                  <span className="grow">{content.title}</span>
                  <motion.div animate={{ rotate: openSections.has(index) ? 180 : 0 }}>
                    <HugeiconsIcon
                      className="size-4 shrink-0 transition-transform"
                      icon={ArrowDown01Icon}
                      strokeWidth={1.5}
                    />
                  </motion.div>
                </button>
                <AnimatePresence initial={false}>
                  {openSections.has(index) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="relative overflow-hidden"
                    >
                      <motion.div className="flex flex-col gap-2.5 px-4 pt-4">
                        {content.list.map((item) => (
                          <div key={item.title}>
                            <AsideLink href={item.href} onClick={toggle}>
                              {item.title}
                            </AsideLink>
                          </div>
                        ))}
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </MotionConfig>
      </div>
    </div>
  );
}
