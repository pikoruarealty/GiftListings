/**
 * Tax and regulatory explainers (user, 2026-12-28: "reviewed by qualified professionals"). Each
 * stays off the live site while `review` is 'needed': put the reviewer's name and the day there
 * once they have read it. No rates, amounts or exemptions here; the calculators hold the rates.
 */
import { DEFAULT_RATES } from '../calc-rates';
import { BOOKLET, IFSCA_ABOUT, OFFICIAL, SEZ_ACT } from './sources';
import type { GuideEntry } from './types';

const NOW = '2026-12-28';
/** The same documents the calculators' rates come from, read on the day each one gives. */
const { duty, gst, tds, rent } = DEFAULT_RATES.sources;

export const TAX: GuideEntry[] = [
  {
    id: 'tax-property',
    group: 'tax',
    review: 'needed',
    term: {
      en: 'Taxes and government charges on property',
      hi: 'प्रॉपर्टी पर कर और सरकारी शुल्क',
      gu: 'પ્રૉપર્ટી પર કર અને સરકારી ચાર્જ',
    },
    summary: {
      en: 'Which taxes and charges arise when you buy, lease or sell, and when each is paid.',
      hi: 'ख़रीदने, लीज़ पर लेने या बेचने पर कौन से कर और शुल्क लगते हैं, और कब।',
      gu: 'ખરીદતાં, લીઝ પર લેતાં કે વેચતાં કયા કર અને ચાર્જ લાગે, અને ક્યારે.',
    },
    body: {
      en: `The price of a property is not the whole cost. This explains what each charge is. For the current rates and a full price sheet, use the calculators, and confirm the figures with a chartered accountant or lawyer.

## When you buy
- GST: on homes and offices still under construction. A building that already has its completion certificate is treated differently.
- Stamp duty: a state charge on the sale document. It is paid before or at registration.
- Registration fee: for recording the document with the sub-registrar. Without registration, the transfer is not complete.
- Tax deducted at source (TDS): above a value set by law, the buyer holds back part of the price and pays it to the government on the seller’s behalf. The steps differ when the seller is a non-resident.

## Developer’s charges
Items such as a preferred-location charge, parking, deposits and maintenance in advance are not government taxes, but GST may apply to some. Ask for all of them in one written price sheet.

## When you lease or rent
GST can apply to commercial rent and maintenance, and the lease document attracts stamp duty and may have to be registered. A tenant may also have to deduct tax at source from rent.

## When you hold and sell
Ask your adviser what is payable while you own the property. A gain on sale is generally taxable, and how much depends on how long you held it and on your own position.

## What this does not cover
It does not cover your own reliefs, double-taxation agreements or your home country’s rules.`,
      hi: `प्रॉपर्टी की क़ीमत पूरी लागत नहीं होती। यह बताता है कि हर शुल्क क्या है। मौजूदा दरों और पूरी प्राइस शीट के लिए कैलकुलेटर देखें, और आँकड़े चार्टर्ड अकाउंटेंट या वकील से पक्के करें।

## ख़रीदते समय
- GST: निर्माणाधीन घरों और ऑफ़िसों पर। जिस इमारत को पूर्णता प्रमाणपत्र मिल चुका है, उस पर अलग व्यवहार है।
- स्टाम्प ड्यूटी: बिक्री दस्तावेज़ पर राज्य का शुल्क। पंजीकरण से पहले या उसके समय दिया जाता है।
- पंजीकरण शुल्क: सब-रजिस्ट्रार के पास दस्तावेज़ दर्ज कराने के लिए। पंजीकरण के बिना हस्तांतरण पूरा नहीं होता।
- स्रोत पर कर कटौती (TDS): क़ानून में तय मूल्य से ऊपर, ख़रीदार क़ीमत का एक हिस्सा रोककर विक्रेता की ओर से सरकार को जमा करता है। विक्रेता अनिवासी हो तो प्रक्रिया अलग है।

## डेवलपर के शुल्क
पसंदीदा जगह का शुल्क, पार्किंग, जमा राशि और पहले से मेंटेनेंस सरकारी कर नहीं हैं, पर कुछ पर GST लग सकता है। सब एक लिखित प्राइस शीट में माँगें।

## लीज़ या किराये पर
व्यावसायिक किराये और मेंटेनेंस पर GST लग सकता है, और लीज़ दस्तावेज़ पर स्टाम्प ड्यूटी लगती है और उसका पंजीकरण ज़रूरी हो सकता है। किरायेदार को किराये से TDS भी काटना पड़ सकता है।

## रखते और बेचते समय
प्रॉपर्टी रखते हुए क्या देना होता है, सलाहकार से पूछें। बेचने पर हुआ लाभ आम तौर पर कर योग्य है, और कितना, यह रखने की अवधि और आपकी अपनी स्थिति पर निर्भर है।

## इसमें क्या नहीं है
आपकी अपनी छूट, दोहरे कराधान समझौते और आपके देश के नियम इसमें नहीं हैं।`,
      gu: `પ્રૉપર્ટીની કિંમત પૂરો ખર્ચ નથી. અહીં દરેક ચાર્જ શું છે તે સમજાવ્યું છે. હાલના દરો અને પૂરી પ્રાઇસ શીટ માટે કેલ્ક્યુલેટર જુઓ, અને આંકડા ચાર્ટર્ડ એકાઉન્ટન્ટ કે વકીલ પાસે પાકા કરો.

## ખરીદતી વખતે
- GST: બાંધકામ હેઠળનાં ઘરો અને ઑફિસ પર. જે ઇમારતને પૂર્ણતા પ્રમાણપત્ર મળી ગયું છે તેને જુદી રીતે ગણાય છે.
- સ્ટેમ્પ ડ્યુટી: વેચાણ દસ્તાવેજ પર રાજ્યનો ચાર્જ. નોંધણી પહેલાં કે તે વખતે ભરાય છે.
- નોંધણી ફી: સબ-રજિસ્ટ્રાર પાસે દસ્તાવેજ નોંધાવવા માટે. નોંધણી વિના ટ્રાન્સફર પૂરું થતું નથી.
- સ્રોત પર કર કપાત (TDS): કાયદામાં નક્કી કિંમતથી ઉપર, ખરીદનાર કિંમતનો એક ભાગ રોકીને વેચનાર વતી સરકારમાં ભરે છે. વેચનાર બિન-નિવાસી હોય તો પ્રક્રિયા જુદી છે.

## ડેવલપરના ચાર્જ
પસંદગીની જગ્યાનો ચાર્જ, પાર્કિંગ, ડિપોઝિટ અને આગોતરું મેન્ટેનન્સ સરકારી કર નથી, પણ કેટલાક પર GST લાગી શકે. બધું એક લેખિત પ્રાઇસ શીટમાં માગો.

## લીઝ કે ભાડે લેતાં
કોમર્શિયલ ભાડા અને મેન્ટેનન્સ પર GST લાગી શકે, અને લીઝ દસ્તાવેજ પર સ્ટેમ્પ ડ્યુટી લાગે છે અને તે નોંધાવવો પડી શકે. ભાડૂતે ભાડામાંથી TDS પણ કાપવો પડી શકે.

## રાખતી અને વેચતી વખતે
પ્રૉપર્ટી રાખો ત્યાં સુધી શું ભરવાનું થાય, સલાહકારને પૂછો. વેચાણ પરનો નફો સામાન્ય રીતે કરપાત્ર છે, અને કેટલો, તે કેટલો વખત રાખી અને તમારી પોતાની સ્થિતિ પર આધારિત છે.

## આમાં શું નથી
તમારી પોતાની રાહત, બેવડા કરવેરા કરાર અને તમારા દેશના નિયમો આમાં નથી.`,
    },
    sources: [duty, gst, tds, rent],
    links: [OFFICIAL.registration, OFFICIAL.gst, OFFICIAL.incomeTax],
    calculators: ['price-sheet', 'taxes'],
    asOf: NOW,
  },
  {
    id: 'tax-business',
    group: 'tax',
    review: 'needed',
    term: {
      en: 'Tax and regulation for businesses',
      hi: 'कारोबार के लिए कर और नियम',
      gu: 'ધંધા માટે કર અને નિયમો',
    },
    summary: {
      en: 'How an IFSC unit, an SEZ unit and a DTA business differ for tax and compliance.',
      hi: 'कर और अनुपालन में IFSC यूनिट, SEZ यूनिट और DTA कारोबार कैसे अलग हैं।',
      gu: 'કર અને પાલનમાં IFSC યુનિટ, SEZ યુનિટ અને DTAનો ધંધો કેવી રીતે જુદા છે.',
    },
    body: {
      en: `Tax and regulatory treatment depends on the zone, the activity and the form of the business. Some of it is special to the IFSC and the SEZ, and it changes with each Union Budget. Plan with a qualified adviser and do not rely on a figure from an old brochure.

## A DTA business
It is taxed and regulated like a business anywhere in Gujarat: income tax, GST, state registrations and the sector regulator for its activity.

## An SEZ unit
The SEZ Act gives units their own provisions for duties and taxes, tied to the unit’s approved operations. The unit must stay within its Letter of Approval, keep the records the SEZ rules ask for and report as required. Goods moving from the SEZ to the rest of India are dealt with under section 30 of the Act.

## An IFSC unit
- Treated as resident outside India for foreign-exchange purposes.
- Regulated by IFSCA: registration, capital, fit and proper people, anti-money-laundering and know-your-customer rules, and regular filings.
- Has its own provisions under the income-tax and GST laws, with conditions and time limits.

## Questions for your adviser
- Which special provisions apply to our activity, from which year and until when?
- What conditions would end them?
- How are dealings with group companies in India treated?
- What must be filed, with whom and how often?
- What does our home country tax in addition?`,
      hi: `कर और नियामक व्यवहार ज़ोन, काम और कारोबार के रूप पर निर्भर है। इसका कुछ हिस्सा IFSC और SEZ के लिए ख़ास है, और हर केंद्रीय बजट के साथ बदलता है। योग्य सलाहकार के साथ योजना बनाएँ और पुरानी पुस्तिका के आँकड़े पर निर्भर न रहें।

## DTA का कारोबार
उस पर गुजरात में कहीं के भी कारोबार की तरह कर और नियम लागू होते हैं: आयकर, GST, राज्य के पंजीकरण और उसके काम का नियामक।

## SEZ यूनिट
SEZ अधिनियम यूनिटों के लिए शुल्क और कर के अपने प्रावधान देता है, जो यूनिट के मंज़ूर काम से जुड़े हैं। यूनिट को अपने Letter of Approval के अंदर रहना, SEZ नियमों के रिकॉर्ड रखना और तय रिपोर्ट देनी होती है। SEZ से बाकी भारत जाने वाले सामान पर अधिनियम की धारा 30 लागू होती है।

## IFSC यूनिट
- विदेशी मुद्रा के लिए भारत के बाहर की निवासी मानी जाती है।
- IFSCA से विनियमित: पंजीकरण, पूंजी, योग्य लोग, मनी लॉन्ड्रिंग रोकने और ग्राहक पहचान के नियम, और नियमित रिपोर्ट।
- आयकर और GST क़ानूनों में उसके अपने प्रावधान हैं, शर्तों और समय सीमा के साथ।

## सलाहकार से पूछें
- हमारे काम पर कौन से ख़ास प्रावधान लागू हैं, किस साल से और कब तक?
- किन बातों से वे ख़त्म हो जाएँगे?
- भारत की समूह कंपनियों से लेन-देन कैसे देखा जाता है?
- क्या, किसे और कितनी बार भरना है?
- हमारा अपना देश इसके अलावा क्या कर लगाता है?`,
      gu: `કર અને નિયમનકારી વ્યવહાર ઝોન, કામ અને ધંધાના સ્વરૂપ પર આધાર રાખે છે. તેનો કેટલોક ભાગ IFSC અને SEZ માટે ખાસ છે, અને દરેક કેન્દ્રીય બજેટ સાથે બદલાય છે. લાયક સલાહકાર સાથે આયોજન કરો અને જૂની પુસ્તિકાના આંકડા પર આધાર ન રાખો.

## DTAનો ધંધો
તેને ગુજરાતમાં ક્યાંયના ધંધાની જેમ કર અને નિયમો લાગે છે: આવકવેરો, GST, રાજ્યની નોંધણીઓ અને તેના કામનો નિયામક.

## SEZ યુનિટ
SEZ અધિનિયમ યુનિટ માટે ડ્યુટી અને કરની પોતાની જોગવાઈ આપે છે, જે યુનિટના મંજૂર કામ સાથે જોડાયેલી છે. યુનિટે તેના Letter of Approvalની અંદર રહેવું, SEZ નિયમો મુજબ રેકોર્ડ રાખવા અને નક્કી રિપોર્ટ આપવા પડે છે. SEZમાંથી બાકીના ભારતમાં જતા માલ પર અધિનિયમની કલમ 30 લાગુ પડે છે.

## IFSC યુનિટ
- વિદેશી હૂંડિયામણ માટે ભારત બહારનું રહેવાસી ગણાય છે.
- IFSCA દ્વારા નિયંત્રિત: નોંધણી, મૂડી, લાયક માણસો, મની લૉન્ડરિંગ રોકવા અને ગ્રાહક ઓળખના નિયમો, અને નિયમિત રિપોર્ટ.
- આવકવેરા અને GST કાયદામાં તેની પોતાની જોગવાઈ છે, શરતો અને સમય મર્યાદા સાથે.

## સલાહકારને પૂછો
- અમારા કામને કઈ ખાસ જોગવાઈ લાગુ પડે, કયા વર્ષથી અને ક્યાં સુધી?
- કઈ બાબતોથી તે બંધ થઈ જાય?
- ભારતની જૂથ કંપનીઓ સાથેના વ્યવહાર કેવી રીતે ગણાય?
- શું, કોને અને કેટલી વાર ભરવું પડે?
- અમારો પોતાનો દેશ આ ઉપરાંત શું કર લે છે?`,
    },
    sources: [SEZ_ACT, IFSCA_ABOUT, BOOKLET],
    links: [OFFICIAL.ifsca, OFFICIAL.incomeTax, OFFICIAL.gst],
    asOf: NOW,
  },
];
