import {
  BOOKLET,
  BUILDING_APPROVALS,
  COMPANIES_ACT,
  FILLIP_KIT,
  IFSCA_ABOUT,
  IFSCA_OVERVIEW,
  INTERIORS,
  LRS_CIRCULAR,
  OFFICIAL,
  SEZ_ACT,
  SPICE_RELEASE,
  SWIT_CIRCULAR,
  SWIT_NOTICE,
  UNIT_IFSC,
  UNIT_OTHER,
} from './sources';
import type { GuideEntry } from './types';

const NOW = '2026-12-28';

export const BUSINESS: GuideEntry[] = [
  {
    id: 'businesses-by-zone',
    group: 'business',
    term: {
      en: 'Which businesses can set up where',
      hi: 'कौन सा कारोबार कहाँ लग सकता है',
      gu: 'કયો ધંધો ક્યાં સ્થાપી શકાય',
    },
    summary: {
      en: 'The kinds of business allowed for in the IFSC, the rest of the SEZ and the DTA.',
      hi: 'IFSC, बाकी SEZ और DTA में किस तरह के कारोबार के लिए जगह है।',
      gu: 'IFSC, બાકીના SEZ અને DTAમાં કેવા ધંધા માટે જગ્યા છે.',
    },
    body: {
      en: `GIFT City has three places a business can sit: the IFSC, the rest of the SEZ, and the Domestic Tariff Area. What the business does, and who it serves, decides which.

## IFSC (financial services, across borders)
- Banks, through an IFSC Banking Unit.
- Exchanges, clearing bodies, depositories, brokers and other capital market intermediaries.
- Fund managers and their funds.
- Insurers, reinsurers and insurance intermediaries.
- Finance companies, including aircraft and ship leasing and corporate treasury centres.
- Payment service providers, bullion and commodities.
- Fintech and technology firms serving finance, accounting and other support services, and global in-house centres.
- Campuses of foreign universities.

Each needs IFSCA’s registration or licence, and IFSCA’s rules set who is eligible.

## SEZ outside the IFSC (export services)
GIFT SEZ is a multi-services zone for financial, technology and allied services. A unit outside the IFSC is typically an information technology or IT-enabled services business serving customers abroad. It applies to the Development Commissioner.

## DTA (business to do with India)
Banks and financial firms under the usual Indian regulators, IT and IT-enabled services, back offices, shared service and processing centres, data centres, consultancies and other businesses. The city’s booklet names information technology work for both the DTA and the SEZ.

## Before you take space
- Check that your activity is permitted where you want to be.
- Check the building’s approved use: an office cannot be taken over for any purpose at all.
- Get the building’s zone in writing, since two buildings a short walk apart can be in different zones.`,
      hi: `GIFT City में कारोबार के लिए तीन जगहें हैं: IFSC, बाकी SEZ और डोमेस्टिक टैरिफ़ एरिया। कारोबार क्या करता है और किसकी सेवा करता है, इससे तय होता है।

## IFSC (सीमा-पार वित्तीय सेवाएँ)
- बैंक, IFSC बैंकिंग यूनिट के ज़रिए।
- एक्सचेंज, क्लियरिंग संस्थाएँ, डिपॉज़िटरी, ब्रोकर और दूसरे पूंजी बाज़ार मध्यस्थ।
- फ़ंड मैनेजर और उनके फ़ंड।
- बीमा और पुनर्बीमा कंपनियाँ और बीमा मध्यस्थ।
- फ़ाइनेंस कंपनियाँ, जिनमें विमान व जहाज़ लीज़िंग और कॉर्पोरेट ट्रेज़री सेंटर शामिल हैं।
- भुगतान सेवा देने वाले, बुलियन और कमोडिटी।
- वित्त की सेवा करने वाली फ़िनटेक और तकनीकी कंपनियाँ, लेखा और दूसरी सहायक सेवाएँ, और ग्लोबल इन-हाउस सेंटर।
- विदेशी विश्वविद्यालयों के कैंपस।

हर एक को IFSCA का पंजीकरण या लाइसेंस चाहिए, और पात्रता IFSCA के नियम तय करते हैं।

## IFSC के बाहर का SEZ (निर्यात सेवाएँ)
GIFT SEZ वित्तीय, तकनीकी और जुड़ी सेवाओं का मल्टी-सर्विसेज़ ज़ोन है। IFSC के बाहर की यूनिट आम तौर पर विदेशी ग्राहकों की सेवा करने वाला IT या IT-आधारित कारोबार होता है। वह डेवलपमेंट कमिश्नर को आवेदन करता है।

## DTA (भारत से जुड़ा कारोबार)
आम भारतीय नियामकों के तहत बैंक और वित्तीय कंपनियाँ, IT और IT-आधारित सेवाएँ, बैक ऑफ़िस, शेयर्ड सर्विस और प्रोसेसिंग सेंटर, डेटा सेंटर, कंसल्टेंसी और दूसरे कारोबार। शहर की पुस्तिका IT का काम DTA और SEZ दोनों के लिए गिनाती है।

## जगह लेने से पहले
- जाँचें कि आपका काम वहाँ मान्य है जहाँ आप रहना चाहते हैं।
- इमारत का मंज़ूर उपयोग जाँचें: ऑफ़िस किसी भी काम के लिए नहीं लिया जा सकता।
- इमारत का ज़ोन लिखित में लें, क्योंकि पैदल दूरी वाली दो इमारतें अलग ज़ोन में हो सकती हैं।`,
      gu: `GIFT City માં ધંધા માટે ત્રણ જગ્યા છે: IFSC, બાકીનો SEZ અને ડોમેસ્ટિક ટેરિફ એરિયા. ધંધો શું કરે છે અને કોની સેવા કરે છે તે પરથી નક્કી થાય છે.

## IFSC (સરહદ પારની નાણાકીય સેવાઓ)
- બેંકો, IFSC બેંકિંગ યુનિટ મારફત.
- એક્સચેન્જ, ક્લિયરિંગ સંસ્થાઓ, ડિપોઝિટરી, બ્રોકર અને બીજા મૂડી બજાર મધ્યસ્થી.
- ફંડ મેનેજર અને તેમનાં ફંડ.
- વીમા અને પુનર્વીમા કંપનીઓ તથા વીમા મધ્યસ્થી.
- ફાઇનાન્સ કંપનીઓ, જેમાં વિમાન અને જહાજ લીઝિંગ તથા કોર્પોરેટ ટ્રેઝરી સેન્ટર આવે છે.
- પેમેન્ટ સેવા આપનારા, બુલિયન અને કોમોડિટી.
- નાણાં ક્ષેત્રની સેવા કરતી ફિનટેક અને ટેકનોલોજી કંપનીઓ, હિસાબી અને બીજી સહાયક સેવાઓ, અને ગ્લોબલ ઇન-હાઉસ સેન્ટર.
- વિદેશી યુનિવર્સિટીનાં કેમ્પસ.

દરેકને IFSCAની નોંધણી કે લાઇસન્સ જોઈએ, અને પાત્રતા IFSCAના નિયમો નક્કી કરે છે.

## IFSC બહારનો SEZ (નિકાસ સેવાઓ)
GIFT SEZ નાણાકીય, ટેકનોલોજી અને સંલગ્ન સેવાઓનો મલ્ટી-સર્વિસિસ ઝોન છે. IFSC બહારનું યુનિટ સામાન્ય રીતે વિદેશના ગ્રાહકોની સેવા કરતો IT કે IT-આધારિત ધંધો હોય છે. તે ડેવલપમેન્ટ કમિશનરને અરજી કરે છે.

## DTA (ભારત સાથે સંકળાયેલો ધંધો)
સામાન્ય ભારતીય નિયામકો હેઠળની બેંકો અને નાણાકીય કંપનીઓ, IT અને IT-આધારિત સેવાઓ, બેક ઑફિસ, શેર્ડ સર્વિસ અને પ્રોસેસિંગ સેન્ટર, ડેટા સેન્ટર, કન્સલ્ટન્સી અને બીજા ધંધા. શહેરની પુસ્તિકા ITનું કામ DTA અને SEZ બંને માટે ગણાવે છે.

## જગ્યા લેતાં પહેલાં
- ખાતરી કરો કે તમારું કામ તમે જ્યાં રહેવા માગો છો ત્યાં માન્ય છે.
- ઇમારતનો મંજૂર ઉપયોગ તપાસો: ઑફિસ ગમે તે કામ માટે લઈ શકાતી નથી.
- ઇમારતનો ઝોન લેખિતમાં લો, કારણ કે ચાલીને જવાય તેટલે દૂરની બે ઇમારતો જુદા ઝોનમાં હોઈ શકે.`,
    },
    sources: [IFSCA_ABOUT, IFSCA_OVERVIEW, BOOKLET, SEZ_ACT, UNIT_OTHER],
    links: [OFFICIAL.ifsca, OFFICIAL.sez],
    asOf: NOW,
  },
  {
    id: 'set-up-business',
    group: 'business',
    term: {
      en: 'How to set up a business in GIFT City',
      hi: 'GIFT City में कारोबार कैसे शुरू करें',
      gu: 'GIFT City માં ધંધો કેવી રીતે શરૂ કરવો',
    },
    summary: {
      en: 'The steps in order, for an IFSC unit, another SEZ unit and a business in the DTA.',
      hi: 'IFSC यूनिट, दूसरी SEZ यूनिट और DTA के कारोबार के लिए क्रम से कदम।',
      gu: 'IFSC યુનિટ, બીજા SEZ યુનિટ અને DTAના ધંધા માટે ક્રમવાર પગલાં.',
    },
    body: {
      en: `The route depends on the zone. First settle what the business will do and for whom; that decides where it can go.

## An IFSC unit
1. Choose the activity and read IFSCA’s rules for it: who is eligible, what capital and which people it asks for.
2. Find space in the GIFT SEZ and get the developer’s provisional letter of allotment or consent.
3. Form the company or LLP, or decide to work as a branch of an existing one.
4. Apply on IFSCA’s Single Window IT System (SWIT). It carries the SEZ approval, the IFSCA registration, any no-objection from RBI, SEBI or IRDAI, the tax registration and the fees.
5. The Approval Committee considers the unit, and the Administrator (IFSCA) issues the Letter of Approval.
6. Complete the IFSCA registration, sign the lease, fit out the office and begin. The approval of the unit alone does not allow regulated financial work.

A few activities are not on SWIT yet and still go through SEZ Online or a paper application.

## A non-IFSC unit in the SEZ
1. Get the developer’s consent letter for space.
2. Register on SEZ Online and file Form F. The city’s guideline also asks for a ₹5,000 demand draft and a banker’s certificate.
3. Submit a signed print with the annexures to the Development Commissioner’s office: incorporation papers, a board resolution, identity and address proof, a project report with five years of projections, and the developer’s consent.
4. Attend the Unit Approval Committee meeting and explain the proposal.
5. On approval, take the space and begin.

## A business in the DTA
1. Form the company, LLP or firm.
2. Take an office in a building whose approved use fits.
3. Register for tax and for any licence the activity needs.
4. Tell GIFTCL before interior work, and follow its interior guidelines.

Lists of documents change. Check the current one with the office that receives the application.`,
      hi: `रास्ता ज़ोन पर निर्भर है। पहले तय करें कि कारोबार क्या करेगा और किसके लिए; इसी से तय होता है कि वह कहाँ लग सकता है।

## IFSC यूनिट
1. काम चुनें और उसके IFSCA नियम पढ़ें: कौन पात्र है, कितनी पूंजी और कौन से लोग चाहिए।
2. GIFT SEZ में जगह ढूँढें और डेवलपर से अस्थायी आवंटन पत्र या सहमति लें।
3. कंपनी या LLP बनाएँ, या मौजूदा इकाई की शाखा के रूप में काम करना तय करें।
4. IFSCA के Single Window IT System (SWIT) पर आवेदन करें। इसमें SEZ मंज़ूरी, IFSCA पंजीकरण, RBI, SEBI या IRDAI से कोई अनापत्ति, कर पंजीकरण और शुल्क शामिल हैं।
5. अप्रूवल कमेटी यूनिट पर विचार करती है, और Administrator (IFSCA) Letter of Approval जारी करता है।
6. IFSCA पंजीकरण पूरा करें, लीज़ पर दस्तख़त करें, ऑफ़िस तैयार करें और शुरू करें। केवल यूनिट की मंज़ूरी से विनियमित वित्तीय काम की अनुमति नहीं मिलती।

कुछ काम अभी SWIT पर नहीं हैं और SEZ Online या काग़ज़ी आवेदन से ही जाते हैं।

## SEZ में IFSC के अलावा यूनिट
1. जगह के लिए डेवलपर का सहमति पत्र लें।
2. SEZ Online पर पंजीकरण करें और Form F भरें। शहर के दिशा-निर्देश ₹5,000 का डिमांड ड्राफ़्ट और बैंकर का प्रमाणपत्र भी माँगते हैं।
3. हस्ताक्षर किया प्रिंट अनुलग्नकों के साथ डेवलपमेंट कमिश्नर के कार्यालय में दें: निगमन के काग़ज़, बोर्ड प्रस्ताव, पहचान और पते का प्रमाण, पाँच साल के अनुमान वाली प्रोजेक्ट रिपोर्ट और डेवलपर की सहमति।
4. यूनिट अप्रूवल कमेटी की बैठक में जाएँ और प्रस्ताव समझाएँ।
5. मंज़ूरी मिलने पर जगह लें और शुरू करें।

## DTA में कारोबार
1. कंपनी, LLP या फ़र्म बनाएँ।
2. ऐसी इमारत में ऑफ़िस लें जिसका मंज़ूर उपयोग आपके काम से मेल खाता हो।
3. कर और काम के लिए ज़रूरी लाइसेंस का पंजीकरण कराएँ।
4. अंदरूनी काम से पहले GIFTCL को सूचित करें और उसके इंटीरियर दिशा-निर्देश मानें।

दस्तावेज़ों की सूची बदलती रहती है। आवेदन लेने वाले कार्यालय से मौजूदा सूची पूछें।`,
      gu: `રસ્તો ઝોન પર આધાર રાખે છે. પહેલાં નક્કી કરો કે ધંધો શું કરશે અને કોના માટે; એ પરથી નક્કી થાય છે કે તે ક્યાં સ્થાપી શકાય.

## IFSC યુનિટ
1. કામ પસંદ કરો અને તેના IFSCA નિયમો વાંચો: કોણ પાત્ર છે, કેટલી મૂડી અને કયા માણસો જોઈએ.
2. GIFT SEZમાં જગ્યા શોધો અને ડેવલપર પાસેથી કામચલાઉ ફાળવણી પત્ર કે સંમતિ લો.
3. કંપની કે LLP બનાવો, અથવા હયાત એકમની શાખા તરીકે કામ કરવાનું નક્કી કરો.
4. IFSCAની Single Window IT System (SWIT) પર અરજી કરો. તેમાં SEZ મંજૂરી, IFSCA નોંધણી, RBI, SEBI કે IRDAI પાસેથી કોઈ ના-વાંધા, કર નોંધણી અને ફી આવી જાય છે.
5. અપ્રૂવલ કમિટી યુનિટ પર વિચાર કરે છે, અને Administrator (IFSCA) Letter of Approval આપે છે.
6. IFSCA નોંધણી પૂરી કરો, લીઝ પર સહી કરો, ઑફિસ તૈયાર કરો અને શરૂ કરો. માત્ર યુનિટની મંજૂરીથી નિયંત્રિત નાણાકીય કામની છૂટ મળતી નથી.

કેટલાંક કામ હજુ SWIT પર નથી અને SEZ Online કે કાગળ પરની અરજીથી જ જાય છે.

## SEZમાં IFSC સિવાયનું યુનિટ
1. જગ્યા માટે ડેવલપરનો સંમતિ પત્ર લો.
2. SEZ Online પર નોંધણી કરો અને Form F ભરો. શહેરની માર્ગદર્શિકા ₹5,000નો ડિમાન્ડ ડ્રાફ્ટ અને બેંકરનું પ્રમાણપત્ર પણ માગે છે.
3. સહી કરેલી પ્રિન્ટ જોડાણો સાથે ડેવલપમેન્ટ કમિશનરની કચેરીમાં આપો: ઇન્કોર્પોરેશનના કાગળ, બોર્ડ ઠરાવ, ઓળખ અને સરનામાનો પુરાવો, પાંચ વર્ષના અંદાજવાળો પ્રોજેક્ટ રિપોર્ટ અને ડેવલપરની સંમતિ.
4. યુનિટ અપ્રૂવલ કમિટીની બેઠકમાં જાઓ અને દરખાસ્ત સમજાવો.
5. મંજૂરી મળે એટલે જગ્યા લો અને શરૂ કરો.

## DTAમાં ધંધો
1. કંપની, LLP કે પેઢી બનાવો.
2. એવી ઇમારતમાં ઑફિસ લો જેનો મંજૂર ઉપયોગ તમારા કામને બંધબેસતો હોય.
3. કર અને કામ માટે જરૂરી લાઇસન્સની નોંધણી કરાવો.
4. આંતરિક કામ પહેલાં GIFTCLને જાણ કરો અને તેની ઇન્ટિરિયર માર્ગદર્શિકા પાળો.

દસ્તાવેજોની યાદી બદલાતી રહે છે. અરજી લેતી કચેરી પાસેથી હાલની યાદી પૂછો.`,
    },
    sources: [SWIT_CIRCULAR, SWIT_NOTICE, UNIT_IFSC, UNIT_OTHER, SEZ_ACT, BOOKLET, INTERIORS],
    links: [OFFICIAL.swit, OFFICIAL.sezOnline, OFFICIAL.sez],
    asOf: NOW,
  },
  {
    id: 'incorporation',
    group: 'business',
    term: {
      en: 'Company incorporation and registration',
      hi: 'कंपनी का निगमन और पंजीकरण',
      gu: 'કંપની ઇન્કોર્પોરેશન અને નોંધણી',
    },
    summary: {
      en: 'Forming a company or LLP in India, what comes with it, and what to file afterwards.',
      hi: 'भारत में कंपनी या LLP बनाना, साथ में क्या मिलता है, और बाद में क्या भरना है।',
      gu: 'ભારતમાં કંપની કે LLP બનાવવી, સાથે શું મળે છે, અને પછી શું ભરવું.',
    },
    body: {
      en: `A business in GIFT City is formed under the same national laws as elsewhere in India. Companies and LLPs are registered online with the Ministry of Corporate Affairs. An IFSC business may also open as a branch of an existing Indian or foreign entity, where IFSCA’s rules for the activity allow it.

## Choosing the form
- Private or public company: share capital, shareholders and a board.
- Limited Liability Partnership (LLP): partners with limited liability.
- Branch: no new entity; the parent stands behind it. Some activities allow a branch only to a business already regulated for the same work.

## Forming a company: SPICe+
SPICe+ is the ministry’s single web form. Part A reserves the name. Part B covers:

- Incorporation
- Director Identification Numbers
- PAN and TAN
- EPFO and ESIC registration
- A bank account
- Indirect tax registration, if you ask for it

The memorandum and articles of association go with it, along with a linked form for the registrations. Directors sign digitally, so arrange digital signatures first.

## After incorporation
A company with share capital must file a declaration that it has begun business (form INC-20A) within 180 days, before it starts business or borrows.

## Forming an LLP: FiLLiP
An LLP does not use SPICe+. Its form is FiLLiP, which covers the name, partner identification numbers, registration, PAN and TAN. The LLP agreement is filed afterwards.

## Then, for GIFT City
An SEZ or IFSC unit still needs its unit approval, and a financial business its licence. Forming the company is only the start.

Fees, forms and the list of documents change. A company secretary or chartered accountant can file for you.`,
      hi: `GIFT City का कारोबार भारत के उन्हीं राष्ट्रीय क़ानूनों के तहत बनता है जो बाकी देश में हैं। कंपनी और LLP कॉर्पोरेट कार्य मंत्रालय में ऑनलाइन पंजीकृत होती हैं। जहाँ उस काम के IFSCA नियम दें, वहाँ IFSC कारोबार किसी मौजूदा भारतीय या विदेशी इकाई की शाखा के रूप में भी खुल सकता है।

## रूप चुनना
- प्राइवेट या पब्लिक कंपनी: शेयर पूंजी, शेयरधारक और बोर्ड।
- Limited Liability Partnership (LLP): सीमित दायित्व वाले साझेदार।
- शाखा: कोई नई इकाई नहीं; पीछे मूल संस्था होती है। कुछ कामों में शाखा सिर्फ़ उसी कारोबार को मिलती है जो पहले से उस काम के लिए विनियमित है।

## कंपनी बनाना: SPICe+
SPICe+ मंत्रालय का एक ही वेब फ़ॉर्म है। भाग A नाम आरक्षित करता है। भाग B में हैं:

- निगमन
- Director Identification Number
- PAN और TAN
- EPFO और ESIC पंजीकरण
- बैंक खाता
- माँगने पर अप्रत्यक्ष कर पंजीकरण

साथ में memorandum और articles of association और पंजीकरणों का जुड़ा फ़ॉर्म जाता है। निदेशक डिजिटल दस्तख़त करते हैं, इसलिए पहले डिजिटल सिग्नेचर बनवाएँ।

## निगमन के बाद
शेयर पूंजी वाली कंपनी को कारोबार या उधार शुरू करने से पहले, 180 दिन के अंदर, कारोबार शुरू करने की घोषणा (फ़ॉर्म INC-20A) भरनी होती है।

## LLP बनाना: FiLLiP
LLP, SPICe+ इस्तेमाल नहीं करती। उसका फ़ॉर्म FiLLiP है, जिसमें नाम, साझेदार पहचान संख्या, पंजीकरण, PAN और TAN आते हैं। LLP अनुबंध बाद में भरा जाता है।

## फिर GIFT City के लिए
SEZ या IFSC यूनिट को अपनी यूनिट मंज़ूरी, और वित्तीय कारोबार को अपना लाइसेंस, फिर भी चाहिए। कंपनी बनाना सिर्फ़ शुरुआत है।

शुल्क, फ़ॉर्म और दस्तावेज़ सूची बदलते रहते हैं। कंपनी सेक्रेटरी या चार्टर्ड अकाउंटेंट आपकी ओर से भर सकते हैं।`,
      gu: `GIFT City નો ધંધો બાકીના દેશ જેવા જ રાષ્ટ્રીય કાયદા હેઠળ રચાય છે. કંપની અને LLP કોર્પોરેટ બાબતોના મંત્રાલયમાં ઑનલાઇન નોંધાય છે. તે કામના IFSCA નિયમો છૂટ આપે ત્યાં IFSCનો ધંધો કોઈ હયાત ભારતીય કે વિદેશી એકમની શાખા તરીકે પણ ખૂલી શકે.

## સ્વરૂપની પસંદગી
- પ્રાઇવેટ કે પબ્લિક કંપની: શેર મૂડી, શેરધારકો અને બોર્ડ.
- Limited Liability Partnership (LLP): મર્યાદિત જવાબદારીવાળા ભાગીદારો.
- શાખા: નવું એકમ નથી; પાછળ મૂળ સંસ્થા હોય છે. કેટલાંક કામમાં શાખા માત્ર એ ધંધાને મળે જે પહેલેથી એ કામ માટે નિયંત્રિત હોય.

## કંપની બનાવવી: SPICe+
SPICe+ મંત્રાલયનું એક જ વેબ ફૉર્મ છે. ભાગ A નામ અનામત કરે છે. ભાગ Bમાં છે:

- ઇન્કોર્પોરેશન
- Director Identification Number
- PAN અને TAN
- EPFO અને ESIC નોંધણી
- બેંક ખાતું
- માગો તો પરોક્ષ કર નોંધણી

સાથે memorandum અને articles of association તથા નોંધણીઓનું જોડેલું ફૉર્મ જાય છે. ડિરેક્ટરો ડિજિટલ સહી કરે છે, એટલે પહેલાં ડિજિટલ સિગ્નેચર મેળવો.

## ઇન્કોર્પોરેશન પછી
શેર મૂડીવાળી કંપનીએ ધંધો કે ઉધાર શરૂ કરતાં પહેલાં, 180 દિવસમાં, ધંધો શરૂ કર્યાનું ઘોષણાપત્ર (ફૉર્મ INC-20A) ભરવું પડે છે.

## LLP બનાવવી: FiLLiP
LLP SPICe+ વાપરતી નથી. તેનું ફૉર્મ FiLLiP છે, જેમાં નામ, ભાગીદાર ઓળખ નંબર, નોંધણી, PAN અને TAN આવે છે. LLP કરાર પછી ભરાય છે.

## પછી GIFT City માટે
SEZ કે IFSC યુનિટને તેની યુનિટ મંજૂરી, અને નાણાકીય ધંધાને તેનું લાઇસન્સ, છતાં જોઈએ. કંપની બનાવવી એ માત્ર શરૂઆત છે.

ફી, ફૉર્મ અને દસ્તાવેજ યાદી બદલાતી રહે છે. કંપની સેક્રેટરી કે ચાર્ટર્ડ એકાઉન્ટન્ટ તમારા વતી ભરી શકે.`,
    },
    sources: [SPICE_RELEASE, COMPANIES_ACT, FILLIP_KIT, SWIT_CIRCULAR, BOOKLET],
    links: [OFFICIAL.mca, OFFICIAL.swit],
    asOf: NOW,
  },
  {
    id: 'banking',
    group: 'business',
    term: {
      en: 'Banking and financial services',
      hi: 'बैंकिंग और वित्तीय सेवाएँ',
      gu: 'બેંકિંગ અને નાણાકીય સેવાઓ',
    },
    summary: {
      en: 'The two kinds of bank in GIFT City, who can use an IFSC account and what else is there.',
      hi: 'GIFT City के दो तरह के बैंक, IFSC खाता कौन इस्तेमाल कर सकता है और और क्या है।',
      gu: 'GIFT City ની બે પ્રકારની બેંકો, IFSC ખાતું કોણ વાપરી શકે અને બીજું શું છે.',
    },
    body: {
      en: `There are two kinds of banking in GIFT City, and they are easy to confuse.

## Ordinary Indian branches
A branch in the Domestic Tariff Area is like a bank branch anywhere in India: rupee accounts, cards, home loans and business banking, under RBI.

## IFSC Banking Units (IBUs)
An IBU is a branch of an Indian or foreign bank set up in the IFSC, licensed by IFSCA. It banks in foreign currency. Its work includes deposits, lending, trade finance, guarantees, derivatives and custody. Co-operative banks cannot set one up.

## Who can open an account at an IBU
- Companies and institutions, in India and abroad, as the rules for the product allow.
- People living outside India, including NRIs, subject to the bank’s own checks.
- Resident Indians, under the Liberalised Remittance Scheme (LRS) of RBI. Money sent in this way counts towards the yearly LRS limit, must pass through an authorised dealer, and cannot be used to settle payments with other residents. Money left unused and not reinvested for 180 days has to be brought back.

Each bank decides which accounts and deposits it offers, and asks for identity checks. Ask the bank for its current terms.

## Other financial services in the IFSC
- Stock and commodity trading on the international exchanges there.
- Funds, portfolio management and investment advice.
- Insurance and reinsurance.
- Bullion trading through the International Bullion Exchange.

None of this is advice to invest. Talk to a licensed adviser first.`,
      hi: `GIFT City में दो तरह की बैंकिंग है, और इन्हें गड़बड़ाना आसान है।

## आम भारतीय शाखाएँ
डोमेस्टिक टैरिफ़ एरिया की शाखा भारत में कहीं की भी बैंक शाखा जैसी है: रुपये के खाते, कार्ड, होम लोन और कारोबारी बैंकिंग, RBI के तहत।

## IFSC बैंकिंग यूनिट (IBU)
IBU किसी भारतीय या विदेशी बैंक की IFSC में खुली शाखा है, जिसे IFSCA लाइसेंस देता है। वह विदेशी मुद्रा में बैंकिंग करती है। उसके काम में जमा, उधार, व्यापार वित्त, गारंटी, डेरिवेटिव और कस्टडी शामिल हैं। सहकारी बैंक IBU नहीं खोल सकते।

## IBU में खाता कौन खोल सकता है
- भारत और विदेश की कंपनियाँ और संस्थान, जहाँ उत्पाद के नियम दें।
- भारत के बाहर रहने वाले लोग, NRI समेत, बैंक की अपनी जाँच के अधीन।
- भारत में रहने वाले भारतीय, RBI की Liberalised Remittance Scheme (LRS) के तहत। इस तरह भेजा पैसा सालाना LRS सीमा में गिना जाता है, अधिकृत डीलर के ज़रिए जाना चाहिए, और दूसरे निवासियों से लेन-देन निपटाने में नहीं लग सकता। 180 दिन तक बिना इस्तेमाल और बिना दोबारा निवेश पड़ा पैसा वापस लाना होता है।

कौन से खाते और जमा मिलेंगे, यह हर बैंक तय करता है, और पहचान की जाँच करता है। मौजूदा शर्तें बैंक से पूछें।

## IFSC की दूसरी वित्तीय सेवाएँ
- वहाँ के अंतरराष्ट्रीय एक्सचेंजों पर शेयर और कमोडिटी कारोबार।
- फ़ंड, पोर्टफ़ोलियो प्रबंधन और निवेश सलाह।
- बीमा और पुनर्बीमा।
- International Bullion Exchange से बुलियन कारोबार।

इनमें से कुछ भी निवेश की सलाह नहीं है। पहले लाइसेंस प्राप्त सलाहकार से बात करें।`,
      gu: `GIFT City માં બે પ્રકારનું બેંકિંગ છે, અને તે ગૂંચવાઈ જવું સહેલું છે.

## સામાન્ય ભારતીય શાખાઓ
ડોમેસ્ટિક ટેરિફ એરિયાની શાખા ભારતમાં ક્યાંયની બેંક શાખા જેવી છે: રૂપિયાનાં ખાતાં, કાર્ડ, હોમ લોન અને ધંધાકીય બેંકિંગ, RBI હેઠળ.

## IFSC બેંકિંગ યુનિટ (IBU)
IBU એ ભારતીય કે વિદેશી બેંકની IFSCમાં સ્થપાયેલી શાખા છે, જેને IFSCA લાઇસન્સ આપે છે. તે વિદેશી ચલણમાં બેંકિંગ કરે છે. તેના કામમાં થાપણ, ધિરાણ, વેપાર ફાઇનાન્સ, ગૅરંટી, ડેરિવેટિવ અને કસ્ટડી આવે છે. સહકારી બેંકો IBU સ્થાપી શકતી નથી.

## IBUમાં ખાતું કોણ ખોલી શકે
- ભારત અને વિદેશની કંપનીઓ અને સંસ્થાઓ, જ્યાં પ્રોડક્ટના નિયમો છૂટ આપે.
- ભારત બહાર રહેતા લોકો, NRI સહિત, બેંકની પોતાની ચકાસણીને આધીન.
- ભારતમાં રહેતા ભારતીયો, RBIની Liberalised Remittance Scheme (LRS) હેઠળ. આ રીતે મોકલેલાં નાણાં વાર્ષિક LRS મર્યાદામાં ગણાય છે, અધિકૃત ડીલર મારફત જવાં જોઈએ, અને બીજા રહેવાસીઓ સાથેની ચુકવણી પતાવવા વાપરી શકાતાં નથી. 180 દિવસ સુધી વણવપરાયેલાં અને ફરી રોક્યા વગરનાં નાણાં પાછાં લાવવાં પડે છે.

કયાં ખાતાં અને થાપણ મળશે તે દરેક બેંક નક્કી કરે છે, અને ઓળખની ચકાસણી કરે છે. હાલની શરતો બેંકને પૂછો.

## IFSCની બીજી નાણાકીય સેવાઓ
- ત્યાંનાં આંતરરાષ્ટ્રીય એક્સચેન્જ પર શેર અને કોમોડિટીનો વેપાર.
- ફંડ, પોર્ટફોલિયો મેનેજમેન્ટ અને રોકાણ સલાહ.
- વીમો અને પુનર્વીમો.
- International Bullion Exchange મારફત બુલિયનનો વેપાર.

આમાંનું કશું રોકાણની સલાહ નથી. પહેલાં લાઇસન્સ ધરાવતા સલાહકાર સાથે વાત કરો.`,
    },
    sources: [LRS_CIRCULAR, BOOKLET, IFSCA_OVERVIEW, IFSCA_ABOUT],
    links: [OFFICIAL.ifsca, OFFICIAL.rbi],
    asOf: NOW,
  },
  {
    id: 'office-fitout',
    group: 'business',
    term: {
      en: 'Office leasing and fit-out',
      hi: 'ऑफ़िस लीज़ और फ़िट-आउट',
      gu: 'ઑફિસ લીઝ અને ફિટ-આઉટ',
    },
    summary: {
      en: 'What to settle before signing for an office, and how GIFT City approves interior work.',
      hi: 'ऑफ़िस पर दस्तख़त से पहले क्या तय करें, और GIFT City अंदरूनी काम कैसे मंज़ूर करता है।',
      gu: 'ઑફિસ પર સહી કરતાં પહેલાં શું નક્કી કરવું, અને GIFT City આંતરિક કામ કેવી રીતે મંજૂર કરે છે.',
    },
    body: {
      en: `An office in GIFT City is taken from a developer or an owner, on lease or by purchase of the developer’s 99-year leasehold rights. Before any interior work, GIFTCL must be told.

## Before you sign
- The carpet area, not only the “saleable” or “super built-up” figure.
- The handover state: bare shell, warm shell or furnished, and what each includes.
- The building’s zone (SEZ or DTA) and approved use.
- That the building has its occupancy certificate and a valid fire NOC.
- Lease term, lock-in, rent-free time for fit-out, escalation and notice.
- Charges on top of rent: maintenance, district cooling, power, water, parking and the city’s maintenance charge.

## Fit-out in five steps
1. Fill in GIFTCL’s online self-scrutiny form and email your intimation.
2. GIFTCL reviews it and asks for drawings and documents.
3. Submit drawings signed by you and a registered architect: location plan, interior layout, ceiling layout, sections, and a fire and emergency layout.
4. Attach the intimation letter, your undertaking, the developer’s or society’s no-objection, the building’s fire NOC and the self-scrutiny form.
5. GIFTCL issues the intimation to start. After the work, an approved consultant audits fire safety and you send the report before moving in.

## Rules that shape the design
- No change to structure or façade, and nothing built or stored in common areas.
- The guidelines do not permit permanent internal walls or partitions, so that space stays flexible.
- At least 2.75 m clear height below the ceiling.
- Air-conditioning units must match the district cooling system.
- Fire-resistant materials, hot-work permits, no LPG cylinders, daily removal of waste.

Changes to structure, room sizes, ventilation, entrances or parking are not interior work: they need development permission from GIFT Urban Development Authority.`,
      hi: `GIFT City में ऑफ़िस डेवलपर या मालिक से लीज़ पर लिया जाता है, या डेवलपर के 99 साल के लीज़ अधिकार ख़रीदकर। अंदरूनी काम से पहले GIFTCL को बताना ज़रूरी है।

## दस्तख़त से पहले
- कारपेट एरिया, सिर्फ़ “सेलेबल” या “सुपर बिल्ट-अप” आँकड़ा नहीं।
- हैंडओवर की हालत: बेयर शेल, वार्म शेल या फ़र्निश्ड, और हर एक में क्या है।
- इमारत का ज़ोन (SEZ या DTA) और मंज़ूर उपयोग।
- इमारत के पास ऑक्यूपेंसी प्रमाणपत्र और वैध फ़ायर NOC है।
- लीज़ अवधि, लॉक-इन, फ़िट-आउट के लिए बिना किराये का समय, बढ़ोतरी और नोटिस।
- किराये के ऊपर के शुल्क: मेंटेनेंस, डिस्ट्रिक्ट कूलिंग, बिजली, पानी, पार्किंग और शहर का रखरखाव शुल्क।

## पाँच कदम में फ़िट-आउट
1. GIFTCL का ऑनलाइन सेल्फ़-स्क्रूटनी फ़ॉर्म भरें और सूचना ईमेल करें।
2. GIFTCL उसे देखकर नक्शे और दस्तावेज़ माँगती है।
3. आपके और पंजीकृत आर्किटेक्ट के दस्तख़त वाले नक्शे दें: लोकेशन प्लान, इंटीरियर लेआउट, छत का लेआउट, सेक्शन, और आग व आपातकाल का लेआउट।
4. सूचना पत्र, आपका वचन-पत्र, डेवलपर या सोसायटी की अनापत्ति, इमारत की फ़ायर NOC और सेल्फ़-स्क्रूटनी फ़ॉर्म लगाएँ।
5. GIFTCL काम शुरू करने की सूचना देती है। काम के बाद मंज़ूर सलाहकार से फ़ायर ऑडिट कराएँ और आने से पहले रिपोर्ट भेजें।

## डिज़ाइन तय करने वाले नियम
- ढाँचे या बाहरी दीवार में कोई बदलाव नहीं, और साझा जगह में कुछ न बनाएँ, न रखें।
- जगह लचीली रहे, इसलिए दिशा-निर्देश स्थायी अंदरूनी दीवारें या पार्टीशन नहीं देते।
- छत के नीचे कम से कम 2.75 मीटर साफ़ ऊँचाई।
- एयर कंडीशनिंग यूनिट डिस्ट्रिक्ट कूलिंग के अनुकूल हों।
- आग-रोधी सामग्री, हॉट-वर्क परमिट, LPG सिलेंडर नहीं, कचरा रोज़ हटाएँ।

ढाँचे, कमरों के आकार, हवादारी, प्रवेश या पार्किंग में बदलाव इंटीरियर काम नहीं: उनके लिए GIFT Urban Development Authority से विकास अनुमति चाहिए।`,
      gu: `GIFT City માં ઑફિસ ડેવલપર કે માલિક પાસેથી લીઝ પર, અથવા ડેવલપરના 99 વર્ષના લીઝ અધિકાર ખરીદીને લેવાય છે. આંતરિક કામ પહેલાં GIFTCLને જાણ કરવી જરૂરી છે.

## સહી કરતાં પહેલાં
- કાર્પેટ એરિયા, માત્ર “સેલેબલ” કે “સુપર બિલ્ટ-અપ” આંકડો નહીં.
- હેન્ડઓવરની સ્થિતિ: બેર શેલ, વૉર્મ શેલ કે ફર્નિશ્ડ, અને દરેકમાં શું છે.
- ઇમારતનો ઝોન (SEZ કે DTA) અને મંજૂર ઉપયોગ.
- ઇમારત પાસે ઑક્યુપન્સી પ્રમાણપત્ર અને માન્ય ફાયર NOC છે.
- લીઝની મુદત, લૉક-ઇન, ફિટ-આઉટ માટે ભાડા વગરનો સમય, વધારો અને નોટિસ.
- ભાડા ઉપરના ચાર્જ: મેન્ટેનન્સ, ડિસ્ટ્રિક્ટ કૂલિંગ, વીજળી, પાણી, પાર્કિંગ અને શહેરનો જાળવણી ચાર્જ.

## પાંચ પગલાંમાં ફિટ-આઉટ
1. GIFTCLનું ઑનલાઇન સેલ્ફ-સ્ક્રૂટિની ફૉર્મ ભરો અને જાણ ઈમેલ કરો.
2. GIFTCL તે તપાસીને નકશા અને દસ્તાવેજ માગે છે.
3. તમારી અને નોંધાયેલા આર્કિટેક્ટની સહીવાળા નકશા આપો: લોકેશન પ્લાન, ઇન્ટિરિયર લેઆઉટ, છતનું લેઆઉટ, સેક્શન, અને આગ તથા કટોકટીનું લેઆઉટ.
4. જાણનો પત્ર, તમારું બાંયધરી પત્ર, ડેવલપર કે સોસાયટીનો ના-વાંધો, ઇમારતની ફાયર NOC અને સેલ્ફ-સ્ક્રૂટિની ફૉર્મ જોડો.
5. GIFTCL કામ શરૂ કરવાની જાણ આપે છે. કામ પછી માન્ય સલાહકાર પાસે ફાયર ઑડિટ કરાવો અને રહેવા જતાં પહેલાં રિપોર્ટ મોકલો.

## ડિઝાઇન નક્કી કરતા નિયમો
- માળખા કે બહારની દીવાલમાં ફેરફાર નહીં, અને સહિયારી જગ્યામાં કંઈ બાંધવું કે મૂકવું નહીં.
- જગ્યા લવચીક રહે તે માટે માર્ગદર્શિકા કાયમી અંદરની દીવાલો કે પાર્ટિશનની છૂટ આપતી નથી.
- છત નીચે ઓછામાં ઓછી 2.75 મીટર ચોખ્ખી ઊંચાઈ.
- ઍર કન્ડિશનિંગ યુનિટ ડિસ્ટ્રિક્ટ કૂલિંગને અનુરૂપ હોવાં જોઈએ.
- આગ-પ્રતિરોધક સામગ્રી, હૉટ-વર્ક પરમિટ, LPG સિલિન્ડર નહીં, કચરો રોજ હટાવવો.

માળખું, રૂમનાં માપ, હવા-ઉજાસ, પ્રવેશ કે પાર્કિંગમાં ફેરફાર ઇન્ટિરિયર કામ નથી: તે માટે GIFT Urban Development Authority પાસેથી વિકાસ પરવાનગી જોઈએ.`,
    },
    sources: [INTERIORS, BUILDING_APPROVALS],
    links: [OFFICIAL.developers],
    asOf: NOW,
  },
  {
    id: 'regulators',
    group: 'business',
    term: {
      en: 'Regulators and official resources',
      hi: 'नियामक और आधिकारिक स्रोत',
      gu: 'નિયામકો અને સત્તાવાર સ્રોત',
    },
    summary: {
      en: 'Who is in charge of what, with their official websites.',
      hi: 'किस काम का ज़िम्मा किसके पास है, उनकी आधिकारिक वेबसाइटों के साथ।',
      gu: 'કયા કામની જવાબદારી કોની છે, તેમની સત્તાવાર વેબસાઇટ સાથે.',
    },
    body: {
      en: `Several authorities work in GIFT City. Knowing which one to ask saves weeks.

## The city
- GIFTCL: develops and runs the city, its utilities, and the rules for interior work.
- GIFT Urban Development Authority: development permission, commencement and occupancy certificates for buildings.

## The IFSC and the SEZ
- IFSCA: regulates financial products, services and institutions in the IFSC.
- Administrator (IFSCA): approves IFSC units under the SEZ Act.
- Development Commissioner, GIFT SEZ: approves other SEZ units.
- SEZ Online: the national portal for SEZ filings.

## National regulators, outside the IFSC
- Reserve Bank of India: banks and foreign exchange.
- SEBI: securities markets.
- IRDAI: insurance.
- Ministry of Corporate Affairs: companies and LLPs.

## Property
- GujRERA: registers real estate projects and agents in Gujarat. Check a project’s registration there.
- Gujarat’s registration department (GARVI portal): registers sale and lease documents.

## Using official sources well
Read the date on a circular or handbook: many are revised. Where this guide and an official document differ, the official document is right. The links below open the official sites.`,
      hi: `GIFT City में कई प्राधिकरण काम करते हैं। किससे पूछना है, यह जानने से हफ़्ते बचते हैं।

## शहर
- GIFTCL: शहर और उसकी सेवाएँ विकसित करती और चलाती है, और अंदरूनी काम के नियम बनाती है।
- GIFT Urban Development Authority: इमारतों की विकास अनुमति, काम शुरू करने और ऑक्यूपेंसी के प्रमाणपत्र।

## IFSC और SEZ
- IFSCA: IFSC के वित्तीय उत्पादों, सेवाओं और संस्थानों का नियमन।
- Administrator (IFSCA): SEZ अधिनियम के तहत IFSC यूनिट की मंज़ूरी।
- डेवलपमेंट कमिश्नर, GIFT SEZ: दूसरी SEZ यूनिट की मंज़ूरी।
- SEZ Online: SEZ आवेदनों का राष्ट्रीय पोर्टल।

## IFSC के बाहर राष्ट्रीय नियामक
- भारतीय रिज़र्व बैंक: बैंक और विदेशी मुद्रा।
- SEBI: प्रतिभूति बाज़ार।
- IRDAI: बीमा।
- कॉर्पोरेट कार्य मंत्रालय: कंपनियाँ और LLP।

## संपत्ति
- GujRERA: गुजरात की रियल एस्टेट परियोजनाओं और एजेंटों का पंजीकरण। किसी प्रोजेक्ट का पंजीकरण वहाँ जाँचें।
- गुजरात का पंजीकरण विभाग (GARVI पोर्टल): बिक्री और लीज़ दस्तावेज़ों का पंजीकरण।

## आधिकारिक स्रोत ठीक से पढ़ें
सर्कुलर या पुस्तिका की तारीख़ देखें: कई बदलती रहती हैं। जहाँ यह गाइड और आधिकारिक दस्तावेज़ अलग हों, वहाँ आधिकारिक दस्तावेज़ सही है। नीचे के लिंक आधिकारिक साइट खोलते हैं।`,
      gu: `GIFT City માં ઘણાં સત્તામંડળ કામ કરે છે. કોને પૂછવું તે જાણવાથી અઠવાડિયાં બચે છે.

## શહેર
- GIFTCL: શહેર અને તેની સેવાઓ વિકસાવે અને ચલાવે છે, અને આંતરિક કામના નિયમો બનાવે છે.
- GIFT Urban Development Authority: ઇમારતોની વિકાસ પરવાનગી, કામ શરૂ કરવાનાં અને ઑક્યુપન્સીનાં પ્રમાણપત્ર.

## IFSC અને SEZ
- IFSCA: IFSCનાં નાણાકીય ઉત્પાદનો, સેવાઓ અને સંસ્થાઓનું નિયમન.
- Administrator (IFSCA): SEZ અધિનિયમ હેઠળ IFSC યુનિટની મંજૂરી.
- ડેવલપમેન્ટ કમિશનર, GIFT SEZ: બીજાં SEZ યુનિટની મંજૂરી.
- SEZ Online: SEZ અરજીઓનું રાષ્ટ્રીય પોર્ટલ.

## IFSC બહારના રાષ્ટ્રીય નિયામકો
- ભારતીય રિઝર્વ બેંક: બેંકો અને વિદેશી હૂંડિયામણ.
- SEBI: સિક્યુરિટીઝ બજાર.
- IRDAI: વીમો.
- કોર્પોરેટ બાબતોનું મંત્રાલય: કંપનીઓ અને LLP.

## મિલકત
- GujRERA: ગુજરાતના રિયલ એસ્ટેટ પ્રોજેક્ટ અને એજન્ટોની નોંધણી. કોઈ પ્રોજેક્ટની નોંધણી ત્યાં તપાસો.
- ગુજરાતનો નોંધણી વિભાગ (GARVI પોર્ટલ): વેચાણ અને લીઝ દસ્તાવેજોની નોંધણી.

## સત્તાવાર સ્રોત બરાબર વાંચો
પરિપત્ર કે પુસ્તિકાની તારીખ જુઓ: ઘણાં બદલાતાં રહે છે. જ્યાં આ ગાઇડ અને સત્તાવાર દસ્તાવેજ જુદા પડે, ત્યાં સત્તાવાર દસ્તાવેજ સાચો. નીચેની લિંક સત્તાવાર સાઇટ ખોલે છે.`,
    },
    sources: [IFSCA_ABOUT, SWIT_NOTICE, SEZ_ACT, INTERIORS, SWIT_CIRCULAR],
    links: [
      OFFICIAL.giftCity,
      OFFICIAL.developers,
      OFFICIAL.ifsca,
      OFFICIAL.swit,
      OFFICIAL.sez,
      OFFICIAL.sezOnline,
      OFFICIAL.rbi,
      OFFICIAL.sebi,
      OFFICIAL.irdai,
      OFFICIAL.mca,
      OFFICIAL.gujrera,
      OFFICIAL.registration,
    ],
    asOf: NOW,
  },
];
