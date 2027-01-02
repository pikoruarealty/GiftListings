import { describe, expect, it } from 'vitest';
import { cleanEvent, type EventPage } from '@/lib/ai/event-reading';
import { isPublicAddress } from '@/lib/security/safe-fetch';
import { monthOf, monthWeeks } from './calendar';
import { printedOn } from './event-dates';
import { aboutGiftCity, headlineNamesGiftCity, mayBeEvent } from './relevance';
import {
  alertName,
  isAlertsFeed,
  pibPostedOn,
  readAlerts,
  readGiftCity,
  readGiftCityEvents,
  readIfsca,
  readPib,
  readPropShort,
} from './sources';
import { alike, cleanUrl, sameEvent, sameStory, storyWords, urlKey } from './text';
import { isOfficial } from './trust';

describe('what is about GIFT City', () => {
  it('takes the city and its regulator', () => {
    for (const text of [
      'GIFT City sees new towers',
      'Gift-City to host summit',
      'Rules for the GIFT IFSC',
      'IFSCA issues a circular',
      'International Financial Services Centres Authority meets',
    ]) {
      expect(aboutGiftCity(text), text).toBe(true);
    }
  });

  it('leaves out other gifts and a bank’s IFSC code', () => {
    for (const text of ['A gift for city schools', 'Find your IFSC code', 'Tax on gifts']) {
      expect(aboutGiftCity(text), text).toBe(false);
    }
  });

  it('wants GIFT City or its bullion exchange named in an alert’s headline', () => {
    for (const title of [
      'GIFT City to get fourth foreign university campus - Ahmedabad Mirror',
      'GIFT IFSC Aircraft Leasing Portfolio More Than Doubles',
      'IFSCA Updates FAQs on Complaint Handling',
      'RBI Removes Special Category Client Provision for Banks on IIBX',
    ]) {
      expect(headlineNamesGiftCity(title), title).toBe(true);
    }
    for (const title of [
      'Yes Bank Board Approves SMBC Capital Infusion',
      'Gulf Air Welcomes Another Airbus A321neo to Its Fleet',
      'Money crossed borders both ways in 2026',
    ]) {
      expect(headlineNamesGiftCity(title), title).toBe(false);
    }
  });

  it('notices an announced event', () => {
    expect(mayBeEvent('Global Fintech Summit dates out')).toBe(true);
    expect(mayBeEvent('GIFT City to host three seminars')).toBe(true);
    expect(mayBeEvent('New office tower in block 15')).toBe(false);
  });
});

describe('reading the sources', () => {
  it('reads a Google Alerts feed, following past its redirect', () => {
    const [item] = readAlerts(`<feed><entry>
      <title type="html">&lt;b&gt;GIFT City&lt;/b&gt; hosts &#39;fintech&#39; meet</title>
      <link href="https://www.google.com/url?rct=j&amp;sa=t&amp;url=https://www.paper.example/a%3Fid%3D7%26utm_source%3Dx&amp;ct=ga"/>
      <published>2026-12-29T05:00:00Z</published>
      <content type="html">In &lt;b&gt;GIFT City&lt;/b&gt; on Monday</content>
    </entry></feed>`);
    expect(item).toMatchObject({
      title: "GIFT City hosts 'fintech' meet",
      url: 'https://www.paper.example/a?id=7',
      publisher: 'paper.example',
      publishedOn: '2026-12-29',
      snippet: 'In GIFT City on Monday',
      via: 'Google Alert: unnamed alert',
    });
    expect(alertName('<feed><title>Google Alert - &quot;GIFT City&quot;</title><entry>')).toBe(
      '"GIFT City"',
    );
  });

  it('accepts only Google’s own feed addresses', () => {
    expect(isAlertsFeed('https://www.google.com/alerts/feeds/123/456')).toBe(true);
    expect(isAlertsFeed('https://evil.example/alerts/feeds/1/2')).toBe(false);
    expect(isAlertsFeed('http://localhost/alerts/feeds/1/2')).toBe(false);
  });

  it('reads the PIB feed and a release’s date', () => {
    const items = readPib(`<rss><channel>
      <item><title>IFSCA signs pact</title><link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=1</link></item>
      <item><title>Elsewhere</title><link>https://other.example/x</link></item>
    </channel></rss>`);
    expect(items.map((i) => i.title)).toEqual(['IFSCA signs pact']);
    expect(pibPostedOn('<div>Posted On: 31 DEC 2026 3:04PM by PIB Delhi</div>')).toBe('2026-12-31');
    expect(pibPostedOn('<div>No date</div>')).toBeNull();
  });

  it('reads IFSCA’s table, leaving out tenders, jobs and old entries', () => {
    const row = (date: string, type: string, title: string) => `<tr>
      <td data-label="Date"><span style="display:none;">x</span> ${date}</td>
      <td data-label="Type"> ${type} </td>
      <td data-label="Title"><a href="https://ifsca.gov.in/Legal/Index?MId=a b="> ${title} </a></td>
    </tr>`;
    const items = readIfsca(
      `<table>${row('29/12/2026', 'Circular', 'A circular')}${row('29/12/2026', 'Tender', 'Cars')}${row('28/12/2026', 'Career', 'Intern')}${row('01/01/2025', 'Circular', 'Old')}</table>`,
      '2026-10-01',
    );
    expect(items).toMatchObject([
      {
        title: 'A circular',
        publishedOn: '2026-12-29',
        publisher: 'IFSCA · Circular',
        url: 'https://ifsca.gov.in/Legal/Index?MId=a%20b=',
        part: 'rules',
      },
    ]);
  });

  it('reads PropShort stories and what it took back', () => {
    const page = readPropShort({
      stories: [
        {
          id: 'a',
          status: 'published',
          headline: 'GIFT City rule',
          summary: 'Short.',
          category: 'regulation',
          source: { name: 'Paper', url: 'https://paper.example/a', publishedAt: null },
        },
        { id: 'b', status: 'withdrawn' },
        { id: 'c', status: 'published', headline: 'No link', source: { name: 'Paper' } },
      ],
      nextCursor: null,
    });
    expect(page.items).toMatchObject([{ externalId: 'a', part: 'rules', publishedOn: null }]);
    expect(page.withdrawn).toEqual(['b']);
  });
});

describe('whose word goes live by itself', () => {
  it('takes government and city sites only', () => {
    for (const url of [
      'https://ifsca.gov.in/a',
      'https://www.pib.gov.in/a',
      'https://giftgujarat.in/news',
      'https://www.rbi.org.in/x',
      'https://vibrantgujarat.com/',
    ]) {
      expect(isOfficial(url), url).toBe(true);
    }
    for (const url of [
      'https://paper.example/gov.in',
      'https://fakegov.in/a',
      'https://ifsca.gov.in.example.com/a',
      'not a url',
    ]) {
      expect(isOfficial(url), url).toBe(false);
    }
  });
});

describe('repeats', () => {
  it('knows one page under two addresses', () => {
    expect(urlKey(cleanUrl('http://www.Paper.example/a/?utm_medium=x#top')!)).toBe(
      urlKey('https://paper.example/a'),
    );
  });

  it('knows one story in two papers’ words', () => {
    expect(
      alike('GIFT City to get new metro line in 2027', 'New metro line for GIFT City in 2027'),
    ).toBeGreaterThanOrEqual(0.75);
    expect(
      alike('GIFT City to get new metro line in 2027', 'GIFT City bank assets cross a record'),
    ).toBeLessThan(0.5);
  });
});

describe('an event’s date', () => {
  it('is taken only when printed', () => {
    const page = 'Vibrant Gujarat 2027 runs January 10–12 at GIFT City.';
    expect(printedOn(page, '2027-01-10')).toBe(true);
    expect(printedOn(page, '2027-01-12')).toBe(true);
    expect(printedOn(page, '2027-01-11')).toBe(false);
    expect(printedOn(page, '2028-01-10')).toBe(false);
    expect(printedOn('From 10th to 12th of January 2027', '2027-01-10')).toBe(true);
    expect(printedOn('Held on 5/02/2027', '2027-02-05')).toBe(true);
    expect(printedOn('Sometime in February 2027', '2027-02-05')).toBe(false);
  });

  const page: EventPage = {
    headline: 'Global Fintech Summit comes to GIFT City',
    text: 'The Global Fintech Summit will be held on 10 and 11 February 2027 at The Grand Hall, GIFT City.',
    links: ['https://summit.example/'],
    url: 'https://paper.example/a',
  };
  const said = {
    isEvent: true,
    name: 'Global Fintech Summit',
    startsOn: '2027-02-10',
    endsOn: '2027-02-11',
    venue: 'The Grand Hall',
    organiser: 'Somebody Else',
    website: 'https://summit.example/',
  };

  it('keeps only what the page bears out', () => {
    expect(cleanEvent(said, page, '2026-12-31')).toEqual({
      title: 'Global Fintech Summit',
      startsOn: '2027-02-10',
      endsOn: '2027-02-11',
      venue: 'The Grand Hall',
      organiser: null,
      website: 'https://summit.example/',
    });
  });

  it('makes no event of an unprinted date, another place or a past day', () => {
    expect(cleanEvent({ ...said, startsOn: '2027-02-09' }, page, '2026-12-31')).toBeNull();
    expect(cleanEvent({ ...said, name: 'Invented Expo Name' }, page, '2026-12-31')).toBeNull();
    expect(cleanEvent(said, page, '2027-03-01')).toBeNull();
    const elsewhere = { ...page, headline: 'Summit', text: page.text.replace('GIFT City', 'Pune') };
    expect(cleanEvent(said, elsewhere, '2026-12-31')).toBeNull();
  });
});

describe('calendar', () => {
  it('lays a month out from Monday', () => {
    const weeks = monthWeeks('2027-01');
    expect(weeks[0]).toEqual([null, null, null, null, '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(monthOf('2027-13')).toBeNull();
    expect(monthOf('2027-01-10')).toBe('2027-01');
  });
});

describe('fetching a page someone else named', () => {
  it('goes to public addresses only', () => {
    for (const address of ['127.0.0.1', '10.1.2.3', '192.168.0.4', '169.254.169.254', '::1']) {
      expect(isPublicAddress(address), address).toBe(false);
    }
    expect(isPublicAddress('::ffff:127.0.0.1')).toBe(false);
    expect(isPublicAddress('93.184.216.34')).toBe(true);
  });
});

describe('GIFT City’s own list', () => {
  const body = (rows: object[]) => JSON.stringify({ status: 200, data: rows });
  const row = (id: string, extra: object = {}) => ({
    _id: id,
    title: `Story ${id}`,
    date: '2027-01-01',
    url: `https://www.paper.example/${id}?utm_source=x`,
    isActive: true,
    ...extra,
  });

  it('takes the headline, its day and the link, and leaves what has none or is switched off', () => {
    const found = readGiftCity(
      body([
        row('a'),
        row('b', { url: '' }),
        row('c', { isActive: false }),
        row('d', { url: 'x' }),
        row('e', { title: 'https://paper.example/e' }),
      ]),
    );
    expect(found).toEqual([
      {
        source: 'giftcity',
        part: 'news',
        externalId: 'a',
        url: 'https://www.paper.example/a',
        title: 'Story a',
        summary: '',
        publisher: 'paper.example',
        publishedOn: '2027-01-01',
        snippet: '',
        via: 'GIFT City website',
      },
    ]);
  });

  it('takes only the events still to come', () => {
    const rows = [row('old', { date: '2026-06-18' }), row('today'), row('next', { date: null })];
    expect(readGiftCityEvents(body(rows), '2027-01-01')).toEqual([
      { id: 'today', title: 'Story today', date: '2027-01-01' },
    ]);
  });
});

describe('one story told twice', () => {
  const same = (a: string, b: string, documents = false) =>
    sameStory(storyWords(a), storyWords(b), documents);

  it('knows two papers’ headlines on one story', () => {
    for (const [a, b] of [
      [
        'UK’s University of Surrey to launch GIFT City campus in Jan - The Indian Express',
        'University of Surrey to Open GIFT City Campus in January - DeshGujarat',
      ],
      [
        'CLSA executes first single-stock futures trade on NSEIX, begins GIFT City operations',
        'CLSA India begins single-stock futures trading on NSE IX in GIFT City',
      ],
      [
        'GIFT City recognized as India’s first MCR2030 ‘Resilience Hub’ by UNDRR',
        'GIFT City recognised as India’s first MCR2030 ‘Resilience Hub’by UN body',
      ],
      [
        'IFSCA cautions regulated entities on heightened cyber threat environment',
        'IFSCA Cautions Regulated Entities Against Heightened Cyber Security Threats - TaxGuru',
      ],
    ]) {
      expect(same(a!, b!), a).toBe(true);
    }
  });

  it('keeps two stories apart', () => {
    expect(
      same(
        'Gujarat CM launches GCC 2.0, fintech policies; eyes 50,000 jobs and global investments',
        'Gujarat’s new semiconductor policy 2.0 launched',
      ),
    ).toBe(false);
    expect(same('GIFT City to host marathon', 'GIFT City to host garba')).toBe(false);
    expect(
      same('Global Fintech Summit comes to GIFT City', 'Global Fintech Summit moves to a new date'),
    ).toBe(false);
  });

  it('keeps official documents apart unless their words are the same but for one', () => {
    expect(
      same(
        'Guidelines for Algorithmic Trading on the Stock Exchanges',
        'IFSCA issues Guidelines for Algorithmic Trading on the Stock Exchanges',
        true,
      ),
    ).toBe(true);
    expect(
      same('IFSCA Annual Report 2025-26 Hindi', 'IFSCA Annual Report 2025-26 English', true),
    ).toBe(false);
    expect(
      same(
        'Consultation Paper on draft Fund Management Regulations',
        'Consultation Paper on draft Banking Regulations',
        true,
      ),
    ).toBe(false);
  });

  it('knows one event under two names', () => {
    expect(sameEvent('GIFT Garba', 'GIFT City Garba 2026', true)).toBe(true);
    expect(sameEvent('GIFT City Marathon', 'GIFT City Garba', true)).toBe(false);
  });
});
