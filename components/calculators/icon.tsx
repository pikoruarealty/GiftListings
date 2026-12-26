import {
  ArrowLeftRight,
  CalendarRange,
  FastForward,
  HandCoins,
  KeyRound,
  Landmark,
  ReceiptText,
  Ruler,
  Scale,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  'price-sheet': ReceiptText,
  taxes: Landmark,
  'payment-schedule': CalendarRange,
  emi: HandCoins,
  affordability: Wallet,
  prepayment: FastForward,
  'buy-or-rent': Scale,
  'rent-cost': KeyRound,
  'rental-return': TrendingUp,
  area: Ruler,
};

export function CalculatorIcon({ slug }: { slug: string }) {
  const Icon = ICONS[slug] ?? ArrowLeftRight;
  return <Icon className="size-5" aria-hidden="true" />;
}
