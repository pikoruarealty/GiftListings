import { useT } from '@/i18n/t';

/** The dark room before its pictures arrive, the same height, so nothing jumps. */
export default function Loading() {
  const t = useT();
  return (
    <div
      className="min-h-[640px] bg-indigo lg:min-h-[calc(100svh-68px)]"
      aria-busy="true"
      aria-label={t('Loading projects')}
    />
  );
}
