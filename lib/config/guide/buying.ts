import { BUILDING_LIST, LAND_POLICY, OFFICIAL, RERA_ACT } from './sources';
import type { GuideEntry } from './types';

const NOW = '2026-12-28';

export const BUYING: GuideEntry[] = [
  {
    id: 'lease-99',
    group: 'buying',
    term: { en: '99-year leasehold', hi: '99 साल की लीज़', gu: '99 વર્ષની લીઝ' },
    summary: {
      en: 'Who owns the land in GIFT City, and what a buyer actually gets.',
      hi: 'GIFT City की ज़मीन किसकी है, और ख़रीदार को असल में क्या मिलता है।',
      gu: 'GIFT City ની જમીન કોની છે, અને ખરીદનારને ખરેખર શું મળે છે.',
    },
    body: {
      en: `All land in GIFT City is leased, not sold. The term is 99 years, counted from the developer’s development agreement with GIFTCL, not from the day you buy.

## What the developer holds
GIFTCL allots development rights by bidding, in three classes: commercial DTA, commercial SEZ and residential. The developer may sell, lease or use what it builds. It must start within a year of allotment and finish in four years, or five for a large project.

## What this means for you
- You take a unit for what is left of the 99 years. Two buildings finished in the same year can have different end dates.
- At the end of the term the land goes back to GIFTCL unless a new lease is granted.
- An institution that built for its own use may sublet or sell only a part, up to a quarter.
- A residential project may put only a small share of its area, up to a tenth, into shops for its residents.

## What to check before you sign
- The date of the developer’s development agreement, to know how many years remain.
- What your agreement says about renewal and about the end of the term.
- Any permission or fee needed to resell or sublet.
- Whether your lender will finance for the years remaining.

Have a property lawyer read the agreement and the title documents.`,
      hi: `GIFT City की सारी ज़मीन बेची नहीं, लीज़ पर दी जाती है। अवधि 99 साल है, जो आपके ख़रीदने के दिन से नहीं, डेवलपर के GIFTCL के साथ विकास अनुबंध से गिनी जाती है।

## डेवलपर के पास क्या है
GIFTCL निविदा से विकास अधिकार तीन श्रेणियों में देती है: व्यावसायिक DTA, व्यावसायिक SEZ और आवासीय। डेवलपर जो बनाता है उसे बेच, लीज़ पर दे या इस्तेमाल कर सकता है। उसे आवंटन के एक साल में काम शुरू करना और चार साल में, बड़े प्रोजेक्ट में पाँच साल में, पूरा करना होता है।

## आपके लिए इसका मतलब
- आपको 99 साल में से बची अवधि के लिए यूनिट मिलती है। एक ही साल में बनी दो इमारतों की अंतिम तारीख़ अलग हो सकती है।
- अवधि के अंत में, नई लीज़ न मिले तो ज़मीन GIFTCL को लौटती है।
- अपने इस्तेमाल के लिए बनाने वाली संस्था सिर्फ़ एक हिस्सा, एक-चौथाई तक, किराये पर या बेच सकती है।
- आवासीय प्रोजेक्ट अपने निवासियों की दुकानों के लिए क्षेत्र का सिर्फ़ छोटा हिस्सा, दसवें तक, लगा सकता है।

## दस्तख़त से पहले जाँचें
- डेवलपर के विकास अनुबंध की तारीख़, ताकि पता हो कितने साल बचे हैं।
- नवीनीकरण और अवधि के अंत के बारे में आपका अनुबंध क्या कहता है।
- दोबारा बेचने या किराये पर देने के लिए कोई अनुमति या शुल्क।
- आपका बैंक बची अवधि के लिए लोन देगा या नहीं।

अनुबंध और स्वामित्व दस्तावेज़ किसी प्रॉपर्टी वकील को दिखाएँ।`,
      gu: `GIFT City ની બધી જમીન વેચાતી નથી, લીઝ પર અપાય છે. મુદત 99 વર્ષ છે, જે તમે ખરીદો તે દિવસથી નહીં, ડેવલપરના GIFTCL સાથેના વિકાસ કરારથી ગણાય છે.

## ડેવલપર પાસે શું છે
GIFTCL ટેન્ડરથી વિકાસ અધિકાર ત્રણ વર્ગમાં આપે છે: કોમર્શિયલ DTA, કોમર્શિયલ SEZ અને રહેણાંક. ડેવલપર જે બાંધે તે વેચી, લીઝ પર આપી કે વાપરી શકે. ફાળવણીના એક વર્ષમાં કામ શરૂ કરવું અને ચાર વર્ષમાં, મોટા પ્રોજેક્ટમાં પાંચ વર્ષમાં, પૂરું કરવું પડે છે.

## તમારા માટે તેનો અર્થ
- તમને 99 વર્ષમાંથી બાકી મુદત માટે યુનિટ મળે છે. એક જ વર્ષે બનેલી બે ઇમારતોની અંતિમ તારીખ જુદી હોઈ શકે.
- મુદતના અંતે, નવી લીઝ ન મળે તો જમીન GIFTCLને પાછી જાય છે.
- પોતાના ઉપયોગ માટે બાંધનાર સંસ્થા માત્ર એક ભાગ, ચોથા ભાગ સુધી, ભાડે આપી કે વેચી શકે.
- રહેણાંક પ્રોજેક્ટ પોતાના રહેવાસીઓની દુકાનો માટે વિસ્તારનો માત્ર નાનો ભાગ, દસમા ભાગ સુધી, ફાળવી શકે.

## સહી કરતાં પહેલાં તપાસો
- ડેવલપરના વિકાસ કરારની તારીખ, જેથી ખબર પડે કે કેટલાં વર્ષ બાકી છે.
- નવીનીકરણ અને મુદતના અંત વિશે તમારો કરાર શું કહે છે.
- ફરી વેચવા કે ભાડે આપવા કોઈ પરવાનગી કે ફી.
- તમારી બેંક બાકી મુદત માટે લોન આપશે કે નહીં.

કરાર અને માલિકીના દસ્તાવેજો પ્રૉપર્ટી વકીલને બતાવો.`,
    },
    sources: [LAND_POLICY],
    asOf: NOW,
  },
  {
    id: 'rera',
    group: 'buying',
    term: { en: 'RERA registration', hi: 'RERA पंजीकरण', gu: 'RERA નોંધણી' },
    summary: {
      en: 'What the RERA Act asks of a developer and what it gives a buyer.',
      hi: 'RERA अधिनियम डेवलपर से क्या माँगता है और ख़रीदार को क्या देता है।',
      gu: 'RERA અધિનિયમ ડેવલપર પાસે શું માગે છે અને ખરીદનારને શું આપે છે.',
    },
    body: {
      en: `Under the RERA Act, a developer must register a project with the state authority, in Gujarat GujRERA, before advertising or selling it.

## When registration is not needed
- The land is up to 500 sq m, or there are up to eight apartments.
- The completion certificate came before the Act began.
- Repair or renovation with no new sales.

Much commercial property is leased rather than sold, or was complete long ago, so not finding a registration is not by itself a warning. Ask which reason applies.

## What a registered developer must do
- Publish plans, carpet areas and the date by which the project will be finished.
- Keep 70% of the money taken from buyers in a separate bank account, for construction and land.
- Take no more than 10% of the price before a written, registered agreement for sale.
- Update the project’s record every quarter.
- Put right structural and workmanship defects brought to notice within five years of possession.

## What a buyer can do
If the developer cannot give possession as agreed, the Act lets the buyer claim a refund with interest and compensation. The authority hears complaints.

## Check for yourself
Search the registration number on the GujRERA website. Compare the carpet area, completion date and promoter’s name with what you were told. Agents who sell registered projects must be registered too.`,
      hi: `RERA अधिनियम के तहत डेवलपर को विज्ञापन या बिक्री से पहले प्रोजेक्ट राज्य प्राधिकरण, गुजरात में GujRERA, में पंजीकृत कराना होता है।

## पंजीकरण कब ज़रूरी नहीं
- ज़मीन 500 वर्ग मीटर तक हो, या आठ तक अपार्टमेंट हों।
- पूर्णता प्रमाणपत्र अधिनियम लागू होने से पहले मिला हो।
- बिना नई बिक्री के मरम्मत या नवीनीकरण।

बहुत सी व्यावसायिक संपत्ति बेचने की जगह लीज़ पर दी जाती है, या बहुत पहले बन चुकी है, इसलिए पंजीकरण न मिलना अपने आप में चेतावनी नहीं। पूछें कि कौन सा कारण लागू है।

## पंजीकृत डेवलपर को क्या करना होता है
- नक्शे, कारपेट एरिया और प्रोजेक्ट पूरा होने की तारीख़ प्रकाशित करना।
- ख़रीदारों से लिए पैसे का 70% निर्माण और ज़मीन के लिए अलग बैंक खाते में रखना।
- लिखित, पंजीकृत बिक्री अनुबंध से पहले क़ीमत का 10% से ज़्यादा न लेना।
- हर तिमाही प्रोजेक्ट का रिकॉर्ड अपडेट करना।
- कब्ज़े के पाँच साल के अंदर बताई गई ढाँचागत और कारीगरी की खामियाँ ठीक करना।

## ख़रीदार क्या कर सकता है
अगर डेवलपर तय अनुसार कब्ज़ा न दे सके, तो अधिनियम ख़रीदार को ब्याज और मुआवज़े के साथ पैसा वापस माँगने देता है। शिकायतें प्राधिकरण सुनता है।

## ख़ुद जाँचें
GujRERA वेबसाइट पर पंजीकरण नंबर खोजें। कारपेट एरिया, पूरा होने की तारीख़ और प्रमोटर का नाम उससे मिलाएँ जो आपको बताया गया। पंजीकृत प्रोजेक्ट बेचने वाले एजेंटों का पंजीकरण भी ज़रूरी है।`,
      gu: `RERA અધિનિયમ હેઠળ ડેવલપરે જાહેરાત કે વેચાણ પહેલાં પ્રોજેક્ટ રાજ્ય સત્તામંડળ, ગુજરાતમાં GujRERA, માં નોંધાવવો પડે છે.

## નોંધણી ક્યારે જરૂરી નથી
- જમીન 500 ચો. મીટર સુધી હોય, કે આઠ સુધી ઍપાર્ટમેન્ટ હોય.
- પૂર્ણતા પ્રમાણપત્ર અધિનિયમ લાગુ થતાં પહેલાં મળ્યું હોય.
- નવા વેચાણ વિના સમારકામ કે નવીનીકરણ.

ઘણી કોમર્શિયલ મિલકત વેચવાને બદલે લીઝ પર અપાય છે, કે ઘણા વખત પહેલાં બની ચૂકી છે, એટલે નોંધણી ન મળવી એ પોતે ચેતવણી નથી. પૂછો કે કયું કારણ લાગુ પડે છે.

## નોંધાયેલા ડેવલપરે શું કરવું પડે
- નકશા, કાર્પેટ એરિયા અને પ્રોજેક્ટ પૂરો થવાની તારીખ જાહેર કરવી.
- ખરીદનારો પાસેથી લીધેલાં નાણાંના 70% બાંધકામ અને જમીન માટે અલગ બેંક ખાતામાં રાખવાં.
- લેખિત, નોંધાયેલા વેચાણ કરાર પહેલાં કિંમતના 10%થી વધુ ન લેવા.
- દર ત્રણ મહિને પ્રોજેક્ટનો રેકોર્ડ અપડેટ કરવો.
- કબજાના પાંચ વર્ષમાં ધ્યાને લવાયેલી માળખાકીય અને કારીગરીની ખામીઓ સુધારવી.

## ખરીદનાર શું કરી શકે
ડેવલપર નક્કી પ્રમાણે કબજો ન આપી શકે તો અધિનિયમ ખરીદનારને વ્યાજ અને વળતર સાથે નાણાં પાછાં માગવા દે છે. ફરિયાદો સત્તામંડળ સાંભળે છે.

## જાતે તપાસો
GujRERA વેબસાઇટ પર નોંધણી નંબર શોધો. કાર્પેટ એરિયા, પૂર્ણ થવાની તારીખ અને પ્રમોટરનું નામ તમને જે કહેવાયું તેની સાથે મેળવો. નોંધાયેલા પ્રોજેક્ટ વેચતા એજન્ટોની નોંધણી પણ જરૂરી છે.`,
    },
    sources: [RERA_ACT],
    links: [OFFICIAL.gujrera],
    asOf: NOW,
  },
  {
    id: 'carpet-area',
    group: 'buying',
    term: { en: 'Carpet area', hi: 'कारपेट एरिया', gu: 'કાર્પેટ એરિયા' },
    summary: {
      en: 'The area to compare by, and how it differs from the bigger figures in adverts.',
      hi: 'तुलना के लिए सही एरिया, और विज्ञापनों के बड़े आँकड़ों से उसका फ़र्क।',
      gu: 'સરખામણી માટેનો સાચો એરિયા, અને જાહેરાતના મોટા આંકડાથી તેનો ફરક.',
    },
    body: {
      en: `The RERA Act defines carpet area as the net usable floor area of an apartment.

## What it counts
- The floor inside the apartment.
- The internal partition walls.

## What it leaves out
- The outer walls.
- Service shafts.
- Your own balcony or verandah.
- Your own open terrace.

## Other figures you will see
“Built-up” usually adds walls and balconies. “Saleable” or “super built-up” also adds a share of lobbies, stairs, lifts and other common parts. No law fixes one formula for those, so two developers can arrive at different figures for the same usable space.

## “RERA area” on this site
This is our own name, not a term of the RERA Act. It is the carpet area plus the exclusive balcony and terrace area, both as filed with GujRERA, and the two figures are shown beside it. It is larger than the carpet area, so do not compare it with another project’s carpet area.

## How to use it
- Ask for the carpet area in writing, and compare homes and offices by it.
- Work out the price per sq ft of carpet area as well as the quoted rate.
- In office buildings, check which area the rent is charged on.
- Some area lists for older office buildings give saleable area, not carpet. This site says “Area” where we do not know that a figure is carpet.

On this site you can switch every area between sq ft and sq m.`,
      hi: `RERA अधिनियम कारपेट एरिया को अपार्टमेंट का शुद्ध इस्तेमाल होने वाला फ़्लोर एरिया बताता है।

## इसमें क्या गिना जाता है
- अपार्टमेंट के अंदर का फ़र्श।
- अंदर की पार्टीशन दीवारें।

## इसमें क्या नहीं
- बाहरी दीवारें।
- सर्विस शाफ़्ट।
- आपकी अपनी बालकनी या बरामदा।
- आपकी अपनी खुली छत।

## दूसरे आँकड़े जो आप देखेंगे
“बिल्ट-अप” आम तौर पर दीवारें और बालकनी जोड़ता है। “सेलेबल” या “सुपर बिल्ट-अप” लॉबी, सीढ़ी, लिफ़्ट और दूसरी साझा जगहों का हिस्सा भी जोड़ता है। इनका कोई क़ानूनी सूत्र नहीं, इसलिए एक ही इस्तेमाल लायक जगह के लिए दो डेवलपर अलग आँकड़े दे सकते हैं।

## इस साइट पर “RERA एरिया”
यह हमारा दिया नाम है, RERA अधिनियम का शब्द नहीं। यह कारपेट एरिया और निजी बालकनी व टेरेस के एरिया का जोड़ है, दोनों GujRERA में दाखिल आँकड़ों के अनुसार, और दोनों आँकड़े साथ में दिखाए जाते हैं। यह कारपेट एरिया से बड़ा होता है, इसलिए इसकी तुलना किसी और प्रोजेक्ट के कारपेट एरिया से न करें।

## इसे कैसे इस्तेमाल करें
- कारपेट एरिया लिखित में माँगें, और घरों व ऑफ़िसों की तुलना उसी से करें।
- बताए गए रेट के साथ प्रति वर्ग फ़ुट कारपेट क़ीमत भी निकालें।
- ऑफ़िस इमारतों में देखें कि किराया किस एरिया पर लगता है।
- पुरानी ऑफ़िस इमारतों की कुछ सूचियाँ कारपेट नहीं, सेलेबल एरिया देती हैं। जहाँ हमें पक्का नहीं कि आँकड़ा कारपेट है, यह साइट सिर्फ़ “Area” लिखती है।

इस साइट पर आप हर एरिया वर्ग फ़ुट और वर्ग मीटर के बीच बदल सकते हैं।`,
      gu: `RERA અધિનિયમ કાર્પેટ એરિયાને ઍપાર્ટમેન્ટનો ચોખ્ખો વાપરી શકાય તેવો ફ્લોર એરિયા કહે છે.

## તેમાં શું ગણાય છે
- ઍપાર્ટમેન્ટની અંદરની ભોંય.
- અંદરની પાર્ટિશન દીવાલો.

## તેમાં શું નથી
- બહારની દીવાલો.
- સર્વિસ શાફ્ટ.
- તમારી પોતાની બાલ્કની કે વરંડો.
- તમારી પોતાની ખુલ્લી અગાસી.

## બીજા આંકડા જે તમે જોશો
“બિલ્ટ-અપ” સામાન્ય રીતે દીવાલો અને બાલ્કની ઉમેરે છે. “સેલેબલ” કે “સુપર બિલ્ટ-અપ” લૉબી, દાદર, લિફ્ટ અને બીજા સહિયારા ભાગનો હિસ્સો પણ ઉમેરે છે. તેનું કોઈ કાયદાકીય સૂત્ર નથી, એટલે એક જ વાપરવા લાયક જગ્યા માટે બે ડેવલપર જુદા આંકડા આપી શકે.

## આ સાઇટ પર “RERA એરિયા”
આ અમારું આપેલું નામ છે, RERA અધિનિયમનો શબ્દ નથી. તે કાર્પેટ એરિયા અને પોતાની બાલ્કની તથા ટેરેસના એરિયાનો સરવાળો છે, બંને GujRERAમાં દાખલ આંકડા મુજબ, અને બંને આંકડા સાથે બતાવાય છે. તે કાર્પેટ એરિયા કરતાં મોટો હોય છે, એટલે બીજા પ્રોજેક્ટના કાર્પેટ એરિયા સાથે તેની સરખામણી ન કરો.

## તેનો ઉપયોગ કેવી રીતે કરવો
- કાર્પેટ એરિયા લેખિતમાં માગો, અને ઘર તથા ઑફિસની સરખામણી તેનાથી કરો.
- કહેલા ભાવ સાથે પ્રતિ ચો. ફૂટ કાર્પેટ કિંમત પણ કાઢો.
- ઑફિસ ઇમારતમાં જુઓ કે ભાડું કયા એરિયા પર લાગે છે.
- જૂની ઑફિસ ઇમારતોની કેટલીક યાદી કાર્પેટ નહીં, સેલેબલ એરિયા આપે છે. જ્યાં અમને ખાતરી નથી કે આંકડો કાર્પેટ છે, ત્યાં આ સાઇટ માત્ર “Area” લખે છે.

આ સાઇટ પર તમે દરેક એરિયા ચો. ફૂટ અને ચો. મીટર વચ્ચે બદલી શકો છો.`,
    },
    sources: [RERA_ACT],
    calculators: ['area'],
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
    summary: {
      en: 'Why the answer differs by building, and what to ask before you book.',
      hi: 'जवाब हर इमारत में अलग क्यों है, और बुकिंग से पहले क्या पूछें।',
      gu: 'જવાબ દરેક ઇમારતમાં જુદો કેમ છે, અને બુકિંગ પહેલાં શું પૂછવું.',
    },
    body: {
      en: `There is no one answer. The conditions differ by building, by when it was started and by the terms on which its land was allotted, and they have changed over time. We do not state a rule we cannot confirm for a particular building.

## Buying and living are separate questions
A building may treat who can own a home differently from who can occupy it, and letting it out may have conditions of its own. Ask about each.

## Questions to put to the developer
- Who may buy this home, and under which government resolution or order?
- Who may live in it? May it be let out, and to whom?
- Is there a condition about working in GIFT City?
- Do the same conditions apply when I resell?
- Is an eligibility certificate needed, and who issues it?

## Get it in writing
Ask for the clause in the draft agreement for sale that sets this out, and have your own lawyer read it before you pay a booking amount. An answer given by word of mouth is not enough.

## Homes in the SEZ
Some buildings are inside the SEZ and are marked “Dual” on the city’s building list. Ask what that means for the particular home.

Ask us about the home you are looking at.`,
      hi: `इसका कोई एक जवाब नहीं। शर्तें इमारत, उसके शुरू होने के समय और उसकी ज़मीन के आवंटन की शर्तों के हिसाब से अलग हैं, और समय के साथ बदली हैं। जिस नियम की हम किसी इमारत के लिए पुष्टि नहीं कर सकते, वह नहीं बताते।

## ख़रीदना और रहना अलग सवाल हैं
कोई इमारत घर का मालिक कौन हो सकता है और उसमें कौन रह सकता है, इन्हें अलग मान सकती है, और किराये पर देने की अपनी शर्तें हो सकती हैं। हर एक के बारे में पूछें।

## डेवलपर से पूछें
- यह घर कौन ख़रीद सकता है, और किस सरकारी प्रस्ताव या आदेश के तहत?
- इसमें कौन रह सकता है? क्या इसे किराये पर दे सकते हैं, और किसे?
- क्या GIFT City में काम करने की कोई शर्त है?
- दोबारा बेचते समय क्या यही शर्तें लागू होंगी?
- क्या पात्रता प्रमाणपत्र चाहिए, और कौन देता है?

## लिखित में लें
बिक्री अनुबंध के मसौदे की वह धारा माँगें जिसमें यह लिखा हो, और बुकिंग राशि देने से पहले अपने वकील को दिखाएँ। ज़बानी जवाब काफ़ी नहीं।

## SEZ के घर
कुछ इमारतें SEZ के अंदर हैं और शहर की इमारत सूची में “Dual” लिखी हैं। पूछें कि उस घर के लिए इसका क्या मतलब है।

जिस घर को देख रहे हैं उसके बारे में हमसे पूछें।`,
      gu: `તેનો કોઈ એક જવાબ નથી. શરતો ઇમારત, તે ક્યારે શરૂ થઈ અને તેની જમીન કઈ શરતે ફાળવાઈ તે પ્રમાણે જુદી છે, અને સમય સાથે બદલાઈ છે. જે નિયમની અમે કોઈ ઇમારત માટે ખાતરી ન કરી શકીએ તે અમે કહેતા નથી.

## ખરીદવું અને રહેવું જુદા પ્રશ્નો છે
કોઈ ઇમારત ઘરનો માલિક કોણ થઈ શકે અને તેમાં કોણ રહી શકે તેને જુદા ગણી શકે, અને ભાડે આપવાની પોતાની શરતો હોઈ શકે. દરેક વિશે પૂછો.

## ડેવલપરને પૂછો
- આ ઘર કોણ ખરીદી શકે, અને કયા સરકારી ઠરાવ કે હુકમ હેઠળ?
- તેમાં કોણ રહી શકે? તે ભાડે આપી શકાય, અને કોને?
- GIFT City માં કામ કરવાની કોઈ શરત છે?
- ફરી વેચતી વખતે આ જ શરતો લાગુ પડશે?
- પાત્રતા પ્રમાણપત્ર જોઈએ, અને કોણ આપે છે?

## લેખિતમાં લો
વેચાણ કરારના મુસદ્દાની એ કલમ માગો જેમાં આ લખેલું હોય, અને બુકિંગ રકમ આપતાં પહેલાં તમારા વકીલને બતાવો. મોઢે આપેલો જવાબ પૂરતો નથી.

## SEZનાં ઘરો
કેટલીક ઇમારતો SEZની અંદર છે અને શહેરની ઇમારત યાદીમાં “Dual” લખેલી છે. પૂછો કે તે ઘર માટે તેનો અર્થ શું છે.

તમે જે ઘર જોઈ રહ્યા છો તે વિશે અમને પૂછો.`,
    },
    sources: [BUILDING_LIST],
    asOf: NOW,
  },
];
