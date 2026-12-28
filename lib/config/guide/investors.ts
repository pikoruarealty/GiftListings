import {
  BOOKLET,
  IFSCA_ABOUT,
  LRS_CIRCULAR,
  OFFICIAL,
  RBI_PROPERTY,
  SWIT_CIRCULAR,
} from './sources';
import type { GuideEntry } from './types';

const NOW = '2026-12-28';

export const INVESTORS: GuideEntry[] = [
  {
    id: 'nri-property',
    group: 'investors',
    term: {
      en: 'NRI guide to property',
      hi: 'NRI के लिए प्रॉपर्टी गाइड',
      gu: 'NRI માટે પ્રૉપર્ટી ગાઇડ',
    },
    summary: {
      en: 'India’s foreign-exchange rules for NRIs and OCIs who buy property, and what GIFT City adds.',
      hi: 'प्रॉपर्टी ख़रीदने वाले NRI और OCI के लिए भारत के विदेशी मुद्रा नियम, और GIFT City में क्या अलग है।',
      gu: 'પ્રૉપર્ટી ખરીદતા NRI અને OCI માટે ભારતના વિદેશી હૂંડિયામણના નિયમો, અને GIFT City માં શું વધારાનું છે.',
    },
    body: {
      en: `This is the national position under the foreign-exchange law, as the Reserve Bank of India sets it out. A particular building in GIFT City may have its own conditions on top, above all for homes.

## What NRIs and OCIs may buy
Under the national rules, a Non-Resident Indian (NRI) or an Overseas Citizen of India (OCI) may buy immovable property in India other than agricultural land, a farmhouse or a plantation. They may also receive it by inheritance, or as a gift from a relative.

## Other foreign nationals
Citizens of some countries, including Pakistan, Bangladesh, China and Nepal, need RBI’s prior permission, except for a lease of up to five years. A foreign national of non-Indian origin living outside India may take property on a lease of up to five years; buying generally needs RBI’s permission.

## How to pay
- Through banking channels, in India.
- From inward remittance, or from your NRE, FCNR(B) or NRO account.
- Not in foreign currency notes or travellers’ cheques.

## Taking money back out
Sale proceeds can be sent abroad if the property was bought under the law in force and paid for in foreign exchange; for homes this is limited to two properties. There are separate limits for money held in an NRO account. Ask your bank and a chartered accountant before you sell.

## Buying from abroad
- Appoint a power of attorney in India if you cannot attend, and have it executed and registered as the law asks.
- Check the project on GujRERA.
- For a home in GIFT City, confirm who may buy and live in it before paying anything.`,
      hi: `यह विदेशी मुद्रा क़ानून के तहत राष्ट्रीय स्थिति है, जैसी भारतीय रिज़र्व बैंक बताता है। GIFT City की किसी इमारत की, ख़ासकर घरों की, इसके ऊपर अपनी शर्तें हो सकती हैं।

## NRI और OCI क्या ख़रीद सकते हैं
राष्ट्रीय नियमों में अनिवासी भारतीय (NRI) या Overseas Citizen of India (OCI) भारत में कृषि भूमि, फ़ार्महाउस और बागान को छोड़कर अचल संपत्ति ख़रीद सकते हैं। उन्हें यह विरासत में, या रिश्तेदार से उपहार में भी मिल सकती है।

## दूसरे विदेशी नागरिक
कुछ देशों के नागरिकों, जिनमें पाकिस्तान, बांग्लादेश, चीन और नेपाल शामिल हैं, को RBI की पहले से अनुमति चाहिए, पाँच साल तक की लीज़ को छोड़कर। भारत के बाहर रहने वाला ग़ैर-भारतीय मूल का विदेशी पाँच साल तक की लीज़ पर संपत्ति ले सकता है; ख़रीदने के लिए आम तौर पर RBI की अनुमति चाहिए।

## भुगतान कैसे
- भारत में, बैंक के ज़रिए।
- विदेश से भेजी रकम, या अपने NRE, FCNR(B) या NRO खाते से।
- विदेशी नोटों या ट्रैवलर्स चेक से नहीं।

## पैसा वापस ले जाना
अगर संपत्ति लागू क़ानून के तहत ख़रीदी गई और विदेशी मुद्रा में भुगतान हुआ, तो बिक्री की रकम विदेश भेजी जा सकती है; घरों के लिए यह दो संपत्तियों तक सीमित है। NRO खाते के पैसे की अलग सीमाएँ हैं। बेचने से पहले अपने बैंक और चार्टर्ड अकाउंटेंट से पूछें।

## विदेश से ख़रीदना
- आ न सकें तो भारत में पावर ऑफ़ अटॉर्नी नियुक्त करें, और उसे क़ानून के अनुसार बनवाएँ और पंजीकृत कराएँ।
- प्रोजेक्ट GujRERA पर जाँचें।
- GIFT City के घर के लिए कुछ भी देने से पहले पक्का करें कि उसे कौन ख़रीद सकता है और कौन रह सकता है।`,
      gu: `આ વિદેશી હૂંડિયામણ કાયદા હેઠળની રાષ્ટ્રીય સ્થિતિ છે, જેમ ભારતીય રિઝર્વ બેંક જણાવે છે. GIFT City ની કોઈ ઇમારતની, ખાસ કરીને ઘરોની, તે ઉપરાંત પોતાની શરતો હોઈ શકે.

## NRI અને OCI શું ખરીદી શકે
રાષ્ટ્રીય નિયમો મુજબ બિન-નિવાસી ભારતીય (NRI) કે Overseas Citizen of India (OCI) ભારતમાં ખેતીની જમીન, ફાર્મહાઉસ અને પ્લાન્ટેશન સિવાયની સ્થાવર મિલકત ખરીદી શકે. તેમને તે વારસામાં, કે સગા પાસેથી ભેટમાં પણ મળી શકે.

## બીજા વિદેશી નાગરિકો
કેટલાક દેશોના નાગરિકો, જેમાં પાકિસ્તાન, બાંગ્લાદેશ, ચીન અને નેપાળ આવે છે, તેમને RBIની પૂર્વ પરવાનગી જોઈએ, પાંચ વર્ષ સુધીની લીઝ સિવાય. ભારત બહાર રહેતા બિન-ભારતીય મૂળના વિદેશી પાંચ વર્ષ સુધીની લીઝ પર મિલકત લઈ શકે; ખરીદવા માટે સામાન્ય રીતે RBIની પરવાનગી જોઈએ.

## ચુકવણી કેવી રીતે
- ભારતમાં, બેંક મારફત.
- વિદેશથી મોકલેલી રકમ, કે તમારા NRE, FCNR(B) કે NRO ખાતામાંથી.
- વિદેશી નોટ કે ટ્રાવેલર્સ ચેકથી નહીં.

## નાણાં પાછાં લઈ જવાં
મિલકત લાગુ કાયદા હેઠળ ખરીદાઈ હોય અને વિદેશી હૂંડિયામણમાં ચુકવણી થઈ હોય તો વેચાણની રકમ વિદેશ મોકલી શકાય; ઘરો માટે તે બે મિલકત સુધી મર્યાદિત છે. NRO ખાતાનાં નાણાં માટે અલગ મર્યાદા છે. વેચતાં પહેલાં તમારી બેંક અને ચાર્ટર્ડ એકાઉન્ટન્ટને પૂછો.

## વિદેશથી ખરીદવું
- આવી ન શકો તો ભારતમાં પાવર ઑફ ઍટર્ની નીમો, અને તે કાયદા મુજબ કરાવી નોંધાવો.
- પ્રોજેક્ટ GujRERA પર તપાસો.
- GIFT City ના ઘર માટે કંઈ પણ ચૂકવતાં પહેલાં ખાતરી કરો કે તે કોણ ખરીદી શકે અને કોણ રહી શકે.`,
    },
    sources: [RBI_PROPERTY],
    links: [OFFICIAL.rbi, OFFICIAL.gujrera, OFFICIAL.registration],
    asOf: NOW,
  },
  {
    id: 'international-investors',
    group: 'investors',
    term: {
      en: 'International investor guide',
      hi: 'विदेशी निवेशक गाइड',
      gu: 'વિદેશી રોકાણકાર ગાઇડ',
    },
    summary: {
      en: 'How a person or firm abroad can deal with the IFSC, and where property rules differ.',
      hi: 'विदेश का व्यक्ति या कंपनी IFSC के साथ कैसे काम कर सकती है, और प्रॉपर्टी के नियम कहाँ अलग हैं।',
      gu: 'વિદેશની વ્યક્તિ કે કંપની IFSC સાથે કેવી રીતે કામ કરી શકે, અને પ્રૉપર્ટીના નિયમો ક્યાં જુદા છે.',
    },
    body: {
      en: `There are two different things an investor from abroad might do in GIFT City, and they follow different rules: use the financial services of the IFSC, or hold property.

## Using the IFSC
The IFSC is built for cross-border business in foreign currency, under IFSCA. From abroad a person or firm may, subject to each product’s rules and checks:

- Open an account with an IFSC Banking Unit.
- Trade on the international exchanges through a registered broker.
- Invest in funds managed from the IFSC.
- Buy insurance or place reinsurance.

## Setting up there
A foreign firm can set up in the IFSC as a new company or LLP, or as a branch where the rules for its activity allow. Promoters are generally expected to be from a jurisdiction that follows the standards of the Financial Action Task Force (FATF). Applications go through IFSCA’s single window.

## Property is a separate question
Being allowed to deal in the IFSC does not give a right to buy property. Property follows India’s foreign-exchange rules for buying immovable property: see the NRI guide, which also covers other foreign nationals.

## Before committing money
- Check your own country’s rules on investing abroad and on reporting foreign assets.
- Use a licensed adviser for financial products and a lawyer for property.
- Verify a firm on the IFSCA website before sending it money.

This is general information, not investment advice, and it makes no promise about any return.`,
      hi: `विदेश का निवेशक GIFT City में दो अलग काम कर सकता है, और दोनों के नियम अलग हैं: IFSC की वित्तीय सेवाएँ लेना, या प्रॉपर्टी रखना।

## IFSC का इस्तेमाल
IFSC विदेशी मुद्रा में सीमा-पार कारोबार के लिए है, IFSCA के तहत। विदेश से कोई व्यक्ति या कंपनी, हर उत्पाद के नियमों और जाँच के अधीन:

- IFSC बैंकिंग यूनिट में खाता खोल सकती है।
- पंजीकृत ब्रोकर के ज़रिए अंतरराष्ट्रीय एक्सचेंजों पर कारोबार कर सकती है।
- IFSC से चलने वाले फ़ंड में निवेश कर सकती है।
- बीमा या पुनर्बीमा ले सकती है।

## वहाँ कारोबार लगाना
विदेशी कंपनी IFSC में नई कंपनी या LLP के रूप में, या जहाँ उसके काम के नियम दें वहाँ शाखा के रूप में, आ सकती है। प्रमोटर आम तौर पर ऐसे देश से होने चाहिए जो Financial Action Task Force (FATF) के मानक मानता हो। आवेदन IFSCA की सिंगल विंडो से जाते हैं।

## प्रॉपर्टी अलग सवाल है
IFSC में काम करने की अनुमति से प्रॉपर्टी ख़रीदने का अधिकार नहीं मिलता। प्रॉपर्टी पर अचल संपत्ति ख़रीदने के भारत के विदेशी मुद्रा नियम लागू होते हैं: NRI गाइड देखें, जिसमें दूसरे विदेशी नागरिक भी हैं।

## पैसा लगाने से पहले
- विदेश में निवेश और विदेशी संपत्ति बताने के अपने देश के नियम जाँचें।
- वित्तीय उत्पादों के लिए लाइसेंस प्राप्त सलाहकार और प्रॉपर्टी के लिए वकील रखें।
- किसी कंपनी को पैसा भेजने से पहले IFSCA वेबसाइट पर उसे जाँचें।

यह सामान्य जानकारी है, निवेश सलाह नहीं, और किसी रिटर्न का वादा नहीं करती।`,
      gu: `વિદેશનો રોકાણકાર GIFT City માં બે જુદાં કામ કરી શકે, અને બંનેના નિયમો જુદા છે: IFSCની નાણાકીય સેવાઓ લેવી, કે પ્રૉપર્ટી રાખવી.

## IFSCનો ઉપયોગ
IFSC વિદેશી ચલણમાં સરહદ પારના ધંધા માટે છે, IFSCA હેઠળ. વિદેશથી કોઈ વ્યક્તિ કે કંપની, દરેક પ્રોડક્ટના નિયમો અને ચકાસણીને આધીન:

- IFSC બેંકિંગ યુનિટમાં ખાતું ખોલી શકે.
- નોંધાયેલા બ્રોકર મારફત આંતરરાષ્ટ્રીય એક્સચેન્જ પર વેપાર કરી શકે.
- IFSCથી ચાલતાં ફંડમાં રોકાણ કરી શકે.
- વીમો કે પુનર્વીમો લઈ શકે.

## ત્યાં ધંધો સ્થાપવો
વિદેશી કંપની IFSCમાં નવી કંપની કે LLP તરીકે, કે તેના કામના નિયમો છૂટ આપે ત્યાં શાખા તરીકે, આવી શકે. પ્રમોટરો સામાન્ય રીતે એવા દેશના હોવા જોઈએ જે Financial Action Task Force (FATF)નાં ધોરણો પાળે. અરજી IFSCAની સિંગલ વિન્ડો મારફત જાય છે.

## પ્રૉપર્ટી અલગ પ્રશ્ન છે
IFSCમાં કામ કરવાની છૂટથી પ્રૉપર્ટી ખરીદવાનો હક મળતો નથી. પ્રૉપર્ટી પર સ્થાવર મિલકત ખરીદવાના ભારતના વિદેશી હૂંડિયામણ નિયમો લાગે છે: NRI ગાઇડ જુઓ, જેમાં બીજા વિદેશી નાગરિકો પણ છે.

## નાણાં લગાવતાં પહેલાં
- વિદેશમાં રોકાણ અને વિદેશી મિલકત જાહેર કરવાના તમારા દેશના નિયમો તપાસો.
- નાણાકીય પ્રોડક્ટ માટે લાઇસન્સ ધરાવતા સલાહકાર અને પ્રૉપર્ટી માટે વકીલ રાખો.
- કોઈ કંપનીને નાણાં મોકલતાં પહેલાં IFSCA વેબસાઇટ પર તેને તપાસો.

આ સામાન્ય માહિતી છે, રોકાણ સલાહ નથી, અને કોઈ વળતરનું વચન આપતી નથી.`,
    },
    sources: [IFSCA_ABOUT, BOOKLET, SWIT_CIRCULAR, LRS_CIRCULAR, RBI_PROPERTY],
    links: [OFFICIAL.ifsca, OFFICIAL.swit, OFFICIAL.rbi],
    asOf: NOW,
  },
];
