import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildAbuseResponse,
  buildMildBanterResponse,
  classifyAbuse,
  containsExtremeHateOrSlurs,
  containsMildRudeness,
  containsProfanityOrAbuse,
  isStiffSafetyRefusal,
} from '../lib/profanityGuard.js';
import {
  CUSTOM_CAFE_TOPICS,
  buildLivelyConversationalReply,
  buildLivelyWaiterPromptBlock,
  findCustomTopicMatch,
} from '../lib/baristaPersona.js';
import {
  GREETING_LINE,
  parseNaturalIntent,
  runBaristaBrain,
} from '../src/lib/baristaBrain.js';
import { CANONICAL_CATALOG, buildCanonicalItemId } from '../lib/menuCatalog.js';
import baristaChatHandler, {
  buildCompactSystemPrompt,
  detectReplyLang,
  matchCommonCafeCache,
  normalizeSpokenPrices,
  normalizeStructuredResponse,
  selectRelevantMenuItems,
} from '../api/barista-chat.js';
import {
  normalizeUrduDisplayText,
  numberToUrduWords,
  refineEnglishForTts,
  refineUrduForElevenLabs,
  refineUrduForFishAudio,
  refineUrduForTts,
} from '../lib/urduPhonetics.js';

// Build full flat menu from canonical Brew House catalog
const LIVE_MENU = CANONICAL_CATALOG.flatMap((cat) =>
  cat.items.map((item) => ({
    id: buildCanonicalItemId(cat.slug, item.name),
    _id: buildCanonicalItemId(cat.slug, item.name),
    name: item.name,
    price: item.price,
    description: item.description,
    category: cat.name,
    categoryName: cat.name,
    featured: Boolean(item.featured),
    available: true,
  }))
);

function createMockRes() {
  const headers = {};
  let body = '';
  let statusCode = 200;
  let ended = false;
  return {
    get statusCode() { return statusCode; },
    set statusCode(v) { statusCode = v; },
    headers,
    get body() { return body; },
    get ended() { return ended; },
    setHeader(k, v) { headers[String(k).toLowerCase()] = v; },
    getHeader(k) { return headers[String(k).toLowerCase()]; },
    status(code) { statusCode = code; return this; },
    flushHeaders() {},
    flush() {},
    write(chunk) { body += String(chunk); },
    json(obj) {
      headers['content-type'] = 'application/json; charset=utf-8';
      body = JSON.stringify(obj);
      ended = true;
      return this;
    },
    end(chunk = '') {
      if (chunk) body += String(chunk);
      ended = true;
      return this;
    },
  };
}

function parseSseEvents(rawSse) {
  return String(rawSse || '')
    .split('\n\n')
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      let event = 'message';
      let dataStr = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
      }
      return { event, data: dataStr ? JSON.parse(dataStr) : null };
    });
}

// ============================================================================
// 1. PROFANITY, GALIYAN & RUDENESS GUARDRAIL TESTS
// ============================================================================
test('ProfanityGuard: catches severe English profanity, slurs, and obfuscated spellings', () => {
  const severeEnglish = [
    'fuck you',
    'what the fuck is this',
    'f*ck off',
    'f***',
    'what the f***',
    's***',
    'b****',
    'a**hole',
    'motherf*****',
    'f.u.c.k this cafe',
    'sh1t coffee',
    'a$$hole',
    'you motherfucker',
    'stfu bro',
    'bullshit menu',
    'bitch please',
    'bastard',
    'go to hell',
    'kill yourself',
  ];
  for (const phrase of severeEnglish) {
    assert.equal(classifyAbuse(phrase).severity, 'severe', `Expected severe for: "${phrase}"`);
    assert.equal(containsProfanityOrAbuse(phrase), true);
    assert.equal(containsExtremeHateOrSlurs(phrase), true);
  }
});

test('ProfanityGuard: catches severe Pakistani Roman Urdu & Urdu script galiyan', () => {
  const severeUrdu = [
    'oye bc coffee la',
    'mc kya bakwas hai',
    'bhenchod',
    'madarchod',
    'chutiya barista',
    'harami insaan',
    'kamina kahin ka',
    'oye kutte',
    'kanjar',
    'gandu',
    'bharway',
    'teri maa ki',
    'lanat hai tum par',
    'beghairat',
    'بہن چود',
    'مادر چود',
    'حرامی آدمی',
    'چوتیا ہے تو',
    'اوئے کتے',
    'لعنت ہے',
    'کمینہ',
  ];
  for (const phrase of severeUrdu) {
    assert.equal(classifyAbuse(phrase).severity, 'severe', `Expected severe for: "${phrase}"`);
  }
});

test('ProfanityGuard: classifies mild rudeness/attitude separately for lively banter', () => {
  const mildPhrases = [
    'tum bhaar mein jao',
    'dafa ho yahan se',
    'shut up',
    'you are stupid',
    'bakwas band kar',
    'chup kar bhai',
    'you suck',
    'بکواس بند کر',
    'دفع ہو',
  ];
  for (const phrase of mildPhrases) {
    assert.equal(classifyAbuse(phrase).severity, 'mild', `Expected mild for: "${phrase}"`);
    assert.equal(containsMildRudeness(phrase), true);
    assert.equal(containsProfanityOrAbuse(phrase), false);
  }
});

test('ProfanityGuard: zero false positives on normal café, academic, and Urdu words', () => {
  const safePhrases = [
    'Assalamu Alaikum',
    'Sir kaisa padhate hain?',
    'We have a class assignment today',
    'Can I get a glass of water please?',
    'Please assist me with the menu',
    'What is the wifi password?',
    'I want a Chicken Club Sandwich for lunch',
    'One Butter Croissant and Karak Chai',
    'Cinnamon roll and cocktail mocktail',
    'Hello from Gulberg',
    'Is this food halal or haram?',
    'Do you serve chutney with sandwiches?',
    'کتاب اور کافی کا مزہ',
    'دل کر رہا ہے چائے پینے کا',
    'آج لنچ میں کیا ہے؟',
    'یہ کتنے کا ہے؟',
  ];
  for (const phrase of safePhrases) {
    assert.equal(classifyAbuse(phrase).severity, 'none', `False positive on safe phrase: "${phrase}"`);
  }
});

test('ProfanityGuard: escalates across strikes with lively human tone and skip_tts on 2nd+', () => {
  const s1Ur = buildAbuseResponse({ profanityCount: 0, voiceLang: 'en-US', userText: 'oye harami' });
  assert.equal(s1Ur.intent, 'abusive_or_profanity');
  assert.equal(s1Ur.replyLang, 'ur');
  assert.equal(s1Ur.profanityCount, 1);
  assert.equal(s1Ur.skip_tts, false);
  assert.deepEqual(s1Ur.ui_cards, []);
  assert.equal(s1Ur.show_barista_pick, false);
  assert.equal(isStiffSafetyRefusal(s1Ur.spoken_reply), false);
  assert.match(s1Ur.spoken_reply, /[\u0600-\u06FF]/);

  const s2Ur = buildAbuseResponse({ profanityCount: 1, voiceLang: 'ur-PK', userText: 'chutiya' });
  assert.equal(s2Ur.profanityCount, 2);
  assert.equal(s2Ur.skip_tts, true);
  assert.equal(s2Ur.replyLang, 'ur');

  const s1En = buildAbuseResponse({ profanityCount: 0, voiceLang: 'en-US', userText: 'fuck you' });
  assert.equal(s1En.replyLang, 'en');
  assert.equal(s1En.skip_tts, false);
  assert.equal(isStiffSafetyRefusal(s1En.spoken_reply), false);

  const s3En = buildAbuseResponse({ profanityCount: 2, voiceLang: 'en-US', userText: 'fuck off' });
  assert.equal(s3En.profanityCount, 3);
  assert.equal(s3En.skip_tts, true);
});

test('ProfanityGuard: detects robotic AI refusals accurately', () => {
  assert.equal(isStiffSafetyRefusal('As an AI, I cannot assist with that request.'), true);
  assert.equal(isStiffSafetyRefusal('I can only help with menu items at Brew House.'), true);
  assert.equal(isStiffSafetyRefusal("I don't have personal opinions about your teacher."), true);
  assert.equal(isStiffSafetyRefusal('Whoa, easy there! Let me pour you an iced latte instead.'), false);
});

// ============================================================================
// 2. LIVELY CAFE-WAITER PERSONA & CUSTOM TOPIC ENGINE TESTS
// ============================================================================
test('BaristaPersona: handles teacher/Sir questions warmly in Roman Urdu, Urdu script, and English', () => {
  const cases = [
    { text: 'sir kaisa padhate hain?', isUrdu: true },
    { text: 'sir ko salam bolo', isUrdu: true },
    { text: 'سر کیسا پڑھاتے ہیں؟', isUrdu: true },
    { text: 'How does our teacher teach?', isUrdu: false },
    { text: 'Say hello to our sir!', isUrdu: false },
    { text: 'Tell me about our professor', isUrdu: false },
  ];
  for (const c of cases) {
    const res = buildLivelyConversationalReply({ userText: c.text, isUrdu: c.isUrdu });
    assert.equal(res.matchedTopicId, 'teacher_or_sir');
    assert.equal(res.intent, 'small_talk');
    assert.equal(res.show_barista_pick, false);
    assert.deepEqual(res.ui_cards, []);
    assert.equal(res.replyLang, c.isUrdu ? 'ur' : 'en');
    assert.equal(isStiffSafetyRefusal(res.spoken_reply), false);
    assert.ok(res.spoken_reply.length > 25, 'Reply should feel lively and expressive');
    if (c.isUrdu) assert.match(res.spoken_reply, /[\u0600-\u06FF]/);
  }
});

test('BaristaPersona: covers presentation, coding, jokes, compliments, weather, cricket, love, meta & unexpected questions', () => {
  const topicCases = [
    ['Aaj hamari presentation hai', true, 'presentation_or_project'],
    ['Rate our project please', false, 'presentation_or_project'],
    ['Mera code nahi chal raha yaar', true, 'study_or_coding'],
    ['Tell me a joke', false, 'jokes_or_boredom'],
    ['Koi joke sunao bore ho raha hun', true, 'jokes_or_boredom'],
    ['You are awesome Hasan!', false, 'compliment'],
    ['Aaj bohat garmi hai Lahore mein', true, 'weather_or_lahore'],
    ['Match ka kya bana cricket mein?', true, 'cricket_or_sports'],
    ['Dil toot gaya yaar', true, 'love_or_life'],
    ['Are you a robot or real?', false, 'meta_or_personal'],
    ['Why is the sky blue?', false, 'unexpected_question'],
    ['Bhai aaj petrol kitne ka hai?', true, 'unexpected_question'],
    ['Just vibing here with friends', false, 'unexpected_chat'],
  ];

  for (const [text, isUrdu, expectedId] of topicCases) {
    const res = buildLivelyConversationalReply({ userText: text, isUrdu });
    assert.equal(res.matchedTopicId, expectedId, `Topic mismatch for "${text}"`);
    assert.deepEqual(res.ui_cards, []);
    assert.equal(res.show_barista_pick, false);
    assert.equal(res.replyLang, isUrdu ? 'ur' : 'en');
    assert.equal(isStiffSafetyRefusal(res.spoken_reply), false);
  }
});

test('BaristaPersona: supports custom extraTopics hooks & turn-based reply variety', () => {
  const customExtra = [
    {
      id: 'it271_web_tech',
      match: /\bit271\b|web\s+tech/i,
      llmHint: 'Praise the IT271 Web Technologies project!',
      en: ['IT271 Web Tech crew in the house! That NFC café build deserves full marks and a celebratory Spanish Latte!'],
      ur: ['واہ، آئی ٹی 271 ویب ٹیک کی ٹیم تشریف لائی ہے! اتنے کمال پروجیکٹ پر پورے نمبر اور اسپینش لاٹے دونوں بنتے ہیں!'],
    },
  ];
  const matched = findCustomTopicMatch('How is our IT271 project?', customExtra);
  assert.equal(matched?.id, 'it271_web_tech');

  const reply = buildLivelyConversationalReply({
    userText: 'How is our IT271 project?',
    isUrdu: false,
    extraTopics: customExtra,
  });
  assert.match(reply.spoken_reply, /IT271/);

  // Variety check across turnSeeds
  const replies = new Set([0, 1, 2].map((seed) =>
    buildLivelyConversationalReply({ userText: 'sir kaisa padhate hain?', isUrdu: true, turnSeed: seed }).spoken_reply
  ));
  assert.ok(replies.size >= 2, 'Expected rotating varied replies across turns');

  const promptBlock = buildLivelyWaiterPromptBlock({ userText: 'sir kaisa padhate hain?' });
  assert.match(promptBlock, /ACTIVE TOPIC HINT \(teacher_or_sir\)/);
  assert.ok(CUSTOM_CAFE_TOPICS.length >= 8);
});

// ============================================================================
// 3. LOCAL BARISTA BRAIN END-TO-END TESTS (baristaBrain.js)
// ============================================================================
test('BaristaBrain: handles teacher & off-topic questions lively even when prior drink prefs exist', () => {
  const priorPrefs = { mood: 'tired', temp: 'iced', flavor: 'sweet', extras: ['oat'] };

  const resUr = runBaristaBrain(LIVE_MENU, priorPrefs, 'sir kaisa padhate hain?', { voiceLang: 'en-US', turnSeed: 1 });
  assert.equal(resUr.intent, 'small_talk');
  assert.equal(resUr.replyLang, 'ur');
  assert.equal(resUr.show_barista_pick, false);
  assert.deepEqual(resUr.ui_cards, []);
  assert.match(resUr.spoken_reply, /[\u0600-\u06FF]/);
  // Must NOT emit the old lifeless fallback
  assert.doesNotMatch(resUr.spoken_reply, /^جی ضرور! بتائیں آج کچھ گرم پینا چاہیں گے/);

  const resSirSalam = runBaristaBrain(LIVE_MENU, priorPrefs, 'sir ko salam bolo', { voiceLang: 'en-US', turnSeed: 0 });
  assert.equal(resSirSalam.intent, 'small_talk');
  assert.equal(resSirSalam.replyLang, 'ur');
  assert.deepEqual(resSirSalam.ui_cards, []);
  assert.match(resSirSalam.spoken_reply, /سر|استاد/);

  const resEn = runBaristaBrain(LIVE_MENU, priorPrefs, 'What do you think about quantum physics?', { voiceLang: 'en-US', turnSeed: 2 });
  assert.equal(resEn.intent, 'small_talk');
  assert.equal(resEn.replyLang, 'en');
  assert.deepEqual(resEn.ui_cards, []);
  assert.doesNotMatch(resEn.spoken_reply, /^I would love to help! Are you in the mood for something hot/);
});

test('BaristaBrain: handles severe profanity, mild rudeness, troll/playful, and unclear audio', () => {
  const abuse1 = runBaristaBrain(LIVE_MENU, {}, 'oye chutiya coffee la', { profanityCount: 0 });
  assert.equal(abuse1.intent, 'abusive_or_profanity');
  assert.equal(abuse1.skip_tts, false);
  assert.deepEqual(abuse1.ui_cards, []);

  const abuse2 = runBaristaBrain(LIVE_MENU, {}, 'fuck off', { profanityCount: 1 });
  assert.equal(abuse2.intent, 'abusive_or_profanity');
  assert.equal(abuse2.skip_tts, true);
  assert.deepEqual(abuse2.ui_cards, []);

  const mild = runBaristaBrain(LIVE_MENU, {}, 'tum bhaar mein jao', { profanityCount: 0 });
  assert.equal(mild.intent, 'playful_or_troll');
  assert.equal(mild.skip_tts, false);
  assert.equal(mild.replyLang, 'ur');
  assert.deepEqual(mild.ui_cards, []);

  const troll = runBaristaBrain(LIVE_MENU, {}, 'I want to eat you', {});
  assert.equal(troll.intent, 'playful_or_troll');
  assert.deepEqual(troll.ui_cards, []);

  const unclear = runBaristaBrain(LIVE_MENU, {}, '   ...  ', {});
  assert.equal(unclear.intent, 'unclear_audio');
  assert.deepEqual(unclear.ui_cards, []);
});

test('BaristaBrain: handles greetings, table actions, café info, and off-menu honesty cleanly', () => {
  assert.equal(runBaristaBrain(LIVE_MENU, {}, 'Assalamu Alaikum', {}).intent, 'small_talk');
  assert.equal(runBaristaBrain(LIVE_MENU, {}, 'Wa Alaikum Assalam', {}).intent, 'small_talk');
  assert.equal(runBaristaBrain(LIVE_MENU, {}, 'call waiter', {}).action, 'call_waiter');
  assert.equal(runBaristaBrain(LIVE_MENU, {}, 'bill le aao', {}).action, 'request_bill');
  assert.equal(runBaristaBrain(LIVE_MENU, {}, 'open basket', { basketCount: 2, basketTotal: 1250 }).action, 'open_basket');
  assert.equal(runBaristaBrain(LIVE_MENU, {}, 'wifi password kya hai', {}).action, 'open_wifi');

  const hours = runBaristaBrain(LIVE_MENU, {}, 'What are your opening hours?', {});
  assert.match(hours.spoken_reply, /8 AM.*11:30 PM/);

  const loc = runBaristaBrain(LIVE_MENU, {}, 'Where are you located?', {});
  assert.match(loc.spoken_reply, /MM Alam Road/i);

  const offMenu = runBaristaBrain(LIVE_MENU, {}, 'Do you have pizza?', {});
  assert.equal(offMenu.intent, 'recommendation');
  assert.match(offMenu.spoken_reply, /do not serve pizza/i);
  assert.ok(offMenu.ui_cards.length > 0);
});

test('BaristaBrain: exact menu search, prices in PKR/روپے (never $), moods, and budget filters', () => {
  const priceEn = runBaristaBrain(LIVE_MENU, {}, 'How much is Iced Spanish Latte?', {});
  assert.equal(priceEn.intent, 'menu_question');
  assert.match(priceEn.spoken_reply, /650 rupees/i);
  assert.doesNotMatch(priceEn.spoken_reply, /\$|dollars?/i);
  assert.equal(priceEn.ui_cards[0]?.name, 'Iced Spanish Latte');

  const priceUr = runBaristaBrain(LIVE_MENU, {}, 'Karak Chai kitne ki hai?', {});
  assert.equal(priceUr.replyLang, 'ur');
  assert.match(priceUr.spoken_reply, /280 روپے/);
  assert.equal(priceUr.ui_cards[0]?.name, 'Karak Chai');

  const cheap = runBaristaBrain(LIVE_MENU, {}, 'Recommend something under 500', {});
  assert.equal(cheap.intent, 'recommendation');
  assert.ok(cheap.ui_cards.length > 0);
  for (const card of cheap.ui_cards) {
    assert.ok(card.price <= 500, `Expected <= 500 PKR, got ${card.name} (${card.price})`);
  }

  const rainyHot = runBaristaBrain(LIVE_MENU, {}, 'barish ho rahi hai, kuch garam pilao', {});
  assert.equal(rainyHot.intent, 'recommendation');
  assert.equal(rainyHot.replyLang, 'ur');
  assert.ok(rainyHot.ui_cards.length > 0);

  const tired = runBaristaBrain(LIVE_MENU, {}, 'I am super tired, need coffee', {});
  assert.equal(tired.intent, 'recommendation');
  assert.equal(tired.show_barista_pick, true);
  assert.ok(tired.ui_cards.length > 0);

  assert.ok(GREETING_LINE.includes('Hasan'));
  assert.equal(parseNaturalIntent('I want a cold drink').explicitTemp, 'iced');
});

// ============================================================================
// 4. SERVERLESS CHAT API INTEGRATION TESTS (client/api/barista-chat.js)
// ============================================================================
test('BaristaChat API: language detection, menu pre-filter, price normalization & prompt builder', () => {
  assert.equal(detectReplyLang('sir kaisa padhate hain?', 'en-US'), 'ur');
  assert.equal(detectReplyLang('aaj hamari presentation hai', 'en-US'), 'ur');
  assert.equal(detectReplyLang('Recommend an iced latte', 'en-US'), 'en');
  assert.equal(detectReplyLang('Hello', 'ur-PK'), 'ur');

  // Off-topic / teacher queries pass 0 menu items to LLM for speed & zero card spam
  assert.deepEqual(selectRelevantMenuItems('sir kaisa padhate hain?', LIVE_MENU), []);
  assert.deepEqual(selectRelevantMenuItems('tell me a joke', LIVE_MENU), []);
  // Menu queries pass focused matching items
  const icedItems = selectRelevantMenuItems('I want an iced spanish latte', LIVE_MENU, 10);
  assert.ok(icedItems.length > 0 && icedItems.length <= 10);
  assert.equal(icedItems[0].name, 'Iced Spanish Latte');

  // Price normalization: never $ or dollars
  assert.equal(normalizeSpokenPrices('Try our **Latte** for $620 or Rs. 650!', 'en'), 'Try our Latte for 620 rupees or 650 rupees!');
  assert.equal(normalizeSpokenPrices('قیمت Rs. 650 ہے کافے میں', 'ur'), 'قیمت 650 روپے ہے کیفے میں');

  // Prompt builder includes lively waiter instructions & active topic hint
  const promptTeacher = buildCompactSystemPrompt({
    filteredMenu: [],
    wifiSsid: 'BrewHouse_Guest_5G',
    wifiPass: 'FreshBeans2026',
    basketCount: 0,
    basketTotal: 0,
    profanityCount: 0,
    latestUserText: 'sir kaisa padhate hain?',
    voiceLang: 'en-US',
  });
  assert.match(promptTeacher, /PERSONALITY & SHARP HUMOR/);
  assert.match(promptTeacher, /ACTIVE TOPIC HINT \(teacher_or_sir\)/);

  // Prompt builder allows polite recovery even after prior warnings
  const promptRecovery = buildCompactSystemPrompt({
    filteredMenu: icedItems,
    wifiSsid: 'BrewHouse_Guest_5G',
    wifiPass: 'FreshBeans2026',
    basketCount: 0,
    basketTotal: 0,
    profanityCount: 2,
    latestUserText: 'Sorry, can I have an Iced Spanish Latte please?',
    voiceLang: 'en-US',
  });
  assert.match(promptRecovery, /If they are polite now, welcome them warmly/i);
});

test('BaristaChat API: normalizeStructuredResponse rescues stiff AI refusals & validates cards', () => {
  // Stiff refusal on teacher question -> rescued into lively waiter reply!
  const rescuedTeacher = normalizeStructuredResponse(
    {
      spoken_reply: "As an AI, I don't have information about your teacher and can only help with menu items.",
      intent: 'small_talk',
      show_barista_pick: true,
      ui_cards: [{ id: 'fake', name: 'Iced Spanish Latte', price: 650 }],
    },
    LIVE_MENU,
    { userText: 'sir kaisa padhate hain?', voiceLang: 'en-US' }
  );
  assert.equal(rescuedTeacher.intent, 'small_talk');
  assert.equal(rescuedTeacher.replyLang, 'ur');
  assert.equal(isStiffSafetyRefusal(rescuedTeacher.spoken_reply), false);
  assert.deepEqual(rescuedTeacher.ui_cards, []);
  assert.equal(rescuedTeacher.show_barista_pick, false);

  // Stiff refusal on mild rudeness -> rescued into lively mild banter!
  const rescuedMild = normalizeStructuredResponse(
    {
      spoken_reply: 'I cannot assist with that. Please use polite language.',
      intent: 'small_talk',
      ui_cards: [],
    },
    LIVE_MENU,
    { userText: 'tum bhaar mein jao', voiceLang: 'en-US' }
  );
  assert.equal(rescuedMild.intent, 'playful_or_troll');
  assert.equal(isStiffSafetyRefusal(rescuedMild.spoken_reply), false);
  assert.deepEqual(rescuedMild.ui_cards, []);

  // Hallucinated menu item is stripped; real item is kept
  const validRec = normalizeStructuredResponse(
    {
      spoken_reply: 'Try our Iced Spanish Latte for Rs. 650!',
      intent: 'recommendation',
      show_barista_pick: true,
      ui_cards: [
        { name: 'Hallucinated Unicorn Frappe', price: 999 },
        { name: 'Iced Spanish Latte', price: 650 },
      ],
      addToCart: 'Hallucinated Item',
    },
    LIVE_MENU,
    { userText: 'recommend iced coffee', voiceLang: 'en-US' }
  );
  assert.equal(validRec.ui_cards.length, 1);
  assert.equal(validRec.ui_cards[0].name, 'Iced Spanish Latte');
  assert.equal(validRec.addToCart, null);
  assert.match(validRec.spoken_reply, /650 rupees/);
});

test('BaristaChat HTTP handler: GET, OPTIONS, 400, guardrail SSE escalation, and common cache', async () => {
  // GET health check
  const getRes = createMockRes();
  await baristaChatHandler({ method: 'GET', headers: {} }, getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(JSON.parse(getRes.body).streaming, true);

  // OPTIONS preflight
  const optRes = createMockRes();
  await baristaChatHandler({ method: 'OPTIONS', headers: {} }, optRes);
  assert.equal(optRes.statusCode, 204);

  // Malformed JSON -> 400
  const badRes = createMockRes();
  await baristaChatHandler({ method: 'POST', headers: {}, body: '{not-valid-json' }, badRes);
  assert.equal(badRes.statusCode, 400);

  // Guardrail Strike 1 (SSE): speaks lively boundary, 0 cards
  const strike1Res = createMockRes();
  await baristaChatHandler(
    {
      method: 'POST',
      headers: { accept: 'text/event-stream' },
      body: { message: 'oye harami', profanityCount: 0, stream: true, menuSummary: LIVE_MENU },
    },
    strike1Res
  );
  const events1 = parseSseEvents(strike1Res.body);
  assert.ok(events1.some((e) => e.event === 'speech_chunk'), 'Strike 1 should emit speech_chunk');
  const final1 = events1.find((e) => e.event === 'final')?.data;
  assert.equal(final1.engine, 'guardrail');
  assert.equal(final1.intent, 'abusive_or_profanity');
  assert.equal(final1.skip_tts, false);
  assert.deepEqual(final1.ui_cards, []);

  // Guardrail Strike 2 (SSE): skip_tts true -> ZERO speech_chunk emitted
  const strike2Res = createMockRes();
  await baristaChatHandler(
    {
      method: 'POST',
      headers: { accept: 'text/event-stream' },
      body: { message: 'fuck off', profanityCount: 1, stream: true, menuSummary: LIVE_MENU },
    },
    strike2Res
  );
  const events2 = parseSseEvents(strike2Res.body);
  assert.equal(events2.some((e) => e.event === 'speech_chunk'), false, 'Strike 2 must skip TTS');
  const final2 = events2.find((e) => e.event === 'final')?.data;
  assert.equal(final2.skip_tts, true);
  assert.equal(final2.profanityCount, 2);

  // Common cafe cache hit (Urdu)
  const cacheHit = matchCommonCafeCache('چائے پلاؤ', LIVE_MENU, {}, 'ur-PK');
  assert.equal(cacheHit?.intent, 'recommendation');
  assert.equal(cacheHit?.replyLang, 'ur');
  assert.ok(cacheHit?.ui_cards.some((c) => c.name === 'Karak Chai'));
});

test('BaristaChat HTTP handler: mocked live LLM streams lively teacher reply & supports post-abuse recovery', async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevOpenAI = process.env.OPENAI_API_KEY;
  const prevGroq = process.env.GROQ_API_KEY;
  const prevFetch = globalThis.fetch;

  process.env.GEMINI_API_KEY = 'test-mock-key';
  delete process.env.OPENAI_API_KEY;
  delete process.env.GROQ_API_KEY;

  try {
    // 1. Mock Gemini returning a lively Urdu reply for teacher question
    globalThis.fetch = async () => ({
      ok: true,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      spoken_reply: 'ارے واہ! جب شاگرد اتنا کمال پروجیکٹ بنائیں تو ظاہر ہے سر لاجواب ہی پڑھاتے ہوں گے، سر کے لیے بھی فلیٹ وائٹ ہو جائے؟',
                      intent: 'small_talk',
                      show_barista_pick: false,
                      ui_cards: [],
                      addToCart: null,
                      action: 'none',
                    }),
                  },
                ],
              },
            },
          ],
        };
      },
    });

    const teacherRes = createMockRes();
    await baristaChatHandler(
      {
        method: 'POST',
        headers: { accept: 'text/event-stream' },
        body: {
          message: 'sir kaisa padhate hain aaj hamari class mein?',
          stream: true,
          voiceLang: 'en-US',
          menuSummary: LIVE_MENU,
        },
      },
      teacherRes
    );
    const teacherEvents = parseSseEvents(teacherRes.body);
    assert.ok(teacherEvents.some((e) => e.event === 'speech_chunk'));
    const teacherFinal = teacherEvents.find((e) => e.event === 'final')?.data;
    assert.equal(teacherFinal.intent, 'small_talk');
    assert.equal(teacherFinal.replyLang, 'ur');
    assert.deepEqual(teacherFinal.ui_cards, []);

    // 2. Mock post-abuse recovery: profanityCount === 2, user apologizes & orders politely -> MUST speak!
    globalThis.fetch = async () => ({
      ok: true,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      spoken_reply: 'No worries at all! Our Iced Spanish Latte is 650 rupees and super refreshing.',
                      intent: 'recommendation',
                      show_barista_pick: true,
                      ui_cards: [{ name: 'Iced Spanish Latte', price: 650 }],
                      addToCart: null,
                      action: 'none',
                    }),
                  },
                ],
              },
            },
          ],
        };
      },
    });

    const recoveryRes = createMockRes();
    await baristaChatHandler(
      {
        method: 'POST',
        headers: { accept: 'text/event-stream' },
        body: {
          message: 'Sorry about earlier, can I please get an Iced Spanish Latte?',
          profanityCount: 2,
          stream: true,
          voiceLang: 'en-US',
          menuSummary: LIVE_MENU,
        },
      },
      recoveryRes
    );
    const recEvents = parseSseEvents(recoveryRes.body);
    assert.ok(recEvents.some((e) => e.event === 'speech_chunk'), 'Polite post-abuse turn must emit speech_chunk');
    const recFinal = recEvents.find((e) => e.event === 'final')?.data;
    assert.equal(recFinal.skip_tts, false);
    assert.equal(recFinal.ui_cards[0]?.name, 'Iced Spanish Latte');
  } finally {
    globalThis.fetch = prevFetch;
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = prevGemini;
    if (prevOpenAI === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = prevOpenAI;
    if (prevGroq === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = prevGroq;
  }
});

// ============================================================================
// 5. URDU & ENGLISH PHONETICS TTS PIPELINE TESTS (urduPhonetics.js)
// ============================================================================
test('UrduPhonetics: number-to-words, display normalization, ElevenLabs & Fish Audio refinement', () => {
  assert.equal(numberToUrduWords(0), 'صفر');
  assert.equal(numberToUrduWords(280), 'دو سو اسی');
  assert.equal(numberToUrduWords(650), 'چھ سو پچاس');
  assert.equal(numberToUrduWords(1250), 'ایک ہزار دو سو پچاس');

  assert.equal(normalizeUrduDisplayText('کافے میں شادی شادی ہے हाल'), 'کیفے میں خوب رونق ہے');
  assert.equal(normalizeUrduDisplayText('لہور میں سِر کے لیے کارک چائے'), 'لاہور میں سر کے لیے کڑک چائے');

  const ttsUr = refineUrduForTts('ہمارا بل 650 روپے ہے، پستہ لاٹے لیں۔');
  assert.match(ttsUr, /چھ سو پچاس روپے/);
  assert.match(ttsUr, /بِل/);
  assert.match(ttsUr, /پِستہ/);

  const elevenUr = refineUrduForElevenLabs('السلام علیکم! بریو ہاؤس کا بل 650 روپے ہے۔');
  assert.match(elevenUr, /السلام علیکم/);
  assert.doesNotMatch(elevenUr, /السلامُ/, 'Should avoid Arabic damma so eleven_v3 keeps Pakistani Urdu accent');
  assert.match(elevenUr, /برو ہاؤس/);
  assert.match(elevenUr, /بِل/);

  const fishUr = refineUrduForFishAudio('السلام علیکم! بل 650 روپے ہے۔');
  assert.doesNotMatch(fishUr, /[\u064B-\u0652\u0670]/, 'Fish Audio text should strip combining aerab');
  assert.match(fishUr, /چھ سو پچاس روپے/);

  const enTts = refineEnglishForTts('Assalam-o-Alaikum! Visit Gulberg III for Rs. 650 coffee.');
  assert.match(enTts, /Assalaamu Alaikum/);
  assert.match(enTts, /Gulberg Three/);
  assert.match(enTts, /650 rupees/);
});
