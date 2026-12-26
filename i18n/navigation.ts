/** Links and navigation that stay in the visitor's language. The admin uses Next's own. */
import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

export const { Link, usePathname, useRouter, redirect, getPathname } = createNavigation(routing);
