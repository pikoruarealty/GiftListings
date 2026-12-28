import {
  BOOKLET,
  BUILDING_APPROVALS,
  IFSCA_ABOUT,
  INTERIORS,
  LAND_POLICY,
  RBI_PROPERTY,
  RERA_ACT,
  SEZ_ACT,
  SWIT_CIRCULAR,
  UNIT_OTHER,
} from './sources';
import type { GuideEntry } from './types';

const NOW = '2026-12-28';

export const REFERENCE: GuideEntry[] = [
  {
    id: 'faq',
    group: 'reference',
    term: {
      en: 'Frequently asked questions',
      hi: 'अक्सर पूछे जाने वाले सवाल',
      gu: 'વારંવાર પૂછાતા પ્રશ્નો',
    },
    summary: {
      en: 'Short answers to the questions people ask most about GIFT City and its property.',
      hi: 'GIFT City और उसकी प्रॉपर्टी के सबसे आम सवालों के छोटे जवाब।',
      gu: 'GIFT City અને તેની પ્રૉપર્ટી વિશેના સૌથી સામાન્ય પ્રશ્નોના ટૂંકા જવાબ.',
    },
    body: {
      en: `## Where is GIFT City?
On the Sabarmati river between Ahmedabad and Gandhinagar, about 20 km from Ahmedabad airport, and on the metro.

## Is all of GIFT City an SEZ?
No. The city’s booklet gives 261 acres as SEZ and 625 acres as Domestic Tariff Area.

## Is the IFSC the same as GIFT City?
No. The IFSC is one part, inside the SEZ, for cross-border financial services.

## Can an ordinary business take an office here?
Yes, in the Domestic Tariff Area, under India’s usual rules. An office in the SEZ needs a unit approval.

## Do I own the land under my unit?
No. Land in GIFT City is on a 99-year lease, counted from the developer’s agreement.

## Can I buy a home here and live in it?
It depends on the building. Ask about the particular home and get the answer in writing.

## Can an NRI buy property in India?
Under the national rules NRIs and OCIs may buy residential and commercial property. A building may have conditions of its own.

## Is every project on RERA?
No. Small projects, buildings completed before the Act, and space that is only leased may not be. Check the number on GujRERA.

## Which area figure should I compare?
Carpet area, as the RERA Act defines it.

## How long does it take to get an SEZ or IFSC approval?
It depends on the activity and on how complete the application is, so we give no figure. Ask the office that receives it.

## Can I start interior work as soon as I have the keys?
Not before telling GIFTCL, sending the drawings and receiving its intimation to start.

## What will I pay every month besides rent or a loan?
Building maintenance, the city’s maintenance charge, and bills for power, water, cooling and gas.

## Who is behind this site?
GiftCityDekho lists property in GIFT City. PIKORUA Realty answers calls, messages and visit requests.`,
      hi: `## GIFT City कहाँ है?
साबरमती किनारे, अहमदाबाद और गांधीनगर के बीच, अहमदाबाद हवाई अड्डे से करीब 20 किमी, और मेट्रो पर।

## क्या पूरा GIFT City SEZ है?
नहीं। शहर की पुस्तिका के अनुसार 261 एकड़ SEZ और 625 एकड़ डोमेस्टिक टैरिफ़ एरिया है।

## क्या IFSC और GIFT City एक ही हैं?
नहीं। IFSC एक हिस्सा है, SEZ के अंदर, सीमा-पार वित्तीय सेवाओं के लिए।

## क्या कोई आम कारोबार यहाँ ऑफ़िस ले सकता है?
हाँ, डोमेस्टिक टैरिफ़ एरिया में, भारत के आम नियमों के तहत। SEZ में ऑफ़िस के लिए यूनिट की मंज़ूरी चाहिए।

## क्या यूनिट के नीचे की ज़मीन मेरी होती है?
नहीं। GIFT City की ज़मीन 99 साल की लीज़ पर है, जो डेवलपर के अनुबंध से गिनी जाती है।

## क्या मैं यहाँ घर ख़रीदकर रह सकता हूँ?
यह इमारत पर निर्भर है। उस घर के बारे में पूछें और जवाब लिखित में लें।

## क्या NRI भारत में प्रॉपर्टी ख़रीद सकता है?
राष्ट्रीय नियमों में NRI और OCI आवासीय और व्यावसायिक संपत्ति ख़रीद सकते हैं। किसी इमारत की अपनी शर्तें हो सकती हैं।

## क्या हर प्रोजेक्ट RERA पर है?
नहीं। छोटे प्रोजेक्ट, अधिनियम से पहले पूरी हुई इमारतें और सिर्फ़ लीज़ वाली जगह शायद न हों। नंबर GujRERA पर जाँचें।

## किस एरिया आँकड़े से तुलना करूँ?
कारपेट एरिया से, जैसा RERA अधिनियम बताता है।

## SEZ या IFSC मंज़ूरी में कितना समय लगता है?
यह काम पर और आवेदन कितना पूरा है इस पर निर्भर है, इसलिए हम कोई आँकड़ा नहीं देते। आवेदन लेने वाले कार्यालय से पूछें।

## चाबी मिलते ही अंदरूनी काम शुरू कर सकता हूँ?
GIFTCL को बताने, नक्शे देने और उसकी शुरू करने की सूचना मिलने से पहले नहीं।

## किराये या लोन के अलावा हर महीने क्या देना होगा?
इमारत का मेंटेनेंस, शहर का रखरखाव शुल्क, और बिजली, पानी, कूलिंग व गैस के बिल।

## इस साइट के पीछे कौन है?
GiftCityDekho GIFT City की प्रॉपर्टी दिखाता है। कॉल, संदेश और विज़िट के जवाब PIKORUA Realty देती है।`,
      gu: `## GIFT City ક્યાં છે?
સાબરમતી કાંઠે, અમદાવાદ અને ગાંધીનગર વચ્ચે, અમદાવાદ ઍરપોર્ટથી આશરે 20 કિમી, અને મેટ્રો પર.

## શું આખું GIFT City SEZ છે?
ના. શહેરની પુસ્તિકા મુજબ 261 એકર SEZ અને 625 એકર ડોમેસ્ટિક ટેરિફ એરિયા છે.

## IFSC અને GIFT City એક જ છે?
ના. IFSC એક ભાગ છે, SEZની અંદર, સરહદ પારની નાણાકીય સેવાઓ માટે.

## કોઈ સામાન્ય ધંધો અહીં ઑફિસ લઈ શકે?
હા, ડોમેસ્ટિક ટેરિફ એરિયામાં, ભારતના સામાન્ય નિયમો હેઠળ. SEZમાં ઑફિસ માટે યુનિટની મંજૂરી જોઈએ.

## યુનિટ નીચેની જમીન મારી થાય?
ના. GIFT City ની જમીન 99 વર્ષની લીઝ પર છે, જે ડેવલપરના કરારથી ગણાય છે.

## હું અહીં ઘર ખરીદીને રહી શકું?
તે ઇમારત પર આધાર રાખે છે. તે ઘર વિશે પૂછો અને જવાબ લેખિતમાં લો.

## NRI ભારતમાં પ્રૉપર્ટી ખરીદી શકે?
રાષ્ટ્રીય નિયમો મુજબ NRI અને OCI રહેણાંક અને કોમર્શિયલ મિલકત ખરીદી શકે. કોઈ ઇમારતની પોતાની શરતો હોઈ શકે.

## શું દરેક પ્રોજેક્ટ RERA પર છે?
ના. નાના પ્રોજેક્ટ, અધિનિયમ પહેલાં પૂરી થયેલી ઇમારતો અને માત્ર લીઝવાળી જગ્યા કદાચ ન હોય. નંબર GujRERA પર તપાસો.

## કયા એરિયા આંકડાથી સરખામણી કરવી?
કાર્પેટ એરિયાથી, જેમ RERA અધિનિયમ કહે છે.

## SEZ કે IFSC મંજૂરીમાં કેટલો સમય લાગે?
તે કામ અને અરજી કેટલી પૂરી છે તેના પર આધાર રાખે છે, એટલે અમે કોઈ આંકડો આપતા નથી. અરજી લેતી કચેરીને પૂછો.

## ચાવી મળતાં જ આંતરિક કામ શરૂ કરી શકું?
GIFTCLને જાણ કરવા, નકશા આપવા અને શરૂ કરવાની જાણ મળ્યા પહેલાં નહીં.

## ભાડા કે લોન ઉપરાંત દર મહિને શું ભરવું પડે?
ઇમારતનું મેન્ટેનન્સ, શહેરનો જાળવણી ચાર્જ, અને વીજળી, પાણી, કૂલિંગ તથા ગેસનાં બિલ.

## આ સાઇટ પાછળ કોણ છે?
GiftCityDekho GIFT City ની પ્રૉપર્ટી બતાવે છે. કૉલ, સંદેશા અને વિઝિટના જવાબ PIKORUA Realty આપે છે.`,
    },
    sources: [BOOKLET, SEZ_ACT, LAND_POLICY, RERA_ACT, RBI_PROPERTY, INTERIORS],
    asOf: NOW,
  },
  {
    id: 'glossary',
    group: 'reference',
    term: {
      en: 'Terminology and glossary',
      hi: 'शब्दावली',
      gu: 'શબ્દાવલિ',
    },
    summary: {
      en: 'The words used in GIFT City documents and property adverts, each in a line.',
      hi: 'GIFT City के दस्तावेज़ों और प्रॉपर्टी विज्ञापनों के शब्द, एक-एक पंक्ति में।',
      gu: 'GIFT City ના દસ્તાવેજો અને પ્રૉપર્ટી જાહેરાતના શબ્દો, એક એક લીટીમાં.',
    },
    body: {
      en: `## The city and its zones
- **GIFT City**: Gujarat International Finance Tec-City.
- **GIFTCL**: the company that develops and runs the city.
- **GIFT UDA**: the GIFT Urban Development Authority, which gives building permissions.
- **SEZ**: Special Economic Zone, with its own approvals for businesses.
- **DTA**: Domestic Tariff Area, India outside the SEZs.
- **IFSC**: International Financial Services Centre, for cross-border finance in foreign currency.

## Regulation and business
- **IFSCA**: the regulator of the IFSC.
- **IBU**: IFSC Banking Unit.
- **GIC**: Global In-house Centre, serving its own financial group.
- **SWIT**: IFSCA’s Single Window IT System for applications.
- **LoA**: Letter of Approval for an SEZ unit.
- **PLOA**: Provisional Letter of Allotment of space from a developer.
- **Form F**: the application to set up an SEZ unit; Form FA is used for IFSC units.
- **UAC**: Unit Approval Committee.
- **FEMA**: Foreign Exchange Management Act.
- **LRS**: Liberalised Remittance Scheme for residents sending money abroad.
- **NRI**: Non-Resident Indian.
- **OCI**: Overseas Citizen of India.

## Property
- **RERA**: the Real Estate (Regulation and Development) Act; GujRERA is Gujarat’s authority.
- **Carpet area**: usable floor inside the unit, with internal walls.
- **Super built-up area**: the unit plus a share of common parts.
- **Bare shell**: structure and basic services, without interiors.
- **Warm shell**: with some services and finishes; ask exactly which.
- **Occupancy certificate**: permission to use a finished building.
- **Commencement certificate**: permission to start construction.
- **NOC**: no-objection certificate.
- **Lock-in**: the part of a lease during which it cannot be ended.
- **Leasehold**: a right to use for a fixed term, not ownership of the land.
- **CLM**: City Level Maintenance charge.
- **DCS**: District Cooling System.`,
      hi: `## शहर और उसके ज़ोन
- **GIFT City**: गुजरात इंटरनेशनल फ़ाइनेंस टेक-सिटी।
- **GIFTCL**: शहर विकसित करने और चलाने वाली कंपनी।
- **GIFT UDA**: GIFT Urban Development Authority, जो निर्माण अनुमति देती है।
- **SEZ**: स्पेशल इकोनॉमिक ज़ोन, जहाँ कारोबार की अपनी मंज़ूरी है।
- **DTA**: डोमेस्टिक टैरिफ़ एरिया, SEZ के बाहर का भारत।
- **IFSC**: इंटरनेशनल फ़ाइनेंशियल सर्विसेज़ सेंटर, विदेशी मुद्रा में सीमा-पार वित्त के लिए।

## नियमन और कारोबार
- **IFSCA**: IFSC का नियामक।
- **IBU**: IFSC बैंकिंग यूनिट।
- **GIC**: ग्लोबल इन-हाउस सेंटर, अपने वित्तीय समूह की सेवा के लिए।
- **SWIT**: आवेदन के लिए IFSCA का Single Window IT System।
- **LoA**: SEZ यूनिट का Letter of Approval।
- **PLOA**: डेवलपर से जगह का अस्थायी आवंटन पत्र।
- **Form F**: SEZ यूनिट का आवेदन; IFSC यूनिट के लिए Form FA।
- **UAC**: यूनिट अप्रूवल कमेटी।
- **FEMA**: विदेशी मुद्रा प्रबंधन अधिनियम।
- **LRS**: निवासियों के विदेश पैसा भेजने की Liberalised Remittance Scheme।
- **NRI**: अनिवासी भारतीय।
- **OCI**: Overseas Citizen of India।

## प्रॉपर्टी
- **RERA**: रियल एस्टेट (विनियमन और विकास) अधिनियम; GujRERA गुजरात का प्राधिकरण है।
- **कारपेट एरिया**: यूनिट के अंदर का इस्तेमाल लायक फ़र्श, अंदरूनी दीवारों समेत।
- **सुपर बिल्ट-अप एरिया**: यूनिट और साझा जगहों का हिस्सा।
- **बेयर शेल**: ढाँचा और बुनियादी सेवाएँ, बिना इंटीरियर।
- **वार्म शेल**: कुछ सेवाओं और फ़िनिश के साथ; ठीक-ठीक पूछें कौन सी।
- **ऑक्यूपेंसी प्रमाणपत्र**: बनी इमारत इस्तेमाल करने की अनुमति।
- **कमेंसमेंट प्रमाणपत्र**: निर्माण शुरू करने की अनुमति।
- **NOC**: अनापत्ति प्रमाणपत्र।
- **लॉक-इन**: लीज़ का वह हिस्सा जिसमें उसे ख़त्म नहीं कर सकते।
- **लीज़होल्ड**: तय अवधि तक इस्तेमाल का अधिकार, ज़मीन का मालिकाना नहीं।
- **CLM**: सिटी लेवल मेंटेनेंस शुल्क।
- **DCS**: डिस्ट्रिक्ट कूलिंग सिस्टम।`,
      gu: `## શહેર અને તેના ઝોન
- **GIFT City**: ગુજરાત ઇન્ટરનેશનલ ફાઇનાન્સ ટેક-સિટી.
- **GIFTCL**: શહેર વિકસાવતી અને ચલાવતી કંપની.
- **GIFT UDA**: GIFT Urban Development Authority, જે બાંધકામ પરવાનગી આપે છે.
- **SEZ**: સ્પેશિયલ ઇકોનોમિક ઝોન, જ્યાં ધંધા માટે પોતાની મંજૂરી છે.
- **DTA**: ડોમેસ્ટિક ટેરિફ એરિયા, SEZ બહારનું ભારત.
- **IFSC**: ઇન્ટરનેશનલ ફાઇનાન્શિયલ સર્વિસિસ સેન્ટર, વિદેશી ચલણમાં સરહદ પારના નાણાં માટે.

## નિયમન અને ધંધો
- **IFSCA**: IFSCનો નિયામક.
- **IBU**: IFSC બેંકિંગ યુનિટ.
- **GIC**: ગ્લોબલ ઇન-હાઉસ સેન્ટર, પોતાના નાણાકીય જૂથની સેવા માટે.
- **SWIT**: અરજી માટે IFSCAની Single Window IT System.
- **LoA**: SEZ યુનિટનો Letter of Approval.
- **PLOA**: ડેવલપર પાસેથી જગ્યાનો કામચલાઉ ફાળવણી પત્ર.
- **Form F**: SEZ યુનિટની અરજી; IFSC યુનિટ માટે Form FA.
- **UAC**: યુનિટ અપ્રૂવલ કમિટી.
- **FEMA**: વિદેશી હૂંડિયામણ વ્યવસ્થાપન અધિનિયમ.
- **LRS**: રહેવાસીઓના વિદેશ નાણાં મોકલવાની Liberalised Remittance Scheme.
- **NRI**: બિન-નિવાસી ભારતીય.
- **OCI**: Overseas Citizen of India.

## પ્રૉપર્ટી
- **RERA**: રિયલ એસ્ટેટ (નિયમન અને વિકાસ) અધિનિયમ; GujRERA ગુજરાતનું સત્તામંડળ છે.
- **કાર્પેટ એરિયા**: યુનિટની અંદરની વાપરવા લાયક ભોંય, અંદરની દીવાલો સહિત.
- **સુપર બિલ્ટ-અપ એરિયા**: યુનિટ અને સહિયારા ભાગનો હિસ્સો.
- **બેર શેલ**: માળખું અને પાયાની સેવાઓ, ઇન્ટિરિયર વિના.
- **વૉર્મ શેલ**: કેટલીક સેવાઓ અને ફિનિશ સાથે; બરાબર પૂછો કઈ.
- **ઑક્યુપન્સી પ્રમાણપત્ર**: બનેલી ઇમારત વાપરવાની પરવાનગી.
- **કમેન્સમેન્ટ પ્રમાણપત્ર**: બાંધકામ શરૂ કરવાની પરવાનગી.
- **NOC**: ના-વાંધા પ્રમાણપત્ર.
- **લૉક-ઇન**: લીઝનો એ ભાગ જેમાં તે પૂરી ન કરી શકાય.
- **લીઝહોલ્ડ**: નક્કી મુદત સુધી વાપરવાનો હક, જમીનની માલિકી નહીં.
- **CLM**: સિટી લેવલ મેન્ટેનન્સ ચાર્જ.
- **DCS**: ડિસ્ટ્રિક્ટ કૂલિંગ સિસ્ટમ.`,
    },
    sources: [
      BOOKLET,
      IFSCA_ABOUT,
      SEZ_ACT,
      SWIT_CIRCULAR,
      UNIT_OTHER,
      BUILDING_APPROVALS,
      RERA_ACT,
    ],
    asOf: NOW,
  },
];
