import Image from 'next/image';
import { useT } from '@/i18n/t';

/** Aerial view of GIFT City by Vivek Doshi, March 2023, under the Unsplash License. */
const PHOTO = '/photos/gift-city-aerial.jpg';

/**
 * The top of the Home page: the city in a full-width photo, the headline in its sky and the
 * search over its foot, leaving the towers in view between them. The search frame is passed in
 * and hangs below the photo on phones, where the photo is shorter than the frame.
 */
export function Hero({ count, children }: { count: number; children: React.ReactNode }) {
  const t = useT();
  return (
    <section className="relative lg:flex lg:h-[clamp(620px,calc(100svh-68px),760px)] lg:flex-col lg:justify-between">
      <div className="absolute inset-x-0 top-0 h-[420px] bg-indigo lg:h-full">
        <Image
          src={PHOTO}
          alt={t('GIFT City seen from the air')}
          fill
          priority
          sizes="(min-width: 1024px) 100vw, 750px"
          // Phones see a narrow slice of it: the one with the tallest towers.
          className="object-cover object-[22%_50%] lg:object-[50%_40%]"
        />
        {/* Keeps the white words readable on any part of the sky. */}
        <div className="absolute inset-0 bg-gradient-to-b from-indigo/85 via-indigo/55 to-indigo/30 lg:from-indigo/80 lg:via-indigo/15" />
        <p className="absolute right-sm bottom-xs text-label-md text-on-primary/80 max-lg:hidden">
          {t('Photo: {name}', { name: 'Vivek Doshi' })}
        </p>
      </div>
      <div className="relative mx-auto w-full max-w-[1280px] px-5 pt-8 text-on-primary lg:px-8 lg:pt-14">
        <h1 className="max-w-[16ch] text-display lg:max-w-none lg:text-[56px] lg:leading-[1.1]">
          {t('Find your place in GIFT City')}
        </h1>
        <p className="mt-md max-w-[36rem] text-body-md lg:text-title-md">
          {t(
            count === 1
              ? 'Homes and offices in {count} building, listed by block and zone.'
              : 'Homes and offices in {count} buildings, listed by block and zone.',
            { count },
          )}
        </p>
      </div>
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 pt-[120px] lg:px-8 lg:pt-0 lg:pb-20">
        {children}
      </div>
    </section>
  );
}
