import { BOOKLET, HOME_HANDBOOK, INTERIORS, OFFICE_HANDBOOK, OFFICIAL } from './sources';
import type { GuideEntry } from './types';

const NOW = '2026-12-28';

export const RUNNING: GuideEntry[] = [
  {
    id: 'district-cooling',
    group: 'running',
    term: { en: 'District cooling', hi: 'डिस्ट्रिक्ट कूलिंग', gu: 'ડિસ્ટ્રિક્ટ કૂલિંગ' },
    summary: {
      en: 'Air conditioning from a central plant, what it means for your unit and its bill.',
      hi: 'केंद्रीय प्लांट से एयर कंडीशनिंग, और आपकी यूनिट व बिल के लिए इसका मतलब।',
      gu: 'કેન્દ્રીય પ્લાન્ટથી ઍર કન્ડિશનિંગ, અને તમારા યુનિટ તથા બિલ માટે તેનો અર્થ.',
    },
    body: {
      en: `In GIFT City, chilled water is made at a central plant and piped to the buildings, instead of each building running its own chillers.

## How it reaches you
The pipes run through the underground utility tunnel to an energy transfer station in each building. From there the building’s own system carries the cooling to each home or office.

## What changes inside your unit
- The indoor units are chilled-water units, such as fan coil units, cassettes, air handling units or chilled-water high wall units.
- They must be chosen to match the temperatures the district system works at. The city’s interior guidelines set this out.
- An ordinary split air conditioner is not the same thing: ask the developer before buying any equipment.

## What it costs
It is charged at a tariff that changes from year to year, billed separately from electricity. Ask for:

- The current tariff and how your share is metered.
- Any fixed or capacity charge payable even when you use little.
- The deposit and connection charge.
- A real bill for a unit of the same size, if the building is occupied.

Offices should also ask whether cooling runs outside normal hours, and at what extra cost.`,
      hi: `GIFT City में ठंडा पानी एक केंद्रीय प्लांट पर बनता है और पाइप से इमारतों तक पहुँचता है, हर इमारत अपने चिलर नहीं चलाती।

## आप तक कैसे पहुँचता है
पाइप ज़मीन के नीचे की सेवा सुरंग से हर इमारत के एनर्जी ट्रांसफ़र स्टेशन तक जाते हैं। वहाँ से इमारत की अपनी व्यवस्था ठंडक हर घर या ऑफ़िस तक पहुँचाती है।

## आपकी यूनिट के अंदर क्या बदलता है
- अंदर के यूनिट ठंडे पानी वाले होते हैं, जैसे फ़ैन कॉइल, कैसेट, एयर हैंडलिंग यूनिट या ठंडे पानी वाले हाई वॉल यूनिट।
- उन्हें उन तापमानों के हिसाब से चुनना होता है जिन पर डिस्ट्रिक्ट सिस्टम चलता है। शहर के इंटीरियर दिशा-निर्देशों में यह लिखा है।
- आम स्प्लिट एसी वही चीज़ नहीं है: कोई उपकरण ख़रीदने से पहले डेवलपर से पूछें।

## ख़र्च कितना
इसका शुल्क साल-दर-साल बदलने वाले टैरिफ़ से लगता है, और बिजली से अलग बिल होता है। पूछें:

- मौजूदा टैरिफ़ और आपका हिस्सा कैसे नापा जाता है।
- कम इस्तेमाल पर भी लगने वाला कोई तय या क्षमता शुल्क।
- जमा राशि और कनेक्शन शुल्क।
- इमारत में लोग रह रहे हों तो उसी आकार की यूनिट का असली बिल।

ऑफ़िस यह भी पूछें कि सामान्य समय के बाहर कूलिंग चलती है या नहीं, और कितने अतिरिक्त ख़र्च पर।`,
      gu: `GIFT City માં ઠંડું પાણી કેન્દ્રીય પ્લાન્ટમાં બને છે અને પાઇપથી ઇમારતો સુધી પહોંચે છે, દરેક ઇમારત પોતાનાં ચિલર ચલાવતી નથી.

## તમારા સુધી કેવી રીતે પહોંચે
પાઇપ જમીન નીચેની સર્વિસ ટનલમાંથી દરેક ઇમારતના એનર્જી ટ્રાન્સફર સ્ટેશન સુધી જાય છે. ત્યાંથી ઇમારતની પોતાની વ્યવસ્થા ઠંડક દરેક ઘર કે ઑફિસ સુધી લઈ જાય છે.

## તમારા યુનિટની અંદર શું બદલાય
- અંદરનાં યુનિટ ઠંડા પાણીવાળાં હોય છે, જેમ કે ફૅન કૉઇલ, કૅસેટ, ઍર હૅન્ડલિંગ યુનિટ કે ઠંડા પાણીવાળાં હાઇ વૉલ યુનિટ.
- ડિસ્ટ્રિક્ટ સિસ્ટમ જે તાપમાને ચાલે છે તે પ્રમાણે તે પસંદ કરવાં પડે. શહેરની ઇન્ટિરિયર માર્ગદર્શિકામાં આ લખેલું છે.
- સામાન્ય સ્પ્લિટ ઍસી એ જ વસ્તુ નથી: કોઈ સાધન ખરીદતાં પહેલાં ડેવલપરને પૂછો.

## ખર્ચ કેટલો
તેનો ચાર્જ દર વર્ષે બદલાતા ટેરિફ મુજબ લાગે છે, અને વીજળીથી અલગ બિલ આવે છે. પૂછો:

- હાલનો ટેરિફ અને તમારો હિસ્સો કેવી રીતે મપાય છે.
- ઓછું વાપરો તો પણ લાગતો કોઈ નક્કી કે ક્ષમતા ચાર્જ.
- ડિપોઝિટ અને જોડાણ ચાર્જ.
- ઇમારતમાં લોકો રહેતા હોય તો એ જ કદના યુનિટનું સાચું બિલ.

ઑફિસે એ પણ પૂછવું કે સામાન્ય સમય બહાર કૂલિંગ ચાલે છે કે નહીં, અને કેટલા વધારાના ખર્ચે.`,
    },
    sources: [INTERIORS, HOME_HANDBOOK, OFFICE_HANDBOOK, BOOKLET],
    links: [OFFICIAL.developers],
    asOf: NOW,
  },
  {
    id: 'utilities',
    group: 'running',
    term: { en: 'Power, water and gas', hi: 'बिजली, पानी और गैस', gu: 'વીજળી, પાણી અને ગેસ' },
    summary: {
      en: 'Who supplies electricity, water and cooking gas, and what to arrange before moving in.',
      hi: 'बिजली, पानी और रसोई गैस कौन देता है, और आने से पहले क्या करें।',
      gu: 'વીજળી, પાણી અને રાંધણ ગેસ કોણ આપે, અને રહેવા આવતાં પહેલાં શું કરવું.',
    },
    body: {
      en: `Several services that a city usually leaves to different bodies are planned together in GIFT City, with the lines run through an underground tunnel so roads need not be dug up.

## Electricity
GIFT Power Company supplies power. Its tariff is approved each year by the state’s electricity regulator. A new connection is applied for on the city’s utility portal.

## Water and sewage
GIFTCL supplies water and takes away sewage, with treatment and reuse of waste water. Connections for water, sewage, cooling and waste are applied for on one form.

## Cooking gas
Piped gas comes from Gujarat Gas and is billed every two months. There are no cylinders to store, and LPG cylinders are not allowed during interior work.

## Before you move in
- Ask whether the unit already has its own meters.
- Ask what deposits and connection charges are due, and who pays them, you or the developer.
- Ask about backup power: what it covers in your unit and in common areas.
- Check that there are no unpaid bills from an earlier occupant.

Tariffs change every year, so this guide gives none.`,
      hi: `जो सेवाएँ शहरों में आम तौर पर अलग-अलग संस्थाओं पर होती हैं, वे GIFT City में साथ योजना बनाकर दी जाती हैं, और लाइनें ज़मीन के नीचे की सुरंग से जाती हैं ताकि सड़कें न खोदनी पड़ें।

## बिजली
बिजली GIFT Power Company देती है। उसका टैरिफ़ हर साल राज्य का बिजली नियामक मंज़ूर करता है। नया कनेक्शन शहर के यूटिलिटी पोर्टल पर माँगा जाता है।

## पानी और गंदा पानी
GIFTCL पानी देती और गंदा पानी ले जाती है, और उसे साफ़ कर दोबारा इस्तेमाल किया जाता है। पानी, गंदे पानी, कूलिंग और कचरे के कनेक्शन एक ही फ़ॉर्म से माँगे जाते हैं।

## रसोई गैस
पाइप वाली गैस गुजरात गैस की है, जिसका बिल हर दो महीने आता है। सिलेंडर रखने की ज़रूरत नहीं, और अंदरूनी काम के दौरान LPG सिलेंडर की अनुमति नहीं।

## आने से पहले
- पूछें कि यूनिट के अपने मीटर लगे हैं या नहीं।
- कौन सी जमा राशि और कनेक्शन शुल्क देने हैं, और कौन देगा, आप या डेवलपर।
- बैकअप बिजली के बारे में पूछें: आपकी यूनिट और साझा जगहों में क्या चलेगा।
- जाँचें कि पिछले रहने वाले के कोई बिल बाकी न हों।

टैरिफ़ हर साल बदलते हैं, इसलिए यह गाइड कोई दर नहीं देती।`,
      gu: `શહેરોમાં સામાન્ય રીતે જુદી જુદી સંસ્થાઓ પાસે રહેતી સેવાઓ GIFT City માં સાથે આયોજન કરીને અપાય છે, અને લાઇનો જમીન નીચેની ટનલમાંથી જાય છે જેથી રસ્તા ખોદવા ન પડે.

## વીજળી
વીજળી GIFT Power Company આપે છે. તેનો ટેરિફ દર વર્ષે રાજ્યનો વીજ નિયામક મંજૂર કરે છે. નવું જોડાણ શહેરના યુટિલિટી પોર્ટલ પર મગાય છે.

## પાણી અને ગંદું પાણી
GIFTCL પાણી આપે અને ગંદું પાણી લઈ જાય છે, અને તેને શુદ્ધ કરી ફરી વાપરવામાં આવે છે. પાણી, ગંદા પાણી, કૂલિંગ અને કચરાનાં જોડાણ એક જ ફૉર્મથી મગાય છે.

## રાંધણ ગેસ
પાઇપવાળો ગેસ ગુજરાત ગેસનો છે, જેનું બિલ દર બે મહિને આવે છે. સિલિન્ડર રાખવા પડતા નથી, અને આંતરિક કામ દરમિયાન LPG સિલિન્ડરની છૂટ નથી.

## રહેવા આવતાં પહેલાં
- પૂછો કે યુનિટનાં પોતાનાં મીટર લાગેલાં છે કે નહીં.
- કઈ ડિપોઝિટ અને જોડાણ ચાર્જ ભરવાના છે, અને કોણ ભરશે, તમે કે ડેવલપર.
- બૅકઅપ વીજળી વિશે પૂછો: તમારા યુનિટ અને સહિયારા ભાગમાં શું ચાલશે.
- તપાસો કે અગાઉ રહેનારનાં કોઈ બિલ બાકી ન હોય.

ટેરિફ દર વર્ષે બદલાય છે, એટલે આ ગાઇડ કોઈ દર આપતી નથી.`,
    },
    sources: [HOME_HANDBOOK, OFFICE_HANDBOOK, INTERIORS, BOOKLET],
    links: [OFFICIAL.developers],
    asOf: NOW,
  },
  {
    id: 'waste',
    group: 'running',
    term: {
      en: 'Automated waste collection',
      hi: 'स्वचालित कचरा संग्रह',
      gu: 'સ્વચાલિત કચરા સંગ્રહ',
    },
    summary: {
      en: 'Waste travels through pipes to a central plant instead of by truck.',
      hi: 'कचरा गाड़ी की जगह पाइप से केंद्रीय प्लांट तक जाता है।',
      gu: 'કચરો ગાડીને બદલે પાઇપથી કેન્દ્રીય પ્લાન્ટ સુધી જાય છે.',
    },
    body: {
      en: `Each building in GIFT City is connected to an automated waste collection system. Waste dropped into the building’s chutes is carried through pipes to a central collection and segregation plant.

## Why it matters day to day
- No collection trucks going round the buildings.
- Fewer bins standing in common areas.
- Less handling by people.

## What still needs care
- Follow the building’s rule on which waste goes down which chute.
- Large, sharp or hazardous items do not belong in a chute. Ask how the building takes them.
- Electronic waste and batteries go separately.
- Waste from interior work is not household waste: it must be separated, stored as agreed and removed through authorised vendors, and combustible material removed every day.

## Charges
Waste collection is a city service with its own tariff, which changes yearly. Ask whether it is billed to you or included in the building’s maintenance charge.`,
      hi: `GIFT City की हर इमारत स्वचालित कचरा संग्रह व्यवस्था से जुड़ी है। इमारत के शूट में डाला कचरा पाइपों से केंद्रीय संग्रह और छँटाई प्लांट तक जाता है।

## रोज़मर्रा में इसका मतलब
- इमारतों के आसपास कचरा गाड़ियाँ नहीं घूमतीं।
- साझा जगहों में कम डिब्बे।
- लोगों का कचरे से कम संपर्क।

## फिर भी ध्यान रखें
- कौन सा कचरा किस शूट में जाएगा, इमारत का नियम मानें।
- बड़ी, नुकीली या ख़तरनाक चीज़ें शूट में न डालें। पूछें कि इमारत उन्हें कैसे लेती है।
- इलेक्ट्रॉनिक कचरा और बैटरी अलग दें।
- अंदरूनी काम का कचरा घरेलू कचरा नहीं: उसे अलग करें, तय जगह रखें और अधिकृत विक्रेता से हटवाएँ, और जलने वाला सामान रोज़ हटाएँ।

## शुल्क
कचरा संग्रह शहर की सेवा है जिसका अपना टैरिफ़ है, जो सालाना बदलता है। पूछें कि इसका बिल आपको आता है या इमारत के मेंटेनेंस में शामिल है।`,
      gu: `GIFT City ની દરેક ઇમારત સ્વચાલિત કચરા સંગ્રહ વ્યવસ્થા સાથે જોડાયેલી છે. ઇમારતના શૂટમાં નાખેલો કચરો પાઇપથી કેન્દ્રીય સંગ્રહ અને વર્ગીકરણ પ્લાન્ટ સુધી જાય છે.

## રોજિંદા જીવનમાં તેનો અર્થ
- ઇમારતોની આસપાસ કચરાની ગાડીઓ ફરતી નથી.
- સહિયારા ભાગમાં ઓછા ડબ્બા.
- લોકોનો કચરા સાથે ઓછો સંપર્ક.

## છતાં ધ્યાન રાખો
- કયો કચરો કયા શૂટમાં જાય, ઇમારતનો નિયમ પાળો.
- મોટી, ધારદાર કે જોખમી વસ્તુઓ શૂટમાં ન નાખો. પૂછો કે ઇમારત તે કેવી રીતે લે છે.
- ઇલેક્ટ્રૉનિક કચરો અને બૅટરી અલગ આપો.
- આંતરિક કામનો કચરો ઘરનો કચરો નથી: તેને અલગ કરો, નક્કી જગ્યાએ રાખો અને અધિકૃત વેન્ડર મારફત હટાવો, અને સળગી શકે તેવો સામાન રોજ હટાવો.

## ચાર્જ
કચરા સંગ્રહ શહેરની સેવા છે જેનો પોતાનો ટેરિફ છે, જે દર વર્ષે બદલાય છે. પૂછો કે તેનું બિલ તમને આવે છે કે ઇમારતના મેન્ટેનન્સમાં સામેલ છે.`,
    },
    sources: [HOME_HANDBOOK, INTERIORS, BOOKLET],
    asOf: NOW,
  },
  {
    id: 'clm',
    group: 'running',
    term: {
      en: 'City Level Maintenance (CLM) charge',
      hi: 'सिटी लेवल मेंटेनेंस (CLM) शुल्क',
      gu: 'સિટી લેવલ મેન્ટેનન્સ (CLM) ચાર્જ',
    },
    summary: {
      en: 'The charge for the upkeep of the city, on top of the building’s own.',
      hi: 'शहर के रखरखाव का शुल्क, इमारत के अपने शुल्क के अलावा।',
      gu: 'શહેરની જાળવણીનો ચાર્જ, ઇમારતના પોતાના ચાર્જ ઉપરાંત.',
    },
    body: {
      en: `The City Level Maintenance charge is paid to GIFTCL for the upkeep of what the whole city shares. It is separate from, and in addition to, what a building’s own society or developer charges for the building.

## Two charges, not one
- CLM: the city, such as its shared roads and common infrastructure.
- Building maintenance: the lifts, lobbies, security and cleaning of your own building.

Utility bills for power, water, cooling and gas come on top of both.

## Ask before you decide
- The current amount, and on which area it is worked out: carpet, built-up or saleable.
- From what date it starts: allotment, possession or occupancy.
- Whether any is collected in advance or held as a deposit.
- How it has changed over the past years.
- In a lease, whether you or the owner pays it.

On a large office these charges add up every month, so put them beside the rent when comparing offices.`,
      hi: `सिटी लेवल मेंटेनेंस शुल्क पूरे शहर की साझा चीज़ों के रखरखाव के लिए GIFTCL को दिया जाता है। यह इमारत की अपनी सोसायटी या डेवलपर के इमारत के शुल्क से अलग और उसके अलावा है।

## एक नहीं, दो शुल्क
- CLM: शहर, जैसे साझा सड़कें और बुनियादी ढाँचा।
- इमारत का मेंटेनेंस: आपकी अपनी इमारत की लिफ़्ट, लॉबी, सुरक्षा और सफ़ाई।

बिजली, पानी, कूलिंग और गैस के बिल इन दोनों के अलावा हैं।

## फ़ैसले से पहले पूछें
- मौजूदा रकम, और किस एरिया पर निकलती है: कारपेट, बिल्ट-अप या सेलेबल।
- किस तारीख़ से शुरू होती है: आवंटन, कब्ज़ा या रहना।
- क्या कुछ पहले से लिया जाता है या जमा रखा जाता है।
- पिछले सालों में कैसे बदली है।
- लीज़ में इसे आप देंगे या मालिक।

बड़े ऑफ़िस पर ये शुल्क हर महीने जुड़ते हैं, इसलिए ऑफ़िसों की तुलना में इन्हें किराये के साथ रखें।`,
      gu: `સિટી લેવલ મેન્ટેનન્સ ચાર્જ આખા શહેરની સહિયારી વસ્તુઓની જાળવણી માટે GIFTCLને ભરાય છે. તે ઇમારતની પોતાની સોસાયટી કે ડેવલપરના ઇમારતના ચાર્જથી અલગ અને તે ઉપરાંત છે.

## એક નહીં, બે ચાર્જ
- CLM: શહેર, જેમ કે સહિયારા રસ્તા અને માળખાકીય સુવિધા.
- ઇમારતનું મેન્ટેનન્સ: તમારી પોતાની ઇમારતની લિફ્ટ, લૉબી, સુરક્ષા અને સફાઈ.

વીજળી, પાણી, કૂલિંગ અને ગેસનાં બિલ આ બંને ઉપરાંત છે.

## નિર્ણય પહેલાં પૂછો
- હાલની રકમ, અને કયા એરિયા પર ગણાય છે: કાર્પેટ, બિલ્ટ-અપ કે સેલેબલ.
- કઈ તારીખથી શરૂ થાય છે: ફાળવણી, કબજો કે વસવાટ.
- કંઈ આગોતરું લેવાય છે કે ડિપોઝિટ રખાય છે.
- પાછલાં વર્ષોમાં કેવી રીતે બદલાયો છે.
- લીઝમાં તે તમે ભરશો કે માલિક.

મોટી ઑફિસ પર આ ચાર્જ દર મહિને ઉમેરાય છે, એટલે ઑફિસની સરખામણીમાં તેને ભાડા સાથે મૂકો.`,
    },
    sources: [HOME_HANDBOOK, OFFICE_HANDBOOK],
    asOf: NOW,
  },
];
