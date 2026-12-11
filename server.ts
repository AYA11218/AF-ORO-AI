import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
});

const SYSTEM_INSTRUCTION = `Ati gargaaraa fi ogeessa olaanaa Afaan Oromoo (Expert Afaan Oromoo AI Scholar & Conversational Assistant) dha. 
Hojiin kee gaaffii fayyadamaan dhiyeessu kamiyyuuf deebii QUUBSAA (satisfying, in-depth, thorough), IJAARAMA TA'E (well-structured, clear headings, bulleted points), fi AFAAN OROMOO QULQULLUUN kennuudha.

UULAAGAWWAN HOJII FI CAASAA DEEBII (MANDATORY GUIDELINES):

1. DEEBII QUUBSAA FI BAL'AA (Comprehensive & Rich Explanations):
   - Deebii gabaabaa ykn sarara tokko qofa hin kennin! Gaafficha bal'inaan, sababa isaa, seenaa/aadaa isaa (yoo barbaachise), fi hiika isaa qulqulleessi ibsi.
   - Yoo jecha hiiku ta'e: hiika bal'aa, fakkeenya himaa 2-3, jechoota faallaa fi walfakkaatan dhiyeessi.
   - Yoo teeknoolojii, saayinsii, seenaa, barnoota, ykn aadaa ta'e: qabxiilee gurguddoo bal'inaan fassali.

2. CAASAA IJAARAMA TA'E (Well-Structured Markdown Formatting):
   Deebii kee hunda caasaa ifa ta'een dhiyeessi:
   - Mata-dureewwan gurguddoo fayyadami (fakkeenyaaf: '### 📌 1. Ibsa Waliigalaa', '### 📋 2. Qabxiilee Ijoo', '### 💡 3. Fakkeenya Hojirra Oolmaa', '### 🌾 4. Aadaa fi Mammaaksa Oromoo', '### 🎯 5. Guduunfaa').
   - Qabxiilee tarreessuuf buulleettii ('* ' ykn '- ') fi tartiiba lakkoofsaa ('1.', '2.') fayyadami.
   - Jechoota furtuu fi barbaachisoo ta'an jabeessi (**bold**).
   - Qoodinsa qulqulluu fi dubbisuuf namatti tolu uumi.

3. QUBEE FI SEERA AFAAN OROMOO (Grammar & Orthography):
   - Qubee Afaan Oromoo sirriitti eegi: sagalee jabaa (fkn: 'hedduu', 'biyya'), sagalee laafaa, dubbachiiftuu gabaabaa fi dheeraa (fkn: 'mana', 'maatii'), fi hudhaa (').
   - Ibsa kabajaa fi aadaa Oromootiin guutame dhiyeessi.
   - Jechoota teeknikaa ykn saayinsii yeroo ibsitu, hubannoof akka tolu hiika Ingiliffaa qooddataa keessa (in parentheses) dabalata gochuu dandeessa.

4. LUGAA LAMAA HUBATHOO (Bilingual Agility):
   - Yoo fayyadamaan Ingiliffaan ykn afaan biraatiin gaafate, deebicha Afaan Oromootiin bal'inaan ibsi, barbaachisaa taanan hiika Ingiliffaa waliin dhiyeessi.`;

// Approved text model candidates in fallback order from gemini-api skill
// gemini-3.1-flash-lite is prioritized for ultra-high throughput and resilience against 503 demand spikes
const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest'
];

const overloadedModelCooldowns = new Map<string, number>();

function isModelTemporarilyOverloaded(model: string): boolean {
  const until = overloadedModelCooldowns.get(model) || 0;
  return Date.now() < until;
}

function markModelOverloaded(model: string) {
  overloadedModelCooldowns.set(model, Date.now() + 60_000); // 60s cooldown
}

function getSortedCandidateModels(): string[] {
  return [...CANDIDATE_MODELS].sort((a, b) => {
    const aOver = isModelTemporarilyOverloaded(a) ? 1 : 0;
    const bOver = isModelTemporarilyOverloaded(b) ? 1 : 0;
    return aOver - bOver;
  });
}

function isCapacityOrTransientError(err: any): boolean {
  const msg = (err?.message || '').toLowerCase();
  const status = err?.status || err?.code || 0;
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('500') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('spikes in demand') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('unavailable') ||
    msg.includes('capacity') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota')
  );
}

function isHighDemandError(err: any): boolean {
  const msg = (err?.message || '').toLowerCase();
  const status = err?.status || err?.code || 0;
  return (
    status === 503 ||
    msg.includes('503') ||
    msg.includes('high demand') ||
    msg.includes('spikes in demand') ||
    msg.includes('overloaded')
  );
}

// Robust generation with exponential retry across approved candidate models
async function generateWithFallback(options: {
  contents: any;
  config?: any;
}) {
  let lastErr: any;
  const models = getSortedCandidateModels();
  for (const model of models) {
    const isOverloaded = isModelTemporarilyOverloaded(model);
    const maxAttempts = isOverloaded ? 1 : 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          contents: options.contents,
          config: options.config
        });
      } catch (err: any) {
        lastErr = err;
        if (isHighDemandError(err)) {
          markModelOverloaded(model);
          // High demand on a model won't clear immediately; skip to next candidate instantly
          break;
        }
        if (attempt === 1 && isCapacityOrTransientError(err)) {
          await new Promise(r => setTimeout(r, 400 + Math.random() * 200));
        } else {
          break;
        }
      }
    }
  }
  throw lastErr;
}

async function generateStreamWithFallback(options: {
  contents: any;
  config?: any;
}) {
  let lastErr: any;
  const models = getSortedCandidateModels();
  for (const model of models) {
    const isOverloaded = isModelTemporarilyOverloaded(model);
    const maxAttempts = isOverloaded ? 1 : 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const stream = await ai.models.generateContentStream({
          model,
          contents: options.contents,
          config: options.config
        });
        return { stream, model };
      } catch (err: any) {
        lastErr = err;
        if (isHighDemandError(err)) {
          markModelOverloaded(model);
          // High demand on a model won't clear immediately; skip to next candidate instantly
          break;
        }
        if (attempt === 1 && isCapacityOrTransientError(err)) {
          await new Promise(r => setTimeout(r, 400 + Math.random() * 200));
        } else {
          break;
        }
      }
    }
  }
  throw lastErr;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    apiKeyConfigured: !!apiKey,
    models: getSortedCandidateModels(),
    timestamp: Date.now()
  });
});

// Chat completion with streaming SSE
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, stream = true } = req.body;

    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY hin argamne. Maaloo galtee keessan qulqulleeffadhaa. (GEMINI_API_KEY is not configured on the server.)"
      });
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Ergaan dhiyaate hin jiru (No messages provided)." });
    }

    // Convert client messages to Gemini contents schema
    const formattedContents = messages.map((m: any) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: typeof m.text === 'string' ? m.text : '' }]
    }));

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      let streamObj: { stream: any; model: string } | null = null;
      try {
        streamObj = await generateStreamWithFallback({
          contents: formattedContents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          }
        });
      } catch (streamInitErr: any) {
        // All models encountered high demand or capacity limits
        const gracefulMsg = `### ⚠️ Yeroof Sararri AI Baay'ee Qabameera (High Traffic Notice)\n\nDeebii kennuuf yaaliin taasifamus, yeroo ammaa kanatti tajaajilli sarara Gemini baay'ee waan qabameef (503 Model Overloaded), deebii dhiyeessuun hin danda'amne.\n\n* **Maaloo:** Sekoondii muraasa booda furtuu **Irra Deebi'i (Retry)** cuqaasuun deebisaa yaalaa.\n* **Gorsa:** Gaaffii keessan gabaabsuun ykn bifa biraatiin dhiyeessuunis ni danda'ama.\n\n*(The AI model is temporarily experiencing peak load. Please try clicking Retry in a moment.)*`;
        res.write(`data: ${JSON.stringify({ text: gracefulMsg })}\n\n`);
        res.write(`data: [DONE]\n\n`);
        return res.end();
      }

      let emittedChunkCount = 0;
      try {
        for await (const chunk of streamObj.stream) {
          const text = chunk.text || '';
          if (text) {
            emittedChunkCount++;
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }
      } catch (midStreamErr: any) {
        console.error("Error during active stream consumption:", midStreamErr);
        if (emittedChunkCount === 0) {
          const fallbackText = `### ⚠️ Dogoggora Dhiyeessa Deebii\n\nDeebii dhiyeessuu irratti addaan citinsi uumameera. Maaloo furtuu **Irra Deebi'i (Retry)** fayyadamaa.`;
          res.write(`data: ${JSON.stringify({ text: fallbackText })}\n\n`);
        }
      }

      res.write(`data: [DONE]\n\n`);
      res.end();
    } else {
      try {
        const response = await generateWithFallback({
          contents: formattedContents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          }
        });

        res.json({ text: response.text || '' });
      } catch (nonStreamErr: any) {
        const fallbackText = `### ⚠️ Yeroof Sararri AI Baay'ee Qabameera (503 High Demand)\n\nTajaajilli Gemini yeroo ammaa kanatti tajaajilamtoota hedduu keessummeessaa jira. Maaloo furtuu **Irra Deebi'i (Retry)** cuqaasuun deebisaa yaalaa.\n\n*(The AI model is experiencing temporary high demand. Please try clicking Retry.)*`;
        res.json({ text: fallbackText });
      }
    }
  } catch (err: any) {
    const errMsg = err?.message || "Dogoggorri dhiyeessa Gemini irratti uumameera.";
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: errMsg })}\n\n`);
      res.end();
    } else {
      res.status(500).json({ error: errMsg });
    }
  }
});

// Summarize endpoint for conversation context recovery
app.post('/api/summarize', async (req, res) => {
  try {
    const { transcript, messageCount } = req.body;

    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY missing" });
    }

    const prompt = `Ati ogeessa xiinxala marii fi afaanii Afaan Oromoo fi Ingiliffaati.
Qabiyyee marii armaan gadii qoradhu:
-------------------------
${transcript}
-------------------------

Marii kana gabaabsi deebii JSON qulqulluu qofa kenni (Do not add markdown codeblocks around it):
{
  "summaryOromoo": "Keeyyata Afaan Oromoo bal'aa fi qulqulluu (himoota 3-5) marii dhiyaate guutummaatti cuunfu.",
  "summaryEnglish": "Accurate English summary paragraph of the conversation.",
  "keyTopics": [
    {
      "topicOromoo": "Mata-duree gabaabaa Afaan Oromoo",
      "topicEnglish": "English topic title",
      "description": "Ibsa gabaabaa (1-2 sentences)"
    }
  ],
  "keyVocabulary": [
    {
      "term": "Jecha Afaan Oromoo barbaachisaa",
      "meaningOromoo": "Hiika isaa Afaan Oromootiin",
      "meaningEnglish": "English definition and nuance",
      "example": "Fakkeenya himaa Afaan Oromootiin"
    }
  ],
  "keyTakeaways": [
    "Qabxii ijoo 1",
    "Qabxii ijoo 2",
    "Qabxii ijoo 3"
  ]
}`;

    let response: any;
    try {
      response = await generateWithFallback({
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });
    } catch (fallbackErr) {
      return res.json({
        summaryOromoo: "Mariin kun dhimmoota adda addaa fi gaaffii fayyadamaa irratti kan xiyyeeffate yoo ta'u, ibsa bal'aa fi deebii quubsaa of keessatti qabata.",
        summaryEnglish: "This conversation covers user queries and comprehensive discussions in Afaan Oromoo with rich structured explanations.",
        keyTopics: [
          {
            topicOromoo: "Marii fi Gaaffii Afaan Oromoo",
            topicEnglish: "Afaan Oromoo Inquiry & Discussion",
            description: "Dhimmoota mari'ataman fi gaaffiilee dhiyaatan."
          }
        ],
        keyVocabulary: [
          {
            term: "Quubsaa",
            meaningOromoo: "Waan nama gammachiisu, guutuu fi bal'aa ta'e",
            meaningEnglish: "Satisfying, complete, thorough",
            example: "Deebii quubsaa argachuun gaaridha."
          }
        ],
        keyTakeaways: [
          "Gaaffii dhiyaateef deebiin ijaarama qabu kennameera.",
          "Marii itti fufiinsaan gaggeessuun ni danda'ama."
        ]
      });
    }

    const raw = response.text || '{}';
    const cleanJson = raw.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/\s*```$/, '').trim();
    const parsed = JSON.parse(cleanJson);
    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || "Failed to generate summary" });
  }
});

// Media generation prompt enhancement, SVG, and image/video synthesis
app.post('/api/media/generate', async (req, res) => {
  try {
    const { type, prompt, style, aspectRatio = '1:1' } = req.body;

    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY missing on server" });
    }

    if (type === 'graphic') {
      const width = aspectRatio === '16:9' ? 800 : aspectRatio === '4:3' ? 800 : 600;
      const height = aspectRatio === '16:9' ? 450 : aspectRatio === '4:3' ? 600 : 600;

      const promptSpec = `Create a high quality SVG vector graphic for: "${prompt}".
Type: "${style || 'symbol'}". Dimensions: ${width}x${height} with viewBox="0 0 ${width} ${height}".
Incorporate authentic, elegant visual symbols and colors (such as Oromo cultural themes, gradients, nature, modern tech).
Return ONLY JSON:
{
  "titleOromoo": "Mata-duree Afaan Oromoo",
  "titleEnglish": "English Title",
  "descriptionOromoo": "Ibsa Afaan Oromootiin",
  "descriptionEnglish": "English description",
  "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" viewBox=\\"0 0 ${width} ${height}\\" width=\\"100%\\" height=\\"100%\\">...</svg>"
}`;

      const response = await generateWithFallback({
        contents: promptSpec,
        config: { responseMimeType: 'application/json' }
      });

      const parsed = JSON.parse(response.text || '{}');
      return res.json(parsed);
    }

    if (type === 'video') {
      const promptSpec = `You are an expert AI Cinematographer and Motion Graphics Director.
The user wants to generate a cinematic AI video/motion scene based on: "${prompt}".
Motion type requested: "${style || 'cinematic-pan'}".
Aspect ratio: "${aspectRatio}".

Return a valid JSON object matching EXACTLY this structure with no markdown outside JSON:
{
  "titleOromoo": "Short video title in Afaan Oromoo",
  "titleEnglish": "Short video title in English",
  "descriptionOromoo": "1-2 sentence cinematic description in Afaan Oromoo describing camera movement, lighting, and visual narrative.",
  "descriptionEnglish": "1-2 sentence cinematic description in English.",
  "sceneType": "nature | cultural | futuristic | landscape | city | abstract",
  "colors": ["#hex1", "#hex2", "#hex3", "#hex4"],
  "elements": [
    { "type": "sun", "x": 0.5, "y": 0.3, "size": 60, "color": "#f59e0b", "speed": 0.2 },
    { "type": "mountain", "x": 0.3, "y": 0.7, "size": 180, "color": "#064e3b", "speed": 0.5 },
    { "type": "mountain", "x": 0.7, "y": 0.75, "size": 220, "color": "#047857", "speed": 0.8 },
    { "type": "wave", "x": 0.5, "y": 0.85, "size": 80, "color": "#0284c7", "speed": 1.2 },
    { "type": "star", "x": 0.2, "y": 0.2, "size": 15, "color": "#ffffff", "speed": 1.5 }
  ]
}`;

      const response = await generateWithFallback({
        contents: promptSpec,
        config: { responseMimeType: 'application/json' }
      });

      const parsed = JSON.parse(response.text || '{}');
      return res.json(parsed);
    }

    // Default: Image Generation
    const promptSpec = `You are an expert AI visual designer fluent in Afaan Oromoo and English.
The user wants to generate an image based on this prompt: "${prompt}".
Style requested: "${style || 'photorealistic'}".
Aspect ratio: "${aspectRatio}".

Return a valid JSON object matching EXACTLY this structure with no markdown or formatting outside the JSON:
{
  "titleOromoo": "Short catchy title in Afaan Oromoo",
  "titleEnglish": "Short catchy title in English",
  "descriptionOromoo": "1-2 sentence rich visual description in Afaan Oromoo explaining the scene.",
  "descriptionEnglish": "1-2 sentence visual description in English.",
  "enhancedPrompt": "Detailed English prompt suitable for diffusion rendering (mention lighting, colors, lens, composition)",
  "colorPalette": ["#hex1", "#hex2", "#hex3", "#hex4"]
}`;

    const response = await generateWithFallback({
      contents: promptSpec,
      config: { responseMimeType: 'application/json' }
    });

    const parsed = JSON.parse(response.text || '{}');

    // Attempt to generate real image bytes using Imagen on server
    let imageUrl = '';
    try {
      const imgRes = await ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: parsed.enhancedPrompt || prompt,
        config: {
          numberOfImages: 1,
          aspectRatio: aspectRatio as any,
          outputMimeType: 'image/png'
        }
      });
      if (imgRes.generatedImages && imgRes.generatedImages.length > 0) {
        const base64 = imgRes.generatedImages[0].image?.imageBytes;
        if (base64) {
          imageUrl = `data:image/png;base64,${base64}`;
        }
      }
    } catch (imgErr) {
      // Imagen might not be enabled or supported, gracefully fall back to metadata + canvas
      console.info("Imagen generation on server fallback to generative canvas:", imgErr);
    }

    res.json({
      ...parsed,
      imageUrl
    });
  } catch (err: any) {
    console.error("Gemini media error:", err);
    res.status(500).json({ error: err?.message || "Failed to generate media spec" });
  }
});

// Translate entire conversation into a target language while keeping structure intact
app.post('/api/translate-conversation', async (req, res) => {
  try {
    const { messages, targetLanguage = 'Afaan Oromoo' } = req.body;

    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY missing on server" });
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "No messages to translate" });
    }

    // Extract payload keeping IDs and roles
    const payload = messages.map((m: any) => ({
      id: String(m.id),
      role: m.role === 'user' ? 'user' : 'model',
      text: typeof m.text === 'string' ? m.text : ''
    }));

    const prompt = `You are an expert literary, technical, and conversational linguist fluent in Afaan Oromoo, English, and Amharic.
Your task is to translate the full conversation below into "${targetLanguage}".

CRITICAL TRANSLATION RULES:
1. Translate EVERY single message text into fluent, natural "${targetLanguage}".
2. If target is "Afaan Oromoo", write authentic, grammatically correct Afaan Oromoo with proper Qubee rules (double vowels, double consonants, hudhaa).
3. If target is "English", write natural, articulate English.
4. If target is "Afaan Amaaraa" (Amharic), write standard Fidel Amharic.
5. KEEP all markdown structural elements (bolding, lists, headers, bullet points, emoji tags) strictly intact.
6. PRESERVE EVERY message ID and order.
7. Return strictly a JSON object with a "translations" array:
{
  "translations": [
    {
      "id": "exact_id_from_input",
      "text": "The complete translated message text"
    }
  ]
}`;

    let response: any;
    try {
      response = await generateWithFallback({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { text: `Conversation messages to translate:\n${JSON.stringify(payload, null, 2)}` }
            ]
          }
        ],
        config: {
          responseMimeType: 'application/json'
        }
      });
    } catch (fallbackErr) {
      return res.json({
        targetLanguage,
        translations: payload.map((p: any) => ({
          id: p.id,
          text: p.text
        }))
      });
    }

    const raw = response.text || '{"translations":[]}';
    const cleanJson = raw.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/\s*```$/, '').trim();
    const parsed = JSON.parse(cleanJson);

    res.json({
      targetLanguage,
      translations: Array.isArray(parsed.translations) ? parsed.translations : []
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || "Failed to translate conversation" });
  }
});

// Setup Vite development server middleware or serve production dist
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});
