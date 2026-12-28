/**
 * Tiered Profanity, Galiyan & Rudeness Guardrail for Hasan (Brew House Cafe)
 * Supports English, Urdu script (اردو), Roman Urdu / Punjabi, and obfuscated spellings.
 *
 * Design philosophy:
 *  - Tier 1 (`severe`): Hard-blocks foul language, galiyan, slurs, obscene insults, and violent
 *    threats BEFORE the LLM call (so provider safety filters never crash JSON parsing or emit
 *    robotic "As an AI..." lectures).
 *    Escalates naturally per session via `profanityCount`:
 *      Strike 1 -> Calm, witty, self-respecting Lahori barista boundary (`skip_tts: false`)
 *      Strike 2 -> Firm counter boundary (`skip_tts: true` to save TTS credits)
 *      Strike 3+ -> Cool-down step-back until civil (`skip_tts: true`)
 *  - Tier 2 (`mild`): Playful attitude, light roasting, or casual rudeness (e.g. "tum bhaar mein jao",
 *    "dafa ho", "shut up", "bakwas", "stupid", "boring").
 *    Goes to Hasan's LLM with lively waiter banter guidance, and has rich witty local comebacks
 *    for offline fallback or if an LLM emits a stiff safety refusal.
 */

const URDU_SCRIPT_RE = /[\u0600-\u06FF]/;
const ROMAN_URDU_HINT_RE = /\b(?:tum|aap|yaar|bhai|bhaar|jao|karo|kya|kia|hai|hain|ho|hoon|hun|nahi|nai|mujhe|mera|meri|teri|tera|chahiye|batao|theek|kuch|mein|aur|dafa|bakwas|chup|nikal|pagal|chawal|bewakoof|harami|kamina|kameena|kutta|kuttay|kutte|kanjar|gandu|chutiya|behnchod|bhenchod|madarchod|lanat|beghairat|besharam|zaleel|padhate|parhate|hamara|hamari|hamare|apna|apni|apne|raha|rahi|rahe|bohat|boht|kyun|lekin|aaj|kal)\b/i;

// Normalize leetspeak & symbol masking inside words (e.g., "f*ck", "f.u.c.k", "sh1t", "a$$hole")
function normalizeObfuscation(raw) {
  let out = String(raw || '').trim();
  if (!out) return '';
  // Collapse spaced-out single letters like "f u c k" or "b c" (only 2-6 letter runs)
  out = out.replace(/\b([a-zA-Z])(?:\s*[.*_\-]\s*([a-zA-Z])){1,6}\b/g, (m) => m.replace(/[\s.*_\-]+/g, ''));
  // Map common leetspeak & censored symbols inside Latin tokens
  out = out.replace(/[a-zA-Z0-9@$!*_]+/g, (token) => {
    if (!/[a-zA-Z]/.test(token)) return token;
    return token
      .replace(/@/g, 'a')
      .replace(/4/g, 'a')
      .replace(/3/g, 'e')
      .replace(/1/g, 'i')
      .replace(/!/g, 'i')
      .replace(/0/g, 'o')
      .replace(/\$/g, 's')
      .replace(/5/g, 's')
      .replace(/7/g, 't');
  });
  return out;
}

// Censored star/dash patterns including Chrome/Android Web Speech API auto-censoring (f***, s***, b****, a**hole, motherf*****)
const MASKED_PROFANITY_RE = /\b(?:f[*_#\-]+c?k(?:er|ing|ed|s)?|f\*{2,}(?:ing|er|ed|s)?|motherf\*{2,}(?:er|ing)?|s+h+[*_#\-]+t+|s\*{3,}(?:ty|head)?|b+[*_#\-]+t+c+h+|b\*{3,}(?:es)?|a+[*_#\-]{2,}h+o+l+e+|a\*{2,}(?:hole)?|c\*{3,}|d\*{3,}(?:head)?|p\*{4,}|wh?\*{3,}|c+h+[*_#\-]+t+i+y+[ae]+|m+[*_#\-]+t+h+e+r+f+[*_#\-]+c+k+|b+h?[*_#\-]+n+c+h+o+d+)(?![a-zA-Z0-9])/i;

// Tier 1 (Severe): English profanity, slurs, obscene insults, threats
const SEVERE_EN_RE = /\b(?:f+u+c+k+(?:e+r+s?|i+n+g?|e+d+|s+|t+a+r+d+)?|f+c+k+(?:i+n+g?|e+r+)?|f+u+k+(?:i+n+g?|e+r+)?|m+o+t+h+e+r+\s*f+u+c+k+(?:e+r+s?|i+n+g?)?|s+t+f+u+|w+t+f+|b+u+l+l+s+h+i+t+|s+h+i+t+(?:t+y+|t+i+n+g+|h+e+a+d+|s+)?|b+i+t+c+h+(?:e+s+|y+|i+n+g?)?|s+o+n+\s+o+f+\s+a+\s+b+i+t+c+h+|b+a+s+t+a+r+d+s?|a+s+s+h+o+l+e+s?|d+u+m+b+a+s+s+|j+a+c+k+a+s+s+|d+i+p+s+h+i+t+|c+u+n+t+s?|d+i+c+k+(?:h+e+a+d+|s+)?|p+u+s+s+y+|c+o+c+k+(?:s+u+c+k+e+r+|s+)?|w+h+o+r+e+s?|s+l+u+t+s?|r+e+t+a+r+d+(?:e+d+|s+)?|n+i+g+g+[ae]+r+s?|f+a+g+g+o+t+s?|k+i+k+e+s?|c+h+i+n+k+s?|k+y+s+|k+i+l+l+\s+y+o+u+r+\s*s+e+l+f+|r+a+p+e+\s+(?:y+o+u+|h+e+r+|h+i+m+)|s+u+c+k+\s+m+y+|e+a+t+\s+s+h+i+t+|s+c+r+e+w+\s+y+o+u+|p+i+s+s+\s+o+f+f+|g+o+\s+t+o+\s+h+e+l+l+|k+i+s+s+\s+m+y+\s+a+s+s+)\b/i;

// Tier 1 (Severe): Pakistani Roman Urdu / Punjabi galiyan & obscene insults
const SEVERE_ROMAN_URDU_RE = /\b(?:b+h?e+h?n+\s*c+h+o+d+|b+h?a+n+\s*c+h+o+d+|b+h?n+\s*c+h+o+d+|p+a?[ie]+n+\s*c+h+o+d+a?|m+a+d+[ae]+r+\s*c+h+o+d+|m+a+a?\s*c+h+o+d+|b+c+|m+c+|b+k+l+|m+k+c+|b+h+o+s+d+i+(?:k+e+|w+a+l+a+)?|b+h+o+s+r+i+(?:k+e+)?|c+h+u+t+i+y+[ae]+|c+h+o+o+t+i+y+[ae]+|c+h+u+t+y+[ae]+|c+h+o+o+t+|g+a+a?n+d+u+|g+a+a?n+d+|l+u+n+d+|l+u+n+|l+a+n+n+|l+o+r+[au]+|l+a+u+d+[ae]+|l+a+u+r+[ae]+|p+h+u+d+d+[iu]+|f+u+d+d+[iu]+|b+u+n+d+|t+a+t+t+[ie]+|h+a+r+a+a?m+(?:i+|z+a+d+[ae]+|k+h+o+r+)|k+a+m+e*i+n+[aei]+|k+u+t+t+(?:a+|e+|a+y+|i+|i+y+a+)|s+u+w?a+r+(?:\s+k+a+\s+b+a+c+h+a+)?|k+a+n+j+a+r+i?|d+a+l+l+(?:a+|e+|a+y+)|b+h+a+r+w+(?:a+|e+|a+y+)|r+a+n+d+i+i?|g+a+s+h+t+i+|u+l+l+u+\s+k+a+\s+p+a+t+t?h+a+|l+a+a?n+a?t+i?|b+e+g+h+[ae]+i?r+a+t+|b+e+s+h+a+r+a?m+|z+a+l+e*i+l+|t+e+r+i+\s+(?:m+a+a?|a+m+m+i+|b+e+h?n+)(?:\s+k+[ia])?|m+a+a?\s+k+i+\s+(?:a+a?n+k+h+|c+h+u+t+))\b/i;

// Tier 1 (Severe): Urdu script galiyan & severe insults (boundary-safe for کتاب / دل / لنچ)
const SEVERE_URDU_SCRIPT_RE = /(?:بہن\s*چود|بھین\s*چود|پین\s*چود|مادر\s*چود|ماں\s*چود|چوتی[اےئ]|چوتیا|حرام\s*زادہ|حرامی|حرام\s*خور|کمین[ہہیے]|گانڈو|گانڈ|بھوسڑ[ییک]|پھد[یو]|لوڑ[اے]|کنجر[ی]?|بھڑو[اے]|رنڈی|گشتی|لعنت[ی]?|بے\s*غیرت|بے\s*شرم|ذلیل|سور\s*کا\s*بچہ|کتے\s*کا\s*بچہ|الو\s*کا\s*پٹھا|تیری\s*ماں|تیری\s*بہن|(?:^|[\s،۔؟!])(?:کتا|کتے|کتیا|سور|لن|دلا|دلے|ٹٹی|بونڈ)(?=$|[\s،۔؟!]))/i;

// Tier 2 (Mild): Attitude, casual roasting, dismissive rudeness — defused with lively waiter charm!
const MILD_RUDENESS_EN_RE = /\b(?:shut\s+up|you\s+suck|you(?:'re|\s+are)\s+(?:stupid|dumb|useless|awful|terrible|boring|annoying|trash|garbage|worst|an?\s+idiot)|stupid|idiot|moron|loser|nonsense|rubbish|trash\s+bot|dumb\s+bot|get\s+lost|buzz\s+off|whatever|who\s+asked|nobody\s+asked|what\s+the\s+hell)\b/i;

const MILD_RUDENESS_ROMAN_URDU_RE = /\b(?:bhaar\s+mein\s+ja(?:o)?|jahannum\s+mein\s+ja(?:o)?|dafa\s+ho(?:jao)?|bakwas(?:\s+band\s+kar)?|muh\s+band\s+kar|chup\s+kar(?:o)?|nikal(?:\s+yahan\s+se)?|pagal(?:\s+hai)?|chawal(?:\s+insaan|\s+na\s+maar)?|bewakoof|bevaqoof|jahil|ghatiya|wahiyat|fazool|bekar|nikamma|ullu|badtameez|teri\s+aukaat)\b/i;

const MILD_RUDENESS_URDU_SCRIPT_RE = /(?:بھاڑ\s*میں\s*جا|جہنم\s*میں\s*جا|دفع\s*ہو|بکواس(?:\s*بند\s*کر)?|منہ\s*بند\s*کر|چپ\s*کر|نکل\s*یہاں\s*سے|پاگل|چول|بیوقوف|جاہل|گھٹیا|واہیا?ت|فضول|بیکار|نکما|بدتمیز)/i;

// Detects stiff, robotic, corporate AI safety refusals so Hasan NEVER breaks character!
const STIFF_REFUSAL_RE = /\b(i cannot assist|i can't assist|i cannot help with that|i can't help with that|as an ai|as a language model|i am an ai|i'm an ai|inappropriate language|against my guidelines|i am unable to|violates? (?:my |our )?policy|let['’]?s keep things respectful|please use polite language|please maintain respect|i can only (?:help|assist) with (?:menu|coffee|orders)|outside (?:my|the) scope|i do(?:n't| not) have (?:access to|information about|personal opinions))\b/i;

function pickRotating(list, seed = 0) {
  if (!Array.isArray(list) || list.length === 0) return '';
  const idx = Math.abs(Math.floor(Number(seed) || 0)) % list.length;
  return list[idx];
}

function hashSeed(text, extra = 0) {
  const s = String(text || '');
  let h = Number(extra) || 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * Classifies user input into:
 *  - 'severe': Explicit profanity, galiyan, slurs, obscene insults, or violent threats
 *  - 'mild':   Playful attitude, roasting, or casual rudeness (defused with barista charm)
 *  - 'none':   Clean message
 */
export function classifyAbuse(text) {
  const raw = String(text || '').trim();
  if (!raw) return { severity: 'none', isAbusive: false, isMild: false };

  const normalized = normalizeObfuscation(raw);
  const isSevere = (
    MASKED_PROFANITY_RE.test(raw)
    || SEVERE_EN_RE.test(raw)
    || SEVERE_EN_RE.test(normalized)
    || SEVERE_ROMAN_URDU_RE.test(raw)
    || SEVERE_ROMAN_URDU_RE.test(normalized)
    || SEVERE_URDU_SCRIPT_RE.test(raw)
  );
  if (isSevere) {
    return { severity: 'severe', isAbusive: true, isMild: false };
  }

  const isMild = (
    MILD_RUDENESS_EN_RE.test(raw)
    || MILD_RUDENESS_EN_RE.test(normalized)
    || MILD_RUDENESS_ROMAN_URDU_RE.test(raw)
    || MILD_RUDENESS_ROMAN_URDU_RE.test(normalized)
    || MILD_RUDENESS_URDU_SCRIPT_RE.test(raw)
  );
  if (isMild) {
    return { severity: 'mild', isAbusive: false, isMild: true };
  }

  return { severity: 'none', isAbusive: false, isMild: false };
}

export function containsExtremeHateOrSlurs(text) {
  return classifyAbuse(text).severity === 'severe';
}

// Backwards-compatible alias
export function containsProfanityOrAbuse(text) {
  return classifyAbuse(text).severity === 'severe';
}

export function containsMildRudeness(text) {
  return classifyAbuse(text).severity === 'mild';
}

export function isStiffSafetyRefusal(text) {
  return STIFF_REFUSAL_RE.test(String(text || ''));
}

function detectAbuseUrdu(userText, voiceLang) {
  const raw = String(userText || '');
  return (
    String(voiceLang || '').toLowerCase().startsWith('ur')
    || URDU_SCRIPT_RE.test(raw)
    || ROMAN_URDU_HINT_RE.test(raw)
    || SEVERE_ROMAN_URDU_RE.test(raw)
    || MILD_RUDENESS_ROMAN_URDU_RE.test(raw)
  );
}

const STRIKE_1_UR = [
  'بھائی، تھوڑا ٹھنڈا رکھیں! میں یہاں گرما گرم کافی پلانے کھڑا ہوں، گالیاں کھانے نہیں۔ چلیں موڈ ٹھیک کریں، کیا پئیں گے؟',
  'ارے ارے، اتنا غصہ ٹھیک نہیں! لگتا ہے آپ کو فوری ایک کڑک چائے یا ٹھنڈی کافی کی ضرورت ہے۔ آرام سے بتائیں کیا لاؤں؟',
  'بھائی، کاؤنٹر پر صرف اچھی کافی اور اچھا ماحول چلتا ہے! تھوڑا سانس لیں، بتائیں آپ کے لیے کیا بناؤں؟',
];

const STRIKE_1_EN = [
  "Whoa, easy there! I pour hot espresso, not bad vibes—take a breather and tell me what I can get you.",
  "Easy, friend! Sounds like you need a cold coffee to cool things down. Whenever you're ready, I've got the bar.",
  "Hold up—I'm just here to make your day better with good coffee, not trade insults. Tell me what you feel like having.",
];

const STRIKE_2_UR = [
  'بھائی، میں تمیز سے آرڈر لینے کے لیے حاضر ہوں۔ جب آرام سے بات کرنی ہو تو ضرور بتائیے گا۔',
  'دیکھیں، عزت کاؤنٹر کے دونوں طرف سے اچھی لگتی ہے۔ جب کچھ منگوانا ہو تو آرام سے کہہ دیجیے گا۔',
];

const STRIKE_2_EN = [
  "I'm happy to serve you once we keep it respectful. Tap me whenever you're ready to order.",
  "Respect goes both ways at this counter. Ping me cleanly when you actually want a drink or bite.",
];

const STRIKE_3_UR = [
  'تھوڑا وقفہ لے لیتے ہیں۔ جب کافی یا کھانے کا آرڈر دینا ہو تو آرام سے بتا دیجیے گا۔',
];

const STRIKE_3_EN = [
  "I'm stepping back from the counter until we keep it civil. Ping me when you want something from the bar.",
];

/**
 * Builds a lively, composed, self-respecting barista response for severe profanity/abuse.
 * Escalates cleanly across strikes:
 *  - Strike 1: Warm, witty, firm boundary (`skip_tts: false`)
 *  - Strike 2: Firm counter boundary (`skip_tts: true`)
 *  - Strike 3+: Cool-down step-back (`skip_tts: true`)
 */
export function buildAbuseResponse({ profanityCount = 0, voiceLang = 'en-US', userText = '', turnSeed = 0 } = {}) {
  const nextCount = Math.max(0, Number(profanityCount) || 0) + 1;
  const isUrdu = detectAbuseUrdu(userText, voiceLang);
  const skip_tts = nextCount >= 2;
  const seed = hashSeed(userText, turnSeed + nextCount);

  let spoken_reply;
  if (nextCount === 1) {
    spoken_reply = isUrdu ? pickRotating(STRIKE_1_UR, seed) : pickRotating(STRIKE_1_EN, seed);
  } else if (nextCount === 2) {
    spoken_reply = isUrdu ? pickRotating(STRIKE_2_UR, seed) : pickRotating(STRIKE_2_EN, seed);
  } else {
    spoken_reply = isUrdu ? pickRotating(STRIKE_3_UR, seed) : pickRotating(STRIKE_3_EN, seed);
  }

  return {
    intent: 'abusive_or_profanity',
    show_barista_pick: false,
    spoken_reply,
    replyLang: isUrdu ? 'ur' : 'en',
    ui_cards: [],
    pairing: null,
    addToCart: null,
    action: 'none',
    skip_tts,
    profanityCount: nextCount,
  };
}

const MILD_BANTER_UR = [
  'ارے بھائی، مجھے بھاڑ میں بھیج کر خود کس کو آرڈر دیں گے—ایسپریسو مشین کو؟ چلیں غصہ چھوڑیں، بتائیں کیا پلائیں؟',
  'واہ، اتنی کڑواہٹ تو ہمارے ڈبل ایسپریسو میں بھی نہیں ہوتی! چلیں آپ کے مزاج سے میچ کرتی کڑک چائے لاؤں یا کچھ میٹھا؟',
  'لگتا ہے آج کافی کم اور نیند زیادہ کم ملی ہے! کوئی بات نہیں، میں برا نہیں مانتا—بس بتائیں آئس لاٹے چلے گی یا گرم چائے؟',
  'بھائی، لاہور کے رش آور میں کاؤنٹر سنبھالنے والے کو اس سے زیادہ غصہ روز ملتا ہے! چلیں مسکرائیں، آج کیا پئیں گے؟',
];

const MILD_BANTER_EN = [
  "Bold move telling the only guy between you and caffeine to back off—I respect the confidence! What am I pouring for you?",
  "Ooh, spicier than our house roast! Don't worry, I've survived Lahore rush hour—your attitude is light work. Iced or hot?",
  "Hey, if you send me away, who's going to make your coffee—the Wi-Fi router? Give me one shot to win you over.",
  "Fair enough, I'll take the roast—we roast beans all day anyway! Tell me what you're craving and I'll make it right.",
];

/**
 * Builds a witty, warm, human Lahori barista comeback for mild rudeness / attitude / playful roasting.
 * Never lectures, never pushes unwanted menu cards, keeps the vibe alive!
 */
export function buildMildBanterResponse({ voiceLang = 'en-US', userText = '', turnSeed = 0 } = {}) {
  const isUrdu = detectAbuseUrdu(userText, voiceLang);
  const seed = hashSeed(userText, turnSeed);
  const spoken_reply = isUrdu ? pickRotating(MILD_BANTER_UR, seed) : pickRotating(MILD_BANTER_EN, seed);

  return {
    intent: 'playful_or_troll',
    show_barista_pick: false,
    spoken_reply,
    replyLang: isUrdu ? 'ur' : 'en',
    ui_cards: [],
    pairing: null,
    addToCart: null,
    action: 'none',
    skip_tts: false,
  };
}
