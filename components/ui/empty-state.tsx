import { cn } from '@/lib/utils';

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-sm rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest px-lg py-2xl text-center',
        className,
      )}
    >
      <h2 className="text-title-lg text-on-surface">{title}</h2>
      {description ? (
        <p className="max-w-[24rem] text-body-md text-on-surface-variant">{description}</p>
      ) : null}
      {action ? <div className="mt-sm">{action}</div> : null}
    </div>
  );
}
