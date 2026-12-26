import { getTranslations } from 'next-intl/server';
import { translator, type T } from './t';

export async function getT(): Promise<T> {
  return translator((await getTranslations()) as unknown as Parameters<typeof translator>[0]);
}
