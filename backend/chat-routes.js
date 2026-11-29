'use strict';

const crypto = require('node:crypto');
const monthNames = { jan:0, january:0, feb:1, february:1, mar:2, march:2, apr:3, april:3, may:4, jun:5, june:5, jul:6, july:6, aug:7, august:7, sep:8, sept:8, september:8, oct:9, october:9, nov:10, november:10, dec:11, december:11 };
const numberWords = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, एक:1, दोन:2, तीन:3, चार:4, पाच:5, दो:2, चार:4 };
const numberValue = value => Number(valueWords(value));
const searchHotelOffers = require('./hotel-provider');
const { applyHotelFilters } = require('./hotel-filters');
const { materializeLocalDepartures } = require('./local-inventory');

function valueWords(value) { return numberWords[String(value || '').toLowerCase()] ?? value; }

function todayInIndia(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(now);
  const part = type => parts.find(x => x.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function addDays(iso, amount) { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + amount); return d.toISOString().slice(0, 10); }

function makeDate(year, month, day) {
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

function parseDates(text, now = new Date()) {
  const source = String(text || ''), today = todayInIndia(now), dates = [];
  const add = value => { if (value && !dates.includes(value)) dates.push(value); };
  for (const m of source.matchAll(/\b(20\d{2})-(\d{2})-(\d{2})\b/g)) add(makeDate(+m[1], +m[2] - 1, +m[3]));
  const low = source.toLowerCase();
  if (!dates.length) {
    if (/\b(?:day after tomorrow|परसों|परवा)\b/i.test(low)) add(addDays(today, 2));
    else if (/\b(?:tomorrow|कल|उद्या)\b/i.test(low)) add(addDays(today, 1));
    else if (/\b(?:today|आज)\b/i.test(low)) add(today);
  }
  const inDays = low.match(/\bin\s+(\d{1,2})\s+days?\b/);
  if (!dates.length && inDays) add(addDays(today, +inDays[1]));
  const weekday = low.match(/\b(?:(next|this)\s+)?(sun(?:day)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?)\b/);
  if (!dates.length && weekday) {
    const dayNames = ['sun','mon','tue','wed','thu','fri','sat'];
    const wanted = dayNames.findIndex(x => weekday[2].startsWith(x));
    const nowParts = today.split('-').map(Number), current = new Date(Date.UTC(nowParts[0], nowParts[1]-1, nowParts[2])).getUTCDay();
    let offset = (wanted - current + 7) % 7;
    if (offset === 0) offset = 7;
    if (weekday[1] === 'next' && offset < 7) offset += 7;
    add(addDays(today, offset));
  }
  if (!dates.length && /\b(?:this|next)\s+weekend\b/.test(low)) {
    const nowParts = today.split('-').map(Number), current = new Date(Date.UTC(nowParts[0], nowParts[1]-1, nowParts[2])).getUTCDay();
    let saturday = (6 - current + 7) % 7; if (saturday === 0) saturday = 7;
    if (/\bnext\s+weekend\b/.test(low)) saturday += 7;
    add(addDays(today, saturday)); add(addDays(today, saturday + 1));
  }
  const monthPattern = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
  if (!dates.length) {
    const range = source.match(new RegExp(`\\b(${monthPattern})\\s+(\\d{1,2})\\s*(?:to|through|-)\\s*(\\d{1,2})(?:,?\\s*(20\\d{2}))?\\b`, 'i'));
    if (range) { const year = +(range[4] || today.slice(0,4)), month = monthNames[range[1].toLowerCase()]; add(makeDate(year, month, +range[2])); add(makeDate(year, month, +range[3])); }
    else {
      const first = source.match(new RegExp(`\\b(${monthPattern})\\s+(\\d{1,2})(?:,?\\s*(20\\d{2}))?\\b`, 'i')) || source.match(new RegExp(`\\b(\\d{1,2})\\s+(${monthPattern})(?:,?\\s*(20\\d{2}))?\\b`, 'i'));
      if (first) { const monthText = /^\d/.test(first[1]) ? first[2] : first[1], day = +(first[1].match(/^\d/) ? first[1] : first[2]), yearText = first[3], year = +(yearText || today.slice(0,4)); add(makeDate(year, monthNames[monthText.toLowerCase()], day)); }
    }
  }
  const nightsMatch = low.match(/\bfor\s+(?:a\s+week|one\s+week)\b/) ? ['','7'] : low.match(/\bfor\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+nights?\b/);
  if (dates.length === 1 && nightsMatch) add(addDays(dates[0], numberValue(nightsMatch[1])));
  return dates.slice(0, 2);
}

const placeStopWords = new Set(['a','an','the','in','at','near','to','from','for','hotel','hotels','villa','villas','stay','stays','property','properties','find','show','book','compare','only','with','under','below','around','me','please','and','or','of','on','next','this','week','night','nights','people','guests','rooms','pool','swimming','breakfast','wifi','wi-fi','से','ते','ला','साठी','च्या','का','आहे','है','में','के','लिए','को','दीजिए','दाखवा','सांगा','બતાવો','show','chahiye','bol','bolo','na','re','sang','sanga','dikhao','dakhva','dakhav','batao','batana','bata','kaise','kasa','kashi','karna','karaycha','karaychi','hai','ahe','ahet','se','te','madhe','kahan','kuthe','paise','ticket','tikite','sun','bhai','yaar','bhava','mitra','dada','bataiye','mujhe','jana','jaana','chalna','chal','aana','gaya','gayi','chahta','chahti','jaycha','jaychay','nighaycha','aalo','aale','kar','chahiye','plan','schedule','itinerary','kya','mera','meri','mere','hamara']);

// Unicode Category \p{L} (Letters) + \p{M} (Combining Marks/Matras) so Indic and accented words are completely preserved!
function placePhrases(text) {
  const words = String(text || '').match(/[\p{L}\p{M}\p{N}.'-]+/gu) || [], phrases = [];
  for (let start = 0; start < words.length; start++) {
    for (let size = 1; size <= Math.min(5, words.length - start); size++) {
      const phrase = words.slice(start, start + size).join(' ').replace(/[.'-]+$/, '').trim();
      if (phrase.length < 2 || phrase.split(/\s+/).every(w => placeStopWords.has(w.toLowerCase()))) continue;
      phrases.push(phrase);
    }
  }
  return [...new Set(phrases)].slice(0, 100);
}

const INDIC_PLACE_MAP = {
  'पुणे': 'Pune', 'मुंबई': 'Mumbai', 'बंबई': 'Mumbai', 'दिल्ली': 'Delhi', 'नवी दिल्ली': 'New Delhi', 'नई दिल्ली': 'New Delhi',
  'गोवा': 'Goa', 'जयपूर': 'Jaipur', 'जयपुर': 'Jaipur', 'नाशिक': 'Nashik', 'नासिक': 'Nashik',
  'नागपूर': 'Nagpur', 'नागपुर': 'Nagpur', 'कोल्हापूर': 'Kolhapur', 'कोल्हापुर': 'Kolhapur',
  'बेंगळुरू': 'Bengaluru', 'बेंगलुरु': 'Bengaluru', 'हैदराबाद': 'Hyderabad', 'चेन्नई': 'Chennai',
  'कोलकाता': 'Kolkata', 'अहमदाबाद': 'Ahmedabad', 'उदयपूर': 'Udaipur', 'उदयपुर': 'Udaipur',
  'मनाली': 'Manali', 'सुरत': 'Surat', 'सूरत': 'Surat', 'वाराणसी': 'Varanasi', 'लखनऊ': 'Lucknow',
  'शिर्डी': 'Shirdi', 'लोणावळा': 'Lonavala', 'औरंगाबाद': 'Aurangabad', 'सोलापूर': 'Solapur',
  'सातारा': 'Satara', 'अहमदनगर': 'Ahmadnagar', 'ठाणे': 'Thane', 'कोची': 'Kochi'
};

async function catalogPlaceMentions(pool, text) {
  const rawPhrases = placePhrases(text);
  if (!rawPhrases.length) return [];
  const indicBackMap = new Map();
  const expanded = new Set();
  for (const p of rawPhrases) {
    expanded.add(p);
    expanded.add(p.replace(/\b[a-z]/g, c => c.toUpperCase()));
    const mapped = INDIC_PLACE_MAP[p];
    if (mapped) {
      expanded.add(mapped);
      indicBackMap.set(mapped.toLowerCase(), p);
    }
  }
  const phrases = [...expanded].slice(0, 120);
  const marks = phrases.map(() => '?').join(',');
  const [names] = await pool.execute(`SELECT geoname_id id,name,ascii_name asciiName,country_code countryCode,country_name countryName,admin1_code admin1Code,admin1_name admin1Name,latitude,longitude,population,name matchedName FROM real_places WHERE name IN (${marks}) OR ascii_name IN (${marks}) ORDER BY population DESC LIMIT 100`, [...phrases, ...phrases]);
  const [aliases] = await pool.execute(`SELECT p.geoname_id id,p.name,p.ascii_name asciiName,p.country_code countryCode,p.country_name countryName,p.admin1_code admin1Code,p.admin1_name admin1Name,p.latitude,p.longitude,p.population,a.alias_name matchedName FROM real_places p JOIN real_place_aliases a ON a.geoname_id=p.geoname_id WHERE a.alias_name IN (${marks}) ORDER BY p.population DESC LIMIT 100`, phrases);
  const found = [];
  const lowerText = String(text || '').toLowerCase();
  for (const row of [...names, ...aliases]) {
    let needle = String(row.matchedName || row.name).toLowerCase();
    let at = lowerText.indexOf(needle);
    if (at < 0 && indicBackMap.has(needle)) {
      needle = indicBackMap.get(needle);
      at = lowerText.indexOf(needle);
    }
    if (at < 0) continue;
    found.push({ ...row, start: at, end: at + needle.length, matched: needle });
  }
  found.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start) || Number(b.population) - Number(a.population));
  const accepted = [];
  for (const item of found) {
    const overlap = accepted.find(x => item.start < x.end && item.end > x.start);
    if (overlap) {
      if (item.start === overlap.start && item.end === overlap.end && item.countryCode === overlap.countryCode && (item.admin1Code || '') !== (overlap.admin1Code || '')) {
        overlap.choices ||= [overlap];
        overlap.choices.push(item);
      }
      continue;
    }
    accepted.push(item);
  }
  return accepted;
}

// -----------------------------------------------------------------------------
// Language Detection Engine (Supports Devanagari, Indic, European, Minglish & Hinglish)
// -----------------------------------------------------------------------------
function detectLanguage(text) {
  const str = String(text || '').trim();
  const low = str.toLowerCase();

  // 1. Devanagari script detection (Marathi vs Hindi)
  if (/[\u0900-\u097F]/.test(str)) {
    if (/(आहे|आहेत|कसे|कशी|करावे|मिळेल|दाखवा|सांगा|काय|ते|पर्यटन|रद्द|तिकीट|राहण्यासाठी|माहिती|प्रकल्प|नमस्कार|भावा|मित्रा|सांग|बघ)/u.test(str)) {
      return 'mr'; // Marathi (Devanagari)
    }
    return 'hi'; // Hindi (Devanagari)
  }

  // 2. Gujarati script
  if (/[\u0A80-\u0AFF]/.test(str)) return 'gu';

  // 3. Bengali script
  if (/[\u0980-\u09FF]/.test(str)) return 'bn';

  // 4. Tamil script
  if (/[\u0B80-\u0BFF]/.test(str)) return 'ta';

  // 5. Telugu script
  if (/[\u0C00-\u0C7F]/.test(str)) return 'te';

  // 6. Kannada script
  if (/[\u0C80-\u0CFF]/.test(str)) return 'kn';

  // 7. European languages
  if (/\b(?:hola|cómo|reserva|reservar|vuelo|tren|autobús|cancelación|reembolso|precio|ayuda|gracias)\b/i.test(low) || /[¿¡]/.test(str)) return 'es';
  if (/\b(?:bonjour|comment|réserver|billet|vol|train|annulation|prix|aide|merci)\b/i.test(low)) return 'fr';
  if (/\b(?:hallo|guten|wie|buchen|flug|zug|stornierung|preis|hilfe|danke)\b/i.test(low)) return 'de';

  // 8. Minglish / Marathish (Romanized Marathi or mixed Marathi-English)
  if (
    /\b(?:bol\s+na|bolna|sang\s+na|sangna|bol\s+re|bol\s+mitra|bol\s+bhava|bol\s+dada|kasa\s+ahes|kasa\s+kay|kay\s+challay|kai\s+challay|kay\s+chalu|kay\s+ahe|kai\s+ahe|kasa\s+karaycha|kashi\s+karaychi|karaycha|karaychi|karayche|karava|karu\s+shakto|dakhva\s+na|dakhva|dakhav|sanga\s+na|sanga|sang\s+ki|kuthe|madhe|baddal|kiti|paise|miltil|tula|mala|aamhi|tumhi|aahe|aahet|ahe|ahet|zala|zali|zale|kadhi|kashala|kasha|bagh|jevlas|namaskar|bhava|dada|firayla|firna)\b/i.test(low) ||
    (/\b(?:pune|mumbai)\b/i.test(low) && /\bte\b/i.test(low)) ||
    (/\b(?:na|re|bhava|dada)\b/i.test(low) && /\b(?:bol|sang|dakhva|ahe|kiti|kasa|kay)\b/i.test(low))
  ) {
    return 'minglish';
  }

  // 9. Hinglish (Romanized Hindi or mixed Hindi-English)
  if (
    /\b(?:bol\s+bhai|bhai\s+bol|bol\s+yaar|aur\s+bhai|sun\s+bhai|bhai\s+sun|haan\s+bhai|bolo\s+na|bolona|bata\s+na|batana|batao\s+na|batao|bataiye|sun\s+na|sunna|kaise\s+ho|kya\s+haal|kya\s+chal\s+raha|kya\s+hai|kya\s+kare|kaise\s+kare|kaise\s+karna|karna\s+hai|dikhao\s+na|dikhao|dikhaye|chahiye|kitna|kitne|hoga|hogi|milega|milegi|kaha\s+hai|kaha\s+se|kahan|kidhar|karein|samjhao|samjha\s+na|bata\s+do|batao\s+yaar|namaste|shukriya|mast|kaisa|kaisi|ghumne|ghumte|chalo|bore|kuch|acchi|jagah|bhai|yaar|dost|bro|mujhe|jana\s+hai|jaana\s+hai)\b/i.test(low) ||
    (/\bse\b/i.test(low) && /\b(?:bus|train|flight|ticket|hotel)\b/i.test(low)) ||
    (/\b(?:bhai|yaar|dost|bro)\b/i.test(low)) ||
    (/\b(?:na)\b/i.test(low) && /\b(?:bol|bolo|batao|bata|dikhao|karo|hai|hoga|kaise|sun|kya)\b/i.test(low))
  ) {
    return 'hinglish';
  }

  return 'en';
}

// -----------------------------------------------------------------------------
// Multilingual Knowledge Base & Intent Responses
// -----------------------------------------------------------------------------
function getKnowledgeResponse(prompt, lang = 'en') {
  const low = String(prompt || '').toLowerCase().trim();

  // Confidential Information & Security Guardrail (Always checked first!)
  if (/\b(password|passwords|secret|secrets|credential|credentials|api_key|api key|env|session_secret|root password|database password|admin password|hack|token)\b/i.test(low) && !(/\b(admin portal|operator portal|dashboard)\b/i.test(low))) {
    return `🔒 **Security & Confidentiality Notice:**\n\nFor security, data integrity, and confidentiality compliance, application system secrets, passwords, database root credentials, and session keys are strictly protected and cannot be disclosed.`;
  }

  // A. Casual "Bol Bhai", Friend Checks & Casual Greetings (GPT / Gemini Persona)
  if (/\b(bol\s+bhai|bhai\s+bol|bol\s+yaar|aur\s+bhai|sun\s+bhai|bhai\s+sun|haan\s+bhai|bol\s+dost|kaise\s+ho\s+bhai|kya\s+haal\s+hai\s+bhai|kaisa\s+hai\s+bhai|bhai\s+kaisa\s+hai)\b/i.test(low)) {
    return `Haan bhai, bol na! Ekdum badhiya! 😊 Koolkarni Trips par tera swagat hai.\n\n` +
      `Bata aaj kahan ka plan ban raha hai?\n` +
      `• 🏖️ **Dosto ke saath Goa trip?** (Luxury beach villas aur water sports)\n` +
      `• 🏔️ **Pahadon me Manali / Himachal?** (Snow peaks, thandi hawa aur pine forests)\n` +
      `• 🚆 **Pune-Mumbai weekend getaway?** (Superfast daily buses aur Deccan Queen trains)\n\n` +
      `Bus, train, flight ya hotel jo bhi chahiye, bas bata kahan se kahan jaana hai — main abhi live database se nikaal ke deta hoon!`;
  }

  if (/\b(bol\s+bhava|bol\s+dada|bol\s+mitra|kasa\s+ahes\s+bhava|kay\s+chalay\s+bhava|kay\s+re\s+bhava|sang\s+na\s+bhava)\b/i.test(low)) {
    return `Bol na bhava! Ekdum kadak ani mast chalay! 😊 Koolkarni Trips var swagat ahe.\n\n` +
      `Sang tula kuthe firayla jaychay?\n` +
      `• 🏖️ **Goa trip?** (Sea-facing villas, beaches ani water sports)\n` +
      `• 🏔️ **Manali / Himachal?** (Barfachya daryat mast thandi hawa)\n` +
      `• 🚆 **Pune-Mumbai trip?** (Daily sleeper/AC buses ani Deccan Queen express)\n\n` +
      `Bus, train, flight ki hotel reservation, sang kuthe jaychay — live database madhun lagech dakhvto!`;
  }

  // B. Recommendation & Trip Ideas ("Kaha ghumne jau", "suggest trip", "kuch acchi jagah bata")
  if (/\b(kaha\s+ghumne\s+jau|kaha\s+jau|kuch\s+acchi\s+jagah|kuch\s+suggest\s+kar|trip\s+suggest|recommend\s+places?|places\s+to\s+visit|best\s+place|weekend\s+trip|weekend\s+plan|kuthe\s+firayla\s+jau|firayla\s+kuthe|firna|chalo\s+ghumte)\b/i.test(low)) {
    if (lang === 'minglish') {
      return `Arre bhava, firayla tar India madhe ek se badhkar ek options ahet! Tula kasa mood ahe:\n\n` +
        `• 🏖️ **Beach & Chill:** **Goa** — Calangute, Palolem beaches, water sports ani Portuguese seaside villas.\n` +
        `• 🏔️ **Snow & Mountain Escape:** **Manali & Himachal** — Solang Valley, barfachi shikhar ani scenic roads.\n` +
        `• 🏰 **Royal Heritage:** **Jaipur (Pink City)** — Amer Fort, Hawa Mahal ani royal culture.\n` +
        `• 🌴 **Calm Nature & Backwaters:** **Kerala** — Alleppey backwaters ani Munnar tea estates.\n` +
        `• 🚗 **Quick Weekend Outing:** **Pune te Mumbai** kiwa Lonavala/Mahabaleshwar.\n\n` +
        `Konti jagah aavadli sang na, me lagech live buses, trains ani hotel booking check karun deto!`;
    }
    if (lang === 'mr') {
      return `पर्यटनासाठी भारतात एकाहून एक अप्रतिम ठिकाणे उपलब्ध आहेत! आपल्या आवडीनुसार उत्तम पर्याय:\n\n` +
        `• 🏖️ **समुद्रकिनारा व आनंद:** **गोवा** — कळंगुट, पालोलेम बीच, वॉटर स्पोर्ट्स आणि सी-फेसिंग व्हिला.\n` +
        `• 🏔️ **बर्फाच्छादित शिखरे व थंडावा:** **मनाली (हिमाचल)** — सोलांग व्हॅली आणि निसर्गरम्य पाइनची जंगले.\n` +
        `• 🏰 **ऐतिहासिक राजेशाही:** **जयपूर (गुलाबी शहर)** — आमेर किल्ला, हवा महल आणि प्रसिद्ध हवेली.\n` +
        `• 🌴 **निसर्गाचे सान्निध्य:** **केरळ** — अलेप्पी बॅकवॉटर्स आणि मुन्नारचे चहाचे मळे.\n` +
        `• 🚗 **आठवड्याच्या शेवटी झटपट सहल:** **पुणे ते मुंबई** किंवा लोणावळा/महाबळेश्वर.\n\n` +
        `आपल्याला कोणत्या ठिकाणी जायचे आहे ते सांगा, मी थेट बसेस, ट्रेन्स आणि हॉटेल्सचे दर दाखवतो!`;
    }
    return `Arre bhai, ghumne ke liye toh India me ek se badhkar ek shaandar options hain! Mood kaisa hai aapka:\n\n` +
      `• 🏖️ **Beach, Chill & Nightlife:** **Goa** — Calangute, Palolem beaches, water sports aur seaside luxury villas!\n` +
      `• 🏔️ **Snow, Mountains & Adventure:** **Manali & Himachal** — Solang Valley, barfile pahaad aur pine forests!\n` +
      `• 🏰 **Royalty & Heritage:** **Jaipur (Pink City)** — Amer Fort, Hawa Mahal aur royal culture!\n` +
      `• 🌴 **Peace & Nature:** **Kerala** — Alleppey backwaters aur Munnar tea plantations!\n` +
      `• 🚗 **Quick Weekend Getaway:** **Pune se Mumbai** ya Lonavala/Mahabaleshwar road trip!\n\n` +
      `Batao bhai kaunsi jagah pasand aayi? Main abhi direct bus, train, flight aur best hotels check karke deta hoon!`;
  }

  // C. Bored / Mood Refresh ("Bore ho raha hu", "mood kharab hai")
  if (/\b(bore\s+ho\s+raha|bore\s+hotoy|mood\s+kharab|kuch\s+mazedaar|kahi\s+chalte|chalo\s+nikle)\b/i.test(low)) {
    if (lang === 'minglish') {
      return `Arey bhava, bore nako hou! Best cure ahe ek chhota travel plan banavna! 🎒✈️\n` +
        `Bag pack kar ani Goa chya beach var chill karayla nigh, kiwa Manali chya thand hawet. Pune-Mumbai cha weekend road trip pan ekdum kadak option ahe.\n` +
        `Sang kuthe jaycha vichar ahe, me lagech live seats check karto!`;
    }
    return `Arey bhai, bore mat ho! Best cure hai ek chhota sa trip plan karna! 🎒✈️\n` +
      `Bag pack karo aur Goa ke beaches pe chill karne niklo, ya Manali ki thandi hawaon me. Ya fir Pune-Mumbai ka quick weekend plan banao.\n` +
      `Kahan jaane ka mann kar raha hai batao, main abhi live tickets aur room availability check karta hoon!`;
  }

  // D. Identity & Capabilities ("Who are you", "tu kaun hai", "tum kaun ho", "tu kon ahes")
  if (/\b(who\s+are\s+you|tu\s+kaun\s+hai|tum\s+kaun\s+ho|tu\s+kon\s+ahes|kya\s+kar\s+sakta\s+hai|what\s+can\s+you\s+do|kay\s+karu\s+shaktos)\b/i.test(low)) {
    if (lang === 'minglish') {
      return `Me ahe **Koolkarni Trips** cha smart AI Travel Companion! 🌟\n\n` +
        `Me tuzi travel planning super fast ani soppi banavto:\n` +
        `• 5,58,013 Indian places madhun kontahi shahar search karu shakto\n` +
        `• Live buses, trains ani flights che schedules ani fares compare karu shakto\n` +
        `• Interactive cabin layout madhun window/aisle seat reserve karayla madat karto\n` +
        `• Verified hotels ani luxury villas dakhvto\n` +
        `• Ani DBMS architecture kiwa cancellation refunds baddal sagla detail explain karto!\n\n` +
        `Sang bhava, aaj tula kay check karaycha ahe?`;
    }
    if (lang === 'mr') {
      return `मी आहे **कुलकर्णी ट्रिप्स** चा स्मार्ट AI ट्रॅव्हल असिस्टंट! 🌟\n\n` +
        `मी आपला प्रवास सुलभ आणि जलद करतो:\n` +
        `• ५,५८,०१३ भारतीय शहरांमधून थेट शोध घेणे\n` +
        `• बसेस, ट्रेन्स आणि विमानांचे वेळापत्रक व तिकीट दर तपासणे\n` +
        `• परस्परसंवादी केबिन मॅपवरून आवडती सीट निवडणे\n` +
        `• पडताळणी केलेली हॉटेल्स आणि लक्झरी व्हिला शोधणे\n` +
        `• DBMS आर्किटेक्चर आणि रद्दीकरण परतावा नियम स्पष्ट करणे!\n\n` +
        `सांगा, आज मी आपली काय मदत करू?`;
    }
    return `Main hoon **Koolkarni Trips** ka smart AI Travel Companion! 🌟\n\n` +
      `Mera kaam hai aapki travel planning ko ekdum easy, fast aur transparent banana:\n` +
      `• 5,58,013 Indian places me se kisi bhi shahar ka instant search\n` +
      `• Live buses, express trains aur flights ke schedules aur rates comparison\n` +
      `• Visual interactive seat layout se window ya aisle seat reserve karna\n` +
      `• Verified amenities aur images ke saath hotels aur luxury villas dhoondhna\n` +
      `• Aur hamare MySQL DBMS architecture aur automated refund system ki technical details batana!\n\n` +
      `Bataiye bhai, aaj kahan ki ticket ya hotel dekhna hai?`;
  }

  // E. Compliments & Platform Feedback ("mast hai", "badhiya hai", "superb", "awesome website")
  if ((/\b(mast|badhiya|kadak|bhari|superb|awesome|gazab|shandaar|lajawab)\b/i.test(low) && /\b(hai|ahe|website|app|platform|kaam|work|bro|bhai)\b/i.test(low)) || /\b(great\s+job|nice\s+website)\b/i.test(low)) {
    if (lang === 'minglish') {
      return `Dil se dhanyavad bhava! ❤️ Koolkarni Trips la aamhi ekdum fast, reliable ani modern banavla ahe — MySQL InnoDB engine, 3NF normalization, row-level locks ani 5.58 lakh places sobat.\nKahi booking karaychi asel tar sang na!`;
    }
    return `Dil se shukriya bhai! ❤️ Humne Koolkarni Trips ko ekdum modern, responsive aur reliable banaya hai — MySQL InnoDB engine, 3NF normalization, row-level locking aur 5.58 lakh verified places ke saath!\nBatao bhai, koi ticket ya stay book karna hai?`;
  }

  // F. DBMS & Technical Architecture
  if (/\b(dbms|database|schema|normalization|3nf|normal form|acid|transaction|concurrency|stored procedure|trigger|views|index|indexing|b\+?\s*tree|डेटाबेस|प्रकल्प|नॉर्मलायझेशन)\b/i.test(low)) {
    if (lang === 'minglish') {
      return `✦ **Koolkarni Trips DBMS Architecture (Technical Highlights):**\n\n` +
        `• **Relational Engine:** MySQL 8.0 with InnoDB storage engine - 100% ACID compliance guaranteed.\n` +
        `• **3NF Normalization:** UNF pasun 3NF paryant saglya tables madhun partial ani transitive dependencies eliminate kelya ahet (Zero redundancy across ` +
        `real_places, locations, transport_services, transport_trips, hotels, room_types, bookings, payments, audit_trail).\n` +
        `• **Concurrency & Row Locking:** \`sp_book_transport_seat\` stored procedure madhe row-level \`SELECT ... FOR UPDATE\` lock use hoto. Tyani multiple users simultaneous try karat asle tari double-booking hot nahi.\n` +
        `• **Stored Procedures & Triggers:** \`sp_book_transport_seat\` (atomic ticket reservation & GST calculation), \`sp_cancel_booking_with_refund\` (automated tiered refund & seat release), ani \`trg_payment_audit\` (automatic audit trail logging).\n` +
        `• **Analytical Views:** \`vw_popular_routes\`, \`vw_hotel_analytics\`, ani \`vw_daily_financial_summary\`.\n` +
        `• **High Performance Indexing:** 5,58,013 Indian places ani 33 lakh routes var sub-3ms lookup sathi composite B+ Tree indexes optimize kele ahet.`;
    }
    if (lang === 'hinglish') {
      return `✦ **Koolkarni Trips DBMS Architecture (Technical Highlights):**\n\n` +
        `• **Relational Engine:** MySQL 8.0 with InnoDB storage engine - 100% ACID transactions guarantee.\n` +
        `• **3NF Normalization:** UNF se lekar 3NF tak saare relational tables normalized hain, data redundancy zero hai.\n` +
        `• **Concurrency Control:** \`sp_book_transport_seat\` stored procedure me row-level \`SELECT ... FOR UPDATE\` lock use hota hai, jisse concurrent users hone par bhi race condition ya double-booking 100% prevent hoti hai.\n` +
        `• **Stored Procedures & Triggers:** \`sp_book_transport_seat\` (atomic seat booking + GST calculation), \`sp_cancel_booking_with_refund\` (tiered refund + seat release), aur \`trg_payment_audit\` (real-time audit logging).\n` +
        `• **Analytical Views:** \`vw_popular_routes\`, \`vw_hotel_analytics\`, aur \`vw_daily_financial_summary\`.\n` +
        `• **Query Optimization:** 5.58 lakh places aur 33 lakh route candidates par composite B+ Tree indexes ke saath sub-3ms response time.`;
    }
    if (lang === 'mr') {
      return `✦ **कुलकर्णी ट्रिप्स डेटाबेस व तांत्रिक वास्तुकला (DBMS Architecture):**\n\n` +
        `• **रिलेशनल इंजिन:** MySQL 8.0 (InnoDB) - १००% ACID व्यवहारांची हमी.\n` +
        `• **नॉर्मलायझेशन (UNF → 1NF → 2NF → 3NF):** सर्व टेबल्समध्ये ट्रान्झिटिव्ह आणि पार्शियल डिपेंडन्सीज पूर्णपणे दूर करण्यात आल्या आहेत.\n` +
        `• **कॉनकरन्सी व लॉकिंग:** \`sp_book_transport_seat\` ही स्टोअर प्रोसिजर रो-लेव्हल \`SELECT ... FOR UPDATE\` लॉक वापरते, ज्यामुळे एकाच जागेवर दुहेरी बुकिंग (Double Booking) होण्याची शक्यता शून्य होते.\n` +
        `• **स्टोअर्ड प्रोसिजर्स व ट्रिगर्स:** \`sp_book_transport_seat\` (अ‍ॅटॉमिक तिकीट आरक्षण व GST गणना), \`sp_cancel_booking_with_refund\` (टप्प्याटप्प्याने परतावा), आणि \`trg_payment_audit\` (स्वयंचलित ऑडिट नोंद).\n` +
        `• **विश्लेषणात्मक व्ह्यूज:** \`vw_popular_routes\`, \`vw_hotel_analytics\`, आणि \`vw_daily_financial_summary\`.\n` +
        `• **इंडेक्स ऑप्टिमायझेशन:** ५,५८,०१३ भारतीय ठिकाणांवर आणि ३३ लाख मार्गांवर सब-3ms वेगाने शोध घेणारे कम्पोझिट इंडेक्स.`;
    }
    if (lang === 'hi') {
      return `✦ **कुलकर्णी ट्रिप्स डेटाबेस वास्तुकला (DBMS Architecture):**\n\n` +
        `• **रिलेशनल इंजन:** MySQL 8.0 (InnoDB) - पूर्ण ACID गारंटी के साथ सुरक्षित ट्रांजेक्शन।\n` +
        `• **नॉर्मलाइजेशन (UNF → 1NF → 2NF → 3NF):** सभी रिलेशनल टेबल्स को 3NF में नॉर्मलाइज किया गया है।\n` +
        `• **कनक्रेन्सी कंट्रोल:** \`sp_book_transport_seat\` स्टोर्ड प्रोसीजर रो-लेवल \`SELECT ... FOR UPDATE\` लॉक का उपयोग करके रेस कंडीशंस और डबल-बुकिंग को पूरी तरह रोकता है।\n` +
        `• **स्टोर्ड प्रोसीजर्स और ट्रिगर्स:** \`sp_book_transport_seat\` (सीट आरक्षण एवं GST गणना), \`sp_cancel_booking_with_refund\` (स्वचालित रिफंड एवं सीट रिलीज), और \`trg_payment_audit\` (ऑडिट ट्रेल लॉगिंग)।\n` +
        `• **एनालिटिकल व्यूज:** \`vw_popular_routes\`, \`vw_hotel_analytics\`, और \`vw_daily_financial_summary\`.\n` +
        `• **इंडेक्स ऑप्टिमाइजेशन:** 5.58 लाख स्थानों में 3ms से कम समय में क्वेरी निष्पादित करने वाले कंपोजिट इंडेक्स।`;
    }
    if (lang === 'es') {
      return `✦ **Arquitectura de Base de Datos de Koolkarni Trips (DBMS):**\n\n` +
        `• **Motor Relacional:** MySQL 8.0 con motor InnoDB que garantiza transacciones ACID completas.\n` +
        `• **Normalización (UNF → 1NF → 2NF → 3NF):** Eliminación de dependencias transitivas y parciales.\n` +
        `• **Control de Concurrencia:** Bloqueo a nivel de fila \`SELECT ... FOR UPDATE\` en el procedimiento almacenado \`sp_book_transport_seat\` para prevenir reservas dobles simultáneas.\n` +
        `• **Procedimientos y Disparadores:** \`sp_book_transport_seat\`, \`sp_cancel_booking_with_refund\` y \`trg_payment_audit\` para auditoría en tiempo real.`;
    }
    return `✦ **Koolkarni Trips Database Architecture & DBMS Highlights:**\n\n` +
      `• **Relational Engine:** MySQL 8.0 with InnoDB storage engine enforcing full ACID guarantees.\n` +
      `• **Normalization (UNF → 1NF → 2NF → 3NF):** Elimination of transitive and partial dependencies across all entities: \`real_places\`, \`locations\`, \`transport_services\`, \`transport_trips\`, \`seat_reservations\`, \`hotels\`, \`room_types\`, \`bookings\`, \`payments\`, and \`audit_trail\`.\n` +
      `• **Concurrency & Locking:** Stored procedure \`sp_book_transport_seat\` uses row-level \`SELECT ... FOR UPDATE\` locking on \`seat_reservations\` to prevent race conditions and double-bookings under high concurrent load.\n` +
      `• **Stored Procedures & Triggers:** \`sp_book_transport_seat\` (atomic seat reservation & GST computation), \`sp_cancel_booking_with_refund\` (tiered refund policy & inventory release), and \`trg_payment_audit\` (automatic audit trail logging).\n` +
      `• **Analytical Views:** \`vw_popular_routes\`, \`vw_hotel_analytics\`, and \`vw_daily_financial_summary\`.\n` +
      `• **Query Optimization:** Composite indexes (\`ix_trips_sched\`, \`ix_rt_search\`, \`ix_service_route\`) optimized with MySQL \`EXPLAIN\` execution plans executing sub-3ms corridor lookups across 3.3 million route candidates.`;
  }

  // G. Booking Procedure
  if (/(how (can|do) i book|how to book|booking process|seat selection|select a seat|download ticket|ticket voucher|reservation process|कसे बुक|कशी करावी|बुकिंग कशी|तिकीट कसे|हॉटेल कसे|हॉटेल बुक|कैसे बुक|बुकिंग कैसे|टिकट कैसे|होटल कैसे|होटल बुक|como reservar|cómo reservar|reservar un boleto|comment réserver|wie buche ich|kasa book|kashi book|book kasa|book kashi|kaise book|book kaise)/i.test(low)) {
    if (lang === 'minglish') {
      return `✦ **Koolkarni Trips var ticket kasa book karaycha:**\n\n` +
        `1. **Search kara:** Homepage var Bus, Train, Flight kiwa Hotel select kara, source-destination ani travel date taka.\n` +
        `2. **Options check kara:** Departure times, fares ani operator details compare kara.\n` +
        `3. **Seat select kara:** Interactive cabin layout madhun tuzi aavadti window/aisle seat select kara.\n` +
        `4. **Checkout:** Passenger details fill kara (Internal development reservation ahe, ₹0 fee lagte).\n` +
        `5. **Ticket voucher:** Booking confirm zalyavar confirmation disel, ani **My Bookings** madhun printable PDF voucher download karta yeil.`;
    }
    if (lang === 'hinglish') {
      return `✦ **Koolkarni Trips par ticket kaise book kare:**\n\n` +
        `1. **Search karein:** Homepage par Bus, Train, Flight ya Hotel chunein, source/destination aur travel date daalein.\n` +
        `2. **Option select karein:** Live departure times, fares aur operators compare karke choose karein.\n` +
        `3. **Seat choose karein:** Interactive cabin layout se apni pasandida window ya aisle seat select karein.\n` +
        `4. **Checkout:** Passenger details enter karein (Internal development reservation system hai, 0 charge lagte hain).\n` +
        `5. **Ticket voucher:** Confirmation ke baad **My Bookings** section me jaakar printable ticket voucher download karein.`;
    }
    if (lang === 'mr') {
      return `✦ **कुलकर्णी ट्रिप्सवर बुकिंग कशी करावी:**\n\n` +
        `1. **शोध घ्या:** होमपेजवर बस, ट्रेन, विमान किंवा हॉटेल्स निवडा आणि प्रवासाचे ठिकाण व तारीख भरा.\n` +
        `2. **पर्याय निवडा:** वेळापत्रक, दर आणि ऑपरेटरची माहिती तपासा.\n` +
        `3. **जागा (सीट) निवडा:** बस, ट्रेन किंवा विमानासाठी आमचा परस्परसंवादी केबिन मॅप वापरून आवडती सीट निवडा.\n` +
        `4. **माहिती भरा:** प्रवाशांची नावे भरा आणि अंतर्गत आरक्षण पूर्ण करा (कोणतेही प्रत्यक्ष शुल्क आकारले जात नाही).\n` +
        `5. **तिकीट पावती:** बुकिंग पूर्ण झाल्यावर पुष्टीकरण पावती पहा आणि **My Bookings** मधून प्रिंट करण्यायोग्य व्हाउचर मिळवा.`;
    }
    if (lang === 'hi') {
      return `✦ **कुलकर्णी ट्रिप्स पर टिकट बुक करने का तरीका:**\n\n` +
        `1. **सर्च करें:** होमपेज पर बस, ट्रेन, फ्लाइट या होटल चुनें, अपने प्रस्थान व गंतव्य स्थान और तारीख दर्ज करें।\n` +
        `2. **चयन करें:** उपलब्ध समय, किराए और ऑपरेटर का विवरण देखकर अपना पसंदीदा विकल्प चुनें।\n` +
        `3. **सीट चुनें:** बस, ट्रेन और फ्लाइट के लिए इंटरैक्टिव केबिन सीट मैप से अपनी पसंदीदा सीट का चयन करें।\n` +
        `4. **चेकआउट करें:** यात्री का विवरण दर्ज करें। यह एक आंतरिक विकास आरक्षण प्रणाली है जिसमें शून्य शुल्क लगता है।\n` +
        `5. **टिकट वाउचर:** बुकिंग कन्फर्म होने पर आप **My Bookings** में जाकर टिकट वाउचर देख और डाउनलोड कर सकते हैं।`;
    }
    if (lang === 'es') {
      return `✦ **Cómo reservar en Koolkarni Trips:**\n\n` +
        `1. **Buscar:** Selecciona Autobús, Tren, Vuelo u Hotel en la página principal con tus fechas y origen/destino.\n` +
        `2. **Elegir:** Selecciona tu salida o habitación preferida.\n` +
        `3. **Selección de Asiento:** Usa nuestro mapa interactivo de cabina para elegir tu asiento.\n` +
        `4. **Revisar:** Ingresa los datos del pasajero y confirma tu reserva interna sin cargos.\n` +
        `5. **Voucher:** Descarga tu comprobante de reserva en la sección **Mis Reservas**.`;
    }
    if (lang === 'fr') {
      return `✦ **Comment réserver sur Koolkarni Trips :**\n\n` +
        `1. **Rechercher :** Choisissez Bus, Train, Vol ou Hôtel sur la page d'accueil.\n` +
        `2. **Sélectionner :** Consultez les horaires, les tarifs et choisissez votre trajet.\n` +
        `3. **Choix du siège :** Utilisez notre plan interactif de cabine pour choisir votre place.\n` +
        `4. **Confirmer :** Remplissez vos informations passager et validez votre réservation interne sans frais.\n` +
        `5. **Billet :** Téléchargez votre bon de réservation dans **Mes Réservations**.`;
    }
    return `✦ **How to Book on Koolkarni Trips:**\n\n` +
      `1. **Search Journeys or Stays:** Select Bus, Train, Flight, or Hotels on the homepage, enter origin/destination and dates.\n` +
      `2. **Choose Departure:** Review schedules, operator details, and fares on the results page.\n` +
      `3. **Interactive Seat Selection:** For buses, trains, and flights, open the visual cabin seat selector to choose your seat (window, aisle, berth).\n` +
      `4. **Checkout & Review:** Provide passenger/guest details. All bookings use our internal development reservation system with 0 charges.\n` +
      `5. **Ticket Confirmation:** Once confirmed, you can view your reservation summary, download a printable PDF voucher, and review your status under **My Bookings**.`;
  }

  // H. Cancellation & Refund Policy
  if (/(cancel|cancellation|refund|refund policy|return policy|रद्द|रद्दीकरण|परतावा|रिफंड|कैंसल|कैंसिलेशन|कैंसलेशन|पॉलिसी|पैसे वापस|cancelación|reembolso|annulation|stornierung|kiti milel|kitna milega)/i.test(low)) {
    if (lang === 'minglish') {
      return `✦ **Cancellation & Refund Policy (रिफंड नियम):**\n\n` +
        `Koolkarni Trips madhe \`sp_cancel_booking_with_refund\` stored procedure dwara automated tiered refund calculate hoto:\n\n` +
        `• **Departure chya 48 hours aadhi cancel kela tar:** 90% refund milto.\n` +
        `• **24 te 48 hours chya aat cancel kela tar:** 50% refund milto.\n` +
        `• **24 hours peksha kami time madhe:** 0% refund (non-refundable).\n\n` +
        `Cancel kelyanantar seat lagech inventory madhe release hote ani transaction \`audit_trail\` table madhe record hote.`;
    }
    if (lang === 'hinglish') {
      return `✦ **Cancellation & Refund Policy (रिफंड नियम):**\n\n` +
        `Koolkarni Trips me \`sp_cancel_booking_with_refund\` stored procedure se automated tiered refund milta hai:\n\n` +
        `• **Departure se 48 hours se pehle cancel karne par:** 90% refund milta hai.\n` +
        `• **24 se 48 hours ke beech me cancel karne par:** 50% refund milta hai.\n` +
        `• **24 hours se kam bache hone par:** 0% refund (no refund).\n\n` +
        `Cancel hote hi seat instantly catalog me release ho jaati hai aur \`audit_trail\` me audit log create hota hai.`;
    }
    if (lang === 'mr') {
      return `✦ **रद्दीकरण आणि परतावा धोरण (Cancellation & Refund Policy):**\n\n` +
        `कुलकर्णी ट्रिप्सवर \`sp_cancel_booking_with_refund\` या स्टोअर्ड प्रोसिजरद्वारे परतावा स्वयंचलित दिला जातो:\n\n` +
        `• **प्रवासाच्या ४८ तासांपेक्षा जास्त आधी:** एकूण रकमेच्या **९०% परतावा** मिळतो.\n` +
        `• **प्रवासाच्या २४ ते ४८ तास आधी:** **५०% परतावा** मिळतो.\n` +
        `• **प्रवासाच्या २४ तासांपेक्षा कमी वेळेत:** **०% परतावा** (रिफंड मिळत नाही).\n\n` +
        `रद्दीकरण केल्यावर आरक्षित सीट पुन्हा कॅटलॉगमध्ये उपलब्ध केली जाते आणि सर्व नोंदी \`audit_trail\` मध्ये सुरक्षित ठेवल्या जातात.`;
    }
    if (lang === 'hi') {
      return `✦ **कैंसिलेशन और रिफंड पॉलिसी (Cancellation & Refund Policy):**\n\n` +
        `कुलकर्णी ट्रिप्स पर \`sp_cancel_booking_with_refund\` स्टोर्ड प्रोसीजर द्वारा स्वचालित रूप से रिफंड निर्धारित किया जाता है:\n\n` +
        `• **प्रस्थान से 48 घंटे से अधिक पहले:** कुल किराए का **90% रिफंड** मिलता है।\n` +
        `• **प्रस्थान से 24 से 48 घंटे पहले:** **50% रिफंड** मिलता है।\n` +
        `• **प्रस्थान से 24 घंटे से कम समय में:** **0% रिफंड** (कोई रिफंड नहीं)।\n\n` +
        `कैंसिलेशन होने पर सीट या रूम तुरंत रिलीज होकर फिर से उपलब्ध हो जाते हैं और ऑडिट ट्रेल में लॉग दर्ज हो जाता है।`;
    }
    if (lang === 'es') {
      return `✦ **Política de Cancelación y Reembolso:**\n\n` +
        `• **Más de 48 horas antes de la salida:** 90% de reembolso.\n` +
        `• **De 24 a 48 horas antes:** 50% de reembolso.\n` +
        `• **Menos de 24 horas antes:** 0% de reembolso (no reembolsable).\n\n` +
        `El procedimiento almacenado libera el inventario y audita la transacción automáticamente.`;
    }
    return `✦ **Cancellation & Refund Policy:**\n\n` +
      `Koolkarni Trips enforces automated, tiered cancellation rules via the \`sp_cancel_booking_with_refund\` stored procedure:\n\n` +
      `• **> 48 hours before departure:** 90% refund of the total booking fare.\n` +
      `• **24 to 48 hours before departure:** 50% refund.\n` +
      `• **< 24 hours before departure:** Non-refundable (0% refund).\n\n` +
      `Upon cancellation, seat reservations and room inventory are released back to the catalog, and the transaction is logged in the \`audit_trail\` table.`;
  }



  // I. Admin & Operator Portals (No confidential password leakage)
  if (/\b(admin|administrator|operator|portal|dashboard|kpi|audit log|एडमिन|अ‍ॅडमिन)\b/i.test(low)) {
    if (lang === 'minglish') {
      return `✦ **Admin & Operator Portals:**\n\n` +
        `• **Admin Dashboard:** \`admin.html\` var jaun real-time database metrics, SVG booking charts ani audit trail check karta yeil.\n` +
        `• **Operator Portal:** \`operator.html\` var operators services manage karu shaktat.\n` +
        `• **Security Note:** Confidential system credentials authorized administrators sathi restricted ahet.`;
    }
    if (lang === 'hinglish') {
      return `✦ **Admin & Operator Portals:**\n\n` +
        `• **Admin Dashboard:** \`admin.html\` par jakar aap live database metrics, SVG charts aur audit trail dekh sakte hain.\n` +
        `• **Operator Portal:** \`operator.html\` par travel operators apni services aur lodging manage kar sakte hain.\n` +
        `• **Security Note:** Application security compliance ke anusar administrative privileges authorized login ke dwara restricted hain.`;
    }
    return `✦ **Administration & Operator Portals:**\n\n` +
      `• **Admin Dashboard:** Access at \`admin.html\` for authorized staff to monitor real-time catalog metrics, booking statistics, and database audit logs.\n` +
      `• **Operator Portal:** Accessible at \`operator.html\` for verified travel providers to register services.\n` +
      `• **Security Note:** Administrative credentials and system secrets are confidential and restricted to authorized personnel.`;
  }

  // J. General Greetings & Chit-chat ("hi", "hello", "namaste", "bol na", "bolo na")
  if (/^(?:hi|hello|hey|hii+|good morning|good afternoon|good evening|namaste|hola|bonjour|hallo|नमस्कार|नमस्ते|प्रणाम|kem cho|kasa ahes|kaise ho|bol na|bolna|bolo na|bolona|bol re|bol mitra|bol bhava|bata na|batana|batao na|sun na|sunna|kay challay|kai challay|kasa kay|kya haal|kya chal raha)(?:\s|$|[!?.,])/i.test(low)) {
    if (lang === 'minglish') {
      return `Bol na bhava! **Koolkarni Trips Travel Assistant** madhe swagat ahe. 😊\n\n` +
        `Me tula kay madat karu shakto:\n` +
        `• 5.58 lakh Indian places sathi **buses, trains, flights che schedules ani fares** shodhayla\n` +
        `• **Hotels, luxury villas ani resorts** chi live inventory dakhvayla\n` +
        `• **Ticket booking, seat selection ani cancellation refund rules** explain karayla\n` +
        `• **DBMS project architecture, 3NF normalization ani ACID stored procedures** baddal sangayla\n\n` +
        `Kuthe jaycha plan ahe, sang na?`;
    }
    if (lang === 'hinglish') {
      return `Haan bolo na bhai! **Koolkarni Trips Travel Assistant** me aapka swagat hai. 😊\n\n` +
        `Main aapki kya madad kar sakta hoon:\n` +
        `• 5.58 lakh Indian places ke liye **buses, trains, flights ke schedules aur fares** search karna\n` +
        `• **Hotels, luxury villas aur resorts** ki live room inventory dikhana\n` +
        `• **Ticket booking, seat selection aur refund rules** explain karna\n` +
        `• **DBMS project architecture, 3NF normalization aur ACID stored procedures** ke baare me batana\n\n` +
        `Kahan jaane ka plan hai, batao na?`;
    }
    if (lang === 'mr') {
      return `नमस्कार! **कुलकर्णी ट्रिप्स ट्रॅव्हल असिस्टंट** मध्ये आपले स्वागत आहे. 😊\n\n` +
        `मी आपल्याला खालील गोष्टींमध्ये मदत करू शकतो:\n` +
        `• ५,५८,०००+ भारतीय शहरांसाठी **बसेस, ट्रेन्स आणि विमानांचे वेळापत्रक व तिकीट दर** शोधणे\n` +
        `• **हॉटेल्स, लक्झरी व्हिला आणि हेरिटेज रिसॉर्ट्स** शोधणे\n` +
        `• **तिकीट बुकिंग, सीट निवड आणि रद्दीकरण नियम** समजून घेणे\n` +
        `• **DBMS प्रोजेक्ट आर्किटेक्चर, 3NF नॉर्मलायझेशन आणि ACID ट्रान्झॅक्शन्स** बद्दल जाणून घेणे\n\n` +
        `आपण आज कोणता प्रवास किंवा माहिती शोधू इच्छिता?`;
    }
    if (lang === 'hi') {
      return `नमस्ते! **कुलकर्णी ट्रिप्स ट्रैवल असिस्टेंट** में आपका स्वागत है। 😊\n\n` +
        `मैं आपकी निम्नलिखित में सहायता कर सकता हूँ:\n` +
        `• 5.58 लाख+ भारतीय शहरों में **बस, ट्रेन और फ्लाइट की समय-सारणी व किराया** खोजना\n` +
        `• **होटल, लग्जरी विला और रिसॉर्ट्स** का लाइव रूम इन्वेंटरी खोजना\n` +
        `• **बुकिंग प्रक्रिया, सीट चयन और कैंसिलेशन पॉलिसी** समझना\n` +
        `• **DBMS प्रोजेक्ट वास्तुकla, 3NF नॉर्मलाइजेशन और ACID ट्रांसैक्शन** के बारे में जानना\n\n` +
        `आप आज कहाँ की यात्रा या किस विषय पर जानकारी चाहते हैं?`;
    }
    if (lang === 'es') {
      return `¡Hola! Bienvenido al **Asistente de Viajes de Koolkarni Trips**.\n\nPuedo ayudarte a buscar autobuses, trenes, vuelos y hoteles en más de 558,000 localidades de la India, o explicarte nuestra arquitectura DBMS. ¿En qué puedo ayudarte hoy?`;
    }
    if (lang === 'fr') {
      return `Bonjour ! Bienvenue sur **l'Assistant de Voyage Koolkarni Trips**.\n\nJe peux vous aider à trouver des bus, des trains, des vols et des hôtels en Inde, ou vous expliquer notre architecture de base de données. Que souhaitez-vous savoir ?`;
    }
    return `Hey there! Welcome to **Koolkarni Trips Travel Assistant**. 😊\n\n` +
      `I can help you with:\n` +
      `• Searching scheduled **buses, trains, and flights** across 558,000+ Indian places\n` +
      `• Finding **hotels, luxury villas, and heritage stays** with real local inventory\n` +
      `• Explaining **booking steps, seat selection, and cancellation policies**\n` +
      `• Exploring **DBMS project architecture, 3NF normalization, and ACID procedures**\n` +
      `• Checking your personal account reservations\n\n` +
      `What destination, route, or topic would you like to explore today?`;
  }

  return null;
}
function localReply(facts, prompt) {
  const lang = detectLanguage(prompt);
  const rows = facts.results || [], money = (value,currency='INR') => currency==='INR'?`₹${Number(value || 0).toLocaleString('en-IN')}`:`${currency||'Currency not specified'} ${Number(value || 0).toLocaleString('en-US',{maximumFractionDigits:2})}`;
  const dateTime = value => value ? new Date(value).toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' }) : 'time not listed';

  // Check multilingual knowledge engine
  const knowledge = getKnowledgeResponse(prompt, lang);
  if (knowledge && facts.kind === 'general') return knowledge;

  switch (facts.kind) {
    case 'greeting':
      return getKnowledgeResponse('hi', lang) || 'Hi! I can check connected transport and accommodation sources, look up genuine mapped places, review your bookings, and explain stored cancellation rules. What would you like to find?';
    case 'thanks':
      if (lang === 'minglish') return 'Kahi harkat nahi bhava / mitra! Navin travel route, bus, train kiwa hotel shodhaycha asel tar sang na.';
      if (lang === 'hinglish') return 'Most welcome! Jab bhi koi naya travel plan, bus, train ya hotel search karna ho, batana.';
      if (lang === 'mr') return 'तुमचे स्वागत आहे! आपल्याला नवीन प्रवास, मार्ग किंवा हॉटेल शोधायचे असल्यास सांगा.';
      if (lang === 'hi') return 'आपका बहुत स्वागत है! जब भी आप यात्रा का स्थान, रूट या तारीख साझा करेंगे, मैं तुरंत जानकारी देखूँगा।';
      if (lang === 'es') return '¡De nada! Dime tu destino o fecha cuando quieras y buscaré las opciones disponibles.';
      if (lang === 'fr') return 'De rien ! Partagez votre destination ou vos dates pour explorer les options.';
      return 'You’re welcome! Share a destination, route, or date whenever you’re ready, or ask about our DBMS architecture, cancellation rules, or stays.';
    case 'clarification':
      return facts.message;
    case 'transport_search':
    case 'transport_comparison':
      if (!rows.length) {
        if (lang === 'minglish') return `Mala ${facts.route ? `${facts.route} sathi ` : ''}${facts.travelDate ? `${facts.travelDate} ya tarakhela ` : ''}kontaahi option sapadla nahi. Dusri date kiwa route bagh na.`;
        if (lang === 'hinglish') return `Mujhe ${facts.route ? `${facts.route} ke liye ` : ''}${facts.travelDate ? `${facts.travelDate} ko ` : ''}koi departure nahi mila. Kripya doosri date ya route try karein.`;
        if (lang === 'mr') return `मला ${facts.route ? `${facts.route} साठी ` : ''}${facts.travelDate ? `${facts.travelDate} या तारखेला ` : ''}कोणताही पर्याय आढळला नाही. कृपया दुसरी तारीख किंवा मार्ग निवडा.`;
        if (lang === 'hi') return `मुझे ${facts.route ? `${facts.route} के लिए ` : ''}${facts.travelDate ? `${facts.travelDate} को ` : ''}कोई प्रस्थान विकल्प नहीं मिला। कृपया अन्य तारीख या मार्ग आज़माएं।`;
        return `I couldn’t find a scheduled ${facts.mode || 'travel'} option${facts.route ? ` from ${facts.route}` : ''}${facts.travelDate ? ` for ${facts.travelDate}` : ''}. Try another date or route, and I’ll check again.`;
      }
      {
        const header = lang === 'minglish' ?
          `Mala ${facts.route ? `${facts.route} sathi ` : ''}${facts.travelDate ? `${facts.travelDate} roji ` : ''}${rows.length} travel options sapadle ahet:\n` :
          lang === 'hinglish' ?
          `Mujhe ${facts.route ? `${facts.route} ke liye ` : ''}${facts.travelDate ? `${facts.travelDate} ko ` : ''}${rows.length} travel options mile hain:\n` :
          lang === 'mr' ?
          `मला ${facts.route ? `${facts.route} साठी ` : ''}${facts.travelDate ? `${facts.travelDate} रोजी ` : ''}${rows.length} प्रवासाचे पर्याय आढळले आहेत:\n` :
          lang === 'hi' ?
          `मुझे ${facts.route ? `${facts.route} के लिए ` : ''}${facts.travelDate ? `${facts.travelDate} को ` : ''}${rows.length} यात्रा विकल्प मिले हैं:\n` :
          `I found ${rows.length} ${rows.some(x=>x.dataSource==='internal')?'Koolkarni Trips local catalogue departure(s)':'approved operator departure(s)'}${facts.route ? ` for ${facts.route}` : ''}${facts.travelDate ? ` on ${facts.travelDate}` : ''}${facts.kind === 'transport_comparison' ? ' to compare' : ''}:\n`;

        const footer = lang === 'minglish' ?
          '\n\nBooking karnyasathi Journeys page var jaun aavadti seat select kara.' :
          lang === 'hinglish' ?
          '\n\nBooking karne ke liye Journeys page par apni seat chunein.' :
          lang === 'mr' ?
          '\n\nबुकिंग करण्यासाठी Journeys वर जाऊन आपली सीट निवडा.' :
          lang === 'hi' ?
          '\n\nबुकिंग के लिए Journeys पेज पर अपनी सीट चुनें।' :
          '\n\nOpen Journeys to review departure details and seat inventory before submitting a request.';

        const cheapest = [...rows].sort((a, b) => Number(a.fare) - Number(b.fare))[0];
        const earliest = [...rows].sort((a, b) => new Date(a.departure_at) - new Date(b.departure_at))[0];
        const insight = cheapest && earliest
          ? (lang === 'mr'
              ? `💡 **स्मार्ट विश्लेषण:** सर्वात स्वस्त पर्याय **${money(cheapest.fare)}** (${cheapest.service_name}) असून पहिले प्रस्थान **${dateTime(earliest.departure_at)}** वाजता आहे.\n\n`
              : lang === 'hi'
              ? `💡 **स्मार्ट विश्लेषण:** सबसे किफ़ायती विकल्प **${money(cheapest.fare)}** (${cheapest.service_name}) है और पहली रवानगी **${dateTime(earliest.departure_at)}** पर है।\n\n`
              : lang === 'hinglish'
              ? `💡 **Smart Analysis:** Sabse sasta option **${money(cheapest.fare)}** (${cheapest.service_name}) hai aur sabse pehla departure **${dateTime(earliest.departure_at)}** par hai.\n\n`
              : lang === 'minglish'
              ? `💡 **Smart Analysis:** Saglyat swast option **${money(cheapest.fare)}** (${cheapest.service_name}) ahe ani pahila departure **${dateTime(earliest.departure_at)}** la ahe.\n\n`
              : `💡 **Smart Analysis:** Cheapest option is **${money(cheapest.fare)}** (${cheapest.service_name}), while earliest departure is **${dateTime(earliest.departure_at)}**.\n\n`)
          : '';

        return header + insight + rows.slice(0,6).map(x => `• ${x.mode.toUpperCase()} · ${x.provider} ${x.service_name} — ${x.source} to ${x.destination}, ${dateTime(x.departure_at)}, ${money(x.fare)} (${x.fare_class})${x.dataSource==='internal'?' · internal catalogue':''}`).join('\n') + footer;
      }
    case 'hotels_dates_required':
      if (!rows.length) return `I don’t have a verified property or room offer to show for ${facts.destination}. I can search again when an authorized accommodation provider is connected, or you can check approved in-app inventory from the Stays page.`;
      {
        const hasPriced = rows.some(x => x.nightlyRate != null);
        const intro = hasPriced
          ? `Here are ${rows.length} verified stay option${rows.length===1?'':'s'} in ${facts.destination}${facts.stayLength?` (for your ${facts.stayLength}-night stay)`:''}. Share your check-in and check-out dates to verify exact date-wise room availability:\n\n`
          : `I found ${rows.length} mapped accommodation directory listing${rows.length===1?'':'s'} near ${facts.destination}. These records do not verify whether a property is still operating, or its room availability or prices. ${facts.stayLength?`I’ve noted a ${facts.stayLength}-night stay.`:''} Tell me your check-in date and I’ll check connected dated offers.\n\n`;
        return intro + rows.slice(0,5).map(x => `• ${x.name}${x.room_type?` · ${x.room_type}`:''}${x.nightlyRate!=null?` · ${money(x.nightlyRate,x.currency||'INR')}/night`:''}${x.rating?` · ★ ${x.rating}`:''}${x.address?` · ${x.address}`:''} · ${x.provider||x.dataSource||'Catalogue'}`).join('\n') + (facts.filters?.length?`\n\nI’ve kept your filters: ${facts.filters.join(', ')}.`:'');
      }
    case 'hotel_availability':
      if (!rows.length) return `I couldn’t find a matching, verified room offer in connected sources for ${facts.destination || 'that destination'} on ${facts.stay.checkIn} to ${facts.stay.checkOut}. This does not mean the destination has no rooms. ${facts.providerWarning||'Try another date or remove a filter.'}`;
      return `For ${facts.destination || rows[0].destination}, ${facts.stay.checkIn} to ${facts.stay.checkOut}, I found ${rows.length} date-checked offer${rows.length===1?'':'s'} for ${facts.stay.guests} guest${facts.stay.guests === 1 ? '' : 's'}:\n` + rows.slice(0,6).map(x => `• ${x.name} · ${x.provider||x.dataSource||'Source not listed'}${x.room_type?` · ${x.room_type}`:''}${x.totalPrice!=null?` · total ${money(x.totalPrice,x.currency)}`:x.nightlyRate!=null?` · ${money(x.nightlyRate,x.currency||'INR')}/night`:''}${x.rooms_available!=null?` · ${x.rooms_available} room(s) listed`:''}${x.rating?` · rating ${x.rating}`:''}`).join('\n') + '\n\nProvider prices and availability can change. Review the source and recheck the final terms before booking.';
    case 'own_bookings':
      if (!rows.length) {
        if (lang === 'minglish') return 'Tuzya account var sadhya kontahi scheduled travel plan kiwa booking nahi ahe. Homepage var jaun bus, train, flight kiwa hotel book kar, te lagech tuzya plan madhe disel!';
        if (lang === 'hinglish') return 'Aapke account par abhi koi scheduled travel plan ya booking nahi mili bhai. Homepage par jakar bus, train, flight ya hotel book karein, wo turant aapke itinerary plan me add ho jayegi!';
        if (lang === 'mr') return 'आपल्या खात्यावर सध्या कोणतेही नियोजित वेळापत्रक (Scheduled Plan) आढळले नाही. होमपेजवरून नवीन प्रवास किंवा हॉटेल बुक केल्यास ते येथे दिसेल.';
        if (lang === 'hi') return 'आपके खाते पर अभी कोई शेड्यूल ट्रैवल प्लान या बुकिंग नहीं है। होमपेज से बस, ट्रेन, फ्लाइट या होटल बुक करने पर वह यहाँ दिखाई देगा।';
        return 'I did not find any scheduled trips or stays on your account yet. Once you make a reservation, your full travel plan and itinerary will be displayed right here!';
      }
      {
        const title = lang === 'minglish' ? `✦ **Tuza Scheduled Travel Plan & Itinerary (${rows.length} Bookings):**\n\n` :
                      lang === 'hinglish' ? `✦ **Aapka Total Scheduled Plan & Itinerary (${rows.length} Bookings):**\n\n` :
                      lang === 'mr' ? `✦ **आपले नियोजित प्रवास वेळापत्रक (Total Scheduled Plan):**\n\n` :
                      lang === 'hi' ? `✦ **आपका संपूर्ण शेड्यूल प्लान और यात्रा विवरण:**\n\n` :
                      `✦ **Your Total Scheduled Plan & Travel Itinerary (${rows.length} Items):**\n\n`;

        const items = rows.map(item => {
          if (item.type === 'hotel') {
            const inDate = item.check_in ? new Date(item.check_in).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Dates pending';
            const outDate = item.check_out ? new Date(item.check_out).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '';
            return `🏨 **STAY: ${item.hotel_name || item.hotel_city || 'Accommodation'}** (${item.status.toUpperCase()})\n` +
                   `• **Destination:** ${item.hotel_city || 'India'}\n` +
                   `• **Check-in / Check-out:** ${inDate} ${outDate ? `➔ ${outDate}` : ''}\n` +
                   `• **Room & Guests:** ${item.rooms || 1} Room(s), ${item.guests || 2} Guest(s) · ${item.room_type_name || 'Standard'}\n` +
                   `• **Booking Reference:** \`${item.reference}\` · Total: ${money(item.total)} (${item.payment_status})\n`;
          } else {
            const icon = item.mode === 'flight' ? '✈️' : item.mode === 'train' ? '🚆' : '🚌';
            return `${icon} **${(item.mode || 'TRAVEL').toUpperCase()}: ${item.from_city || 'Origin'} ➔ ${item.to_city || 'Destination'}** (${item.status.toUpperCase()})\n` +
                   `• **Service:** ${item.service_name || item.provider_name || 'Catalogue service'}\n` +
                   `• **Scheduled Departure:** ${dateTime(item.departure_at)}\n` +
                   `• **Seat:** ${item.seat_number ? `Seat ${item.seat_number}` : 'Reserved'} (${item.fare_class || 'Standard'})\n` +
                   `• **Booking Reference:** \`${item.reference}\` · Total: ${money(item.total)} (${item.payment_status})\n`;
          }
        }).join('\n');

        const footer = lang === 'minglish' ? '\n\nPrintable vouchers baghnyasathi **My Bookings** page check kara.' :
                       lang === 'hinglish' ? '\n\nPrintable ticket voucher download karne ke liye **My Bookings** section me ja sakte hain.' :
                       '\n\nYou can download printable vouchers or cancel reservations under **My Bookings**.';

        return title + items + footer;
      }
    case 'cancellation_policy':
      if (lang === 'minglish') {
        if (!rows.length) return getKnowledgeResponse('cancellation', lang);
        return `Ithe ${rows[0].type} sathi cancellation rules dile ahet:\n` + rows.map(x => `• ${x.name}: Departure chya ${x.hours_before_departure} hours aadhi cancel kela tar ${x.refund_percent}% refund`).join('\n') + '\n\nTuzya booking madhlya stored policy nusar refund milto.';
      }
      if (lang === 'hinglish') {
        if (!rows.length) return getKnowledgeResponse('cancellation', lang);
        return `Yahan ${rows[0].type} ke liye cancellation rules diye gaye hain:\n` + rows.map(x => `• ${x.name}: Departure se ${x.hours_before_departure} hours pehle cancel karne par ${x.refund_percent}% refund`).join('\n') + '\n\nAapki booking me stored policy ke mutabik refund milta hai.';
      }
      if (lang === 'mr') {
        if (!rows.length) return getKnowledgeResponse('cancellation', lang);
        return `येथे ${rows[0].type} साठीचे रद्दीकरण धोरण दिले आहे:\n` + rows.map(x => `• ${x.name}: प्रवासाच्या ${x.hours_before_departure} तास आधी रद्द केल्यास ${x.refund_percent}% परतावा`).join('\n') + '\n\nतुमच्या बुकिंगमधील धोरणानुसार अचूक परतावा निश्चित केला जातो.';
      }
      if (lang === 'hi') {
        if (!rows.length) return getKnowledgeResponse('cancellation', lang);
        return `यहाँ ${rows[0].type} के लिए कैंसिलेशन और रिफंड पॉलिसी दी गई है:\n` + rows.map(x => `• ${x.name}: प्रस्थान से ${x.hours_before_departure} घंटे पहले रद्द करने पर ${x.refund_percent}% रिफंड`).join('\n') + '\n\nआपकी बुकिंग में संग्रहित नीति के अनुसार रिफंड लागू होता है।';
      }
      if (!rows.length) return getKnowledgeResponse('cancellation', lang);
      return `Here’s the cancellation policy for ${rows[0].type}:\n` + rows.map(x => `• ${x.name}: ${x.refund_percent}% refund if cancelled at least ${x.hours_before_departure} hours before departure`).join('\n') + '\n\nYour booking’s stored policy determines the applicable refund.';
    case 'general':
      return knowledge || (
        lang === 'minglish' ? `Mala tuza prashna "${prompt.slice(0, 60)}" samajla! Pan me tula exact mahiti deu shaken jar tu route (e.g. "Pune te Mumbai bus"), hotel city (e.g. "Goa hotels"), kiwa tuzya bookings baddal vicharlas tar.` :
        lang === 'hinglish' ? `Maine aapka sawaal "${prompt.slice(0, 60)}" padha! Exact answer dene ke liye bataiye kya aap koi route ("Pune se Mumbai bus"), hotel ("Goa hotels"), ya booking/cancellation rule search karna chahte hain?` :
        lang === 'mr' ? `मी तुमचा प्रश्न "${prompt.slice(0, 60)}" वाचला आहे. अचूक उत्तरासाठी कृपया प्रवासाचा मार्ग ("पुणे ते मुंबई बस"), हॉटेलचे शहर ("गोवा हॉटेल्स") किंवा बुकिंग नियम विचारा.` :
        lang === 'hi' ? `मैंने आपका प्रश्न "${prompt.slice(0, 60)}" पढ़ा है। सटीक उत्तर के लिए कृपया मार्ग ("दिल्ली से जयपुर बस"), होटल शहर ("उदयपुर होटल") या बुकिंग नियम पूछें।` :
        `I read your question ("${prompt.slice(0, 70)}${prompt.length > 70 ? '...' : ''}"). To give you an exact answer from our live database, try asking about a route (e.g. "Buses from Pune to Mumbai"), stays (e.g. "Hotels in Goa"), catalog stats (e.g. "How many buses and hotels do you have?"), or booking/cancellation steps!`
      );
    default:
      return 'I can help plan a trip or stay. Tell me where you’re starting, where you’re going, and roughly when you’d like to travel.';
  }
}

// Optional Auth Extractor for chat
async function extractSessionUser(req, pool) {
  try {
    const raw = req.headers.cookie?.split(';').map(x => x.trim()).find(x => x.startsWith('kt_session='))?.slice(11);
    if (!raw) return null;
    const [payload, sigText] = raw.split('.');
    const secret = process.env.SESSION_SECRET || 'development-only-change-me';
    const expected = crypto.createHmac('sha256', secret).update(payload).digest();
    const supplied = Buffer.from(sigText || '', 'base64url');
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(expected, supplied)) return null;
    const d = JSON.parse(Buffer.from(payload, 'base64url'));
    if (d.exp < Date.now()) return null;
    const [[account]] = await pool.execute('SELECT r.name role FROM users u JOIN roles r ON r.id=u.role_id JOIN auth_sessions s ON s.user_id=u.id WHERE u.id=? AND s.token_hash=? AND s.expires_at>NOW()', [d.id, crypto.createHash('sha256').update(raw).digest('hex')]);
    if (!account) return null;
    return { ...d, role: account.role };
  } catch {
    return null;
  }
}

module.exports = function registerChat(app, { pool, auth, fetchOsmHotels }) {
  // Allow both guest users and signed-in users in any language
  app.post('/api/v1/chat', async (req, res) => {
    const prompt = String(req.body?.message || '').trim().slice(0, 1200);
    if (!prompt) return res.status(400).json({ error: 'Enter a travel question' });

    // Populate user if session cookie is present
    req.user = req.user || await extractSessionUser(req, pool);

    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8).filter(x => ['user','assistant'].includes(x.role) && typeof x.content === 'string').map(x => ({ role:x.role, content:x.content.slice(0,1000) })) : [];
    const priorUser = history.filter(x => x.role === 'user').slice(-3).map(x => x.content);
    const low = prompt.toLowerCase(), previousText = priorUser.join(' '), contextText = [...priorUser, prompt].join(' ');
    const compact = low.replace(/[.!?]+$/, '').trim();
    const lang = detectLanguage(prompt);

    let kind = /^(?:hi|hello|hey|hii+|good morning|good afternoon|good evening|namaste|hola|bonjour|hallo|नमस्कार|नमस्ते|प्रणाम|kem cho|kasa ahes|kaise ho|bol na|bolna|bolo na|bolona|bol re|bol mitra|bol bhava|bol bhai|bhai bol|bol yaar|aur bhai|sun bhai|bhai sun|haan bhai|bol dada|bata na|batana|batao na|sun na|sunna|kay challay|kai challay|kasa kay|kya haal|kya chal raha)(?:\s|$|[!?.,])/i.test(compact) ? 'greeting' : /^(?:thanks|thank you|thx|that helps|great thanks|धन्यवाद|आभार|shukriya|gracias|merci)(?: so much| a lot)?$/i.test(compact) ? 'thanks' : 'general';
    const accommodationFollowup = /hotel|villa|resort|homestay|accommodation|stay|room|हॉटेल|होटल|कमरा|रुम/.test(previousText) && /\b(only|more|second|third|cheapest|compare|pool|swimming|breakfast|wifi|wi-fi|under|budget|rating|family|kitchen|change|show|find|पाहिजे|दिखाओ|chahiye)\b/i.test(low);

    const knowledge = getKnowledgeResponse(prompt, lang);

    if (/my booking|my trip|upcoming booking|booking status|where is my reservation|माझी बुकिंग|मेरी बुकिंग|mis reservas|mes réservations|plan|itinerary|schedule|scheduled plan|mera plan|majha plan|itinerary dakhva|plan batao|mera schedule/.test(low)) kind = 'own_bookings';
    else if (/how many|count|total|database|catalog|catalogue|stats|statistics|kitne|kiti/.test(low) && /\b(place|places|city|cities|airport|airports|bus|buses|train|trains|flight|flights|hotel|hotels|villa|villas|route|routes|record|records)\b/.test(low)) kind = 'catalog_stats';
    else if (/\b(how to|how do i|steps to|guide to|kaise|kase|कैसे|कसे)\b/.test(low) && /\b(book|pay|payment|ticket|download|cancel|refund|login|sign in|signup|register|operator|review)\b/.test(low)) kind = 'how_to';
    else if (knowledge && !(/\b(from\b.+\bto\b|bus|train|flight|बस|ट्रेन|रेल|गाडी|विमान)\b/i.test(low) && /\b(pune|mumbai|delhi|goa|jaipur|bengaluru|surat|ahmedabad|पुणे|मुंबई|दिल्ली|गोवा|जयपूर)\b/i.test(low))) kind = 'general';
    else if (/cancel|refund|रद्द|रिफंड|परतावा|कैंसल|कैंसिलेशन|कैंसलेशन|पॉलिसी|धोरण|पैसे वापस|cancelación|reembolso|annulation|stornierung/.test(low)) kind = 'cancellation_policy';
    else if (/hotel|room|stay|accommodation|resort|lodge|villa|homestay|apartment|हॉटेल|होटल|कमरा|रहने की जगह|व्हिला|hôtel/.test(low) || accommodationFollowup) kind = 'hotel';
    else if (/bus|train|rail|flight|fly|journey|departure|route|fare|ticket|compare|\bvs\b|बस|ट्रेन|रेल|रेल्वे|गाडी|विमान|हवाई|तिकीट|तिकिट|यात्रा|autobús|tren|vuelo|jana\s+hai|jaana\s+hai|jaychay|jaycha\s+ahe|want\s+to\s+go|travel\s+to|going\s+to/.test(low) || /\bfrom\b.+\bto\b/.test(low) || /\bgoing to\b/.test(low) || /ते|से|पासून/.test(prompt)) kind = 'transport';
    else if (/\b(about|visit|famous|best time|weather|explore|guide|things to do|attractions)\b/i.test(low)) kind = 'destination_guide';

    try {
      let facts = { verifiedFromDatabase: false, kind, results: [] };

      if (kind === 'catalog_stats') {
        const [[counts]] = await pool.query(`SELECT
          (SELECT COUNT(*) FROM real_places WHERE country_code='IN') places,
          (SELECT COUNT(*) FROM real_airports WHERE country_code='IN') airports,
          (SELECT COUNT(*) FROM transport_services WHERE mode='bus' AND status='approved') buses,
          (SELECT COUNT(*) FROM transport_services WHERE mode='train' AND status='approved') trains,
          (SELECT COUNT(*) FROM transport_services WHERE mode='flight' AND status='approved') flights,
          (SELECT COUNT(*) FROM hotels WHERE status='approved') hotels,
          (SELECT COUNT(*) FROM room_types) rooms`);
        const msg = `Here are the live database counts currently active on **Koolkarni Trips**:\n` +
          `• **Indian Places:** ${Number(counts.places).toLocaleString('en-IN')}\n` +
          `• **Indian Airports:** ${Number(counts.airports).toLocaleString('en-IN')}\n` +
          `• **Bus Services:** ${Number(counts.buses).toLocaleString('en-IN')} (plus dynamic corridor generation between any two cities)\n` +
          `• **Train Services:** ${Number(counts.trains).toLocaleString('en-IN')}\n` +
          `• **Flight Services:** ${Number(counts.flights).toLocaleString('en-IN')}\n` +
          `• **Approved Hotels & Stays:** ${Number(counts.hotels).toLocaleString('en-IN')} (${Number(counts.rooms).toLocaleString('en-IN')} room types)`;
        facts = { kind: 'clarification', message: msg, actions: [{ label: 'Explore Journeys', href: 'transport.html' }, { label: 'Explore Stays', href: 'hotels.html' }] };
      } else if (kind === 'how_to') {
        let msg = '';
        if (/cancel|refund/.test(low)) {
          msg = 'To cancel a booking & claim a refund:\n1. Open **My Bookings** from the top menu.\n2. Locate your confirmed booking and click **Cancel Booking**.\n3. The system calculates your refund automatically from the stored cancellation policy (`48+ hrs = 90%`, `24+ hrs = 50%`) and releases your seat/room inventory.';
        } else if (/ticket|download|voucher/.test(low)) {
          msg = 'To view or download your e-ticket:\n1. Sign in and open **My Bookings**.\n2. Ensure your booking is **Confirmed / Paid**.\n3. Click **View Ticket** to open your printable Koolkarni Trips e-ticket.';
        } else if (/pay|payment/.test(low)) {
          msg = 'To complete payment:\n1. Select your journey or stay and fill passenger/guest details on **Checkout**.\n2. On the **Payment** page, choose your payment method and click **Confirm Payment** to issue your instant e-ticket.';
        } else {
          msg = 'To book on **Koolkarni Trips**:\n1. Search your route on **Journeys** (Bus / Train / Flight) or destination on **Stays** (Hotels / Villas / Resorts).\n2. Pick a departure or room type and click **Book / Reserve**.\n3. Enter passenger or guest details on **Checkout**, complete **Payment**, and download your e-ticket from **My Bookings**!';
        }
        facts = { kind: 'clarification', message: msg, actions: [{ label: 'Open Journeys', href: 'transport.html' }, { label: 'Open My Bookings', href: 'bookings.html' }] };
      } else if (kind === 'destination_guide') {
        const found = await catalogPlaceMentions(pool, prompt);
        const city = found[0];
        if (city) {
          const [[stayCount]] = await pool.execute("SELECT COUNT(*) n FROM hotels h JOIN locations l ON l.id=h.location_id WHERE l.city=? AND h.status='approved'", [city.name]);
          const msg = `**${city.name}${city.admin1Name ? `, ${city.admin1Name}` : ''}** is in our live geographic catalog (${city.population ? `population ~${Number(city.population).toLocaleString('en-IN')}` : 'India'}). We currently have **${stayCount?.n || 0} approved stay(s)** listed in ${city.name} and connected bus, train, and flight routes from major Indian hubs.\n\nWould you like me to find **hotels in ${city.name}** or **buses/trains/flights to ${city.name}**?`;
          facts = { kind: 'clarification', message: msg, actions: [{ label: `Stays in ${city.name}`, href: `hotels.html?destination=${encodeURIComponent(city.name)}` }, { label: `Journeys to ${city.name}`, href: `transport.html?to=${encodeURIComponent(city.name)}` }] };
        }
      }

      if (kind === 'own_bookings') {
        if (!req.user) {
          const guestMsg = lang === 'minglish' ?
            'Aata tu guest mode madhe ahes bhava! Tuza total scheduled plan, confirmed tickets ani hotel vouchers baghnyasathi please login kar.' :
            lang === 'hinglish' ?
            'Aap abhi guest mode me dekh rahe hain bhai! Apna total scheduled plan, confirmed tickets aur hotel vouchers dekhne ke liye please account me login karein.' :
            lang === 'mr' ?
            'आपण सध्या अतिथी (Guest) म्हणून पाहत आहात. आपले संपूर्ण वेळापत्रक (Total Scheduled Plan), आरक्षित तिकिटे आणि बुकिंग तपशील पाहण्यासाठी कृपया लॉगिन करा.' :
            lang === 'hi' ?
            'आप वर्तमान में अतिथि (Guest) के रूप में देख रहे हैं। अपना संपूर्ण शेड्यूल प्लान, आरक्षित टिकट और होटल वाउचर देखने के लिए कृपया लॉगिन करें।' :
            'You are currently browsing as a guest. To view your total scheduled travel plan, confirmed seat reservations, and stay vouchers, please sign in to your account.';

          facts = {
            kind: 'clarification',
            message: guestMsg,
            actions: [{ label: lang === 'mr' ? 'खात्यात लॉगिन करा' : lang === 'hi' ? 'लॉगिन करें' : 'Sign in to View Plan', href: 'login.html?next=bookings' }]
          };
        } else {
          const [rows] = await pool.execute(`
            SELECT 
              b.id booking_id,
              b.reference,
              b.type,
              b.status,
              b.payment_status,
              b.total,
              b.created_at,
              sr.seat_number,
              tt.departure_at,
              tt.fare_class,
              ts.mode,
              ts.service_name,
              p.name provider_name,
              l1.city from_city,
              l2.city to_city,
              h.name hotel_name,
              lh.city hotel_city,
              hbd.check_in,
              hbd.check_out,
              hbd.rooms,
              hbd.guests,
              rt.name room_type_name
            FROM bookings b
            LEFT JOIN seat_reservations sr ON sr.booking_id = b.id
            LEFT JOIN transport_trips tt ON tt.id = sr.trip_id
            LEFT JOIN transport_services ts ON ts.id = tt.service_id
            LEFT JOIN providers p ON p.id = ts.provider_id
            LEFT JOIN locations l1 ON l1.id = ts.from_location
            LEFT JOIN locations l2 ON l2.id = ts.to_location
            LEFT JOIN hotel_booking_details hbd ON hbd.booking_id = b.id
            LEFT JOIN hotels h ON h.id = hbd.hotel_id
            LEFT JOIN locations lh ON lh.id = h.location_id
            LEFT JOIN room_types rt ON rt.id = hbd.room_type_id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC
            LIMIT 10
          `, [req.user.id]);
          facts = { verifiedFromDatabase: true, kind: 'own_bookings', results: rows, actions: [{ label: 'Open My Bookings', href: 'bookings.html' }] };
        }
      } else if (kind === 'cancellation_policy') {
        const mode = /hotel|stay|room|हॉटेल|होटल/.test(low) ? 'hotel' : /flight|विमान|हवाई/.test(low) ? 'flight' : /train|rail|ट्रेन|रेल्वे|गाडी/.test(low) ? 'train' : 'bus';
        const [rows] = await pool.execute('SELECT type,name,hours_before_departure,refund_percent FROM cancellation_policies WHERE type=? AND active=1 ORDER BY hours_before_departure DESC', [mode]);
        facts = { verifiedFromDatabase: true, kind: 'cancellation_policy', mode, results: rows };
      } else if (kind === 'hotel') {
        const found = await catalogPlaceMentions(pool, prompt), previousPlaces = await catalogPlaceMentions(pool, previousText), place = found.at(-1) || previousPlaces.at(-1) || null, destination = place?.name || '';
        const parsedPromptDates = parseDates(prompt), dates = parsedPromptDates.length ? parsedPromptDates : parseDates(previousText), combinedText = `${previousText} ${prompt}`, combinedLow = combinedText.toLowerCase();
        const guestsRaw = combinedLow.match(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|एक|दोन|तीन|चार|दो)\s*(?:people|guests|persons|travelers|लोक|माणसे|लोग)\b/)?.[1] || combinedLow.match(/\bfor\s+(\d{1,2}|one|two|three|four|five|six|seven|eight)\b(?!\s*(?:nights?|rooms?|week)\b)/)?.[1] || '1';
        const roomsRaw = combinedLow.match(/\b(\d{1,2}|one|two|three|four|एक|दोन|दो)\s*(?:rooms?|कमरे|खोल्या)\b/)?.[1] || '1', guests = numberValue(guestsRaw), rooms = numberValue(roomsRaw);
        const stayLength = /\b(?:for\s+)?(?:a|one)\s+week\b/.test(combinedLow) ? 7 : Number(combinedLow.match(/\bfor\s+(\d{1,2})\s+nights?\b/)?.[1] || 0) || null;
        const budgetMatch = combinedLow.match(/\b(?:under|below|max(?:imum)?(?: budget)?(?: of)?|budget(?: of)?|up to)\s*(?:₹|inr\s*)?([\d,]+)\s*(?:rupees|per night|\/night)?\b/), ratingMatch = combinedLow.match(/\b(?:rating|rated)\s*(?:above|over|at least|of|>=)\s*(\d(?:\.\d)?)/);
        const filters = []; if (budgetMatch) filters.push(`budget up to ₹${Number(budgetMatch[1].replaceAll(',','')).toLocaleString('en-IN')}${/night|\/night/.test(combinedLow)?' per night':''}`); if (/pool|swimming|स्विमिंग/.test(combinedLow)) filters.push('swimming pool'); if (/breakfast|नाश्ता/.test(combinedLow)) filters.push('breakfast'); if (/wi-?fi|वायफाय/.test(combinedLow)) filters.push('Wi-Fi'); if (/villa|व्हिला|विला/.test(combinedLow)) filters.push('villa'); if (/resort|रिसॉर्ट/.test(combinedLow)) filters.push('resort'); if (/homestay/.test(combinedLow)) filters.push('homestay'); if (ratingMatch) filters.push('rating at least ' + ratingMatch[1]);

        if (!destination) {
          facts = { kind: 'clarification', message: lang === 'mr' ? 'मला संदेशात कोणतेही शहर आढळले नाही. आपण कोणत्या शहरात किंवा भागात हॉटेल शोधू इच्छिता?' : lang === 'hi' ? 'मुझे संदेश में किसी शहर का नाम नहीं मिला। आप किस शहर में होटल खोजना चाहते हैं?' : 'I couldn’t identify a destination in that message. Which city or town should I search? I can look up stays across any place in our 558,013 Indian geographic catalog.' };
        } else if (place.choices?.length) {
          facts = { kind: 'clarification', message: `I found more than one place named ${destination}. Which region should I use: ${place.choices.slice(0,5).map(x => `${x.admin1Name || x.admin1Code || 'region not listed'}, ${x.countryName}`).join('; ')}?` };
        } else if (dates.length < 2 || dates[1] <= dates[0]) {
          let rows = [];
          try {
            const [operatorRows] = await pool.execute("SELECT h.name,l.city destination,h.address,(SELECT ROUND(AVG(hr.rating),1) FROM hotel_reviews hr WHERE hr.hotel_id=h.id AND hr.status='published') rating,(SELECT COUNT(*) FROM hotel_reviews hr WHERE hr.hotel_id=h.id AND hr.status='published') reviewCount,rt.name room_type,rt.nightly_rate nightlyRate,rt.amenities,'Hotel' propertyType,'INR' currency,IF(h.data_source='internal','Koolkarni Trips local catalogue','Operator inventory') provider,h.data_source dataSource,TRUE bookable FROM hotels h JOIN locations l ON l.id=h.location_id JOIN room_types rt ON rt.hotel_id=h.id WHERE h.data_source IN ('operator','internal') AND h.status='approved' AND l.city=? AND l.country=? ORDER BY (h.data_source='internal') DESC,h.name LIMIT 10", [destination, place.countryName]);
            rows = operatorRows;
          } catch {}
          let directory = [];
          if (process.env.ENABLE_EXTERNAL_PROVIDERS === 'true' && fetchOsmHotels) try { directory = await fetchOsmHotels(place); } catch {}
          const criteria = { maxNightly: budgetMatch ? Number(budgetMatch[1].replaceAll(',','')) : 0, minRating: ratingMatch ? Number(ratingMatch[1]) : 0, propertyType: /villa/.test(combinedLow) ? 'villa' : /resort/.test(combinedLow) ? 'resort' : /homestay/.test(combinedLow) ? 'homestay' : '', amenities: [/pool|swimming/.test(combinedLow) ? 'pool' : '', /breakfast/.test(combinedLow) ? 'breakfast' : '', /wi-?fi|wireless internet/.test(combinedLow) ? 'wifi' : ''].filter(Boolean), sort: /cheap|lowest price|cheapest/.test(combinedLow) ? 'price' : 'relevance' };
          const filtered = applyHotelFilters([...rows, ...directory], criteria, stayLength || 1);
          const stayQuery = new URLSearchParams({ destination });
          facts = { verifiedFromDatabase: true, kind: 'hotels_dates_required', destination, stayLength, filters, unverifiedFilters: filtered.unknownFiltered, results: filtered.items, actions: [{ label: lang === 'mr' ? 'हॉटेल्स शोधा' : lang === 'hi' ? 'होटल खोजें' : 'Continue hotel search', href: `hotels.html?${stayQuery}` }] };
        } else if (dates[0] < todayInIndia()) {
          facts = { kind: 'clarification', message: `That check-in date (${dates[0]}) has passed. What future dates should I check?` };
        } else {
          const [operatorRows] = await pool.execute("SELECT h.name,l.city destination,h.address,(SELECT ROUND(AVG(hr.rating),1) FROM hotel_reviews hr WHERE hr.hotel_id=h.id AND hr.status='published') rating,(SELECT COUNT(*) FROM hotel_reviews hr WHERE hr.hotel_id=h.id AND hr.status='published') reviewCount,rt.id roomTypeId,rt.name room_type,rt.nightly_rate nightlyRate,'INR' currency,rt.inventory-COALESCE((SELECT SUM(hd.rooms) FROM hotel_booking_details hd JOIN bookings b ON b.id=hd.booking_id WHERE hd.room_type_id=rt.id AND b.status<>'cancelled' AND hd.check_in<? AND hd.check_out>?),0) rooms_available,IF(h.data_source='internal','Koolkarni Trips local catalogue','Operator inventory') provider,h.data_source dataSource,TRUE bookable,rt.amenities,h.property_type propertyType FROM hotels h JOIN locations l ON l.id=h.location_id JOIN room_types rt ON rt.hotel_id=h.id WHERE h.data_source IN ('operator','internal') AND h.status='approved' AND l.city=? AND l.country=? AND rt.capacity>=? AND rt.inventory-COALESCE((SELECT SUM(hd.rooms) FROM hotel_booking_details hd JOIN bookings b ON b.id=hd.booking_id WHERE hd.room_type_id=rt.id AND b.status<>'cancelled' AND hd.check_in<? AND hd.check_out>?),0)>=? ORDER BY (h.data_source='internal') DESC,h.name LIMIT 10", [dates[1], dates[0], destination, place.countryName, Math.ceil(guests / rooms), dates[1], dates[0], rooms]);
          const provider=process.env.ENABLE_EXTERNAL_PROVIDERS==='true'?await searchHotelOffers({ place, checkIn: dates[0], checkOut: dates[1], guests, rooms, limit: 20 }) : { offers: [], warning: null };
          const criteria = { maxNightly: budgetMatch ? Number(budgetMatch[1].replaceAll(',','')) : 0, minRating: ratingMatch ? Number(ratingMatch[1]) : 0, propertyType: /villa/.test(combinedLow) ? 'villa' : /resort/.test(combinedLow) ? 'resort' : /homestay/.test(combinedLow) ? 'homestay' : '', amenities: [/pool|swimming/.test(combinedLow) ? 'pool' : '', /breakfast/.test(combinedLow) ? 'breakfast' : '', /wi-?fi|wireless internet/.test(combinedLow) ? 'wifi' : ''].filter(Boolean), sort: /cheap|lowest price|cheapest/.test(combinedLow) ? 'price' : 'relevance' };
          const filtered = applyHotelFilters([...provider.offers, ...operatorRows], criteria, (Date.parse(dates[1]) - Date.parse(dates[0])) / 86400000);
          const stayQuery = new URLSearchParams({ destination, checkIn: dates[0], checkOut: dates[1], guests: String(guests), rooms: String(rooms) });
          facts = { verifiedFromDatabase: true, kind: 'hotel_availability', destination, filters, stay: { checkIn: dates[0], checkOut: dates[1], guests, rooms }, results: filtered.items, providerWarning: provider.warning, unverifiedFilters: filtered.unknownFiltered, actions: [{ label: lang === 'mr' ? 'हॉटेल्स पहा' : lang === 'hi' ? 'होटल देखें' : 'Review stay search', href: `hotels.html?${stayQuery}` }] };
        }
      } else if (kind === 'transport') {
        const found = await catalogPlaceMentions(pool, prompt), previousCities = await catalogPlaceMentions(pool, previousText);
        const cities = (found.length ? found : previousCities).map(x => x.name);
        const compare = /compar|versus|\bvs\b|तुलना/.test(low) && /train|rail|ट्रेन|रेल्वे/.test(low) && /flight|fly|विमान/.test(low);
        const explicitMode = /flight|fly|विमान|हवाई|vuelo|vol|flug/.test(low) ? 'flight' : /train|rail|ट्रेन|रेल|रेल्वे|गाडी|tren|zug/.test(low) ? 'train' : /bus|बस|autobús/.test(low) ? 'bus' : '';
        const mode = explicitMode || (/flight|fly/.test(previousText) ? 'flight' : /train|rail/.test(previousText) ? 'train' : /bus/.test(previousText) ? 'bus' : 'bus');
        const dates = parseDates(prompt).length ? parseDates(prompt) : parseDates(previousText), date = dates[0] || '';

        if (found.some(x => x.choices?.length) || previousCities.some(x => x.choices?.length)) {
          facts = { kind: 'clarification', message: lang === 'mr' ? 'या नावाचे एकापेक्षा जास्त ठिकाण आढळले आहे. कृपया राज्य किंवा देश स्पष्ट करा.' : 'One of those place names is shared by multiple catalog locations. Please include the state/region and country so I can search the right route.' };
        } else if (cities.length === 1) {
          const dest = cities[0];
          facts = {
            kind: 'clarification',
            message: lang === 'hinglish' ?
              `Bohot badhiya bhai! ${dest} jaane ke liye aap kahan se nikalna chahte hain (jaise Pune, Delhi ya koi aur shahar)? Aur aapko bus, train ya flight chahiye? Travel date bhi bata sakte hain!` :
              lang === 'minglish' ?
              `Mast plan bhava! ${dest} la janyasathi tula kuthun nighaycha ahe (e.g. Pune, Mumbai kiwa dusra shahar)? Ani bus, train ki flight pahije? Date pan sangu shaktos!` :
              lang === 'mr' ?
              `उत्तम! ${dest} येथे जाण्यासाठी आपण कुठून निघणार आहात (उदा. पुणे, दिल्ली)? आणि आपल्याला बस, ट्रेन की विमानाचे पर्याय हवे आहेत?` :
              lang === 'hi' ?
              `बहुत बढ़िया! ${dest} जाने के लिए आप कहाँ से प्रस्थान करना चाहते हैं (जैसे पुणे, दिल्ली)? और आप बस, ट्रेन या फ्लाइट क्या देखना चाहते हैं?` :
              `Great choice! To travel to ${dest}, where will you be departing from (e.g. Pune, Delhi)? And would you prefer a bus, train, or flight?`,
            actions: [
              { label: `Buses to ${dest}`, href: `index.html?destination=${encodeURIComponent(dest)}&mode=bus` },
              { label: `Stays in ${dest}`, href: `hotels.html?destination=${encodeURIComponent(dest)}` }
            ]
          };
        } else if (cities.length < 2) {
          facts = { kind: 'clarification', message: lang === 'minglish' ? 'Kahi problem nahi! Donhi thikananchi nave sang na (e.g. "pune te mumbai bus") ani date sanglis tari chalel.' : lang === 'hinglish' ? 'Zaroor! Kripya dono cities ke naam batayein (jaise "delhi se jaipur bus") aur travel date bhi bata sakte hain.' : lang === 'mr' ? 'नक्कीच! कृपया दोन ठिकाणांची नावे सांगा (उदा. "पुणे ते मुंबई बस") आणि प्रवासाची तारीख असल्यास सांगा.' : lang === 'hi' ? 'जरूर! कृपया प्रस्थान और गंतव्य शहर बताएं (जैसे "पुणे से मुंबई बस") और यात्रा की तारीख भी बता सकते हैं।' : 'Sure — which two places should I check, and would you prefer a bus, train, or flight? You can also share a travel date (e.g. "Buses from Pune to Mumbai tomorrow").' };
        } else {
          const modes = compare ? ['train', 'flight'] : [mode], route = `${cities[0]} to ${cities[1]}`;
          const travelDate = date || new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
          try {
            const p1 = found.find(x => x.name === cities[0]) || previousCities.find(x => x.name === cities[0]) || { name: cities[0] };
            const p2 = found.find(x => x.name === cities[1]) || previousCities.find(x => x.name === cities[1]) || { name: cities[1] };
            await materializeLocalDepartures(pool, { origin: p1, destination: p2, date: travelDate, modes });
          } catch (e) {
            console.warn('Chat materialize error:', e.message);
          }
          let rows;
          if (modes.length === 2) {
            [rows] = await pool.execute("SELECT s.mode,s.service_name,p.name provider,l1.city source,l2.city destination,t.departure_at,t.fare,t.fare_class,s.data_source dataSource FROM transport_trips t JOIN transport_services s ON s.id=t.service_id JOIN providers p ON p.id=s.provider_id JOIN locations l1 ON l1.id=s.from_location JOIN locations l2 ON l2.id=s.to_location WHERE s.mode IN (?,?) AND s.status='approved' AND p.status='approved' AND t.status='scheduled' AND t.departure_at>NOW() AND (?='' OR DATE(t.departure_at)=?) AND l1.city=? AND l2.city=? ORDER BY t.fare LIMIT 12", [modes[0], modes[1], date || travelDate, date || travelDate, cities[0], cities[1]]);
          } else {
            [rows] = await pool.execute("SELECT s.mode,s.service_name,p.name provider,l1.city source,l2.city destination,t.departure_at,t.fare,t.fare_class,s.data_source dataSource FROM transport_trips t JOIN transport_services s ON s.id=t.service_id JOIN providers p ON p.id=s.provider_id JOIN locations l1 ON l1.id=s.from_location JOIN locations l2 ON l2.id=s.to_location WHERE s.mode=? AND s.status='approved' AND p.status='approved' AND t.status='scheduled' AND t.departure_at>NOW() AND (?='' OR DATE(t.departure_at)=?) AND l1.city=? AND l2.city=? ORDER BY t.fare LIMIT 10", [mode, date || travelDate, date || travelDate, cities[0], cities[1]]);
          }
          const chatActions = [
            { label: `Book ${mode.toUpperCase()}: ${cities[0]} ➔ ${cities[1]}`, href: `transport.html?mode=${mode}&from=${encodeURIComponent(cities[0])}&to=${encodeURIComponent(cities[1])}&date=${travelDate}` }
          ];
          facts = { verifiedFromDatabase: true, kind: compare ? 'transport_comparison' : 'transport_search', mode: compare ? 'train and flight' : mode, route, travelDate: date || travelDate, results: rows, actions: chatActions };
        }
      }

      const fallback = () => res.json({ reply: localReply(facts, prompt), dataSource: 'local_database', actions: facts.actions || [] });

      const aiApiKey = process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY;
      const aiEndpoint = process.env.GROQ_API_KEY ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
      const aiModel = process.env.GROQ_API_KEY ? (process.env.GROQ_MODEL || 'openai/gpt-oss-20b') : (process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini');
      if (process.env.ENABLE_EXTERNAL_AI!=='true'||!aiApiKey) return fallback();

      const system = `You are Koolkarni Trips, a warm, multilingual travel assistant.
You detect the language and dialect of the user (e.g. Marathi, Hindi, Minglish / Marathish like 'bol na', Hinglish like 'bolo na', Gujarati, Spanish, French, German, or English) and ALWAYS reply naturally, warmly, and fluently in that exact same dialect or language.
Understand the latest request together with recent user messages, preserve prior constraints, and change only what the user changed.
Use only the supplied retrieved facts for properties, prices, schedules, ratings, amenities, inventory, policies, bookings and status.
Explain limits briefly and suggest the supported in-app next step. Context: ` + JSON.stringify(facts);

      try {
        const response = await fetch(aiEndpoint, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + aiApiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: aiModel, max_tokens: 500, temperature: 0.35, messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: prompt }] }),
          signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) return fallback();
        const output = await response.json(), reply = output.choices?.[0]?.message?.content;
        if (!reply) return fallback();
        return res.json({ reply, dataSource: facts.verifiedFromDatabase ? facts.kind : 'general', actions: facts.actions || [] });
      } catch {
        return fallback();
      }
    } catch {
      return res.status(503).json({ error: 'I could not reach the project database right now. Please try again shortly.' });
    }
  });
};

module.exports.localReply = localReply;
module.exports.parseDates = parseDates;
module.exports.placePhrases = placePhrases;
module.exports.catalogPlaceMentions = catalogPlaceMentions;
module.exports.detectLanguage = detectLanguage;
