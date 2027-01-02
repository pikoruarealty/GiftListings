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
  '2026-12-30': {
    en: {
      contact: 'Contact me about this request by phone and WhatsApp. I am 18 or older.',
      offers: 'Also tell me about other GIFT City projects and offers. (Optional)',
      notice:
        'PIKORUA Realty uses your name and number to answer this request and keeps them for 2 years after your last contact. If you accepted the browsing record, it also sees what you looked at here, for how long and what you tapped. You can withdraw, see or delete them at any time.',
      privacyLink: 'Privacy policy',
      dataLink: 'Your data and complaints',
      codeNote: 'We send a 6-digit code to this number by WhatsApp or SMS to confirm it is yours.',
    },
    hi: {
      contact: 'इस अनुरोध के बारे में मुझसे फ़ोन और WhatsApp पर संपर्क करें। मेरी उम्र 18 वर्ष या अधिक है।',
      offers: 'मुझे GIFT City के अन्य प्रोजेक्ट और ऑफ़र के बारे में भी बताएँ। (वैकल्पिक)',
      notice:
        'PIKORUA Realty आपका नाम और नंबर इस अनुरोध का जवाब देने के लिए इस्तेमाल करता है और आपके आख़िरी संपर्क के बाद 2 साल तक रखता है। अगर आपने ब्राउज़िंग रिकॉर्ड स्वीकार किया है, तो वह यह भी देखता है कि आपने यहाँ क्या देखा, कितनी देर और क्या दबाया। आप कभी भी सहमति वापस ले सकते हैं, अपना डेटा देख या हटवा सकते हैं।',
      privacyLink: 'गोपनीयता नीति',
      dataLink: 'आपका डेटा और शिकायत',
      codeNote: 'यह नंबर आपका है, यह पक्का करने के लिए हम WhatsApp या SMS से 6 अंकों का कोड भेजते हैं।',
    },
    gu: {
      contact: 'આ વિનંતી વિશે મારો ફોન અને WhatsApp પર સંપર્ક કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      offers: 'મને GIFT City ના અન્ય પ્રોજેક્ટ અને ઑફર વિશે પણ જણાવો. (વૈકલ્પિક)',
      notice:
        'PIKORUA Realty તમારું નામ અને નંબર આ વિનંતીનો જવાબ આપવા વાપરે છે અને તમારા છેલ્લા સંપર્ક પછી 2 વર્ષ સુધી રાખે છે. જો તમે બ્રાઉઝિંગ રેકોર્ડ સ્વીકાર્યો હોય, તો તે એ પણ જુએ છે કે તમે અહીં શું જોયું, કેટલો સમય અને શું દબાવ્યું. તમે ક્યારેય પણ સંમતિ પાછી ખેંચી શકો, તમારો ડેટા જોઈ કે કઢાવી શકો.',
      privacyLink: 'ગોપનીયતા નીતિ',
      dataLink: 'તમારો ડેટા અને ફરિયાદ',
      codeNote: 'આ નંબર તમારો છે તેની ખાતરી કરવા અમે WhatsApp કે SMS થી 6 આંકડાનો કોડ મોકલીએ છીએ.',
    },
  },
  '2027-01-02': {
    en: {
      contact: 'Contact me about this request by phone and WhatsApp. I am 18 or older.',
      offers: 'Also tell me about other GIFT City projects and offers. (Optional)',
      notice:
        'GiftCityDekho by PIKORUA uses your name and number to answer this request and keeps them for 2 years after your last contact. If you accepted the browsing record, it also sees what you looked at here, for how long and what you tapped. You can withdraw, see or delete them at any time.',
      privacyLink: 'Privacy policy',
      dataLink: 'Your data and complaints',
      codeNote: 'We send a 6-digit code to this number by WhatsApp or SMS to confirm it is yours.',
    },
    hi: {
      contact: 'इस अनुरोध के बारे में मुझसे फ़ोन और WhatsApp पर संपर्क करें। मेरी उम्र 18 वर्ष या अधिक है।',
      offers: 'मुझे GIFT City के अन्य प्रोजेक्ट और ऑफ़र के बारे में भी बताएँ। (वैकल्पिक)',
      notice:
        'GiftCityDekho by PIKORUA आपका नाम और नंबर इस अनुरोध का जवाब देने के लिए इस्तेमाल करता है और आपके आख़िरी संपर्क के बाद 2 साल तक रखता है। अगर आपने ब्राउज़िंग रिकॉर्ड स्वीकार किया है, तो वह यह भी देखता है कि आपने यहाँ क्या देखा, कितनी देर और क्या दबाया। आप कभी भी सहमति वापस ले सकते हैं, अपना डेटा देख या हटवा सकते हैं।',
      privacyLink: 'गोपनीयता नीति',
      dataLink: 'आपका डेटा और शिकायत',
      codeNote: 'यह नंबर आपका है, यह पक्का करने के लिए हम WhatsApp या SMS से 6 अंकों का कोड भेजते हैं।',
    },
    gu: {
      contact: 'આ વિનંતી વિશે મારો ફોન અને WhatsApp પર સંપર્ક કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      offers: 'મને GIFT City ના અન્ય પ્રોજેક્ટ અને ઑફર વિશે પણ જણાવો. (વૈકલ્પિક)',
      notice:
        'GiftCityDekho by PIKORUA તમારું નામ અને નંબર આ વિનંતીનો જવાબ આપવા વાપરે છે અને તમારા છેલ્લા સંપર્ક પછી 2 વર્ષ સુધી રાખે છે. જો તમે બ્રાઉઝિંગ રેકોર્ડ સ્વીકાર્યો હોય, તો તે એ પણ જુએ છે કે તમે અહીં શું જોયું, કેટલો સમય અને શું દબાવ્યું. તમે ક્યારેય પણ સંમતિ પાછી ખેંચી શકો, તમારો ડેટા જોઈ કે કઢાવી શકો.',
      privacyLink: 'ગોપનીયતા નીતિ',
      dataLink: 'તમારો ડેટા અને ફરિયાદ',
      codeNote: 'આ નંબર તમારો છે તેની ખાતરી કરવા અમે WhatsApp કે SMS થી 6 આંકડાનો કોડ મોકલીએ છીએ.',
    },
  },
} satisfies Record<string, Partial<Record<Language, Wording>>>;

export type ConsentVersion = keyof typeof HISTORY;

export const CONSENT_VERSION: ConsentVersion = '2027-01-02';

export const wording = (language: Language): Wording => HISTORY[CONSENT_VERSION][language];

/** Every version ever shown, for the record. */
export const CONSENT_HISTORY = HISTORY;

export interface AlertWording {
  /** The tick for each way of sending. Never pre-ticked. */
  whatsapp: string;
  email: string;
  notice: string;
}

/** What someone agrees to when setting an alert. Its own versions: the lead wording is apart. */
const ALERT_HISTORY = {
  'alerts-2026-12-26': {
    en: {
      whatsapp: 'Send me WhatsApp alerts for this search. I am 18 or older.',
      email: 'Email me alerts for this search. I am 18 or older.',
      notice:
        'PIKORUA Realty sends at most one message a day. It keeps your number or email and this search for up to 2 years after you last asked. Stop at any time: reply STOP on WhatsApp, or use the link in any email.',
    },
    hi: {
      whatsapp: 'इस खोज के अलर्ट मुझे WhatsApp पर भेजें। मेरी उम्र 18 वर्ष या अधिक है।',
      email: 'इस खोज के अलर्ट मुझे ईमेल करें। मेरी उम्र 18 वर्ष या अधिक है।',
      notice:
        'PIKORUA Realty दिन में ज़्यादा से ज़्यादा एक संदेश भेजता है। आपका नंबर या ईमेल और यह खोज आपके आख़िरी अनुरोध के बाद 2 साल तक रखी जाती है। कभी भी बंद करें: WhatsApp पर STOP लिखें, या किसी भी ईमेल का लिंक इस्तेमाल करें।',
    },
    gu: {
      whatsapp: 'આ શોધના અલર્ટ મને WhatsApp પર મોકલો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      email: 'આ શોધના અલર્ટ મને ઈમેલ કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      notice:
        'PIKORUA Realty દિવસમાં વધુમાં વધુ એક સંદેશ મોકલે છે. તમારો નંબર કે ઈમેલ અને આ શોધ તમારી છેલ્લી વિનંતી પછી 2 વર્ષ સુધી રાખવામાં આવે છે. ક્યારેય પણ બંધ કરો: WhatsApp પર STOP લખો, અથવા કોઈ પણ ઈમેલની લિંક વાપરો.',
    },
  },
  'alerts-2027-01-02': {
    en: {
      whatsapp: 'Send me WhatsApp alerts for this search. I am 18 or older.',
      email: 'Email me alerts for this search. I am 18 or older.',
      notice:
        'GiftCityDekho by PIKORUA sends at most one message a day. It keeps your number or email and this search for up to 2 years after you last asked. Stop at any time: reply STOP on WhatsApp, or use the link in any email.',
    },
    hi: {
      whatsapp: 'इस खोज के अलर्ट मुझे WhatsApp पर भेजें। मेरी उम्र 18 वर्ष या अधिक है।',
      email: 'इस खोज के अलर्ट मुझे ईमेल करें। मेरी उम्र 18 वर्ष या अधिक है।',
      notice:
        'GiftCityDekho by PIKORUA दिन में ज़्यादा से ज़्यादा एक संदेश भेजता है। आपका नंबर या ईमेल और यह खोज आपके आख़िरी अनुरोध के बाद 2 साल तक रखी जाती है। कभी भी बंद करें: WhatsApp पर STOP लिखें, या किसी भी ईमेल का लिंक इस्तेमाल करें।',
    },
    gu: {
      whatsapp: 'આ શોધના અલર્ટ મને WhatsApp પર મોકલો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      email: 'આ શોધના અલર્ટ મને ઈમેલ કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      notice:
        'GiftCityDekho by PIKORUA દિવસમાં વધુમાં વધુ એક સંદેશ મોકલે છે. તમારો નંબર કે ઈમેલ અને આ શોધ તમારી છેલ્લી વિનંતી પછી 2 વર્ષ સુધી રાખવામાં આવે છે. ક્યારેય પણ બંધ કરો: WhatsApp પર STOP લખો, અથવા કોઈ પણ ઈમેલની લિંક વાપરો.',
    },
  },
} satisfies Record<string, Record<Language, AlertWording>>;

export const ALERT_CONSENT_VERSION: keyof typeof ALERT_HISTORY = 'alerts-2027-01-02';

export const alertWording = (language: Language): AlertWording =>
  ALERT_HISTORY[ALERT_CONSENT_VERSION][language];

/** What someone agrees to when following one project. */
const FOLLOW_HISTORY = {
  'follow-2026-12-28': {
    en: {
      whatsapp: 'Send me WhatsApp updates about this project. I am 18 or older.',
      email: 'Email me updates about this project. I am 18 or older.',
      notice:
        'PIKORUA Realty writes only when there is something new, at most one message a day. It keeps your number or email and what you follow for up to 2 years after you last asked. Stop at any time: reply STOP on WhatsApp, or use the link in any email.',
    },
    hi: {
      whatsapp: 'इस प्रोजेक्ट के अपडेट मुझे WhatsApp पर भेजें। मेरी उम्र 18 वर्ष या अधिक है।',
      email: 'इस प्रोजेक्ट के अपडेट मुझे ईमेल करें। मेरी उम्र 18 वर्ष या अधिक है।',
      notice:
        'PIKORUA Realty तभी लिखता है जब कुछ नया हो, दिन में ज़्यादा से ज़्यादा एक संदेश। आपका नंबर या ईमेल और आप क्या फ़ॉलो करते हैं, यह आपके आख़िरी अनुरोध के बाद 2 साल तक रखा जाता है। कभी भी बंद करें: WhatsApp पर STOP लिखें, या किसी भी ईमेल का लिंक इस्तेमाल करें।',
    },
    gu: {
      whatsapp: 'આ પ્રોજેક્ટના અપડેટ મને WhatsApp પર મોકલો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      email: 'આ પ્રોજેક્ટના અપડેટ મને ઈમેલ કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      notice:
        'PIKORUA Realty કંઈ નવું હોય ત્યારે જ લખે છે, દિવસમાં વધુમાં વધુ એક સંદેશ. તમારો નંબર કે ઈમેલ અને તમે શું ફોલો કરો છો તે તમારી છેલ્લી વિનંતી પછી 2 વર્ષ સુધી રાખવામાં આવે છે. ક્યારેય પણ બંધ કરો: WhatsApp પર STOP લખો, અથવા કોઈ પણ ઈમેલની લિંક વાપરો.',
    },
  },
  'follow-2027-01-02': {
    en: {
      whatsapp: 'Send me WhatsApp updates about this project. I am 18 or older.',
      email: 'Email me updates about this project. I am 18 or older.',
      notice:
        'GiftCityDekho by PIKORUA writes only when there is something new, at most one message a day. It keeps your number or email and what you follow for up to 2 years after you last asked. Stop at any time: reply STOP on WhatsApp, or use the link in any email.',
    },
    hi: {
      whatsapp: 'इस प्रोजेक्ट के अपडेट मुझे WhatsApp पर भेजें। मेरी उम्र 18 वर्ष या अधिक है।',
      email: 'इस प्रोजेक्ट के अपडेट मुझे ईमेल करें। मेरी उम्र 18 वर्ष या अधिक है।',
      notice:
        'GiftCityDekho by PIKORUA तभी लिखता है जब कुछ नया हो, दिन में ज़्यादा से ज़्यादा एक संदेश। आपका नंबर या ईमेल और आप क्या फ़ॉलो करते हैं, यह आपके आख़िरी अनुरोध के बाद 2 साल तक रखा जाता है। कभी भी बंद करें: WhatsApp पर STOP लिखें, या किसी भी ईमेल का लिंक इस्तेमाल करें।',
    },
    gu: {
      whatsapp: 'આ પ્રોજેક્ટના અપડેટ મને WhatsApp પર મોકલો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      email: 'આ પ્રોજેક્ટના અપડેટ મને ઈમેલ કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      notice:
        'GiftCityDekho by PIKORUA કંઈ નવું હોય ત્યારે જ લખે છે, દિવસમાં વધુમાં વધુ એક સંદેશ. તમારો નંબર કે ઈમેલ અને તમે શું ફોલો કરો છો તે તમારી છેલ્લી વિનંતી પછી 2 વર્ષ સુધી રાખવામાં આવે છે. ક્યારેય પણ બંધ કરો: WhatsApp પર STOP લખો, અથવા કોઈ પણ ઈમેલની લિંક વાપરો.',
    },
  },
} satisfies Record<string, Record<Language, AlertWording>>;

export const FOLLOW_CONSENT_VERSION: keyof typeof FOLLOW_HISTORY = 'follow-2027-01-02';

export const followWording = (language: Language): AlertWording =>
  FOLLOW_HISTORY[FOLLOW_CONSENT_VERSION][language];

/** What someone agrees to when subscribing to the newsletter. */
const NEWSLETTER_HISTORY = {
  'newsletter-2027-01-02': {
    en: {
      email: 'Email me the GiftCityDekho newsletter. I am 18 or older.',
      notice:
        'PIKORUA Realty sends it at most once a fortnight, and only when there is something new. It keeps your email for up to 2 years after you last asked. Stop at any time with the link in any issue.',
    },
    hi: {
      email: 'मुझे GiftCityDekho न्यूज़लेटर ईमेल करें। मेरी उम्र 18 वर्ष या अधिक है।',
      notice:
        'PIKORUA Realty इसे ज़्यादा से ज़्यादा पखवाड़े में एक बार भेजता है, और तभी जब कुछ नया हो। आपका ईमेल आपके आख़िरी अनुरोध के बाद 2 साल तक रखा जाता है। किसी भी अंक के लिंक से कभी भी बंद करें।',
    },
    gu: {
      email: 'મને GiftCityDekho ન્યૂઝલેટર ઈમેલ કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      notice:
        'PIKORUA Realty તે વધુમાં વધુ પખવાડિયે એક વાર મોકલે છે, અને કંઈ નવું હોય ત્યારે જ. તમારો ઈમેલ તમારી છેલ્લી વિનંતી પછી 2 વર્ષ સુધી રાખવામાં આવે છે. કોઈ પણ અંકની લિંકથી ક્યારેય પણ બંધ કરો.',
    },
  },
  'newsletter-2027-01-02b': {
    en: {
      email: 'Email me the GiftCityDekho newsletter. I am 18 or older.',
      notice:
        'GiftCityDekho by PIKORUA sends it at most once a fortnight, and only when there is something new. It keeps your email for up to 2 years after you last asked. Stop at any time with the link in any issue.',
    },
    hi: {
      email: 'मुझे GiftCityDekho न्यूज़लेटर ईमेल करें। मेरी उम्र 18 वर्ष या अधिक है।',
      notice:
        'GiftCityDekho by PIKORUA इसे ज़्यादा से ज़्यादा पखवाड़े में एक बार भेजता है, और तभी जब कुछ नया हो। आपका ईमेल आपके आख़िरी अनुरोध के बाद 2 साल तक रखा जाता है। किसी भी अंक के लिंक से कभी भी बंद करें।',
    },
    gu: {
      email: 'મને GiftCityDekho ન્યૂઝલેટર ઈમેલ કરો. મારી ઉંમર 18 વર્ષ કે તેથી વધુ છે.',
      notice:
        'GiftCityDekho by PIKORUA તે વધુમાં વધુ પખવાડિયે એક વાર મોકલે છે, અને કંઈ નવું હોય ત્યારે જ. તમારો ઈમેલ તમારી છેલ્લી વિનંતી પછી 2 વર્ષ સુધી રાખવામાં આવે છે. કોઈ પણ અંકની લિંકથી ક્યારેય પણ બંધ કરો.',
    },
  },
} satisfies Record<string, Record<Language, Omit<AlertWording, 'whatsapp'>>>;

export const NEWSLETTER_CONSENT_VERSION: keyof typeof NEWSLETTER_HISTORY = 'newsletter-2027-01-02b';

export const newsletterWording = (language: Language) =>
  NEWSLETTER_HISTORY[NEWSLETTER_CONSENT_VERSION][language];

export const DRAFT_NOTICE = 'Draft wording, pending legal review.';
