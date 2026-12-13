import { Dock } from "@/components/dock";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-28 bg-gradient-to-t from-black from-25% to-transparent"
      />
      <Dock />
      {children}
    </>
  );
}
