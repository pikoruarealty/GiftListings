/**
 * Legal pages. MOCK-DATA: draft text written from what the site does, to be reviewed by a lawyer.
 * The privacy and cookie pages describe the code: change them when what is collected changes.
 */
import { PRIVACY, TO_BE_PUBLISHED } from './privacy';

export const LEGAL_PAGES = [
  { slug: 'terms', title: 'Terms of use' },
  { slug: 'privacy', title: 'Privacy policy' },
  { slug: 'cookies', title: 'Cookie and storage policy' },
  { slug: 'consent', title: 'Consent policy' },
  { slug: 'disclaimer', title: 'Disclaimer' },
  { slug: 'rera-information', title: 'RERA information' },
] as const;

export type LegalSlug = (typeof LEGAL_PAGES)[number]['slug'];

export interface LegalSection {
  heading?: string;
  text?: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
}

/** The day the wording below was last changed. */
export const LEGAL_UPDATED = '2026-12-30';

/** The one-line version in the footer, followed by a "Read more" link. */
export const FOOTER_DISCLAIMER =
  'Information is indicative and prices and availability change. Not investment advice.';

const or = (value: string | null) => value ?? TO_BE_PUBLISHED;

const YEARS = PRIVACY.retentionMonths / 12;

const WHO = [
  `Responsible for your data: ${PRIVACY.controller} (legal name: ${or(PRIVACY.legalName)}).`,
  `Address: ${or(PRIVACY.address)}.`,
  `Privacy and grievance contact: ${or(PRIVACY.contactPerson)}, ${or(PRIVACY.email)}.`,
];

/** The disclaimer is in `./disclaimer`, in all three languages. */
export const LEGAL_PAGE_BODY: Record<Exclude<LegalSlug, 'disclaimer'>, LegalSection[]> = {
  privacy: [
    {
      text: [
        'This page says what GiftCityDekho collects about you, why, who receives it, how long it is kept and what you can ask for. It is written to meet India’s Digital Personal Data Protection Act, 2023 and its Rules of 2025, and the General Data Protection Regulation (GDPR) where that applies.',
      ],
      list: WHO,
    },
    {
      heading: 'What we collect',
      table: {
        head: ['When', 'What'],
        rows: [
          [
            'You open a brochure, price sheet or a project’s unit list',
            'Mobile number with its country code; the project; your ticks, the wording and its language, the time, the page and your browser’s name.',
          ],
          ['You book a site visit', 'The same, with your name, the time you chose and the unit.'],
          [
            'You request a quotation or a virtual tour',
            'The same, with your name, the unit and your remarks, and when you cancel it.',
          ],
          [
            'You ask for a one-time code',
            'Your number and a scrambled copy of the code, removed within about two days.',
          ],
          [
            'You accept campaign tracking',
            'Which advert or website brought you, and the first page you saw, sent with an enquiry.',
          ],
          [
            'You set an alert',
            'Your mobile number or email address, what you want to hear about, your language, your tick and its wording, and which projects were sent to you.',
          ],
          [
            'You follow a project',
            'Your mobile number or email address, the project, what you chose to hear about, your language, your tick and its wording, and which updates were sent to you.',
          ],
          [
            'You ask for the newsletter',
            'Your email address, your language, your tick and its wording, and which issues were sent to you.',
          ],
          [
            'A sponsored banner is shown',
            'Only a daily total of how often each banner was seen and tapped: nothing about you, and nothing is stored on your device.',
          ],
          ['You send a privacy request', 'Your number, what you ask and our answer.'],
          [
            'You tap Call or WhatsApp',
            'That a tap happened: which of the two, the project, the page and the time, with no name, number or identifier. If you accepted campaign tracking, also which advert brought you.',
          ],
          [
            'You accept the browsing record',
            'Which kinds of page you open and which project, developer or topic they are about, how long each is in front of you, what you tap (the kind of button or link), when you open a form, ask for a code or tap Call or WhatsApp, whether you use a phone or a computer, under a random number your browser keeps. Not what you type, the page’s address, your internet address or your browser’s name. If you send a request, the record is joined to it.',
          ],
          [
            'You use the site',
            'Nothing that names you. What you save stays on your device (see the cookie and storage policy). The server that hosts the site sees your internet address, as every web server does.',
          ],
        ],
      },
    },
    {
      heading: 'Why, and on what ground',
      list: [
        'To answer your request: call or message you about the project, arrange a visit, send the file. You ask for this and agree to it with the first tick.',
        'To tell you about other projects and offers: only with the second, optional tick.',
        'To send the alerts you set, at most one message a day: only with the tick on the alert.',
        'To send updates on a project you follow, only when there is something new: only with the tick on that form.',
        'To send the newsletter, at most once a fortnight: only with the tick on its form.',
        'To confirm the number is yours and to stop abuse: a one-time code and limits on requests.',
        'To keep proof of what you agreed to and records the law asks for.',
        'To know which advertising works: only if you accept campaign tracking.',
        'To see how the site is used, what people look for and where they give up: only if you accept the browsing record.',
        'To decide which requests to call first: your requests are sorted, by fixed rules, into those that look ready now and those that do not, using what you asked for and, only if you accepted it, how much you looked at, how long you spent and what you tapped. Nothing is refused or priced differently because of it, and our staff can see the reasons. You may object.',
      ],
    },
    {
      heading: 'Who receives it',
      list: [
        `${PRIVACY.controller} staff, who sign in with a password and an authenticator app.`,
        'The service that delivers the code: Meta (WhatsApp) or 2Factor (SMS). It receives your number and the code.',
        'WhatsApp alerts and project updates go through Meta, which receives your number and the message. Email ones, and the newsletter, go through Brevo, which receives your address and the message.',
        `The company that hosts the site and its backups (${or(PRIVACY.hosting)}).`,
        `${PRIVACY.controller}’s customer management system, which receives your enquiry or visit request with your number, name and what you agreed to, to follow it up. If you withdraw or ask us to delete, we tell it too.`,
        'OpenStreetMap services: map pictures load in your browser from their servers, which see your internet address; a place you search for is sent from our server.',
        'An AI service reached through OpenRouter, only when switched on: a search the site cannot read on its own, and the questions you ask the assistant, with phone numbers and email addresses taken out. We allow only providers that do not keep or train on them, and we do not store your conversation: it is kept on your own device for a day so you can carry on. Do not type personal details into the search box or the assistant.',
        'If you use the microphone in the assistant, your browser turns your speech into text and may send the audio to its maker (for example Google for Chrome, Apple for Safari). We never receive or keep the audio.',
        'We do not sell personal data, and do not give it to developers or advertisers without asking you.',
        'Some of these services may process data outside India.',
      ],
    },
    {
      heading: 'How long we keep it',
      list: [
        `Enquiries and visits: ${YEARS} years after your last contact with us, then your name and number are removed.`,
        `If you ask us to delete them, we stop using and contacting you at once. The law asks us to keep records for at least ${PRIVACY.minimumMonths / 12} year, so they are removed when that year is up.`,
        'Proof of what you agreed to: kept without your name and number.',
        `The browsing record: ${PRIVACY.minimumMonths + 1} months. It is removed sooner with your details when they are erased.`,
        `Alerts: stop them by replying STOP on WhatsApp or with the link in any email. An email alert that is never confirmed is removed after a week, a stopped one after ${PRIVACY.minimumMonths / 12} year, and any alert ${YEARS} years after you last asked for it.`,
        'Project updates you follow: stopped and removed the same way as alerts, and for the same times.',
        'The newsletter: stop it with the link in any issue. It is removed the same way as an email alert, and for the same times.',
        'One-time codes: about two days. The record of which staff member saw data: at least a year.',
      ],
    },
    {
      heading: 'Your rights',
      text: [
        `Use the “Your data” page to see and download what we hold, correct it, delete it, withdraw consent, name someone to act for you if you die or cannot act, or raise a complaint. We answer within ${PRIVACY.responseDays} days.`,
        'Under the GDPR you may also ask us to restrict or stop particular processing, and to receive your data in a form you can take elsewhere.',
        'If we do not resolve your complaint, you may take it to the Data Protection Board of India, or, where the GDPR applies, to the data protection authority where you live.',
      ],
    },
    {
      heading: 'Children and security',
      text: [
        'The site is for adults. Do not send us your details if you are under 18.',
        'The site is served over an encrypted connection, staff access is limited and recorded, and files you are sent come through links that expire. If your data is exposed, we will tell you and the authorities as the law requires.',
      ],
    },
  ],
  cookies: [
    {
      text: [
        'GiftCityDekho sets no tracking cookies. It keeps the items below in your browser’s own storage, on your device, and one cookie only if you pick a language. Staff who sign in to the admin get sign-in cookies.',
      ],
    },
    {
      heading: 'Needed for what you ask the site to do',
      table: {
        head: ['Item', 'What it is for', 'How long'],
        rows: [
          [
            'lang (cookie)',
            'The language you picked, so pages open in it. Set only when you use the language list.',
            'One year.',
          ],
          [
            'giftcitydekho_device_v1',
            'Saved and recently viewed projects, recent searches (what you typed and the filters chosen), area unit, currency, the number you confirmed, your name, your ticks and their language, and when the “Help me choose” questions were last offered and the assistant last introduced.',
            'Until you clear it. The confirmed number: one year.',
          ],
          [
            'giftcitydekho_chat_v1',
            'Your conversation with the assistant, so it is still there when you come back.',
            '24 hours after your last message, or until you start a new chat.',
          ],
          [
            'giftcitydekho_mock_enquiries_v1',
            'Your own list of what you asked for, for “My enquiries”.',
            'Until you clear it.',
          ],
          [
            'giftcitydekho_privacy_v1',
            'Your answer to the cookie banner.',
            'Until you clear it, or we ask again.',
          ],
        ],
      },
    },
    {
      heading: 'Optional: only if you accept',
      table: {
        head: ['Item', 'What it is for', 'How long'],
        rows: [
          [
            'giftcitydekho_campaign_v1',
            'The advert or website that brought you, and the first page you saw.',
            '30 days.',
          ],
          [
            'giftcitydekho_visitor_v1',
            'A random number for this browser, under which the pages you open, time spent and taps are recorded (the browsing record).',
            'Until you turn it off or clear it. The record itself is kept 13 months.',
          ],
        ],
      },
    },
    {
      heading: 'Changing your choice',
      text: [
        '“Cookie settings”, at the foot of every page and in the menu, changes your answer or removes everything kept on this device.',
        'Map pictures come from OpenStreetMap’s servers when you open a map. They set no cookie, but do see your internet address.',
      ],
    },
  ],
  consent: [
    {
      text: [
        'We ask before we take your details, and never tick a box for you.',
        'A request (opening a brochure or a unit list, asking for a quotation or a virtual tour, or booking a site visit) has two boxes. The first lets us contact you about that request and confirms you are 18 or older; without it we cannot answer. The second is for other projects and offers; nothing you ask for depends on it.',
      ],
    },
    {
      heading: 'What we record',
      list: [
        'What you ticked, the version and language of the wording, the time on our server, the page and your browser’s name.',
        'You are not asked again for the same number until the wording changes.',
      ],
    },
    {
      heading: 'Withdrawing',
      text: [
        'It is as easy as agreeing: untick the offers box with “Change” on any form, or use the “Your data” page to withdraw everything. Withdrawing does not undo what was done before.',
        'Alerts and project updates each have their own tick. Stop them by replying STOP on WhatsApp, which stops all of them, with the link in any email, or on their own page.',
      ],
    },
  ],
  terms: [
    {
      text: [
        `GiftCityDekho is an information site about property in GIFT City, run by ${PRIVACY.controller}. Using it means you accept these terms.`,
      ],
    },
    {
      heading: 'What the site is',
      list: [
        'Project details are collected from public records and developers, and may be incomplete or out of date. Confirm them with the developer and on the official RERA website.',
        'Nothing here is an offer to sell or let, or legal, tax or investment advice.',
        'Prices are in rupees. Amounts shown in other currencies are approximate conversions at a daily rate.',
        'Travel times and distances are estimates from map data, without traffic.',
      ],
    },
    {
      heading: 'Using the site',
      list: [
        'Give your own phone number and true details.',
        'Do not copy the listings in bulk, attack the site, or use another person’s number.',
        'Brochures and pictures belong to their owners and are shared for your own use.',
      ],
    },
    {
      heading: 'Responsibility and law',
      text: [
        'We take care with the information but do not promise it is free of errors, and are not responsible for decisions made on it, as far as the law allows. Indian law applies, and the courts of Gujarat.',
      ],
    },
  ],
  'rera-information': [
    {
      text: [
        'Project RERA registration numbers are shown on each project page. Always confirm them on the official GujRERA website.',
      ],
    },
  ],
};
