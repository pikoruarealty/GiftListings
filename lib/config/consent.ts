/**
 * Consent and data-use copy. The ONLY place this wording lives.
 *
 * MOCK-DATA: draft text, to be reviewed by counsel, and the Hindi and Gujarati by a native
 * reader. To change any wording: add a new version below (never edit an old one, it is the record
 * of what people agreed to) and point CONSENT_VERSION at it. Everyone is then asked again.
 */

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'gu', name: 'ગુજરાતી' },
] as const;

export type Language = (typeof LANGUAGES)[number]['code'];

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((l) => l.code === value);

export interface Wording {
  /** The tick a request needs. Never pre-ticked. */
  contact: string;
  /** The optional tick for anything beyond this request. Never pre-ticked. */
  offers: string;
  /** What is taken, why, by whom and for how long. */
  notice: string;
  privacyLink: string;
  dataLink: string;
  /** Beside a number field whose only job is to send a code. */
  codeNote: string;
}

const HISTORY = {
  'draft-2026-12-22': {
    en: {
      contact:
        'I agree that PIKORUA Realty may contact me by phone and WhatsApp about GIFT City projects and my site visits.',
      offers: '',
      notice:
        'We use your name and phone number only to respond to you and share project details. Your number is confirmed with a one-time code. You can ask us to delete your data at any time.',
      privacyLink: 'Privacy policy',
      dataLink: 'Your data',
      codeNote: 'We will send a 6-digit code to this number to confirm it is yours.',
    },
  },
  '2026-12-25': {
    en: {
      contact: 'Contact me about this request by phone and WhatsApp. I am 18 or older.',
      offers: 'Also tell me about other GIFT City projects and offers. (Optional)',
      notice:
        'PIKORUA Realty uses your name and number to answer this request and keeps them for 2 years after your last contact. You can withdraw, see or delete them at any time.',
      privacyLink: 'Privacy policy',
      dataLink: 'Your data and complaints',
      codeNote: 'We send a 6-digit code to this number by WhatsApp or SMS to confirm it is yours.',
    },
    hi: {
      contact: 'इस अनुरोध के बारे में मुझसे फ़ोन और WhatsApp पर संपर्क करें। मेरी उम्र 18 वर्ष या अधिक है।',
      offers: 'मुझे GIFT City के अन्य प्रोजेक्ट और ऑफ़र के बारे में भी बताएँ। (वैकल्पिक)',
      notice:
        'PIKORUA Realty आपका नाम और नंबर इस अनुरोध का जवाब देने के लिए इस्तेमाल करता है और आपके आख़िरी संपर्क के बाद 2 साल तक रखता है। आप कभी भी सहमति वापस ले सकते हैं, अपना डेटा देख या हटवा सकते हैं।',
      privacyLink: 'गोपनीयता नीति',
      dataLink: 'आपका डेटा और शिकायत',
      codeNote: 'यह नंबर आपका है, यह पक्का करने के लिए हम WhatsApp या SMS से 6 अंकों का कोड भेजते हैं।',
    },
    gu: {
      contact: 'આ વિનંતી વિશે મારો ફોન અને WhatsApp પર સંપર્ક કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      offers: 'મને GIFT City ના અન્ય પ્રોજેક્ટ અને ઑફર વિશે પણ જણાવો. (વૈકલ્પિક)',
      notice:
        'PIKORUA Realty તમારું નામ અને નંબર આ વિનંતીનો જવાબ આપવા વાપરે છે અને તમારા છેલ્લા સંપર્ક પછી 2 વર્ષ સુધી રાખે છે. તમે ક્યારેય પણ સંમતિ પાછી ખેંચી શકો, તમારો ડેટા જોઈ કે કઢાવી શકો.',
      privacyLink: 'ગોપનીયતા નીતિ',
      dataLink: 'તમારો ડેટા અને ફરિયાદ',
      codeNote: 'આ નંબર તમારો છે તેની ખાતરી કરવા અમે WhatsApp કે SMS થી 6 આંકડાનો કોડ મોકલીએ છીએ.',
    },
  },
} satisfies Record<string, Partial<Record<Language, Wording>>>;

export type ConsentVersion = keyof typeof HISTORY;

export const CONSENT_VERSION: ConsentVersion = '2026-12-25';

export const wording = (language: Language): Wording => HISTORY[CONSENT_VERSION][language];

/** Every version ever shown, for the record. */
export const CONSENT_HISTORY = HISTORY;

export const DRAFT_NOTICE = 'Draft wording, pending legal review.';
