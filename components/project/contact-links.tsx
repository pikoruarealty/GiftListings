import { Phone } from 'lucide-react';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { buttonVariants } from '@/components/ui/button';
import { telHref, whatsappHref, type Reach } from '@/lib/config/site';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/** Call and WhatsApp go straight to PIKORUA: the advisor tier needs no form. */

export function CallLink({
  label = 'Call',
  iconOnly = false,
  variant = 'secondary',
  accessibleName,
  className,
  to,
  project,
}: {
  /** Another number than PIKORUA's main one. */
  to?: Reach;
  /** The project's slug, where the page's address does not say it: the tap is counted with it. */
  project?: string;
  label?: React.ReactNode;
  iconOnly?: boolean;
  variant?: 'primary' | 'secondary';
  accessibleName?: string;
  className?: string;
}) {
  const t = useT();
  return (
    <a
      href={telHref(to?.phoneE164)}
      data-project={project}
      aria-label={accessibleName ?? (iconOnly && typeof label === 'string' ? t(label) : undefined)}
      className={cn(buttonVariants({ variant, size: iconOnly ? 'icon' : 'md' }), className)}
    >
      <Phone className="size-4" aria-hidden="true" />
      {iconOnly ? null : typeof label === 'string' ? t(label) : label}
    </a>
  );
}

/** The logo with a short label, or the logo alone beside other icon buttons in tight rows. */
export function WhatsAppLink({
  message,
  label = 'Chat',
  about,
  iconOnly = false,
  className,
  to,
}: {
  to?: Reach;
  message: string;
  label?: string;
  /** Added for screen readers, e.g. the unit type. */
  about?: string;
  iconOnly?: boolean;
  className?: string;
}) {
  const t = useT();
  return (
    <a
      href={whatsappHref(message, to?.whatsappE164)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${
        about ? t('{action} about {subject}', { action: t(label), subject: about }) : t(label)
      } WhatsApp (${t('opens in a new tab')})`}
      className={cn(
        buttonVariants({ variant: 'secondary', size: iconOnly ? 'icon' : 'md' }),
        'gap-xs border-positive text-positive hover:bg-positive-container',
        !iconOnly && 'px-sm',
        className,
      )}
    >
      <WhatsAppIcon className="size-5" />
      {iconOnly ? null : t(label)}
    </a>
  );
}
