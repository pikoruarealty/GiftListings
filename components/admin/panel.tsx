/** A titled block of the admin, closed until opened so a long page stays scannable. */
export function Panel({
  title,
  note,
  open,
  children,
}: {
  title: string;
  note?: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={open} className="border-b border-outline-variant pb-md">
      <summary className="flex min-h-[44px] cursor-pointer items-center gap-sm text-title-lg text-on-surface">
        {title}
        {note ? <span className="text-label-md text-on-surface-variant">{note}</span> : null}
      </summary>
      <div className="flex flex-col gap-lg pt-md">{children}</div>
    </details>
  );
}
