import { getEventRepository } from '@/data';
import { icsFile } from '@/lib/news/calendar';
import { absoluteUrl } from '@/lib/seo/site-url';

/** A listed event as a calendar file. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = (await getEventRepository().listUpcoming()).find((e) => e.id === id);
  if (!event) return new Response('Not found', { status: 404 });
  return new Response(icsFile(event, new URL(absoluteUrl('/')).hostname), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="gift-city-event.ics"',
    },
  });
}
