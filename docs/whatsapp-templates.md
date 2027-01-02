# WhatsApp templates

Everything to enter in Meta's WhatsApp Manager, except the sign-in code template (authentication).

## Before you start

- **Language:** add all three to each template: **English** (`en`, not "English (US)"), **Hindi** (`hi`),
  **Gujarati** (`gu`). Same name, one template per language.
- **Names** must be exactly as written here.
- **Variables:** keep the numbers and their order. The samples are made up, for Meta's review only.
- **Buttons:** keep the order. The website button is first, "Stop alerts" second. The stop button's words
  must be exactly as written, or a tap will not stop the alerts.
- **Category:** pick the one shown. Meta decides in the end and may move a Utility template to Marketing,
  which costs more per message.
- The Hindi and Gujarati are drafts: have a native reader check them before submitting.

| Template | When it is sent | Category | Status on the site |
|---|---|---|---|
| `gcd_alert_set` | Someone sets a search alert | Utility | Built |
| `gcd_alert_match` | One new project matches | Marketing | Built |
| `gcd_alert_matches` | Several new projects match | Marketing | Built |
| `gcd_follow_set` | Someone follows a project | Utility | Built |
| `gcd_project_update` | A followed project has news | Utility | Built |
| `gcd_project_update_photo` | The same, with a site photo | Utility | Built (optional) |
| `gcd_news_set` | Someone sets a rules or events alert | Utility | **Not built yet** |
| `gcd_rule_new` | One new rule or circular | Marketing | **Not built yet** |
| `gcd_rules_new` | Several new rules or circulars | Marketing | **Not built yet** |
| `gcd_event_new` | One new event | Marketing | **Not built yet** |
| `gcd_events_new` | Several new events | Marketing | **Not built yet** |
| `gcd_event_reminder` | A followed event starts tomorrow | Utility | **Not built yet** |
| `gcd_event_change` | A followed event's date or place changes | Utility | **Not built yet** |

The footer, where a template has one:

| en | hi | gu |
|---|---|---|
| Not investment advice. | यह निवेश सलाह नहीं है। | આ રોકાણ સલાહ નથી. |

The stop button (type: Quick reply), where a template has one:

| en | hi | gu |
|---|---|---|
| Stop alerts | अलर्ट बंद करें | અલર્ટ બંધ કરો |

## 1. gcd_alert_set

Utility. No header, footer or buttons.

**en**

```
Your alert on GiftCityDekho is set for: {{1}}.
We will write when a new project matches, at most once a day. Reply STOP to end it.
GiftCityDekho by PIKORUA
```

**hi**

```
GiftCityDekho पर आपका अलर्ट लग गया है: {{1}}।
कोई नया प्रोजेक्ट मेल खाने पर हम लिखेंगे, दिन में ज़्यादा से ज़्यादा एक बार। बंद करने के लिए STOP लिखें।
GiftCityDekho by PIKORUA
```

**gu**

```
GiftCityDekho પર તમારું અલર્ટ સેટ થઈ ગયું છે: {{1}}.
કોઈ નવો પ્રોજેક્ટ મળશે ત્યારે અમે લખીશું, દિવસમાં વધુમાં વધુ એક વાર. બંધ કરવા STOP લખો.
GiftCityDekho by PIKORUA
```

| Variable | What it is | Sample en | Sample hi | Sample gu |
|---|---|---|---|---|
| `{{1}}` | The search | Homes: 3 BHK, Up to ₹1.5 Cr, Metro within 1 km | घर: 3 BHK, ₹1.5 करोड़ तक, मेट्रो 1 km के अंदर | ઘર: 3 BHK, ₹1.5 કરોડ સુધી, મેટ્રો 1 km ની અંદર |

## 2. gcd_alert_match

Marketing. Footer. Buttons: website, then stop.

**en**

```
A new project matches your alert: {{1}}.
What fits: {{2}}
Location: {{3}}
Price: {{4}}
Your alert: {{5}}
Open the project to see its photos, plans and details.
From GiftCityDekho by PIKORUA.
```

**hi**

```
आपके अलर्ट से एक नया प्रोजेक्ट मेल खाता है: {{1}}।
क्या मेल खाता है: {{2}}
जगह: {{3}}
क़ीमत: {{4}}
आपका अलर्ट: {{5}}
फ़ोटो, प्लान और पूरी जानकारी के लिए प्रोजेक्ट खोलें।
भेजने वाले: GiftCityDekho by PIKORUA।
```

**gu**

```
તમારા અલર્ટ સાથે એક નવો પ્રોજેક્ટ મળે છે: {{1}}.
શું મળે છે: {{2}}
સ્થાન: {{3}}
કિંમત: {{4}}
તમારું અલર્ટ: {{5}}
ફોટા, પ્લાન અને પૂરી વિગત માટે પ્રોજેક્ટ ખોલો.
મોકલનાર: GiftCityDekho by PIKORUA.
```

| Variable | What it is | Sample en | Sample hi | Sample gu |
|---|---|---|---|---|
| `{{1}}` | Project name | SOBHA Dream Heights | SOBHA Dream Heights | SOBHA Dream Heights |
| `{{2}}` | What matches | 3 BHK, under ₹1.5 Cr | 3 BHK, ₹1.5 करोड़ से कम | 3 BHK, ₹1.5 કરોડથી ઓછા |
| `{{3}}` | Block and zone | Block 15, Zone 1 | ब्लॉक 15, ज़ोन 1 | બ્લૉક 15, ઝોન 1 |
| `{{4}}` | Price | ₹1.20 Cr – ₹1.45 Cr | ₹1.20 करोड़ – ₹1.45 करोड़ | ₹1.20 કરોડ – ₹1.45 કરોડ |
| `{{5}}` | The search | Homes: 3 BHK, Up to ₹1.5 Cr | घर: 3 BHK, ₹1.5 करोड़ तक | ઘર: 3 BHK, ₹1.5 કરોડ સુધી |

Website button, type "Visit website", **Dynamic**:

| | en | hi | gu |
|---|---|---|---|
| Text | View project | प्रोजेक्ट देखें | પ્રોજેક્ટ જુઓ |
| URL | `https://giftcitydekho.com/projects/{{1}}` | `https://giftcitydekho.com/hi/projects/{{1}}` | `https://giftcitydekho.com/gu/projects/{{1}}` |
| Sample | `https://giftcitydekho.com/projects/sobha-dream-heights` | `https://giftcitydekho.com/hi/projects/sobha-dream-heights` | `https://giftcitydekho.com/gu/projects/sobha-dream-heights` |

## 3. gcd_alert_matches

Marketing. Footer. Buttons: website, then stop.

**en**

```
New projects matching your alert: {{1}}.
The first is {{2}}.
What fits: {{3}}
Price: {{4}}
Your alert: {{5}}
Open the list to see all of them, with photos and details.
From GiftCityDekho by PIKORUA.
```

**hi**

```
आपके अलर्ट से मेल खाने वाले नए प्रोजेक्ट: {{1}}।
पहला है {{2}}।
क्या मेल खाता है: {{3}}
क़ीमत: {{4}}
आपका अलर्ट: {{5}}
फ़ोटो और जानकारी के साथ सभी देखने के लिए सूची खोलें।
भेजने वाले: GiftCityDekho by PIKORUA।
```

**gu**

```
તમારા અલર્ટ સાથે મળતા નવા પ્રોજેક્ટ: {{1}}.
પહેલો છે {{2}}.
શું મળે છે: {{3}}
કિંમત: {{4}}
તમારું અલર્ટ: {{5}}
ફોટા અને વિગત સાથે બધા જોવા માટે યાદી ખોલો.
મોકલનાર: GiftCityDekho by PIKORUA.
```

| Variable | What it is | Sample en | Sample hi | Sample gu |
|---|---|---|---|---|
| `{{1}}` | How many | 3 | 3 | 3 |
| `{{2}}` | First project | SOBHA Dream Heights | SOBHA Dream Heights | SOBHA Dream Heights |
| `{{3}}` | What matches | 3 BHK, under ₹1.5 Cr | 3 BHK, ₹1.5 करोड़ से कम | 3 BHK, ₹1.5 કરોડથી ઓછા |
| `{{4}}` | Price | ₹1.20 Cr – ₹1.45 Cr | ₹1.20 करोड़ – ₹1.45 करोड़ | ₹1.20 કરોડ – ₹1.45 કરોડ |
| `{{5}}` | The search | Homes: 3 BHK, Up to ₹1.5 Cr | घर: 3 BHK, ₹1.5 करोड़ तक | ઘર: 3 BHK, ₹1.5 કરોડ સુધી |

Website button, **Dynamic**:

| | en | hi | gu |
|---|---|---|---|
| Text | See matches | मेल देखें | મેચ જુઓ |
| URL | `https://giftcitydekho.com/alerts/{{1}}` | `https://giftcitydekho.com/hi/alerts/{{1}}` | `https://giftcitydekho.com/gu/alerts/{{1}}` |
| Sample | `https://giftcitydekho.com/alerts/3f9c2a17-1b7e-4c1e-9a53-2f6d8e4b7c10` | `https://giftcitydekho.com/hi/alerts/3f9c2a17-1b7e-4c1e-9a53-2f6d8e4b7c10` | `https://giftcitydekho.com/gu/alerts/3f9c2a17-1b7e-4c1e-9a53-2f6d8e4b7c10` |

## 4. gcd_follow_set

Utility. No header, footer or buttons.

**en**

```
You are now following {{1}} on GiftCityDekho.
We will write when there is news, at most once a day. Reply STOP to end it.
GiftCityDekho by PIKORUA
```

**hi**

```
अब आप GiftCityDekho पर {{1}} को फ़ॉलो कर रहे हैं।
कोई ख़बर होने पर हम लिखेंगे, दिन में ज़्यादा से ज़्यादा एक बार। बंद करने के लिए STOP लिखें।
GiftCityDekho by PIKORUA
```

**gu**

```
હવે તમે GiftCityDekho પર {{1}} ને ફોલો કરો છો.
કોઈ સમાચાર હશે ત્યારે અમે લખીશું, દિવસમાં વધુમાં વધુ એક વાર. બંધ કરવા STOP લખો.
GiftCityDekho by PIKORUA
```

| Variable | What it is | Sample (all languages) |
|---|---|---|
| `{{1}}` | Project name | SOBHA Dream Heights |

## 5. gcd_project_update

Utility. Footer. Buttons: website, then stop.

**en**

```
News on {{1}}, which you follow on GiftCityDekho.
{{2}}
As of {{3}}.
Open the project for the full details.
From GiftCityDekho by PIKORUA.
```

**hi**

```
जिस प्रोजेक्ट को आप GiftCityDekho पर फ़ॉलो करते हैं, उस पर नई जानकारी: {{1}}।
{{2}}
तारीख़: {{3}}।
पूरी जानकारी के लिए प्रोजेक्ट खोलें।
भेजने वाले: GiftCityDekho by PIKORUA।
```

**gu**

```
તમે GiftCityDekho પર ફોલો કરો છો તે પ્રોજેક્ટ પર નવી માહિતી: {{1}}.
{{2}}
તારીખ: {{3}}.
પૂરી વિગત માટે પ્રોજેક્ટ ખોલો.
મોકલનાર: GiftCityDekho by PIKORUA.
```

| Variable | What it is | Sample en | Sample hi | Sample gu |
|---|---|---|---|---|
| `{{1}}` | Project name | SOBHA Dream Heights | SOBHA Dream Heights | SOBHA Dream Heights |
| `{{2}}` | What is new | Construction update: 68% built, up from 61%. | निर्माण अपडेट: 68% निर्मित, पहले 61% था। | બાંધકામ અપડેટ: 68% બંધાયું, અગાઉ 61% હતું. |
| `{{3}}` | Date of the news | 5 Jan 2027 | 5 जन॰ 2027 | 5 જાન્યુ, 2027 |

Website button, **Dynamic**: the same text and URLs as `gcd_alert_match`.

## 6. gcd_project_update_photo

Utility. **Header: Image** (upload any construction photo of your own as the sample). Then the body,
variables, footer and buttons exactly as `gcd_project_update`.

## 7. gcd_news_set (not built yet)

Utility. No header, footer or buttons.

**en**

```
Your GiftCityDekho alert is set for: {{1}}.
We will write at most once a day. Reply STOP to end it.
GiftCityDekho by PIKORUA
```

**hi**

```
आपका GiftCityDekho अलर्ट लग गया है: {{1}}।
हम दिन में ज़्यादा से ज़्यादा एक बार लिखेंगे। बंद करने के लिए STOP लिखें।
GiftCityDekho by PIKORUA
```

**gu**

```
તમારું GiftCityDekho અલર્ટ સેટ થઈ ગયું છે: {{1}}.
અમે દિવસમાં વધુમાં વધુ એક વાર લખીશું. બંધ કરવા STOP લખો.
GiftCityDekho by PIKORUA
```

| Variable | What it is | Sample en | Sample hi | Sample gu |
|---|---|---|---|---|
| `{{1}}` | What is followed: new rules, new events, or one event's name | New rules and circulars for GIFT City | GIFT City के नए नियम और सर्कुलर | GIFT City ના નવા નિયમો અને પરિપત્રો |

## 8. gcd_rule_new (not built yet)

Marketing. Footer. Buttons: website (**Static**), then stop.

**en**

```
New rule or circular for GIFT City: {{1}}
From {{2}}, dated {{3}}.
Read it on the publisher's page, linked from GiftCityDekho.
```

**hi**

```
GIFT City के लिए नया नियम या सर्कुलर: {{1}}
जारीकर्ता: {{2}}, तारीख़: {{3}}।
इसे जारीकर्ता के पेज पर पढ़ें, लिंक GiftCityDekho पर है।
```

**gu**

```
GIFT City માટે નવો નિયમ કે પરિપત્ર: {{1}}
જારી કરનાર: {{2}}, તારીખ: {{3}}.
તે જારી કરનારના પેજ પર વાંચો, લિંક GiftCityDekho પર છે.
```

| Variable | What it is | Sample (headline and publisher stay in English) |
|---|---|---|
| `{{1}}` | Headline, as published | Circular on reporting requirements for fund management entities |
| `{{2}}` | Publisher | IFSCA |
| `{{3}}` | Date (in the template's language) | 5 Jan 2027 |

Website button:

| | en | hi | gu |
|---|---|---|---|
| Text | See rules | नियम देखें | નિયમો જુઓ |
| URL | `https://giftcitydekho.com/news/rules` | `https://giftcitydekho.com/hi/news/rules` | `https://giftcitydekho.com/gu/news/rules` |

## 9. gcd_rules_new (not built yet)

Marketing. Footer and buttons as `gcd_rule_new`.

**en**

```
New rules and circulars for GIFT City: {{1}}.
The latest: {{2}}
From {{3}}.
See them all on GiftCityDekho.
```

**hi**

```
GIFT City के नए नियम और सर्कुलर: {{1}}।
सबसे नया: {{2}}
जारीकर्ता: {{3}}।
सभी GiftCityDekho पर देखें।
```

**gu**

```
GIFT City ના નવા નિયમો અને પરિપત્રો: {{1}}.
સૌથી નવું: {{2}}
જારી કરનાર: {{3}}.
બધા GiftCityDekho પર જુઓ.
```

| Variable | What it is | Sample |
|---|---|---|
| `{{1}}` | How many | 3 |
| `{{2}}` | Latest headline | Circular on reporting requirements for fund management entities |
| `{{3}}` | Its publisher | IFSCA |

## 10. gcd_event_new (not built yet)

Marketing. Buttons: website (**Static**), then stop.

**en**

```
New event in GIFT City: {{1}}
When: {{2}}
Where: {{3}}
Details on GiftCityDekho.
```

**hi**

```
GIFT City में नया इवेंट: {{1}}
कब: {{2}}
कहाँ: {{3}}
पूरी जानकारी GiftCityDekho पर।
```

**gu**

```
GIFT City માં નવી ઇવેન્ટ: {{1}}
ક્યારે: {{2}}
ક્યાં: {{3}}
પૂરી વિગત GiftCityDekho પર.
```

| Variable | What it is | Sample en | Sample hi | Sample gu |
|---|---|---|---|---|
| `{{1}}` | Event name | Fintech Conclave | Fintech Conclave | Fintech Conclave |
| `{{2}}` | Date or dates | 10 – 12 Jan 2027 | 10 – 12 जन॰ 2027 | 10 – 12 જાન્યુ, 2027 |
| `{{3}}` | Place, or "see the event page" | GIFT City Club | GIFT City Club | GIFT City Club |

Website button:

| | en | hi | gu |
|---|---|---|---|
| Text | See events | इवेंट देखें | ઇવેન્ટ જુઓ |
| URL | `https://giftcitydekho.com/events` | `https://giftcitydekho.com/hi/events` | `https://giftcitydekho.com/gu/events` |

## 11. gcd_events_new (not built yet)

Marketing. Buttons as `gcd_event_new`.

**en**

```
New events in GIFT City: {{1}}.
Next is {{2}}, on {{3}}.
See them all on GiftCityDekho.
```

**hi**

```
GIFT City में नए इवेंट: {{1}}।
अगला है {{2}}, तारीख़ {{3}}।
सभी GiftCityDekho पर देखें।
```

**gu**

```
GIFT City માં નવી ઇવેન્ટ: {{1}}.
આગળની છે {{2}}, તારીખ {{3}}.
બધી GiftCityDekho પર જુઓ.
```

| Variable | What it is | Sample |
|---|---|---|
| `{{1}}` | How many | 2 |
| `{{2}}` | Soonest event's name | Fintech Conclave |
| `{{3}}` | Its date | 10 Jan 2027 |

## 12. gcd_event_reminder (not built yet)

Utility. Buttons as `gcd_event_new`.

**en**

```
Reminder: {{1}} starts tomorrow.
When: {{2}}
Where: {{3}}
Check the organiser's page before you go.
```

**hi**

```
याद दिलाना: {{1}} कल से शुरू है।
कब: {{2}}
कहाँ: {{3}}
जाने से पहले आयोजक का पेज देख लें।
```

**gu**

```
યાદ અપાવીએ: {{1}} આવતીકાલથી શરૂ થાય છે.
ક્યારે: {{2}}
ક્યાં: {{3}}
જતાં પહેલાં આયોજકનું પેજ જોઈ લો.
```

Variables and samples: as `gcd_event_new`.

## 13. gcd_event_change (not built yet)

Utility. Buttons as `gcd_event_new`.

**en**

```
The details of an event you follow have changed: {{1}}.
Now: {{2}}
Where: {{3}}
Check the organiser's page before you go.
```

**hi**

```
जिस इवेंट को आप फ़ॉलो करते हैं, उसकी जानकारी बदली है: {{1}}।
अब: {{2}}
कहाँ: {{3}}
जाने से पहले आयोजक का पेज देख लें।
```

**gu**

```
તમે ફોલો કરો છો તે ઇવેન્ટની વિગત બદલાઈ છે: {{1}}.
હવે: {{2}}
ક્યાં: {{3}}
જતાં પહેલાં આયોજકનું પેજ જોઈ લો.
```

Variables and samples: as `gcd_event_new`.

## After approval: server settings

```
WHATSAPP_ALERT_SET_TEMPLATE=gcd_alert_set
WHATSAPP_ALERT_MATCH_TEMPLATE=gcd_alert_match
WHATSAPP_ALERT_MATCHES_TEMPLATE=gcd_alert_matches
WHATSAPP_FOLLOW_SET_TEMPLATE=gcd_follow_set
WHATSAPP_UPDATE_TEMPLATE=gcd_project_update
WHATSAPP_UPDATE_PHOTO_TEMPLATE=gcd_project_update_photo
WHATSAPP_ALERT_LANGUAGES=en
```

Change the last line to `en,hi,gu` only when **all** the templates above are approved in Hindi and
Gujarati. Until then everyone gets English. The rules and events templates get their settings when that
feature is built. The rest of the set-up (keys, webhook for "STOP", daily job) is in `docs/deployment.md`.
