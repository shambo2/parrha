import type { Metadata } from "next";
import { BrandLockup, Theme } from "@/components/ui";
import { ConnectView } from "@/components/connect/ConnectView";

export const metadata: Metadata = { title: "Where your network comes from", robots: { index: false } };

export default function ConnectPage() {
  return (
    <Theme theme="auto" root data-arcs="off" className="flex justify-center px-4 pb-10 pt-[max(2.5rem,10vh)] sm:px-8 2xl:pb-6 2xl:pt-8">
      {/* Two "More sources" columns at 1280+; at 1536+ the buyers sit left of three source columns so the page fits one 1080p screen. */}
      <main className="w-full max-w-5xl 2xl:max-w-[110rem]">
        <p className="mx-auto mb-5 max-w-xl px-1 2xl:mx-0 2xl:max-w-none">
          <BrandLockup size="lead" />
        </p>
        <ConnectView />
      </main>
    </Theme>
  );
}
