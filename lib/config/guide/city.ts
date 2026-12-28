import {
  BOOKLET,
  BUILDING_LIST,
  DLF_CYBERCITY,
  GIFT_IFSC_PAGE,
  GIFT_SEZ_PAGE,
  IFSCA_ABOUT,
  IFSCA_OVERVIEW,
  INTERIORS,
  LAND_POLICY,
  MMRDA_BKC,
  MMRDA_LAND,
  OFFICIAL,
  SEZ_ACT,
  SWIT_CIRCULAR,
} from './sources';
import type { GuideEntry } from './types';

const NOW = '2026-12-28';

export const CITY: GuideEntry[] = [
  {
    id: 'gift-city',
    group: 'city',
    term: { en: 'What is GIFT City?', hi: 'GIFT City क्या है?', gu: 'GIFT City શું છે?' },
    summary: {
      en: 'The city between Ahmedabad and Gandhinagar, its zones, its services and who runs it.',
      hi: 'अहमदाबाद और गांधीनगर के बीच का शहर, उसके ज़ोन, सेवाएँ और उसे कौन चलाता है।',
      gu: 'અમદાવાદ અને ગાંધીનગર વચ્ચેનું શહેર, તેના ઝોન, સેવાઓ અને તેને કોણ ચલાવે છે.',
    },
    body: {
      en: `GIFT City is short for Gujarat International Finance Tec-City. It is a planned city on the Sabarmati river, between Ahmedabad and Gandhinagar, about 20 km from Ahmedabad airport.

It is developed by Gujarat International Finance Tec-City Company Limited (GIFTCL), a company of the Government of Gujarat through Gujarat Urban Development Company.

## How the land is divided
The city’s own booklet of June 2022 gives 886 acres in two parts:

- A multi-services Special Economic Zone (SEZ) of 261 acres. India’s International Financial Services Centre (IFSC) is inside it.
- A Domestic Tariff Area (DTA) of 625 acres, meant for business to do with India, with homes and social buildings.

The same booklet plans 62 million sq ft of built-up space: 67% commercial, 22% residential and 11% social. The city has grown since, so treat these as the plan rather than what stands today.

## What is different about the city
- Offices and homes are planned together, so people can live near work.
- Cooling comes from a central plant instead of each building’s own.
- Service lines run through an underground tunnel, so roads need not be dug up.
- Household and office waste travels through pipes to a central plant.
- All land is leased for 99 years.

## Who runs what
GIFTCL builds and runs the city and its utilities. The GIFT Urban Development Authority, appointed in 2012, controls what may be built. Financial businesses in the IFSC are regulated by the IFSC Authority.

## In the city today
The city’s building list shows offices of banks and public bodies, a school, a hotel, a club and data centres in operation, with homes, offices and a hospital under construction. See the block map on this site for where each block is.`,
      hi: `GIFT City यानी गुजरात इंटरनेशनल फ़ाइनेंस टेक-सिटी। यह साबरमती नदी के किनारे, अहमदाबाद और गांधीनगर के बीच, एक योजना से बसाया गया शहर है, जो अहमदाबाद हवाई अड्डे से करीब 20 किमी है।

इसे Gujarat International Finance Tec-City Company Limited (GIFTCL) विकसित करती है, जो Gujarat Urban Development Company के ज़रिए गुजरात सरकार की कंपनी है।

## ज़मीन का बँटवारा
शहर की जून 2022 की पुस्तिका के अनुसार 886 एकड़ दो हिस्सों में है:

- 261 एकड़ का मल्टी-सर्विसेज़ स्पेशल इकोनॉमिक ज़ोन (SEZ)। भारत का इंटरनेशनल फ़ाइनेंशियल सर्विसेज़ सेंटर (IFSC) इसी के अंदर है।
- 625 एकड़ का डोमेस्टिक टैरिफ़ एरिया (DTA), जो भारत से जुड़े कारोबार के लिए है, साथ में घर और सामाजिक इमारतें।

इसी पुस्तिका में 6.2 करोड़ वर्ग फ़ुट निर्माण की योजना है: 67% व्यावसायिक, 22% आवासीय और 11% सामाजिक। तब से शहर बढ़ा है, इसलिए इन्हें योजना मानें, आज की स्थिति नहीं।

## इस शहर में अलग क्या है
- ऑफ़िस और घर साथ-साथ योजना में हैं, ताकि लोग काम के पास रह सकें।
- ठंडक हर इमारत के अपने प्लांट की जगह एक केंद्रीय प्लांट से आती है।
- सेवा लाइनें ज़मीन के नीचे की सुरंग से जाती हैं, इसलिए सड़कें खोदनी नहीं पड़तीं।
- घर और ऑफ़िस का कचरा पाइपों से केंद्रीय प्लांट तक जाता है।
- सारी ज़मीन 99 साल की लीज़ पर है।

## कौन क्या चलाता है
GIFTCL शहर और उसकी सेवाएँ बनाती और चलाती है। 2012 में बनी GIFT Urban Development Authority तय करती है कि क्या बन सकता है। IFSC के वित्तीय कारोबार का नियमन IFSC Authority करती है।

## आज शहर में क्या है
शहर की इमारत सूची में बैंकों और सरकारी संस्थानों के ऑफ़िस, एक स्कूल, एक होटल, एक क्लब और डेटा सेंटर चालू हैं, और घर, ऑफ़िस व एक अस्पताल बन रहे हैं। कौन सा ब्लॉक कहाँ है, यह इस साइट के ब्लॉक नक्शे में देखें।`,
      gu: `GIFT City એટલે ગુજરાત ઇન્ટરનેશનલ ફાઇનાન્સ ટેક-સિટી. તે સાબરમતી નદીના કાંઠે, અમદાવાદ અને ગાંધીનગર વચ્ચે, આયોજનથી વસાવાયેલું શહેર છે, જે અમદાવાદ ઍરપોર્ટથી આશરે 20 કિમી છે.

તેનો વિકાસ Gujarat International Finance Tec-City Company Limited (GIFTCL) કરે છે, જે Gujarat Urban Development Company મારફત ગુજરાત સરકારની કંપની છે.

## જમીનના ભાગ
શહેરની જૂન 2022ની પુસ્તિકા મુજબ 886 એકર બે ભાગમાં છે:

- 261 એકરનો મલ્ટી-સર્વિસિસ સ્પેશિયલ ઇકોનોમિક ઝોન (SEZ). ભારતનું ઇન્ટરનેશનલ ફાઇનાન્શિયલ સર્વિસિસ સેન્ટર (IFSC) તેની અંદર છે.
- 625 એકરનો ડોમેસ્ટિક ટેરિફ એરિયા (DTA), જે ભારત સાથે સંકળાયેલા ધંધા માટે છે, સાથે ઘરો અને સામાજિક ઇમારતો.

એ જ પુસ્તિકામાં 6.2 કરોડ ચો. ફૂટ બાંધકામનું આયોજન છે: 67% કોમર્શિયલ, 22% રહેણાંક અને 11% સામાજિક. ત્યાર પછી શહેર વધ્યું છે, એટલે આને આયોજન ગણો, આજની સ્થિતિ નહીં.

## આ શહેરમાં જુદું શું છે
- ઑફિસ અને ઘરનું આયોજન સાથે છે, જેથી લોકો કામની નજીક રહી શકે.
- ઠંડક દરેક ઇમારતના પોતાના પ્લાન્ટને બદલે કેન્દ્રીય પ્લાન્ટમાંથી આવે છે.
- સર્વિસ લાઇનો જમીન નીચેની ટનલમાંથી જાય છે, એટલે રસ્તા ખોદવા પડતા નથી.
- ઘર અને ઑફિસનો કચરો પાઇપ મારફત કેન્દ્રીય પ્લાન્ટ સુધી જાય છે.
- બધી જમીન 99 વર્ષની લીઝ પર છે.

## કોણ શું ચલાવે છે
GIFTCL શહેર અને તેની સેવાઓ બાંધે અને ચલાવે છે. 2012માં નિમાયેલી GIFT Urban Development Authority નક્કી કરે છે કે શું બાંધી શકાય. IFSCના નાણાકીય ધંધાનું નિયમન IFSC Authority કરે છે.

## આજે શહેરમાં શું છે
શહેરની ઇમારત યાદીમાં બેંકો અને જાહેર સંસ્થાઓની ઑફિસ, એક શાળા, એક હોટેલ, એક ક્લબ અને ડેટા સેન્ટર ચાલુ છે, અને ઘરો, ઑફિસ તથા એક હૉસ્પિટલ બંધાઈ રહ્યાં છે. કયો બ્લૉક ક્યાં છે તે આ સાઇટના બ્લૉક નકશામાં જુઓ.`,
    },
    sources: [BOOKLET, INTERIORS, BUILDING_LIST, LAND_POLICY],
    links: [OFFICIAL.giftCity],
    asOf: NOW,
  },
  {
    id: 'ifsc',
    group: 'city',
    term: { en: 'IFSC explained', hi: 'IFSC क्या है', gu: 'IFSC શું છે' },
    summary: {
      en: 'The International Financial Services Centre, its regulator and what is done there.',
      hi: 'इंटरनेशनल फ़ाइनेंशियल सर्विसेज़ सेंटर, उसका नियामक और वहाँ होने वाला काम।',
      gu: 'ઇન્ટરનેશનલ ફાઇનાન્શિયલ સર્વિસિસ સેન્ટર, તેનો નિયામક અને ત્યાં થતું કામ.',
    },
    body: {
      en: `An International Financial Services Centre (IFSC) is a place where financial services are provided across borders, in foreign currency, to customers inside and outside the country. It does at home the kind of business that Indian firms would otherwise do in centres abroad.

GIFT City’s IFSC is the first in India, and the city describes it as the only one. It sits inside the GIFT SEZ.

## Treated as outside India for foreign exchange
A unit in the IFSC is treated as a person resident outside India under the foreign exchange rules. It deals in freely convertible foreign currency, and may keep a rupee account for running expenses where its rules allow.

## One regulator
The International Financial Services Centres Authority (IFSCA) was set up on 27 April 2020 under the IFSCA Act, 2019, and is based in GIFT City. In the IFSC it holds the powers that elsewhere belong to four regulators:

- Reserve Bank of India (banking)
- Securities and Exchange Board of India (securities)
- Insurance Regulatory and Development Authority of India (insurance)
- Pension Fund Regulatory and Development Authority (pensions)

## What is done there
IFSCA’s own list of business types includes banking units, payment systems, metals and commodities, capital market intermediaries, fund management, market infrastructure such as exchanges and clearing bodies, finance companies including aircraft and ship leasing, insurance offices and intermediaries, campuses of foreign universities, accounting and support services, global in-house centres, a fintech sandbox and sustainable finance.

Each of these needs its own registration or licence from IFSCA, on top of the approval to set up a unit in the SEZ.`,
      hi: `इंटरनेशनल फ़ाइनेंशियल सर्विसेज़ सेंटर (IFSC) वह जगह है जहाँ देश के अंदर और बाहर के ग्राहकों को, विदेशी मुद्रा में, सीमा-पार वित्तीय सेवाएँ दी जाती हैं। जो कारोबार भारतीय कंपनियाँ वरना विदेशी केंद्रों में करतीं, वह यहाँ देश में होता है।

GIFT City का IFSC भारत का पहला IFSC है, और शहर इसे अकेला बताता है। यह GIFT SEZ के अंदर है।

## विदेशी मुद्रा के लिए भारत के बाहर माना जाता है
IFSC की यूनिट विदेशी मुद्रा नियमों में भारत के बाहर रहने वाला व्यक्ति मानी जाती है। वह आसानी से बदली जा सकने वाली विदेशी मुद्रा में काम करती है, और जहाँ उसके नियम दें, रोज़ के ख़र्च के लिए रुपये का खाता रख सकती है।

## एक ही नियामक
International Financial Services Centres Authority (IFSCA) 27 अप्रैल 2020 को IFSCA अधिनियम, 2019 के तहत बनी और GIFT City में है। IFSC में उसके पास वे अधिकार हैं जो बाकी जगह चार नियामकों के हैं:

- भारतीय रिज़र्व बैंक (बैंकिंग)
- SEBI (प्रतिभूतियाँ)
- IRDAI (बीमा)
- PFRDA (पेंशन)

## वहाँ क्या काम होता है
IFSCA की कारोबार सूची में बैंकिंग यूनिट, भुगतान प्रणालियाँ, धातु और कमोडिटी, पूंजी बाज़ार के मध्यस्थ, फ़ंड प्रबंधन, एक्सचेंज और क्लियरिंग जैसी बाज़ार संस्थाएँ, विमान और जहाज़ लीज़िंग समेत फ़ाइनेंस कंपनियाँ, बीमा ऑफ़िस और मध्यस्थ, विदेशी विश्वविद्यालयों के कैंपस, लेखा और सहायक सेवाएँ, ग्लोबल इन-हाउस सेंटर, फ़िनटेक सैंडबॉक्स और टिकाऊ वित्त शामिल हैं।

इनमें से हर एक को SEZ में यूनिट लगाने की मंज़ूरी के अलावा IFSCA से अपना पंजीकरण या लाइसेंस लेना होता है।`,
      gu: `ઇન્ટરનેશનલ ફાઇનાન્શિયલ સર્વિસિસ સેન્ટર (IFSC) એવી જગ્યા છે જ્યાં દેશની અંદર અને બહારના ગ્રાહકોને, વિદેશી ચલણમાં, સરહદ પારની નાણાકીય સેવાઓ અપાય છે. ભારતીય કંપનીઓ નહીંતર જે ધંધો વિદેશનાં કેન્દ્રોમાં કરત, તે અહીં દેશમાં થાય છે.

GIFT City નું IFSC ભારતનું પહેલું IFSC છે, અને શહેર તેને એકમાત્ર ગણાવે છે. તે GIFT SEZની અંદર છે.

## વિદેશી ચલણ માટે ભારત બહાર ગણાય છે
IFSCનું યુનિટ વિદેશી હૂંડિયામણના નિયમોમાં ભારત બહાર રહેતી વ્યક્તિ ગણાય છે. તે સહેલાઈથી બદલી શકાય તેવા વિદેશી ચલણમાં કામ કરે છે, અને જ્યાં તેના નિયમો છૂટ આપે ત્યાં ચાલુ ખર્ચ માટે રૂપિયાનું ખાતું રાખી શકે.

## એક જ નિયામક
International Financial Services Centres Authority (IFSCA) 27 એપ્રિલ 2020ના રોજ IFSCA અધિનિયમ, 2019 હેઠળ રચાઈ અને GIFT City માં છે. IFSCમાં તેની પાસે એવી સત્તા છે જે બીજે ચાર નિયામકો પાસે છે:

- ભારતીય રિઝર્વ બેંક (બેંકિંગ)
- SEBI (સિક્યુરિટીઝ)
- IRDAI (વીમો)
- PFRDA (પેન્શન)

## ત્યાં શું કામ થાય છે
IFSCAની ધંધાની યાદીમાં બેંકિંગ યુનિટ, પેમેન્ટ સિસ્ટમ, ધાતુ અને કોમોડિટી, મૂડી બજારના મધ્યસ્થી, ફંડ મેનેજમેન્ટ, એક્સચેન્જ અને ક્લિયરિંગ જેવી બજાર સંસ્થાઓ, વિમાન અને જહાજ લીઝિંગ સહિતની ફાઇનાન્સ કંપનીઓ, વીમા ઑફિસ અને મધ્યસ્થી, વિદેશી યુનિવર્સિટીનાં કેમ્પસ, હિસાબી અને સહાયક સેવાઓ, ગ્લોબલ ઇન-હાઉસ સેન્ટર, ફિનટેક સૅન્ડબૉક્સ અને ટકાઉ ફાઇનાન્સ આવે છે.

આ દરેકને SEZમાં યુનિટ સ્થાપવાની મંજૂરી ઉપરાંત IFSCA પાસેથી પોતાની નોંધણી કે લાઇસન્સ લેવું પડે છે.`,
    },
    sources: [IFSCA_ABOUT, IFSCA_OVERVIEW, BOOKLET, GIFT_IFSC_PAGE],
    links: [OFFICIAL.ifsca],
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
    summary: {
      en: 'The notified zone inside GIFT City, with its own approvals and rules for businesses.',
      hi: 'GIFT City के अंदर अधिसूचित क्षेत्र, जहाँ कारोबार की अपनी मंज़ूरी और नियम हैं।',
      gu: 'GIFT City ની અંદરનો જાહેર કરાયેલો વિસ્તાર, જ્યાં ધંધા માટે પોતાની મંજૂરી અને નિયમો છે.',
    },
    body: {
      en: `A Special Economic Zone is an area notified under the SEZ Act, 2005, set up to promote exports. It has its own rules for the businesses inside it.

GIFT SEZ is a multi-services zone of 261 acres for financial, technology and allied services. The IFSC is part of it.

## Units
A business set up inside an SEZ is called a “Unit”. It does not simply rent an office and begin: it sends a proposal to the authority for approval, and an Approval Committee may accept it, accept it with conditions, or reject it. The approval is called a Letter of Approval.

Who receives the proposal depends on the business:

- For an IFSC unit, the Administrator appointed from IFSCA.
- For any other unit, such as an IT services company, the office of the Development Commissioner.

## Space in the SEZ
Before applying, a unit needs a consent letter or provisional offer of space from the developer or co-developer of the building. So the choice of office and the approval move together.

## Selling to the rest of India
The SEZ is treated apart from the rest of India for trade. Goods that leave the SEZ for the Domestic Tariff Area are dealt with under section 30 of the SEZ Act, much as imports are. Ask an adviser how this applies to your business.

## Homes in the SEZ
Some residential buildings are inside the SEZ. On the city’s building list they are marked “Dual”. What that means for a buyer or a tenant differs by building: ask before you decide.`,
      hi: `स्पेशल इकोनॉमिक ज़ोन वह क्षेत्र है जो SEZ अधिनियम, 2005 के तहत निर्यात बढ़ाने के लिए अधिसूचित होता है। उसके अंदर के कारोबार के अपने नियम हैं।

GIFT SEZ 261 एकड़ का मल्टी-सर्विसेज़ ज़ोन है, जो वित्तीय, तकनीकी और जुड़ी सेवाओं के लिए है। IFSC इसी का हिस्सा है।

## यूनिट
SEZ के अंदर लगाया गया कारोबार “यूनिट” कहलाता है। वह बस ऑफ़िस किराये पर लेकर काम शुरू नहीं करता: वह मंज़ूरी के लिए प्रस्ताव भेजता है, और अप्रूवल कमेटी उसे मान सकती है, शर्तों के साथ मान सकती है या ठुकरा सकती है। मंज़ूरी को Letter of Approval कहते हैं।

प्रस्ताव किसे जाता है, यह कारोबार पर निर्भर है:

- IFSC यूनिट के लिए, IFSCA से नियुक्त Administrator को।
- बाकी यूनिट, जैसे IT सेवा कंपनी, के लिए डेवलपमेंट कमिश्नर के कार्यालय को।

## SEZ में जगह
आवेदन से पहले यूनिट को इमारत के डेवलपर या को-डेवलपर से जगह का सहमति पत्र या अस्थायी प्रस्ताव चाहिए। इसलिए ऑफ़िस चुनना और मंज़ूरी साथ-साथ चलते हैं।

## बाकी भारत को बिक्री
व्यापार के लिए SEZ को बाकी भारत से अलग माना जाता है। SEZ से डोमेस्टिक टैरिफ़ एरिया में जाने वाले सामान पर SEZ अधिनियम की धारा 30 लागू होती है, काफ़ी कुछ आयात की तरह। आपके कारोबार पर यह कैसे लागू होता है, सलाहकार से पूछें।

## SEZ के घर
कुछ आवासीय इमारतें SEZ के अंदर हैं। शहर की इमारत सूची में वे “Dual” लिखी हैं। ख़रीदार या किरायेदार के लिए इसका मतलब हर इमारत में अलग है: फ़ैसले से पहले पूछें।`,
      gu: `સ્પેશિયલ ઇકોનોમિક ઝોન એ SEZ અધિનિયમ, 2005 હેઠળ નિકાસ વધારવા માટે જાહેર કરાયેલો વિસ્તાર છે. તેની અંદરના ધંધા માટે પોતાના નિયમો છે.

GIFT SEZ 261 એકરનો મલ્ટી-સર્વિસિસ ઝોન છે, જે નાણાકીય, ટેકનોલોજી અને સંલગ્ન સેવાઓ માટે છે. IFSC તેનો ભાગ છે.

## યુનિટ
SEZની અંદર સ્થપાયેલો ધંધો “યુનિટ” કહેવાય છે. તે માત્ર ઑફિસ ભાડે લઈને કામ શરૂ કરતો નથી: તે મંજૂરી માટે દરખાસ્ત મોકલે છે, અને અપ્રૂવલ કમિટી તેને સ્વીકારી શકે, શરતો સાથે સ્વીકારી શકે કે નકારી શકે. મંજૂરીને Letter of Approval કહે છે.

દરખાસ્ત કોને જાય તે ધંધા પર આધાર રાખે છે:

- IFSC યુનિટ માટે, IFSCAમાંથી નિમાયેલા Administratorને.
- બીજાં યુનિટ, જેમ કે IT સેવા કંપની, માટે ડેવલપમેન્ટ કમિશનરની કચેરીને.

## SEZમાં જગ્યા
અરજી પહેલાં યુનિટને ઇમારતના ડેવલપર કે કો-ડેવલપર પાસેથી જગ્યાનો સંમતિ પત્ર કે કામચલાઉ ઑફર જોઈએ. એટલે ઑફિસની પસંદગી અને મંજૂરી સાથે સાથે ચાલે છે.

## બાકીના ભારતને વેચાણ
વેપાર માટે SEZને બાકીના ભારતથી અલગ ગણાય છે. SEZમાંથી ડોમેસ્ટિક ટેરિફ એરિયામાં જતા માલ પર SEZ અધિનિયમની કલમ 30 લાગુ પડે છે, ઘણે અંશે આયાતની જેમ. તમારા ધંધાને તે કેવી રીતે લાગુ પડે, સલાહકારને પૂછો.

## SEZનાં ઘરો
કેટલીક રહેણાંક ઇમારતો SEZની અંદર છે. શહેરની ઇમારત યાદીમાં તે “Dual” લખેલી છે. ખરીદનાર કે ભાડૂત માટે તેનો અર્થ દરેક ઇમારતમાં જુદો છે: નિર્ણય પહેલાં પૂછો.`,
    },
    sources: [SEZ_ACT, GIFT_SEZ_PAGE, BOOKLET, BUILDING_LIST],
    links: [OFFICIAL.sez, OFFICIAL.sezOnline],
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
    summary: {
      en: 'The part of GIFT City outside the SEZ, where business runs under India’s ordinary rules.',
      hi: 'GIFT City का SEZ के बाहर का हिस्सा, जहाँ कारोबार भारत के आम नियमों से चलता है।',
      gu: 'GIFT City નો SEZ બહારનો ભાગ, જ્યાં ધંધો ભારતના સામાન્ય નિયમોથી ચાલે છે.',
    },
    body: {
      en: `The SEZ Act defines the Domestic Tariff Area as the whole of India apart from the Special Economic Zones. So “DTA” is not a special status: it is the normal state of things.

In GIFT City it means the part outside the SEZ, which the city sets aside for business to do with India. It is the larger part, 625 of the city’s 886 acres.

## What this means for a business
- No SEZ unit approval is needed to take an office and start work.
- The business follows the same company, tax and sector rules as anywhere else in Gujarat.
- A financial business here is regulated by the usual regulator, such as RBI, SEBI or IRDAI, and not by IFSCA.
- It can deal in rupees with customers in India.

## What is there
The city’s booklet names banks, information technology and IT-enabled services companies, and other businesses in this zone. The DTA also has the large office towers GIFT One and GIFT Two, and most of the homes and social buildings.

## Homes
Most residential buildings in GIFT City are in the DTA. Being in the DTA does not by itself say who may buy or live in a home: see the topic on that.

## The building rules still apply
Both zones are inside GIFT City, so both follow the GIFT development regulations for building work and the city’s guidelines for office interiors.`,
      hi: `SEZ अधिनियम के अनुसार डोमेस्टिक टैरिफ़ एरिया यानी स्पेशल इकोनॉमिक ज़ोन को छोड़कर पूरा भारत। इसलिए “DTA” कोई ख़ास दर्जा नहीं: यह सामान्य स्थिति है।

GIFT City में इसका मतलब SEZ के बाहर का हिस्सा है, जिसे शहर भारत से जुड़े कारोबार के लिए रखता है। यही बड़ा हिस्सा है: शहर के 886 एकड़ में से 625।

## कारोबार के लिए इसका मतलब
- ऑफ़िस लेकर काम शुरू करने के लिए SEZ यूनिट की मंज़ूरी नहीं चाहिए।
- कारोबार पर कंपनी, कर और क्षेत्र के वही नियम लागू होते हैं जो गुजरात में कहीं भी।
- यहाँ के वित्तीय कारोबार का नियमन RBI, SEBI या IRDAI जैसे आम नियामक करते हैं, IFSCA नहीं।
- वह भारत के ग्राहकों के साथ रुपये में काम कर सकता है।

## वहाँ क्या है
शहर की पुस्तिका इस ज़ोन में बैंक, IT और IT-आधारित सेवा कंपनियाँ और दूसरे कारोबार गिनाती है। बड़े ऑफ़िस टावर GIFT One और GIFT Two, और ज़्यादातर घर व सामाजिक इमारतें भी DTA में हैं।

## घर
GIFT City की ज़्यादातर आवासीय इमारतें DTA में हैं। DTA में होने भर से तय नहीं होता कि घर कौन ख़रीद या रह सकता है: उसका विषय देखें।

## निर्माण के नियम फिर भी लागू
दोनों ज़ोन GIFT City के अंदर हैं, इसलिए दोनों में निर्माण के लिए GIFT विकास नियम और ऑफ़िस के अंदरूनी काम के लिए शहर के दिशा-निर्देश लागू हैं।`,
      gu: `SEZ અધિનિયમ મુજબ ડોમેસ્ટિક ટેરિફ એરિયા એટલે સ્પેશિયલ ઇકોનોમિક ઝોન સિવાયનું આખું ભારત. એટલે “DTA” કોઈ ખાસ દરજ્જો નથી: તે સામાન્ય સ્થિતિ છે.

GIFT City માં તેનો અર્થ SEZ બહારનો ભાગ છે, જેને શહેર ભારત સાથે સંકળાયેલા ધંધા માટે રાખે છે. આ મોટો ભાગ છે: શહેરના 886 એકરમાંથી 625.

## ધંધા માટે તેનો અર્થ
- ઑફિસ લઈને કામ શરૂ કરવા SEZ યુનિટની મંજૂરી જોઈતી નથી.
- ધંધાને કંપની, કર અને ક્ષેત્રના એ જ નિયમો લાગે છે જે ગુજરાતમાં બીજે ક્યાંય.
- અહીંના નાણાકીય ધંધાનું નિયમન RBI, SEBI કે IRDAI જેવા સામાન્ય નિયામકો કરે છે, IFSCA નહીં.
- તે ભારતના ગ્રાહકો સાથે રૂપિયામાં કામ કરી શકે છે.

## ત્યાં શું છે
શહેરની પુસ્તિકા આ ઝોનમાં બેંકો, IT અને IT-આધારિત સેવા કંપનીઓ અને બીજા ધંધા ગણાવે છે. મોટા ઑફિસ ટાવર GIFT One અને GIFT Two, અને મોટા ભાગનાં ઘરો તથા સામાજિક ઇમારતો પણ DTAમાં છે.

## ઘરો
GIFT City ની મોટા ભાગની રહેણાંક ઇમારતો DTAમાં છે. DTAમાં હોવાથી જ નક્કી થતું નથી કે ઘર કોણ ખરીદી કે રહી શકે: તેનો વિષય જુઓ.

## બાંધકામના નિયમો તો લાગુ જ છે
બંને ઝોન GIFT City ની અંદર છે, એટલે બંનેમાં બાંધકામ માટે GIFT વિકાસ નિયમો અને ઑફિસના આંતરિક કામ માટે શહેરની માર્ગદર્શિકા લાગુ પડે છે.`,
    },
    sources: [SEZ_ACT, BOOKLET, BUILDING_LIST, INTERIORS],
    asOf: NOW,
  },
  {
    id: 'ifsc-vs-dta',
    group: 'city',
    term: {
      en: 'Difference between IFSC and DTA',
      hi: 'IFSC और DTA में अंतर',
      gu: 'IFSC અને DTA વચ્ચે તફાવત',
    },
    summary: {
      en: 'Side by side: currency, regulator, approvals and which one suits a business.',
      hi: 'आमने-सामने: मुद्रा, नियामक, मंज़ूरी और किस कारोबार को कौन सा ठीक है।',
      gu: 'સામસામે: ચલણ, નિયામક, મંજૂરી અને કયા ધંધાને કયું ફાવે.',
    },
    body: {
      en: `Both are in GIFT City and a short distance apart, but legally they are far apart. The IFSC is inside the SEZ and faces the world; the DTA is ordinary India.

## Customers and currency
- IFSC: cross-border financial services in freely convertible foreign currency. A unit counts as resident outside India for foreign exchange.
- DTA: business to do with India, in rupees, like anywhere else in the country.

## Who regulates financial businesses
- IFSC: one regulator, IFSCA.
- DTA: the usual regulators, such as RBI for banks, SEBI for securities and IRDAI for insurance.

## What it takes to start
- IFSC: space in the SEZ, an entity or branch, approval of the SEZ unit and a registration or licence from IFSCA, filed through IFSCA’s single window.
- DTA: an entity, an office and whatever licences the activity needs anywhere in India.

## Which one suits you
The IFSC is for activities that IFSCA permits and that serve customers across borders, such as international banking, funds, insurance, leasing of aircraft and ships, or a group’s global in-house centre.

The DTA suits businesses that sell mainly within India: a consultancy, a branch of a bank serving local customers, a software company serving Indian clients, or a shop.

Some groups have both: a DTA office for Indian business and an IFSC unit for international business. These are separate set-ups with separate books and approvals.`,
      hi: `दोनों GIFT City में हैं और पास-पास, पर क़ानूनी तौर पर बहुत अलग। IFSC SEZ के अंदर है और दुनिया के लिए है; DTA आम भारत है।

## ग्राहक और मुद्रा
- IFSC: आसानी से बदली जा सकने वाली विदेशी मुद्रा में सीमा-पार वित्तीय सेवाएँ। विदेशी मुद्रा के लिए यूनिट भारत के बाहर की मानी जाती है।
- DTA: भारत से जुड़ा कारोबार, रुपये में, देश में कहीं और की तरह।

## वित्तीय कारोबार का नियामक
- IFSC: एक नियामक, IFSCA।
- DTA: आम नियामक, जैसे बैंकों के लिए RBI, प्रतिभूतियों के लिए SEBI और बीमा के लिए IRDAI।

## शुरू करने के लिए क्या चाहिए
- IFSC: SEZ में जगह, एक इकाई या शाखा, SEZ यूनिट की मंज़ूरी और IFSCA का पंजीकरण या लाइसेंस, जो IFSCA की सिंगल विंडो से भरे जाते हैं।
- DTA: एक इकाई, एक ऑफ़िस और वे लाइसेंस जो उस काम के लिए भारत में कहीं भी चाहिए।

## आपके लिए कौन सा ठीक है
IFSC उन कामों के लिए है जिन्हें IFSCA की अनुमति है और जो सीमा-पार ग्राहकों के लिए हैं, जैसे अंतरराष्ट्रीय बैंकिंग, फ़ंड, बीमा, विमान और जहाज़ लीज़िंग, या किसी समूह का ग्लोबल इन-हाउस सेंटर।

DTA उन कारोबार के लिए ठीक है जो मुख्य रूप से भारत के अंदर बेचते हैं: कंसल्टेंसी, स्थानीय ग्राहकों वाली बैंक शाखा, भारतीय ग्राहकों वाली सॉफ़्टवेयर कंपनी या दुकान।

कुछ समूह दोनों रखते हैं: भारत के कारोबार के लिए DTA ऑफ़िस और अंतरराष्ट्रीय कारोबार के लिए IFSC यूनिट। दोनों की इकाई, खाते और मंज़ूरी अलग होती हैं।`,
      gu: `બંને GIFT City માં છે અને નજીક નજીક, પણ કાયદાની રીતે ઘણાં જુદાં. IFSC SEZની અંદર છે અને દુનિયા માટે છે; DTA સામાન્ય ભારત છે.

## ગ્રાહકો અને ચલણ
- IFSC: સહેલાઈથી બદલી શકાય તેવા વિદેશી ચલણમાં સરહદ પારની નાણાકીય સેવાઓ. વિદેશી હૂંડિયામણ માટે યુનિટ ભારત બહારનું ગણાય.
- DTA: ભારત સાથે સંકળાયેલો ધંધો, રૂપિયામાં, દેશમાં બીજે ક્યાંયની જેમ.

## નાણાકીય ધંધાનો નિયામક
- IFSC: એક નિયામક, IFSCA.
- DTA: સામાન્ય નિયામકો, જેમ કે બેંકો માટે RBI, સિક્યુરિટીઝ માટે SEBI અને વીમા માટે IRDAI.

## શરૂ કરવા શું જોઈએ
- IFSC: SEZમાં જગ્યા, એક એકમ કે શાખા, SEZ યુનિટની મંજૂરી અને IFSCAની નોંધણી કે લાઇસન્સ, જે IFSCAની સિંગલ વિન્ડો મારફત ભરાય છે.
- DTA: એક એકમ, એક ઑફિસ અને તે કામ માટે ભારતમાં ક્યાંય પણ જોઈતાં લાઇસન્સ.

## તમારા માટે કયું યોગ્ય
IFSC એવાં કામ માટે છે જેને IFSCAની છૂટ છે અને જે સરહદ પારના ગ્રાહકો માટે છે, જેમ કે આંતરરાષ્ટ્રીય બેંકિંગ, ફંડ, વીમો, વિમાન અને જહાજ લીઝિંગ, કે કોઈ જૂથનું ગ્લોબલ ઇન-હાઉસ સેન્ટર.

DTA એવા ધંધાને ફાવે જે મુખ્યત્વે ભારતની અંદર વેચે છે: કન્સલ્ટન્સી, સ્થાનિક ગ્રાહકોવાળી બેંક શાખા, ભારતીય ગ્રાહકોવાળી સૉફ્ટવેર કંપની કે દુકાન.

કેટલાંક જૂથ બંને રાખે છે: ભારતના ધંધા માટે DTA ઑફિસ અને આંતરરાષ્ટ્રીય ધંધા માટે IFSC યુનિટ. બંનેનાં એકમ, હિસાબ અને મંજૂરી અલગ હોય છે.`,
    },
    sources: [BOOKLET, SEZ_ACT, IFSCA_ABOUT, SWIT_CIRCULAR],
    asOf: NOW,
  },
  {
    id: 'blocks-zones',
    group: 'city',
    term: { en: 'Blocks and zones', hi: 'ब्लॉक और ज़ोन', gu: 'બ્લૉક અને ઝોન' },
    summary: {
      en: 'How an address in GIFT City works, and how this site gives locations.',
      hi: 'GIFT City का पता कैसे पढ़ें, और यह साइट जगह कैसे बताती है।',
      gu: 'GIFT City નું સરનામું કેવી રીતે વાંચવું, અને આ સાઇટ સ્થળ કેવી રીતે બતાવે છે.',
    },
    body: {
      en: `Addresses in GIFT City go by numbers, not by neighbourhood names: a block, a zone and a road, such as Block 41, Zone 4.

## Blocks
A block is a numbered parcel. Plots within a block carry letters, so 46H and 46I are two plots in Block 46. A building’s approvals and the city’s building list use the same numbers, which makes them the safest way to make sure two people mean the same building.

## Zones
The road zones numbered in an address are not the same thing as the SEZ and the DTA. When this site says “SEZ” or “DTA” it means the legal zone. Where we have worked it out rather than read it on an official list, we mark it “Likely” or “Unverified”.

## How this site shows a location
- Block and zone numbers.
- The distance to a well-known place, such as the GIFT City metro station, measured along the roads and not in a straight line.
- A pin on a map drawn from OpenStreetMap.

We do not invent area names, because the city has no official ones.

## Before you visit
Ask for the block and plot, and check them against the map. Several buildings by one developer can stand on different blocks with similar names.`,
      hi: `GIFT City में पते मोहल्ले के नाम से नहीं, नंबरों से चलते हैं: ब्लॉक, ज़ोन और सड़क, जैसे ब्लॉक 41, ज़ोन 4।

## ब्लॉक
ब्लॉक एक नंबर वाला भूखंड-समूह है। ब्लॉक के अंदर के प्लॉट पर अक्षर होते हैं, इसलिए 46H और 46I ब्लॉक 46 के दो प्लॉट हैं। इमारत की मंज़ूरियाँ और शहर की इमारत सूची यही नंबर इस्तेमाल करती हैं, इसलिए दो लोग एक ही इमारत की बात कर रहे हैं, यह पक्का करने का यह सबसे भरोसेमंद तरीका है।

## ज़ोन
पते में लिखे सड़क वाले ज़ोन और SEZ या DTA एक चीज़ नहीं हैं। यह साइट “SEZ” या “DTA” कहे तो मतलब क़ानूनी ज़ोन है। जहाँ हमने आधिकारिक सूची से पढ़ने की जगह ख़ुद निकाला है, वहाँ “Likely” या “Unverified” लिखते हैं।

## यह साइट जगह कैसे बताती है
- ब्लॉक और ज़ोन नंबर।
- किसी जाने-माने स्थान, जैसे GIFT City मेट्रो स्टेशन, की दूरी, जो सीधी रेखा में नहीं, सड़क के रास्ते नापी जाती है।
- OpenStreetMap से बने नक्शे पर एक पिन।

हम इलाक़ों के नाम नहीं गढ़ते, क्योंकि शहर के कोई आधिकारिक नाम नहीं हैं।

## देखने जाने से पहले
ब्लॉक और प्लॉट पूछें और नक्शे से मिलाएँ। एक ही डेवलपर की मिलते-जुलते नाम वाली कई इमारतें अलग-अलग ब्लॉक पर हो सकती हैं।`,
      gu: `GIFT City માં સરનામાં વિસ્તારનાં નામથી નહીં, નંબરથી ચાલે છે: બ્લૉક, ઝોન અને રસ્તો, જેમ કે બ્લૉક 41, ઝોન 4.

## બ્લૉક
બ્લૉક એ નંબરવાળો ભૂખંડ-સમૂહ છે. બ્લૉકની અંદરના પ્લૉટ પર અક્ષર હોય છે, એટલે 46H અને 46I બ્લૉક 46ના બે પ્લૉટ છે. ઇમારતની મંજૂરીઓ અને શહેરની ઇમારત યાદી આ જ નંબર વાપરે છે, એટલે બે જણ એક જ ઇમારતની વાત કરે છે તે પાકું કરવાનો આ સૌથી ભરોસાપાત્ર રસ્તો છે.

## ઝોન
સરનામામાં લખેલા રસ્તાવાળા ઝોન અને SEZ કે DTA એક વસ્તુ નથી. આ સાઇટ “SEZ” કે “DTA” કહે ત્યારે અર્થ કાયદાકીય ઝોન છે. જ્યાં અમે સત્તાવાર યાદીમાંથી વાંચવાને બદલે જાતે કાઢ્યું છે, ત્યાં “Likely” કે “Unverified” લખીએ છીએ.

## આ સાઇટ સ્થળ કેવી રીતે બતાવે છે
- બ્લૉક અને ઝોન નંબર.
- કોઈ જાણીતા સ્થળ, જેમ કે GIFT City મેટ્રો સ્ટેશન, સુધીનું અંતર, જે સીધી લીટીમાં નહીં, રસ્તા પર માપેલું છે.
- OpenStreetMap પરથી બનેલા નકશા પર એક પિન.

અમે વિસ્તારનાં નામ બનાવતા નથી, કારણ કે શહેરનાં કોઈ સત્તાવાર નામ નથી.

## જોવા જતાં પહેલાં
બ્લૉક અને પ્લૉટ પૂછો અને નકશા સાથે મેળવો. એક જ ડેવલપરની મળતાં નામવાળી કેટલીક ઇમારતો જુદા જુદા બ્લૉક પર હોઈ શકે.`,
    },
    sources: [BUILDING_LIST],
    asOf: NOW,
  },
  {
    id: 'comparison',
    group: 'city',
    term: {
      en: 'GIFT City and other business districts',
      hi: 'GIFT City और दूसरे बिज़नेस ज़िले',
      gu: 'GIFT City અને બીજા બિઝનેસ ડિસ્ટ્રિક્ટ',
    },
    summary: {
      en: 'How GIFT City differs from Mumbai’s Bandra Kurla Complex and Gurugram’s DLF Cyber City.',
      hi: 'मुंबई के Bandra Kurla Complex और गुरुग्राम के DLF Cyber City से GIFT City कैसे अलग है।',
      gu: 'મુંબઈના Bandra Kurla Complex અને ગુરુગ્રામના DLF Cyber City થી GIFT City કેવી રીતે જુદું છે.',
    },
    body: {
      en: `These places are often named together. They were made in different ways, and the differences matter when choosing an office. This is a comparison of set-up, not a ranking, and it leaves out rents and prices.

## GIFT City, Gandhinagar
- Developed by GIFTCL, a company of the Government of Gujarat, as a new city with offices and homes.
- Holds India’s first IFSC, inside its SEZ, with its own financial regulator, IFSCA. The city describes it as the only IFSC in India.
- Has both an SEZ and a Domestic Tariff Area.
- Planning by the GIFT Urban Development Authority; land on 99-year leases.
- City-wide district cooling, utility tunnel and piped waste collection.

## Bandra Kurla Complex, Mumbai
- Conceived in 1958 as another business centre to ease South Mumbai; MMRDA was made its planning authority in 1977.
- MMRDA owns and leases land in the E and G blocks, mainly on 80-year leases by public tender.
- G Block is envisioned as an international finance and business centre, and has institutions such as SEBI, the National Stock Exchange and SIDBI.
- Served by the underground Metro Line 3, inside a long-built city.

## DLF Cyber City, Gurugram
- A privately developed office district of the developer DLF, near the Delhi–Gurugram border on NH-8.
- DLF gives it as 125 acres with about 15 million sq ft of offices.
- Served by the Rapid Metro and highway, close to Delhi airport.

## Questions to ask of any district
- Does your activity need the IFSC? If so, only an IFSC will do.
- Where are your clients and staff?
- What are the lease term, the charges on top of rent and the fit-out rules?
- Which approvals apply, and how long do they take?`,
      hi: `इन जगहों का नाम अक्सर साथ लिया जाता है। ये अलग-अलग तरीकों से बनी हैं, और ऑफ़िस चुनते समय ये फ़र्क मायने रखते हैं। यह बनावट की तुलना है, रैंकिंग नहीं, और इसमें किराये और क़ीमतें नहीं हैं।

## GIFT City, गांधीनगर
- गुजरात सरकार की कंपनी GIFTCL द्वारा ऑफ़िस और घरों वाले नए शहर के रूप में विकसित।
- इसके SEZ में भारत का पहला IFSC है, जिसका अपना वित्तीय नियामक IFSCA है। शहर इसे भारत का अकेला IFSC बताता है।
- SEZ और डोमेस्टिक टैरिफ़ एरिया दोनों हैं।
- योजना GIFT Urban Development Authority की; ज़मीन 99 साल की लीज़ पर।
- पूरे शहर में डिस्ट्रिक्ट कूलिंग, सेवा सुरंग और पाइप से कचरा संग्रह।

## Bandra Kurla Complex, मुंबई
- 1958 में दक्षिण मुंबई का बोझ घटाने के लिए दूसरे कारोबारी केंद्र के रूप में सोचा गया; 1977 में MMRDA इसकी योजना प्राधिकरण बनी।
- E और G ब्लॉक की ज़मीन MMRDA की है, जिसे वह मुख्यतः सार्वजनिक निविदा से 80 साल की लीज़ पर देती है।
- G ब्लॉक को अंतरराष्ट्रीय वित्त और कारोबार केंद्र के रूप में देखा गया है, और वहाँ SEBI, National Stock Exchange और SIDBI जैसे संस्थान हैं।
- पहले से बसे शहर के बीच, भूमिगत मेट्रो लाइन 3 से जुड़ा।

## DLF Cyber City, गुरुग्राम
- डेवलपर DLF का निजी तौर पर विकसित ऑफ़िस ज़िला, NH-8 पर दिल्ली-गुरुग्राम सीमा के पास।
- DLF इसे 125 एकड़ और करीब 1.5 करोड़ वर्ग फ़ुट ऑफ़िस बताता है।
- रैपिड मेट्रो और हाईवे से जुड़ा, दिल्ली हवाई अड्डे के पास।

## किसी भी ज़िले से पूछने के सवाल
- क्या आपके काम के लिए IFSC ज़रूरी है? तो सिर्फ़ IFSC ही चलेगा।
- आपके ग्राहक और कर्मचारी कहाँ हैं?
- लीज़ की अवधि, किराये के ऊपर के शुल्क और फ़िट-आउट के नियम क्या हैं?
- कौन सी मंज़ूरियाँ लगती हैं, और कितना समय लेती हैं?`,
      gu: `આ જગ્યાઓનાં નામ ઘણી વાર સાથે લેવાય છે. તે જુદી જુદી રીતે બની છે, અને ઑફિસ પસંદ કરતી વખતે આ ફરક મહત્ત્વના છે. આ રચનાની સરખામણી છે, ક્રમાંક નથી, અને તેમાં ભાડાં અને કિંમતો નથી.

## GIFT City, ગાંધીનગર
- ગુજરાત સરકારની કંપની GIFTCL દ્વારા ઑફિસ અને ઘરોવાળા નવા શહેર તરીકે વિકસિત.
- તેના SEZમાં ભારતનું પહેલું IFSC છે, જેનો પોતાનો નાણાકીય નિયામક IFSCA છે. શહેર તેને ભારતનું એકમાત્ર IFSC ગણાવે છે.
- SEZ અને ડોમેસ્ટિક ટેરિફ એરિયા બંને છે.
- આયોજન GIFT Urban Development Authorityનું; જમીન 99 વર્ષની લીઝ પર.
- આખા શહેરમાં ડિસ્ટ્રિક્ટ કૂલિંગ, સર્વિસ ટનલ અને પાઇપથી કચરા સંગ્રહ.

## Bandra Kurla Complex, મુંબઈ
- 1958માં દક્ષિણ મુંબઈનો ભાર ઘટાડવા બીજા વેપાર કેન્દ્ર તરીકે વિચારાયું; 1977માં MMRDA તેની આયોજન સત્તા બની.
- E અને G બ્લૉકની જમીન MMRDAની છે, જે તે મુખ્યત્વે જાહેર ટેન્ડરથી 80 વર્ષની લીઝ પર આપે છે.
- G બ્લૉકને આંતરરાષ્ટ્રીય નાણાં અને વેપાર કેન્દ્ર તરીકે કલ્પાયું છે, અને ત્યાં SEBI, National Stock Exchange અને SIDBI જેવી સંસ્થાઓ છે.
- પહેલેથી વસેલા શહેરની વચ્ચે, ભૂગર્ભ મેટ્રો લાઇન 3થી જોડાયેલું.

## DLF Cyber City, ગુરુગ્રામ
- ડેવલપર DLFનો ખાનગી રીતે વિકસાવેલો ઑફિસ વિસ્તાર, NH-8 પર દિલ્હી-ગુરુગ્રામ સરહદ પાસે.
- DLF તેને 125 એકર અને આશરે 1.5 કરોડ ચો. ફૂટ ઑફિસ ગણાવે છે.
- રૅપિડ મેટ્રો અને હાઇવેથી જોડાયેલું, દિલ્હી ઍરપોર્ટની નજીક.

## કોઈ પણ વિસ્તાર વિશે પૂછવાના પ્રશ્નો
- શું તમારા કામ માટે IFSC જરૂરી છે? તો માત્ર IFSC જ ચાલશે.
- તમારા ગ્રાહકો અને કર્મચારીઓ ક્યાં છે?
- લીઝની મુદત, ભાડા ઉપરના ચાર્જ અને ફિટ-આઉટના નિયમો શું છે?
- કઈ મંજૂરીઓ લાગે છે, અને કેટલો સમય લે છે?`,
    },
    sources: [BOOKLET, GIFT_IFSC_PAGE, MMRDA_BKC, MMRDA_LAND, DLF_CYBERCITY],
    asOf: NOW,
  },
];
