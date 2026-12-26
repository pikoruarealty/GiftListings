import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { LANGUAGE_COOKIE, localePath, routing, type Locale } from '@/i18n/routing';

const languages = createMiddleware(routing);

/** Puts a page under its language. A visitor who picked one gets it from a plain address too. */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const chosen = request.cookies.get(LANGUAGE_COOKIE)?.value as Locale | undefined;
  const plain = !/^\/(en|hi|gu)(\/|$)/.test(pathname);
  if (plain && request.method === 'GET' && (chosen === 'hi' || chosen === 'gu')) {
    const url = request.nextUrl.clone();
    url.pathname = localePath(chosen, pathname);
    return NextResponse.redirect(url);
  }
  return languages(request);
}

// The admin, gated pictures, uploads and files with an extension are not translated.
export const config = { matcher: '/((?!api|_next|admin|files|media|.*\\..*).*)' };
