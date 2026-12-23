import { SITE } from '@/lib/config/site';

/** The frame of every signed-out admin screen. */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-[24rem] flex-col justify-center gap-lg px-lg py-xl"
    >
      <div>
        <p className="text-label-md text-on-surface-variant">{SITE.name} admin</p>
        <h1 className="text-headline-lg text-on-surface">{title}</h1>
      </div>
      {children}
    </main>
  );
}
