import "~/styles/prose.css";

import { NavbarMobileProvider } from "~/components/nav-mobile";

import { Navbar } from "~/components/nav-bar";
import { Sidebar } from "~/components/side-bar";
import { getDocsChannel } from "~/config/docs-channels";

export default async function Layout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ slug?: string[] }>;
}>) {
  const { slug } = await params;
  const { channel, pageSlug } = getDocsChannel(slug);

  return (
    <div className="font-calling-code pt-16">
      <NavbarMobileProvider>
        <Navbar channel={channel} pageSlug={pageSlug} />
        <main className="relative flex grow flex-row">
          <div className="md:mr-67 lg:mr-71.5">
            <Sidebar channel={channel} />
          </div>
          {children}
        </main>
      </NavbarMobileProvider>
    </div>
  );
}
