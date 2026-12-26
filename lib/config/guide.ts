/**
 * The GIFT City guide: terms and rules in plain words, each with where it comes from and the day
 * that source was read. The assistant answers from this and from the published listings only.
 * See docs/gift-city.md before changing a fact. Never add tax, duty, return or ownership claims.
 *
 * MOCK-DATA: the Hindi and Gujarati are to be read by a native speaker before launch.
 */
import type { Language } from './consent';

type Words = Record<Language, string>;

export interface GuideSource {
  name: string;
  url: string;
}

export interface GuideEntry {
  /** Also the anchor on the guide page. */
  id: string;
  group: 'city' | 'buying' | 'running';
  term: Words;
  text: Words;
  sources: GuideSource[];
  /** The day the sources were read. */
  asOf: string;
}

export const GUIDE_GROUPS: Record<GuideEntry['group'], Words> = {
  city: { en: 'The city', hi: 'शहर', gu: 'શહેર' },
  buying: { en: 'Buying and leasing', hi: 'ख़रीद और लीज़', gu: 'ખરીદી અને લીઝ' },
  running: { en: 'Services and charges', hi: 'सेवाएँ और शुल्क', gu: 'સેવાઓ અને શુલ્ક' },
};

const BOOKLET: GuideSource = {
  name: 'Doing business at GIFT IFSC (GIFT City, June 2022)',
  url: 'https://api.giftgujarat.in/public/tool-guiedes-for-setting/DoingBusinessatIFSC.pdf',
};
const SEZ_ACT: GuideSource = {
  name: 'Special Economic Zones Act, 2005',
  url: 'https://www.thc.nic.in/Central%20Governmental%20Acts/Special%20Economic%20Zones%20Act,%202005.pdf',
};
const RERA_ACT: GuideSource = {
  name: 'Real Estate (Regulation and Development) Act, 2016',
  url: 'https://up-rera.in/pdf/reraact.pdf',
};
const IFSCA: GuideSource = {
  name: 'International Financial Services Centres Authority',
  url: 'https://ifsca.gov.in/Pages/Contents/About_Us',
};
const LAND_POLICY: GuideSource = {
  name: 'GIFT City land pricing and allotment policy (September 2024)',
  url: 'https://api.giftgujarat.in/public/downloads/Others/Final_Policy_clean_version__for_upload_26092024.pdf',
};
const HOME_HANDBOOK: GuideSource = {
  name: 'GIFT City residential building handbook',
  url: 'https://giftgujarat.aflip.in/ResidentialBuildingPreOperationEBook',
};
const OFFICE_HANDBOOK: GuideSource = {
  name: 'GIFT City commercial building handbook',
  url: 'https://giftgujarat.aflip.in/CommercialBuildingsPre-operationFamiliarizationEbook',
};
const BUILDING_LIST: GuideSource = {
  name: 'GIFT City building list',
  url: 'https://giftgujarat.in/occupancy-details',
};

const NOW = '2026-12-26';
const NOTES = '2026-12-24';

export const GUIDE: GuideEntry[] = [
  {
    id: 'gift-city',
    group: 'city',
    term: { en: 'GIFT City', hi: 'GIFT City', gu: 'GIFT City' },
    text: {
      en: 'Gujarat International Finance Tec-City, between Ahmedabad and Gandhinagar, developed by GIFT City Company Limited (GIFTCL). The city’s own booklet gives 886 acres: 261 in the Special Economic Zone (SEZ) and 625 in the Domestic Tariff Area (DTA). Most of the planned space is commercial, with homes and social buildings.',
      hi: 'गुजरात इंटरनेशनल फ़ाइनेंस टेक-सिटी, अहमदाबाद और गांधीनगर के बीच, जिसे GIFT City Company Limited (GIFTCL) विकसित करती है। शहर की अपनी पुस्तिका के अनुसार 886 एकड़: 261 स्पेशल इकोनॉमिक ज़ोन (SEZ) में और 625 डोमेस्टिक टैरिफ़ एरिया (DTA) में। ज़्यादातर प्रस्तावित जगह व्यावसायिक है, साथ में घर और सामाजिक इमारतें।',
      gu: 'ગુજરાત ઇન્ટરનેશનલ ફાઇનાન્સ ટેક-સિટી, અમદાવાદ અને ગાંધીનગર વચ્ચે, જેનો વિકાસ GIFT City Company Limited (GIFTCL) કરે છે. શહેરની પોતાની પુસ્તિકા મુજબ 886 એકર: 261 સ્પેશિયલ ઇકોનોમિક ઝોન (SEZ) માં અને 625 ડોમેસ્ટિક ટેરિફ એરિયા (DTA) માં. મોટા ભાગની આયોજિત જગ્યા કોમર્શિયલ છે, સાથે ઘરો અને સામાજિક ઇમારતો.',
    },
    sources: [BOOKLET],
    asOf: NOW,
  },
  {
    id: 'sez',
    group: 'city',
    term: {
      en: 'SEZ (Special Economic Zone)',
      hi: 'SEZ (स्पेशल इकोनॉमिक ज़ोन)',
      gu: 'SEZ (સ્પેશિયલ ઇકોનોમિક ઝોન)',
    },
    text: {
      en: 'An area notified under the SEZ Act with its own rules for businesses. A business that wants to set up there applies to the Development Commissioner for approval as a “Unit”, so check this before taking an office in the SEZ. On the city’s building list, homes inside the SEZ are marked “Dual”: ask us what that means for a particular home.',
      hi: 'SEZ अधिनियम के तहत अधिसूचित क्षेत्र, जहाँ कारोबार के अपने नियम हैं। वहाँ कारोबार शुरू करने के लिए डेवलपमेंट कमिश्नर से “यूनिट” के रूप में मंज़ूरी माँगनी होती है, इसलिए SEZ में ऑफ़िस लेने से पहले यह जाँच लें। शहर की इमारत सूची में SEZ के घर “Dual” लिखे हैं: किसी घर के लिए इसका क्या मतलब है, हमसे पूछें।',
      gu: 'SEZ અધિનિયમ હેઠળ જાહેર કરાયેલો વિસ્તાર, જ્યાં ધંધા માટે પોતાના નિયમો છે. ત્યાં ધંધો શરૂ કરવા ડેવલપમેન્ટ કમિશનર પાસે “યુનિટ” તરીકે મંજૂરી માગવી પડે છે, એટલે SEZ માં ઑફિસ લેતાં પહેલાં આ તપાસો. શહેરની ઇમારત યાદીમાં SEZ ની અંદરનાં ઘરો “Dual” લખેલાં છે: કોઈ ચોક્કસ ઘર માટે તેનો અર્થ શું, અમને પૂછો.',
    },
    sources: [SEZ_ACT, BOOKLET, BUILDING_LIST],
    asOf: NOW,
  },
  {
    id: 'dta',
    group: 'city',
    term: {
      en: 'DTA (Domestic Tariff Area)',
      hi: 'DTA (डोमेस्टिक टैरिफ़ एरिया)',
      gu: 'DTA (ડોમેસ્ટિક ટેરિફ એરિયા)',
    },
    text: {
      en: 'In law, all of India outside Special Economic Zones. In GIFT City it is the part outside the SEZ, meant for business in India. Offices and shops here need no SEZ approval.',
      hi: 'क़ानून में, स्पेशल इकोनॉमिक ज़ोन के बाहर का पूरा भारत। GIFT City में यह SEZ के बाहर का हिस्सा है, जो भारत में होने वाले कारोबार के लिए है। यहाँ के ऑफ़िस और दुकानों को SEZ मंज़ूरी नहीं चाहिए।',
      gu: 'કાયદા મુજબ, સ્પેશિયલ ઇકોનોમિક ઝોન બહારનું આખું ભારત. GIFT City માં તે SEZ બહારનો ભાગ છે, જે ભારતમાં થતા ધંધા માટે છે. અહીંની ઑફિસ અને દુકાનોને SEZ મંજૂરીની જરૂર નથી.',
    },
    sources: [SEZ_ACT, BOOKLET],
    asOf: NOW,
  },
  {
    id: 'ifsc',
    group: 'city',
    term: { en: 'IFSC and IFSCA', hi: 'IFSC और IFSCA', gu: 'IFSC અને IFSCA' },
    text: {
      en: 'The International Financial Services Centre (IFSC) at GIFT City is inside the SEZ. The IFSC Authority (IFSCA), set up in 2020 and based at GIFT City, regulates the financial products, services and institutions there.',
      hi: 'GIFT City का इंटरनेशनल फ़ाइनेंशियल सर्विसेज़ सेंटर (IFSC) SEZ के अंदर है। IFSC अथॉरिटी (IFSCA), जो 2020 में बनी और GIFT City में है, वहाँ के वित्तीय उत्पादों, सेवाओं और संस्थानों का नियमन करती है।',
      gu: 'GIFT City નું ઇન્ટરનેશનલ ફાઇનાન્શિયલ સર્વિસિસ સેન્ટર (IFSC) SEZ ની અંદર છે. IFSC ઓથોરિટી (IFSCA), જે 2020 માં બની અને GIFT City માં છે, ત્યાંનાં નાણાકીય ઉત્પાદનો, સેવાઓ અને સંસ્થાઓનું નિયમન કરે છે.',
    },
    sources: [IFSCA, BOOKLET],
    asOf: NOW,
  },
  {
    id: 'blocks-zones',
    group: 'city',
    term: { en: 'Blocks and zones', hi: 'ब्लॉक और ज़ोन', gu: 'બ્લૉક અને ઝોન' },
    text: {
      en: 'Addresses in GIFT City go by block and zone numbers, such as Block 41, Zone 4. The block map on this site shows where each one is, and every project page gives the distance by road to the metro station or another well-known place.',
      hi: 'GIFT City में पते ब्लॉक और ज़ोन नंबर से चलते हैं, जैसे ब्लॉक 41, ज़ोन 4। इस साइट का ब्लॉक नक्शा दिखाता है कि कौन सा कहाँ है, और हर प्रोजेक्ट पेज पर मेट्रो स्टेशन या किसी जाने-माने स्थान से सड़क की दूरी दी है।',
      gu: 'GIFT City માં સરનામાં બ્લૉક અને ઝોન નંબરથી ચાલે છે, જેમ કે બ્લૉક 41, ઝોન 4. આ સાઇટનો બ્લૉક નકશો બતાવે છે કે કયો ક્યાં છે, અને દરેક પ્રોજેક્ટ પેજ પર મેટ્રો સ્ટેશન કે કોઈ જાણીતા સ્થળથી રસ્તાનું અંતર આપેલું છે.',
    },
    sources: [BUILDING_LIST],
    asOf: NOTES,
  },
  {
    id: 'lease-99',
    group: 'buying',
    term: { en: '99-year leasehold', hi: '99 साल की लीज़', gu: '99 વર્ષની લીઝ' },
    text: {
      en: 'All land in GIFT City is leased for 99 years, counted from the developer’s development agreement with GIFTCL. A developer may sell or lease what it builds. At the end of the term the land goes back to GIFTCL unless a new lease is granted.',
      hi: 'GIFT City की सारी ज़मीन 99 साल की लीज़ पर है, जो डेवलपर के GIFTCL के साथ विकास अनुबंध से गिनी जाती है। डेवलपर जो बनाता है उसे बेच या लीज़ पर दे सकता है। अवधि के अंत में, नई लीज़ न मिले तो ज़मीन GIFTCL को लौट जाती है।',
      gu: 'GIFT City ની બધી જમીન 99 વર્ષની લીઝ પર છે, જે ડેવલપરના GIFTCL સાથેના વિકાસ કરારથી ગણાય છે. ડેવલપર જે બાંધે તે વેચી કે લીઝ પર આપી શકે. મુદતના અંતે, નવી લીઝ ન મળે તો જમીન GIFTCL ને પાછી જાય છે.',
    },
    sources: [LAND_POLICY],
    asOf: NOTES,
  },
  {
    id: 'rera',
    group: 'buying',
    term: { en: 'RERA registration', hi: 'RERA पंजीकरण', gu: 'RERA નોંધણી' },
    text: {
      en: 'Under the RERA Act, a developer must register a project with the state authority (in Gujarat, GujRERA) before advertising or selling it. Registration is not needed where the land is up to 500 sq m or there are up to eight apartments, where the completion certificate came before the Act began, or for repair and renovation with no new sales. Check a registration number on the GujRERA website.',
      hi: 'RERA अधिनियम के तहत डेवलपर को विज्ञापन या बिक्री से पहले प्रोजेक्ट राज्य प्राधिकरण (गुजरात में GujRERA) में पंजीकृत कराना होता है। पंजीकरण ज़रूरी नहीं जहाँ ज़मीन 500 वर्ग मीटर तक हो या आठ तक अपार्टमेंट हों, जहाँ पूर्णता प्रमाणपत्र अधिनियम लागू होने से पहले मिला हो, या बिना नई बिक्री के मरम्मत और नवीनीकरण के लिए। पंजीकरण नंबर GujRERA वेबसाइट पर जाँचें।',
      gu: 'RERA અધિનિયમ હેઠળ ડેવલપરે જાહેરાત કે વેચાણ પહેલાં પ્રોજેક્ટ રાજ્ય સત્તામંડળ (ગુજરાતમાં GujRERA) માં નોંધાવવો પડે છે. નોંધણી જરૂરી નથી જ્યાં જમીન 500 ચો. મીટર સુધી હોય કે આઠ સુધી ઍપાર્ટમેન્ટ હોય, જ્યાં પૂર્ણતા પ્રમાણપત્ર અધિનિયમ લાગુ થતાં પહેલાં મળ્યું હોય, અથવા નવા વેચાણ વિના સમારકામ અને નવીનીકરણ માટે. નોંધણી નંબર GujRERA વેબસાઇટ પર તપાસો.',
    },
    sources: [RERA_ACT],
    asOf: NOW,
  },
  {
    id: 'carpet-area',
    group: 'buying',
    term: { en: 'Carpet area', hi: 'कारपेट एरिया', gu: 'કાર્પેટ એરિયા' },
    text: {
      en: 'The usable floor area of an apartment as the RERA Act defines it: it leaves out the outer walls, service shafts, your own balcony or verandah and your own open terrace, but counts the walls inside the apartment. Saleable or super built-up figures are larger, so compare homes by carpet area.',
      hi: 'RERA अधिनियम के अनुसार अपार्टमेंट का इस्तेमाल होने वाला फ़्लोर एरिया: इसमें बाहरी दीवारें, सर्विस शाफ़्ट, आपकी अपनी बालकनी या बरामदा और खुली छत शामिल नहीं, पर अपार्टमेंट के अंदर की दीवारें गिनी जाती हैं। सेलेबल या सुपर बिल्ट-अप के आँकड़े बड़े होते हैं, इसलिए घरों की तुलना कारपेट एरिया से करें।',
      gu: 'RERA અધિનિયમ મુજબ ઍપાર્ટમેન્ટનો વાપરી શકાય તેવો ફ્લોર એરિયા: તેમાં બહારની દીવાલો, સર્વિસ શાફ્ટ, તમારી પોતાની બાલ્કની કે વરંડો અને ખુલ્લી અગાસી ગણાતાં નથી, પણ ઍપાર્ટમેન્ટની અંદરની દીવાલો ગણાય છે. સેલેબલ કે સુપર બિલ્ટ-અપ આંકડા મોટા હોય છે, એટલે ઘરોની સરખામણી કાર્પેટ એરિયાથી કરો.',
    },
    sources: [RERA_ACT],
    asOf: NOW,
  },
  {
    id: 'who-can-live',
    group: 'buying',
    term: {
      en: 'Who can buy or live in a home',
      hi: 'घर कौन ख़रीद सकता है या रह सकता है',
      gu: 'ઘર કોણ ખરીદી કે રહી શકે',
    },
    text: {
      en: 'The rules differ by building and by when it was started, and have changed over time. We do not state a rule we cannot confirm: ask us about the home you are looking at.',
      hi: 'नियम हर इमारत और उसके शुरू होने के समय के हिसाब से अलग हैं, और समय के साथ बदले हैं। जिस नियम की हम पुष्टि नहीं कर सकते, वह नहीं बताते: जिस घर को देख रहे हैं उसके बारे में हमसे पूछें।',
      gu: 'નિયમો ઇમારત અને તે ક્યારે શરૂ થઈ તે પ્રમાણે જુદા છે, અને સમય સાથે બદલાયા છે. જે નિયમની અમે ખાતરી ન કરી શકીએ તે અમે કહેતા નથી: તમે જે ઘર જોઈ રહ્યા છો તે વિશે અમને પૂછો.',
    },
    sources: [],
    asOf: NOW,
  },
  {
    id: 'district-cooling',
    group: 'running',
    term: { en: 'District cooling', hi: 'डिस्ट्रिक्ट कूलिंग', gu: 'ડિસ્ટ્રિક્ટ કૂલિંગ' },
    text: {
      en: 'Chilled water from a central plant runs to the buildings for air conditioning, instead of each building making its own. It is charged at a tariff that changes yearly: ask for the current one.',
      hi: 'एक केंद्रीय प्लांट से ठंडा पानी एयर कंडीशनिंग के लिए इमारतों तक पहुँचता है, हर इमारत अपना नहीं बनाती। इसका शुल्क सालाना बदलने वाले टैरिफ़ से लगता है: मौजूदा दर पूछें।',
      gu: 'એક કેન્દ્રીય પ્લાન્ટમાંથી ઠંડું પાણી ઍર કન્ડિશનિંગ માટે ઇમારતો સુધી પહોંચે છે, દરેક ઇમારત પોતાનું નથી બનાવતી. તેનો ચાર્જ દર વર્ષે બદલાતા ટેરિફ મુજબ લાગે છે: હાલનો દર પૂછો.',
    },
    sources: [HOME_HANDBOOK, OFFICE_HANDBOOK, BOOKLET],
    asOf: NOTES,
  },
  {
    id: 'utilities',
    group: 'running',
    term: { en: 'Power, water and gas', hi: 'बिजली, पानी और गैस', gu: 'વીજળી, પાણી અને ગેસ' },
    text: {
      en: 'Electricity comes from GIFT Power Company at a tariff the state regulator approves each year. GIFTCL supplies water and takes away sewage. Piped cooking gas is from Gujarat Gas, billed every two months. The service lines run through an underground tunnel.',
      hi: 'बिजली GIFT Power Company से आती है, जिसका टैरिफ़ हर साल राज्य नियामक मंज़ूर करता है। पानी GIFTCL देता है और गंदा पानी वही ले जाता है। पाइप वाली रसोई गैस गुजरात गैस की है, जिसका बिल हर दो महीने आता है। सेवा लाइनें ज़मीन के नीचे की सुरंग से गुज़रती हैं।',
      gu: 'વીજળી GIFT Power Company આપે છે, જેનો ટેરિફ દર વર્ષે રાજ્ય નિયામક મંજૂર કરે છે. પાણી GIFTCL આપે છે અને ગંદું પાણી પણ તે જ લઈ જાય છે. પાઇપ વાળો રાંધણ ગેસ ગુજરાત ગેસનો છે, જેનું બિલ દર બે મહિને આવે છે. સર્વિસ લાઇનો જમીન નીચેની ટનલમાંથી જાય છે.',
    },
    sources: [HOME_HANDBOOK, OFFICE_HANDBOOK],
    asOf: NOTES,
  },
  {
    id: 'waste',
    group: 'running',
    term: {
      en: 'Automated waste collection',
      hi: 'स्वचालित कचरा संग्रह',
      gu: 'સ્વચાલિત કચરા સંગ્રહ',
    },
    text: {
      en: 'Waste goes down chutes into pipes that carry it to a central plant, so no collection trucks go round the buildings.',
      hi: 'कचरा शूट से पाइपों में जाता है जो उसे केंद्रीय प्लांट तक ले जाती हैं, इसलिए इमारतों के पास कचरा गाड़ियाँ नहीं घूमतीं।',
      gu: 'કચરો શૂટ મારફતે પાઇપમાં જાય છે જે તેને કેન્દ્રીય પ્લાન્ટ સુધી લઈ જાય છે, એટલે ઇમારતો પાસે કચરાની ગાડીઓ ફરતી નથી.',
    },
    sources: [HOME_HANDBOOK, BOOKLET],
    asOf: NOTES,
  },
  {
    id: 'clm',
    group: 'running',
    term: {
      en: 'City Level Maintenance (CLM) charge',
      hi: 'सिटी लेवल मेंटेनेंस (CLM) शुल्क',
      gu: 'સિટી લેવલ મેન્ટેનન્સ (CLM) ચાર્જ',
    },
    text: {
      en: 'A charge paid to GIFTCL for the upkeep of the city, on top of what a building’s own society charges. Ask for the current amount before you decide.',
      hi: 'शहर के रखरखाव के लिए GIFTCL को दिया जाने वाला शुल्क, इमारत की अपनी सोसायटी के शुल्क के अलावा। फ़ैसले से पहले मौजूदा रकम पूछें।',
      gu: 'શહેરની જાળવણી માટે GIFTCL ને ભરવાનો ચાર્જ, ઇમારતની પોતાની સોસાયટીના ચાર્જ ઉપરાંત. નિર્ણય લેતાં પહેલાં હાલની રકમ પૂછો.',
    },
    sources: [HOME_HANDBOOK, OFFICE_HANDBOOK],
    asOf: NOTES,
  },
];
