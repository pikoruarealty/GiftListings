/**
 * The Disclaimer page, in the three languages of the site. Each line says what the site does:
 * change it when that changes, and in all three.
 * MOCK-DATA: draft wording, to be read by a lawyer; Hindi and Gujarati not checked by a native
 * reader.
 */
import type { Language } from './consent';
import type { LegalSection } from './legal';

type Line = Record<Language, string>;

interface Section {
  heading?: Line;
  text?: Line[];
  list?: Line[];
}

const SECTIONS: Section[] = [
  {
    text: [
      {
        en: 'What is on this site is shared for information and may change without notice. Please confirm every detail with the developer and on the official GujRERA website before you decide or pay anything.',
        hi: 'इस साइट पर दी गई बातें सिर्फ़ जानकारी के लिए हैं और बिना सूचना बदल सकती हैं। कोई फ़ैसला या भुगतान करने से पहले हर बात डेवलपर से और GujRERA की आधिकारिक वेबसाइट पर पक्की करें।',
        gu: 'આ સાઇટ પરની વિગતો માત્ર માહિતી માટે છે અને સૂચના વિના બદલાઈ શકે છે. કોઈ નિર્ણય કે ચુકવણી કરતાં પહેલાં દરેક વિગત ડેવલપર પાસે અને GujRERAની સત્તાવાર વેબસાઇટ પર ખાતરી કરો.',
      },
    ],
  },
  {
    heading: { en: 'Not investment advice', hi: 'निवेश सलाह नहीं', gu: 'રોકાણ સલાહ નથી' },
    text: [
      {
        en: 'Nothing on this site is investment, financial, legal or tax advice, or a recommendation to buy, sell or lease. We make no forecast of prices, rent or returns, and past figures do not show what comes next. GiftCityDekho by PIKORUA is a property broker and may earn from a transaction. Take your own professional advice before deciding.',
        hi: 'इस साइट पर कुछ भी निवेश, वित्तीय, क़ानूनी या कर सलाह नहीं है, न ही ख़रीदने, बेचने या लीज़ पर लेने की सिफ़ारिश। हम क़ीमत, किराए या मुनाफ़े का कोई पूर्वानुमान नहीं देते, और पिछले आँकड़े आगे का हाल नहीं बताते। GiftCityDekho by PIKORUA प्रॉपर्टी ब्रोकर है और सौदे से कमाई कर सकता है। फ़ैसले से पहले अपने पेशेवर सलाहकार से बात करें।',
        gu: 'આ સાઇટ પરનું કંઈ પણ રોકાણ, નાણાકીય, કાનૂની કે કર સલાહ નથી, કે ખરીદવા, વેચવા કે લીઝ પર લેવાની ભલામણ પણ નથી. અમે કિંમત, ભાડા કે વળતરની કોઈ આગાહી કરતા નથી, અને ભૂતકાળના આંકડા આગળ શું થશે તે બતાવતા નથી. GiftCityDekho by PIKORUA પ્રોપર્ટી બ્રોકર છે અને સોદામાંથી કમાણી કરી શકે છે. નિર્ણય પહેલાં તમારા વ્યાવસાયિક સલાહકારની સલાહ લો.',
      },
    ],
  },
  {
    heading: {
      en: 'Listings and pictures',
      hi: 'लिस्टिंग और तस्वीरें',
      gu: 'લિસ્ટિંગ અને તસવીરો',
    },
    list: [
      {
        en: 'Project details come from GujRERA, developers’ brochures and websites, GIFT City’s own site and GiftCityDekho by PIKORUA. We have not checked every detail at the building.',
        hi: 'प्रोजेक्ट की जानकारी GujRERA, डेवलपर के ब्रोशर और वेबसाइट, GIFT City की अपनी साइट और GiftCityDekho by PIKORUA से आती है। हमने हर बात इमारत पर जाकर नहीं जाँची।',
        gu: 'પ્રોજેક્ટની વિગતો GujRERA, ડેવલપરના બ્રોશર અને વેબસાઇટ, GIFT Cityની પોતાની સાઇટ અને GiftCityDekho by PIKORUA પાસેથી આવે છે. અમે દરેક વિગત ઇમારત પર જઈને તપાસી નથી.',
      },
      {
        en: 'The plan of every unit may not be available here. Contact us for more information.',
        hi: 'हो सकता है कि हर यूनिट का प्लान यहाँ उपलब्ध न हो। ज़्यादा जानकारी के लिए हमसे संपर्क करें।',
        gu: 'શક્ય છે કે દરેક યુનિટનો પ્લાન અહીં ઉપલબ્ધ ન હોય. વધુ માહિતી માટે અમારો સંપર્ક કરો.',
      },
      {
        en: 'Pictures may be artist’s impressions and may not show what is finally built.',
        hi: 'तस्वीरें कलाकार की कल्पना हो सकती हैं और ज़रूरी नहीं कि आख़िर में बनी इमारत ऐसी ही दिखे।',
        gu: 'તસવીરો કલાકારની કલ્પના હોઈ શકે છે અને છેવટે બનેલી ઇમારત એવી જ દેખાય તે જરૂરી નથી.',
      },
      {
        en: 'Hindi and Gujarati text is translated and may differ from the original.',
        hi: 'हिन्दी और गुजराती पाठ अनुवाद है और मूल से अलग हो सकता है।',
        gu: 'હિન્દી અને ગુજરાતી લખાણ અનુવાદ છે અને મૂળથી અલગ હોઈ શકે છે.',
      },
    ],
  },
  {
    heading: {
      en: 'Prices and calculators',
      hi: 'क़ीमतें और कैलकुलेटर',
      gu: 'કિંમતો અને કૅલ્ક્યુલેટર',
    },
    list: [
      {
        en: 'A price, rent or lease amount is not an offer and can change. “Price on request” means we publish none.',
        hi: 'क़ीमत, किराया या लीज़ की रक़म कोई प्रस्ताव नहीं है और बदल सकती है। “क़ीमत पूछने पर” का मतलब है कि हमने कोई क़ीमत नहीं दी है।',
        gu: 'કિંમત, ભાડું કે લીઝની રકમ કોઈ ઑફર નથી અને બદલાઈ શકે છે. “કિંમત પૂછવા પર” એટલે અમે કોઈ કિંમત આપી નથી.',
      },
      {
        en: 'Prices are in rupees. Amounts in other currencies are approximate conversions at a daily rate.',
        hi: 'क़ीमतें रुपयों में हैं। दूसरी मुद्राओं की रक़म रोज़ की दर से किया गया अनुमानित बदलाव है।',
        gu: 'કિંમતો રૂપિયામાં છે. બીજી કરન્સીની રકમ રોજના દરે કરેલું અંદાજિત રૂપાંતર છે.',
      },
      {
        en: 'Calculators give estimates from your figures and from government rates read on the dates shown. Each answer says what it leaves out. Check the rates before you rely on them.',
        hi: 'कैलकुलेटर आपके आँकड़ों और दिखाई गई तारीख़ों पर पढ़ी गई सरकारी दरों से अनुमान देते हैं। हर जवाब बताता है कि उसमें क्या शामिल नहीं है। भरोसा करने से पहले दरें जाँच लें।',
        gu: 'કૅલ્ક્યુલેટર તમારા આંકડા અને દર્શાવેલી તારીખે વાંચેલા સરકારી દરો પરથી અંદાજ આપે છે. દરેક જવાબ જણાવે છે કે તેમાં શું ગણ્યું નથી. આધાર રાખતાં પહેલાં દરો તપાસો.',
      },
    ],
  },
  {
    heading: {
      en: 'Sizes, places and who can buy',
      hi: 'साइज़, जगह और कौन ख़रीद सकता है',
      gu: 'સાઇઝ, સ્થળ અને કોણ ખરીદી શકે',
    },
    list: [
      {
        en: 'Sizes are as filed or published. Carpet area and saleable area are not the same.',
        hi: 'साइज़ वही हैं जो दाख़िल या प्रकाशित किए गए। कार्पेट एरिया और सेलेबल एरिया एक नहीं होते।',
        gu: 'સાઇઝ ફાઇલ કે પ્રકાશિત થયા મુજબ છે. કાર્પેટ એરિયા અને સેલેબલ એરિયા એક નથી.',
      },
      {
        en: '“RERA area” is our own name for the carpet area plus the exclusive balcony and terrace area filed with GujRERA. It is not the RERA Act’s carpet area, which leaves both out. Searches and past sale rates do not use it.',
        hi: '“RERA एरिया” हमारा दिया नाम है: कार्पेट एरिया और GujRERA में दाखिल निजी बालकनी व टेरेस एरिया का जोड़। यह RERA कानून का कार्पेट एरिया नहीं है, जिसमें ये दोनों शामिल नहीं होते। खोज और पिछले बिक्री रेट इसका इस्तेमाल नहीं करते।',
        gu: '“RERA એરિયા” અમારું આપેલું નામ છે: કાર્પેટ એરિયા અને GujRERAમાં દાખલ પોતાની બાલ્કની તથા ટેરેસ એરિયાનો સરવાળો. તે RERA કાયદાનો કાર્પેટ એરિયા નથી, જેમાં આ બંને ગણાતાં નથી. શોધ અને પાછલા વેચાણ ભાવ તેનો ઉપયોગ કરતા નથી.',
      },
      {
        en: 'Where a large space is answered by several units or floors, their sizes are added up. It does not mean they are free together.',
        hi: 'जहाँ बड़ी जगह के लिए कई यूनिट या मंज़िलें दिखाई जाती हैं, वहाँ उनके साइज़ जोड़े जाते हैं। इसका मतलब यह नहीं कि वे एक साथ खाली हैं।',
        gu: 'જ્યાં મોટી જગ્યા માટે ઘણા યુનિટ કે માળ બતાવાય છે, ત્યાં તેમની સાઇઝનો સરવાળો થાય છે. તેનો અર્થ એ નથી કે તે એકસાથે ખાલી છે.',
      },
      {
        en: 'Where we say we can ask an owner about part of a floor, nobody has offered it, and the owner may say no. A floor’s size from a developer’s brochure may not be carpet area.',
        hi: 'जहाँ लिखा है कि हम मंज़िल के हिस्से के लिए मालिक से पूछ सकते हैं, वहाँ किसी ने इसकी पेशकश नहीं की है, और मालिक मना कर सकते हैं। डेवलपर के ब्रोशर से लिया गया मंज़िल का साइज़ कार्पेट एरिया न भी हो सकता है।',
        gu: 'જ્યાં લખ્યું છે કે અમે માળના ભાગ માટે માલિકને પૂછી શકીએ, ત્યાં કોઈએ તેની ઑફર કરી નથી, અને માલિક ના પાડી શકે. ડેવલપરના બ્રોશરમાંથી લીધેલી માળની સાઇઝ કાર્પેટ એરિયા ન પણ હોય.',
      },
      {
        en: 'Distances and travel times are estimates from map data, without traffic. A pin shows about where a project is, not its plot boundary.',
        hi: 'दूरी और सफ़र का समय नक्शे के डेटा से लगाया गया अनुमान है, ट्रैफ़िक के बिना। पिन लगभग जगह दिखाता है, प्लॉट की सीमा नहीं।',
        gu: 'અંતર અને મુસાફરીનો સમય નકશાના ડેટા પરથી અંદાજ છે, ટ્રાફિક વગર. પિન પ્રોજેક્ટનું આશરે સ્થાન બતાવે છે, પ્લોટની હદ નહીં.',
      },
      {
        en: 'A SEZ or DTA zone marked “Likely” or “Unverified” has not been confirmed. Check it before you rely on it.',
        hi: 'जिस SEZ या DTA ज़ोन पर “Likely” या “Unverified” लिखा है, उसकी पुष्टि नहीं हुई है। भरोसा करने से पहले जाँच लें।',
        gu: 'જે SEZ કે DTA ઝોન પર “Likely” કે “Unverified” લખ્યું છે, તેની પુષ્ટિ થઈ નથી. આધાર રાખતાં પહેલાં તપાસો.',
      },
      {
        en: 'Homes in GIFT City are on 99-year leasehold, and who may buy or live in one depends on the building. Ask before you decide.',
        hi: 'GIFT City के घर 99 साल की लीज़होल्ड पर हैं, और कौन ख़रीद या रह सकता है यह इमारत पर निर्भर है। फ़ैसले से पहले पूछें।',
        gu: 'GIFT Cityનાં ઘર 99 વર્ષના લીઝહોલ્ડ પર છે, અને કોણ ખરીદી કે રહી શકે તે ઇમારત પર આધાર રાખે છે. નિર્ણય પહેલાં પૂછો.',
      },
    ],
  },
  {
    heading: {
      en: 'Construction, units and bookings',
      hi: 'निर्माण, यूनिट और बुकिंग',
      gu: 'બાંધકામ, યુનિટ અને બુકિંગ',
    },
    list: [
      {
        en: 'Construction progress and completion dates are as the developer filed or published them. We do not inspect sites, and completion can be later than the date shown.',
        hi: 'निर्माण की प्रगति और पूरा होने की तारीख़ें वही हैं जो डेवलपर ने दाख़िल या प्रकाशित कीं। हम साइट का निरीक्षण नहीं करते, और काम दिखाई गई तारीख़ के बाद भी पूरा हो सकता है।',
        gu: 'બાંધકામની પ્રગતિ અને પૂર્ણ થવાની તારીખો ડેવલપરે ફાઇલ કે પ્રકાશિત કર્યા મુજબ છે. અમે સાઇટનું નિરીક્ષણ કરતા નથી, અને કામ દર્શાવેલી તારીખ પછી પણ પૂરું થઈ શકે છે.',
      },
      {
        en: 'Unit lists and booked counts are copied from each developer’s latest quarterly filing on GujRERA, with the date of that filing. A filing over a year old is marked and left out of totals.',
        hi: 'यूनिट सूची और बुकिंग की गिनती हर डेवलपर की GujRERA पर नवीनतम तिमाही फ़ाइलिंग से ली गई है, उस फ़ाइलिंग की तारीख़ के साथ। एक साल से पुरानी फ़ाइलिंग पर निशान लगता है और वह कुल में नहीं गिनी जाती।',
        gu: 'યુનિટ યાદી અને બુકિંગની ગણતરી દરેક ડેવલપરના GujRERA પરના તાજા ત્રિમાસિક ફાઇલિંગમાંથી લીધી છે, તે ફાઇલિંગની તારીખ સાથે. એક વર્ષથી જૂના ફાઇલિંગ પર નિશાની થાય છે અને તે કુલમાં ગણાતું નથી.',
      },
      {
        en: '“Not booked” is what the filing says on that date. It is not an offer to sell or let, the unit may since have been booked, and resales do not show.',
        hi: '“बुक नहीं” उस तारीख़ की फ़ाइलिंग के अनुसार है। यह बेचने या किराए पर देने का प्रस्ताव नहीं है, यूनिट तब से बुक हो सकती है, और पुनर्विक्रय नहीं दिखते।',
        gu: '“બુક નથી” તે તારીખના ફાઇલિંગ મુજબ છે. તે વેચવા કે ભાડે આપવાની ઑફર નથી, યુનિટ ત્યાર પછી બુક થયું હોઈ શકે, અને રીસેલ દેખાતા નથી.',
      },
      {
        en: 'Graphs of units booked and of rates are drawn from agreements the developer filed with GujRERA, by the date of each agreement. A rate is the middle value per carpet area of ten or more agreements, with the range the middle half fell in. None is an asking price, an offer or a valuation, and we do not check them.',
        hi: 'बुक हुई यूनिट और दरों के ग्राफ़, डेवलपर द्वारा GujRERA में दाख़िल अनुबंधों से, हर अनुबंध की तारीख़ के हिसाब से बनाए गए हैं। दर दस या ज़्यादा अनुबंधों का प्रति कार्पेट एरिया बीच का मूल्य है, साथ में वह सीमा जिसमें बीच के आधे रहे। इनमें कोई भी माँगी गई क़ीमत, प्रस्ताव या मूल्यांकन नहीं है, और हम इन्हें जाँचते नहीं।',
        gu: 'બુક થયેલા યુનિટ અને દરના ગ્રાફ, ડેવલપરે GujRERAમાં ફાઇલ કરેલા કરારો પરથી, દરેક કરારની તારીખ પ્રમાણે બનાવેલા છે. દર એ દસ કે વધુ કરારનું કાર્પેટ એરિયા દીઠ વચ્ચેનું મૂલ્ય છે, સાથે તે ગાળો જેમાં વચ્ચેના અડધા રહ્યા. આમાંનું કંઈ પણ માગેલી કિંમત, ઑફર કે મૂલ્યાંકન નથી, અને અમે તે તપાસતા નથી.',
      },
      {
        en: 'A floor or tower is read from the unit number, and is left out where the number does not say.',
        hi: 'मंज़िल या टावर यूनिट नंबर से पढ़ा जाता है, और जहाँ नंबर से पता न चले वहाँ नहीं दिया जाता।',
        gu: 'માળ કે ટાવર યુનિટ નંબર પરથી વંચાય છે, અને નંબર પરથી ખબર ન પડે ત્યાં અપાતો નથી.',
      },
    ],
  },
  {
    heading: { en: 'Our two stamps', hi: 'हमारी दो मुहरें', gu: 'અમારા બે સ્ટૅમ્પ' },
    list: [
      {
        en: '“RERA registered” is our own mark, not the authority’s: RERA does not check or endorse this site.',
        hi: '“RERA registered” हमारा अपना निशान है, प्राधिकरण का नहीं: RERA इस साइट को न जाँचता है, न इसका समर्थन करता है।',
        gu: '“RERA registered” અમારું પોતાનું ચિહ્ન છે, સત્તામંડળનું નહીં: RERA આ સાઇટ તપાસતું નથી કે સમર્થન આપતું નથી.',
      },
      {
        en: '“GCD Certified” means a listing is complete and up to date. It is not a rating of the building or a promise about the developer.',
        hi: '“GCD Certified” का मतलब है कि लिस्टिंग पूरी और ताज़ा है। यह इमारत की रेटिंग या डेवलपर के बारे में कोई वादा नहीं है।',
        gu: '“GCD Certified” એટલે લિસ્ટિંગ પૂરું અને અપ-ટૂ-ડેટ છે. તે ઇમારતનું રેટિંગ કે ડેવલપર વિશે કોઈ વચન નથી.',
      },
    ],
  },
  {
    heading: {
      en: 'Search, the assistant and messages',
      hi: 'खोज, सहायक और संदेश',
      gu: 'શોધ, સહાયક અને સંદેશા',
    },
    list: [
      {
        en: 'The search box and “Help me choose” turn what you ask into filters. Check the filters shown. A match is a project that fits them, not a recommendation.',
        hi: 'खोज बॉक्स और “चुनने में मदद” आपकी बात को फ़िल्टर में बदलते हैं। दिखाए गए फ़िल्टर जाँच लें। मिलान का मतलब फ़िल्टर में आने वाला प्रोजेक्ट है, सिफ़ारिश नहीं।',
        gu: 'શોધ બૉક્સ અને “પસંદ કરવામાં મદદ” તમારી વાતને ફિલ્ટરમાં ફેરવે છે. દેખાતાં ફિલ્ટર તપાસો. મૅચ એટલે ફિલ્ટરમાં બેસતો પ્રોજેક્ટ, ભલામણ નહીં.',
      },
      {
        en: 'Where the assistant is switched on, software writes its answers from our guide and listings. They can be wrong.',
        hi: 'जहाँ सहायक चालू है, वहाँ उसके जवाब सॉफ़्टवेयर हमारी गाइड और लिस्टिंग से लिखता है। वे ग़लत हो सकते हैं।',
        gu: 'જ્યાં સહાયક ચાલુ છે, ત્યાં તેના જવાબ સૉફ્ટવેર અમારી ગાઇડ અને લિસ્ટિંગ પરથી લખે છે. તે ખોટા હોઈ શકે છે.',
      },
      {
        en: 'Alerts and project updates can be late, miss something or not arrive. Do not rely on them for a payment or booking date.',
        hi: 'अलर्ट और प्रोजेक्ट अपडेट देर से आ सकते हैं, कुछ छूट सकता है या वे न भी पहुँचें। भुगतान या बुकिंग की तारीख़ के लिए उन पर निर्भर न रहें।',
        gu: 'ઍલર્ટ અને પ્રોજેક્ટ અપડેટ મોડા આવી શકે, કંઈ ચૂકી જવાય કે ન પણ પહોંચે. ચુકવણી કે બુકિંગની તારીખ માટે તેના પર આધાર ન રાખો.',
      },
    ],
  },
  {
    heading: { en: 'News and events', hi: 'समाचार और इवेंट', gu: 'સમાચાર અને ઇવેન્ટ' },
    list: [
      {
        en: 'Headlines and summaries belong to the publishers and services named beside them. We show a headline, its date and a link, and have not checked what it says. Headlines from government and official sites, and events they announce, appear by themselves.',
        hi: 'सुर्खियाँ और सारांश उन प्रकाशकों और सेवाओं के हैं जिनका नाम साथ में है। हम सुर्खी, तारीख़ और लिंक दिखाते हैं, और उसमें कही बात हमने जाँची नहीं है। सरकारी और आधिकारिक साइटों की सुर्खियाँ, और उनमें घोषित इवेंट, अपने-आप दिखते हैं।',
        gu: 'હેડલાઇન અને સારાંશ સાથે દર્શાવેલા પ્રકાશકો અને સેવાઓના છે. અમે હેડલાઇન, તારીખ અને લિંક બતાવીએ છીએ, અને તેમાં કહેલી વાત અમે તપાસી નથી. સરકારી અને સત્તાવાર સાઇટોની હેડલાઇન, અને તેમાં જાહેર થયેલા ઇવેન્ટ, આપમેળે દેખાય છે.',
      },
      {
        en: 'Event dates and venues are taken from the announcement named with each event and can change. Check with the organiser before you plan or pay.',
        hi: 'इवेंट की तारीख़ और जगह हर इवेंट के साथ दी गई घोषणा से ली गई है और बदल सकती है। योजना बनाने या भुगतान से पहले आयोजक से पक्का करें।',
        gu: 'ઇવેન્ટની તારીખ અને સ્થળ દરેક ઇવેન્ટ સાથે દર્શાવેલી જાહેરાતમાંથી લીધેલાં છે અને બદલાઈ શકે છે. આયોજન કે ચુકવણી પહેલાં આયોજક પાસે ખાતરી કરો.',
      },
      {
        en: 'Articles are written from the sources listed under each, often with AI for the first draft, and edited by us before they appear. They explain and do not advise. Read the source before you act on anything.',
        hi: 'लेख हर लेख के नीचे दिए स्रोतों से लिखे जाते हैं, अक्सर पहला मसौदा AI से, और दिखने से पहले हम उन्हें संपादित करते हैं। वे समझाते हैं, सलाह नहीं देते। किसी बात पर अमल से पहले स्रोत पढ़ें।',
        gu: 'લેખ દરેક લેખ નીચે આપેલા સ્રોતો પરથી લખાય છે, ઘણી વાર પહેલો મુસદ્દો AI થી, અને દેખાય તે પહેલાં અમે તેનું સંપાદન કરીએ છીએ. તે સમજાવે છે, સલાહ આપતા નથી. કંઈ પણ કરતાં પહેલાં સ્રોત વાંચો.',
      },
      {
        en: 'The newsletter is put together automatically from what is on the site: no one reads an issue before it goes.',
        hi: 'न्यूज़लेटर साइट पर मौजूद सामग्री से अपने-आप तैयार होता है: भेजने से पहले कोई अंक नहीं पढ़ता।',
        gu: 'ન્યૂઝલેટર સાઇટ પર જે છે તેમાંથી આપમેળે તૈયાર થાય છે: મોકલતાં પહેલાં કોઈ અંક વાંચતું નથી.',
      },
    ],
  },
  {
    heading: { en: 'Sponsored banners', hi: 'प्रायोजित बैनर', gu: 'પ્રાયોજિત બૅનર' },
    list: [
      {
        en: 'A banner marked “Sponsored” is paid for by the advertiser named with it. We have not checked what it says, and it is not our recommendation.',
        hi: '“प्रायोजित” लिखे बैनर का भुगतान साथ में दिए विज्ञापनदाता करते हैं। उसमें कही बात हमने जाँची नहीं है, और यह हमारी सिफ़ारिश नहीं है।',
        gu: '“પ્રાયોજિત” લખેલા બૅનરનો ખર્ચ સાથે દર્શાવેલા જાહેરાતકર્તા ભોગવે છે. તેમાં કહેલી વાત અમે તપાસી નથી, અને તે અમારી ભલામણ નથી.',
      },
      {
        en: 'Paying for a banner changes nothing else: not the order of search results, and not the “GCD Certified” stamp.',
        hi: 'बैनर के भुगतान से और कुछ नहीं बदलता: न खोज के नतीजों का क्रम, न “GCD Certified” मोहर।',
        gu: 'બૅનર માટે ચુકવણીથી બીજું કંઈ બદલાતું નથી: ન શોધનાં પરિણામોનો ક્રમ, ન “GCD Certified” સ્ટેમ્પ.',
      },
    ],
  },
  {
    heading: { en: 'Guide and links', hi: 'गाइड और लिंक', gu: 'ગાઇડ અને લિંક' },
    list: [
      {
        en: 'The guide is general information, with its sources and the day they were read. Rules change.',
        hi: 'गाइड सामान्य जानकारी है, उसके स्रोतों और उन्हें पढ़ने की तारीख़ के साथ। नियम बदलते रहते हैं।',
        gu: 'ગાઇડ સામાન્ય માહિતી છે, તેના સ્રોત અને તે વાંચ્યાની તારીખ સાથે. નિયમો બદલાય છે.',
      },
      {
        en: 'Links to GujRERA and others lead to sites we do not run.',
        hi: 'GujRERA और दूसरों के लिंक ऐसी साइटों पर जाते हैं जिन्हें हम नहीं चलाते।',
        gu: 'GujRERA અને બીજાની લિંક એવી સાઇટ પર લઈ જાય છે જે અમે ચલાવતા નથી.',
      },
    ],
  },
];

export const disclaimerIn = (language: Language): LegalSection[] =>
  SECTIONS.map((s) => ({
    ...(s.heading ? { heading: s.heading[language] } : {}),
    ...(s.text ? { text: s.text.map((line) => line[language]) } : {}),
    ...(s.list ? { list: s.list.map((line) => line[language]) } : {}),
  }));
