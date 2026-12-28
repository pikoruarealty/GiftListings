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
        'flex flex-col items-center gap-sm rounded-lg bg-surface-container-low px-lg py-14 text-center',
        className,
      )}
    >
      <h2 className="text-headline-md text-on-surface">{title}</h2>
      {description ? (
        <p className="max-w-[24rem] text-body-md text-on-surface-variant">{description}</p>
      ) : null}
      {action ? <div className="mt-sm">{action}</div> : null}
    </div>
  );
}
