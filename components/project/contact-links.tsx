import { Phone } from 'lucide-react';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { buttonVariants } from '@/components/ui/button';
import { telHref, whatsappHref } from '@/lib/config/site';
import { cn } from '@/lib/utils';

/** Call and WhatsApp go straight to PIKORUA: the advisor tier needs no form. */

export function CallLink({
  label = 'Call',
  iconOnly = false,
  variant = 'secondary',
  accessibleName,
  className,
}: {
  label?: React.ReactNode;
  iconOnly?: boolean;
  variant?: 'primary' | 'secondary';
  accessibleName?: string;
  className?: string;
}) {
  return (
    <a
      href={telHref()}
      aria-label={accessibleName ?? (iconOnly && typeof label === 'string' ? label : undefined)}
      className={cn(buttonVariants({ variant, size: iconOnly ? 'icon' : 'md' }), className)}
    >
      <Phone className="size-4" aria-hidden="true" />
      {iconOnly ? null : label}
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
}: {
  message: string;
  label?: string;
  /** Added for screen readers, e.g. the unit type. */
  about?: string;
  iconOnly?: boolean;
  className?: string;
}) {
  return (
    <a
      href={whatsappHref(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}${about ? ` about ${about}` : ''} on WhatsApp (opens in a new tab)`}
      className={cn(
        buttonVariants({ variant: 'secondary', size: iconOnly ? 'icon' : 'md' }),
        'gap-xs border-positive text-positive hover:bg-positive-container',
        !iconOnly && 'px-sm',
        className,
      )}
    >
      <WhatsAppIcon className="size-5" />
      {iconOnly ? null : label}
    </a>
  );
}
