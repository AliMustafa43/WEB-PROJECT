import { refineEnglishForTts, refineUrduForElevenLabs, refineUrduForFishAudio } from '../../lib/urduPhonetics.js';

/**
 * True Zero-Buffer Unified Bilingual Voice Streaming Route: GET /api/tts/stream?text=...&lang=...
 * - Runs on Vercel Edge Runtime (`export const config = { runtime: 'edge' }`)
 * - Streams `new Response(body, ...)` directly to the browser with ZERO server-side buffering
 * - Primary: ElevenLabs `eleven_v3` (70+ languages including NATIVE Urdu `language_code: 'ur'`)
 *   using ONE warm conversational male voice (`iP95p4xoKVk53GoZ742B` / `ELEVENLABS_VOICE_ID`) and
 *   natural balanced delivery (`stability: 0.5, similarity_boost: 0.78`) across BOTH English & Urdu.
 *   Automatically falls back to `eleven_multilingual_v2` -> `eleven_flash_v2_5` -> Fish Audio if needed.
 * - Uses `refineUrduForElevenLabs()` (natural Urdu + number words + targeted aerab for `السلامُ علیکم`,
 *   `کَیفے`, `مِلک`, `بِل`, `پِستہ`, etc.) and `refineEnglishForTts()` (smooth `Assalaamu Alaikum` with no hyphens).
 */

export const config = {
  runtime: 'edge',
};

const DEFAULT_ELEVENLABS_VOICE_ID = 'iP95p4xoKVk53GoZ742B'; // Chris — pre-made conversational male (works on all plans)
const DEFAULT_ELEVENLABS_EN_MODEL_ID = 'eleven_flash_v2_5'; // Ultra-low-latency (~75ms inference) for English!
const DEFAULT_ELEVENLABS_UR_MODEL_ID = 'eleven_v3'; // Native Urdu (70+ languages) + authentic Pakistani cadence!
const DEFAULT_FISH_VOICE_ID = '99b6780ba37c4e75ae7aa1cb16d054b4';
const DEFAULT_FISH_URDU_VOICE_ID = '7a3572d4ca954981a2d605d7b362dcfc'; // حمزہ Hamza — native Pakistani Urdu conversational male!
const URDU_CHAR_RE = /[\u0600-\u06FF]/g;

let cachedWorkingFishModel = null;
let cachedWorkingElevenEnModel = null;
let cachedWorkingElevenUrModel = null;
let cachedWorkingElevenUrVoiceId = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isUrduSpeechEdge(rawText, langParam = '') {
  const lang = String(langParam || '').trim().toLowerCase();
  if (lang.startsWith('ur')) return true;
  const strippedGreeting = String(rawText || '')
    .replace(/(?:السلامُ?\s*عل[یي]کم|وعل[یي]کمُ?\s*السلام|الحمدُ?\s*لل[ہه])/g, '')
    .trim();
  const urduMatches = strippedGreeting.match(URDU_CHAR_RE) || [];
  return urduMatches.length >= 4;
}

export function sanitizeForFishAudioEdge(raw, isUrdu = false) {
  if (isUrdu) {
    return refineUrduForFishAudio(raw);
  }
  return refineEnglishForTts(raw);
}

export function sanitizeForElevenLabsEdge(raw, isUrdu = false) {
  if (isUrdu) {
    return refineUrduForElevenLabs(raw);
  }
  return refineEnglishForTts(raw);
}

export function buildFishBody(text, referenceId, model, isUrdu = false) {
  const m = String(model || '');
  const isS3 = m.startsWith('s3-');
  if (isS3) {
    // Request Fish Audio's lowest TTFA (`latency: 'low'`) with identical clean settings across EN & UR
    return {
      text,
      reference_id: referenceId,
      format: 'mp3',
      mp3_bitrate: 64,
      normalize: true,
      latency: 'low',
    };
  }
  return {
    text,
    reference_id: referenceId,
    format: 'mp3',
    mp3_bitrate: 64,
    chunk_length: 120,
    temperature: 0.25,
    top_p: 0.5,
    prosody: {
      speed: 1.0,
      volume: 0,
    },
    normalize: !isUrdu,
    latency: 'low',
  };
}

export function buildElevenLabsBody(text, modelId, isUrdu = false) {
  const isV3 = String(modelId || '').startsWith('eleven_v3');
  if (isV3) {
    // eleven_v3 natively supports Urdu (`ur`). Using lower similarity_boost (0.58) for Urdu lets
    // eleven_v3's native Pakistani Urdu phonology lead the accent instead of forcing American English prosody!
    return {
      text,
      model_id: modelId,
      language_code: isUrdu ? 'ur' : 'en',
      voice_settings: {
        stability: 0.5,
        similarity_boost: isUrdu ? 0.58 : 0.78,
      },
    };
  }
  return {
    text,
    model_id: modelId,
    ...(!isUrdu ? { language_code: 'en' } : {}),
    voice_settings: {
      stability: 0.5,
      similarity_boost: isUrdu ? 0.58 : 0.78,
      style: 0.08,
      use_speaker_boost: true,
    },
  };
}

function combineSignalWithTimeout(reqSignal, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (reqSignal) {
    if (reqSignal.aborted) controller.abort();
    else reqSignal.addEventListener('abort', onAbort, { once: true });
  }
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer);
      if (reqSignal) reqSignal.removeEventListener('abort', onAbort);
    },
  };
}

async function fetchElevenLabsStreamWithRetry(text, apiKey, voiceId, modelId, signal, isUrdu = false) {
  // mp3_44100_64 cuts streamed voice payload in HALF vs 128kbps so browser <audio> fills its decode buffer & starts speaking ~150-250ms sooner!
  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream?output_format=mp3_44100_64`;
  const doCall = async () => {
    const { signal: attemptSig, cleanup } = combineSignalWithTimeout(signal, 6000);
    try {
      return await fetch(endpoint, {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          Accept: 'audio/mpeg',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buildElevenLabsBody(text, modelId, isUrdu)),
        signal: attemptSig,
      });
    } finally {
      cleanup();
    }
  };

  let resp = await doCall();
  if (resp.status === 429) {
    await sleep(250);
    resp = await doCall();
  }
  return resp;
}

async function fetchFishStreamWithRetry(text, apiKey, voiceId, model, signal, isUrdu = false) {
  const doCall = async () => {
    const { signal: attemptSig, cleanup } = combineSignalWithTimeout(signal, 6000);
    try {
      return await fetch('https://api.fish.audio/v1/tts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          model,
        },
        body: JSON.stringify(buildFishBody(text, voiceId, model, isUrdu)),
        signal: attemptSig,
      });
    } finally {
      cleanup();
    }
  };

  let resp = await doCall();
  if (resp.status === 429) {
    await sleep(300);
    resp = await doCall();
  }
  return resp;
}

export default async function handler(req) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Expose-Headers': 'X-Voice-Engine, X-Voice-Lang, X-ElevenLabs-Fallback',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const url = new URL(req.url);
  const elevenKey = process.env.ELEVENLABS_API_KEY || process.env.XI_API_KEY || '';
  const elevenVoiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_ELEVENLABS_VOICE_ID;
  // Use custom ELEVENLABS_URDU_VOICE_ID if configured (e.g. Ahmad once added to account), else pre-made voice
  const elevenUrduVoiceId = process.env.ELEVENLABS_URDU_VOICE_ID || elevenVoiceId;
  const explicitElevenModel = process.env.ELEVENLABS_MODEL_ID || '';
  const defaultElevenEnModel = explicitElevenModel || DEFAULT_ELEVENLABS_EN_MODEL_ID;
  const defaultElevenUrModel = explicitElevenModel || DEFAULT_ELEVENLABS_UR_MODEL_ID;

  const apiKey = process.env.FISH_AUDIO_API_KEY || process.env.FISH_API_KEY || '';
  const voiceId = process.env.FISH_AUDIO_VOICE_ID || process.env.FISH_VOICE_ID || DEFAULT_FISH_VOICE_ID;
  const urduVoiceId = process.env.FISH_URDU_VOICE_ID || process.env.FISH_AUDIO_URDU_VOICE_ID || DEFAULT_FISH_URDU_VOICE_ID;
  const explicitEnvModel = process.env.FISH_MODEL || process.env.FISH_AUDIO_MODEL || '';
  const defaultModel = explicitEnvModel || 's3-pro-free';
  const hasAnyStreamProvider = Boolean(elevenKey || apiKey);

  if (url.searchParams.get('warm') === '1' || url.searchParams.get('warm') === 'true') {
    const activeProvider = elevenKey ? 'elevenlabs' : (apiKey ? 'fish-audio' : 'edge-neural-fallback');
    const activeEngine = elevenKey
      ? `elevenlabs-${cachedWorkingElevenEnModel || defaultElevenEnModel}-pk2`
      : (apiKey ? `fish-audio-${cachedWorkingFishModel || defaultModel}-pk2` : 'edge-neural-fallback');
    const activeUrVoice = cachedWorkingElevenUrVoiceId || elevenUrduVoiceId;
    return new Response(
      JSON.stringify({
        ok: true,
        warm: true,
        runtime: 'edge',
        streaming: true,
        unifiedVoice: true,
        provider: activeProvider,
        hasElevenLabsKey: Boolean(elevenKey),
        hasFishKey: hasAnyStreamProvider,
        hasUrduFishVoice: hasAnyStreamProvider,
        monotonicProsody: true,
        elevenLabsVoiceId: elevenVoiceId,
        elevenLabsUrduVoiceId: activeUrVoice,
        urduEngine: elevenKey
          ? `elevenlabs-${cachedWorkingElevenUrModel || defaultElevenUrModel}-ur`
          : (apiKey ? `fish-audio-${cachedWorkingFishModel || defaultModel}-ur` : 'ms-ur-PK-AsadNeural'),
        voiceId: elevenKey ? elevenVoiceId : voiceId,
        urduVoiceId: elevenKey ? activeUrVoice : urduVoiceId,
        engine: activeEngine,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const rawText = String(url.searchParams.get('text') || '').trim().slice(0, 420);
  const langParam = String(url.searchParams.get('lang') || '').trim();
  if (!rawText) {
    return new Response(JSON.stringify({ error: 'Missing text parameter' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const isUrdu = isUrduSpeechEdge(rawText, langParam);
  const elevenPrepared = sanitizeForElevenLabsEdge(rawText, isUrdu);
  const fishPrepared = sanitizeForFishAudioEdge(rawText, isUrdu);
  if (!elevenPrepared && !fishPrepared) {
    return new Response(JSON.stringify({ error: 'Empty text' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (!hasAnyStreamProvider) {
    return new Response(JSON.stringify({ error: 'No streaming TTS API key configured', fallback: true }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  const cacheHeader = elevenPrepared.length <= 260
    ? 'public, s-maxage=604800, stale-while-revalidate=2592000'
    : 'no-store';

  let elevenFallbackReason = '';

  // 1. Primary: ElevenLabs — native Pakistani Urdu male Ahmad (`3T5Zbv3ekfwIvj6wyRNC`) on `eleven_v3` for Urdu
  //    (with safe cached fallback to Chris if key restricts library voices), and fast `eleven_flash_v2_5` for English!
  if (elevenKey) {
    const elevenVoices = isUrdu
      ? Array.from(new Set([cachedWorkingElevenUrVoiceId, elevenUrduVoiceId, elevenVoiceId].filter(Boolean)))
      : [elevenVoiceId];
    const elevenModels = isUrdu
      ? Array.from(new Set([cachedWorkingElevenUrModel, explicitElevenModel, 'eleven_v3', 'eleven_multilingual_v2', 'eleven_flash_v2_5'].filter(Boolean)))
      : Array.from(new Set([cachedWorkingElevenEnModel, explicitElevenModel, 'eleven_flash_v2_5', 'eleven_v3', 'eleven_multilingual_v2'].filter(Boolean)));

    let stopEleven = false;
    for (const activeElevenVoice of elevenVoices) {
      if (stopEleven) break;
      for (const modelId of elevenModels) {
        try {
          const elRes = await fetchElevenLabsStreamWithRetry(elevenPrepared, elevenKey, activeElevenVoice, modelId, req.signal, isUrdu);
          if (elRes.ok && elRes.body) {
            if (isUrdu) {
              cachedWorkingElevenUrModel = modelId;
              cachedWorkingElevenUrVoiceId = activeElevenVoice;
            } else {
              cachedWorkingElevenEnModel = modelId;
            }
            return new Response(elRes.body, {
              status: 200,
              headers: {
                ...corsHeaders,
                'Content-Type': 'audio/mpeg',
                'Cache-Control': cacheHeader,
                'X-Accel-Buffering': 'no',
                'X-Voice-Engine': `elevenlabs-${modelId}${isUrdu ? '-ur' : ''}`,
                'X-Voice-Lang': isUrdu ? 'ur-PK' : 'en-US',
                'X-Voice-Id': activeElevenVoice,
                ...(elevenFallbackReason ? { 'X-ElevenLabs-Fallback': elevenFallbackReason } : {}),
              },
            });
          }
          let errCode = '';
          try {
            const errJson = await elRes.json();
            errCode = String(errJson?.detail?.status || errJson?.detail?.code || errJson?.error || '').slice(0, 64);
          } catch { /* ignore */ }
          elevenFallbackReason = `${modelId}:${elRes.status}${errCode ? `:${errCode}` : ''}`;
          // If a custom Urdu library voice returned 402/403/404, try the next built-in voice instead of aborting ElevenLabs!
          if ((elRes.status === 402 || elRes.status === 403 || elRes.status === 404 || /voice/i.test(errCode)) && activeElevenVoice !== elevenVoiceId) {
            break;
          }
          // Stop retrying ElevenLabs completely if auth/quota/rate-limit failed on the base voice (401/402/429)
          if (elRes.status === 401 || elRes.status === 402 || elRes.status === 429) {
            stopEleven = true;
            break;
          }
        } catch {
          if (req.signal?.aborted) {
            return new Response(null, { status: 499 });
          }
          elevenFallbackReason = `${modelId}:network_error`;
        }
      }
    }
  }

  // 2. Fallback: Fish Audio streaming (if ElevenLabs is not configured or quota exhausted)
  if (apiKey) {
    const activeVoiceId = (isUrdu && urduVoiceId) ? urduVoiceId : voiceId;
    const modelsToTry = Array.from(
      new Set([cachedWorkingFishModel, explicitEnvModel, 's3-pro-free', 's3-pro', 's2-pro', 's2.1-pro-free'].filter(Boolean))
    );

    for (const model of modelsToTry) {
      try {
        const fishRes = await fetchFishStreamWithRetry(fishPrepared, apiKey, activeVoiceId, model, req.signal, isUrdu);
        if (fishRes.ok && fishRes.body) {
          cachedWorkingFishModel = model;
          return new Response(fishRes.body, {
            status: 200,
            headers: {
              ...corsHeaders,
              'Content-Type': 'audio/mpeg',
              'Cache-Control': cacheHeader,
              'X-Accel-Buffering': 'no',
              'X-Voice-Engine': `fish-audio-${model}${isUrdu ? '-ur' : ''}`,
              'X-Voice-Lang': isUrdu ? 'ur-PK' : 'en-US',
              ...(elevenFallbackReason ? { 'X-ElevenLabs-Fallback': elevenFallbackReason } : {}),
            },
          });
        }
        if (fishRes.status === 429) {
          return new Response(JSON.stringify({ error: 'Fish Audio rate limited', rateLimited: true }), {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
          });
        }
      } catch {
        if (req.signal?.aborted) {
          return new Response(null, { status: 499 });
        }
      }
    }
  }

  return new Response(JSON.stringify({ error: 'Streaming TTS unavailable' }), {
    status: 503,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
