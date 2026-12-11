import { Message } from './storage';
import { ConversationSummary, ConversationSummaryStats, KeyTopic, VocabularyItem } from '../types/summary';

/**
 * Calculates quantitative statistics from the conversation messages
 */
export function calculateConversationStats(messages: Message[]): ConversationSummaryStats {
  const userMessages = messages.filter(m => m.role === 'user').length;
  const aiMessages = messages.filter(m => m.role === 'model').length;
  const pinnedCount = messages.filter(m => m.isPinned).length;
  const mediaCount = messages.filter(m => !!m.media).length;
  
  const timestamps = messages
    .map(m => m.timestamp)
    .filter((t): t is number => typeof t === 'number' && !isNaN(t));

  const firstMessageTime = timestamps.length > 0 ? Math.min(...timestamps) : undefined;
  const lastMessageTime = timestamps.length > 0 ? Math.max(...timestamps) : undefined;

  return {
    totalMessages: messages.length,
    userMessages,
    aiMessages,
    pinnedCount,
    mediaCount,
    firstMessageTime,
    lastMessageTime
  };
}

/**
 * Checks whether the existing summary is stale compared to the current messages
 */
export function isSummaryStale(summary: ConversationSummary | null, currentMessages: Message[]): boolean {
  if (!summary) return true;
  return currentMessages.length !== summary.messageCountAtSummary;
}

/**
 * Fallback summary generator in case of network timeout or empty conversation
 */
function generateFallbackSummary(messages: Message[], stats: ConversationSummaryStats): ConversationSummary {
  const topics: KeyTopic[] = [];
  const vocabulary: VocabularyItem[] = [];
  const takeaways: string[] = [];

  // Inspect recent messages for keywords
  const textBlob = messages.map(m => m.text).join(' ');
  const hasVoice = messages.some(m => m.isVoiceInput || m.audioUrl);
  const hasMedia = stats.mediaCount > 0;
  const hasPinned = stats.pinnedCount > 0;

  if (hasMedia) {
    topics.push({
      topicOromoo: "Uumama Miidiyaa AI (AI Media Generation)",
      topicEnglish: "AI Media Creation & Visuals",
      description: "Suuraa, viidiyoo, ykn giraafiksii AI fayyadamuun uumuun mari'atameera."
    });
  }

  if (hasVoice) {
    topics.push({
      topicOromoo: "Sagaleen Fayyadamuu (Voice Interaction)",
      topicEnglish: "Voice Commands & Speech-Back",
      description: "Sagalee fayyadamuun ergaa erguu fi ajajoota sagalee raawwachuu."
    });
  }

  if (topics.length === 0) {
    topics.push({
      topicOromoo: "Haasaa Waliigalaa (General Conversation)",
      topicEnglish: "General Conversation & Assistance",
      description: "Gaaffii fi deebii Afaan Oromootiin taasifame."
    });
  }

  takeaways.push(`Marii keessatti waliigala ergaawwan ${messages.length} wal-jijjiiramaniiru.`);
  if (hasPinned) {
    takeaways.push(`Ergaawwan barbaachisoon ${stats.pinnedCount} gara saanduqa qabsiifamaniitti qabsiifamaniiru.`);
  }

  return {
    id: `summary_${Date.now()}`,
    generatedAt: Date.now(),
    messageCountAtSummary: messages.length,
    summaryOromoo: messages.length <= 1
      ? "Marii haaraa jalqabdeetta. Marii bal'aa yeroo gootu cuunfaan guutuun asitti mul'ata."
      : `Marii kana keessatti ergaawwan ${messages.length} wal-jijjiiramtaniittu. Gaaffiiwwan adda addaa Afaan Oromootiin dhiyaatanii deebiin kennameera.`,
    summaryEnglish: messages.length <= 1
      ? "You have just started a new chat. As you converse, a comprehensive bilingual summary will appear here."
      : `In this conversation, ${messages.length} messages have been exchanged covering various inquiries and translations in Afaan Oromoo.`,
    keyTopics: topics,
    keyVocabulary: vocabulary,
    keyTakeaways: takeaways,
    stats
  };
}

/**
 * Generates an intelligent bilingual summary of the conversation using Gemini 3.8 Flash
 */
export async function generateConversationSummary(messages: Message[]): Promise<ConversationSummary> {
  const stats = calculateConversationStats(messages);

  // If conversation has only 1 message or is empty, return initial placeholder summary
  if (messages.length <= 1) {
    return generateFallbackSummary(messages, stats);
  }

  // Format message transcripts for the model
  const conversationTranscript = messages
    .map((m, idx) => {
      const speaker = m.role === 'user' ? 'Fayyadamaa (User)' : 'Gemini AI (Model)';
      const pinnedTag = m.isPinned ? ' [📌 PINNED]' : '';
      const voiceTag = m.isVoiceInput ? ' [🎤 Voice Input]' : '';
      const mediaTag = m.media ? ` [🎨 Media: ${m.media.type} - "${m.media.titleOromoo}"]` : '';
      return `[${idx + 1}] ${speaker}${pinnedTag}${voiceTag}${mediaTag}:\n${m.text}`;
    })
    .join('\n\n');

  const prompt = `You are an expert bilingual Afaan Oromoo and English linguist, conversation analyst, and context summarizer.
Your mission is to provide quick, insightful context recovery for the user returning to or reviewing this conversation.

Analyze the following conversation transcript:
-------------------------
${conversationTranscript}
-------------------------

Generate a structured summary in strict JSON format matching this schema:
{
  "summaryOromoo": "A cohesive, high-quality, fluent paragraph in Afaan Oromoo (3-5 sentences) summarizing the main inquiries, themes, translations, or tasks completed.",
  "summaryEnglish": "The accurate English translation and overview of that summary paragraph.",
  "keyTopics": [
    {
      "topicOromoo": "Short topic title in Afaan Oromoo (e.g., Hiika Jechootaa, Aadaa Oromoo, etc.)",
      "topicEnglish": "English topic title",
      "description": "1-2 sentence description explaining what was discussed"
    }
  ],
  "keyVocabulary": [
    {
      "term": "Afaan Oromoo word or phrase that was important, defined, or translated in this conversation",
      "meaningOromoo": "Definition or synonym in Afaan Oromoo",
      "meaningEnglish": "English meaning and brief usage note",
      "example": "Sample sentence in Afaan Oromoo with English translation in parentheses"
    }
  ],
  "keyTakeaways": [
    "Concise bullet point 1 (in Afaan Oromoo with brief English note)",
    "Concise bullet point 2",
    "Concise bullet point 3"
  ]
}

Guidelines:
- Aim for 2 to 4 key topics.
- Extract 2 to 6 key vocabulary or cultural/technical words discussed in the conversation. If general chat, pick key Oromo terms used.
- Provide 2 to 4 key takeaways or action items.
- Output ONLY the valid JSON object, without markdown wrap if possible, or inside \`\`\`json ... \`\`\`.`;

  try {
    const res = await fetch('/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: conversationTranscript,
        messageCount: messages.length
      })
    });

    if (!res.ok) {
      throw new Error(`Server returned ${res.status}`);
    }

    const parsed = await res.json();

    return {
      id: `summary_${Date.now()}`,
      generatedAt: Date.now(),
      messageCountAtSummary: messages.length,
      summaryOromoo: parsed.summaryOromoo || "Cuunfaan marii qophaa'eera.",
      summaryEnglish: parsed.summaryEnglish || "Conversation summary generated.",
      keyTopics: Array.isArray(parsed.keyTopics) ? parsed.keyTopics : [],
      keyVocabulary: Array.isArray(parsed.keyVocabulary) ? parsed.keyVocabulary : [],
      keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : [],
      stats
    };
  } catch (err) {
    console.warn("Failed to generate AI summary, falling back to local heuristic summary:", err);
    return generateFallbackSummary(messages, stats);
  }
}

/**
 * Formats a ConversationSummary into clean, human-readable Markdown for sharing and copying
 */
export function formatSummaryAsMarkdown(summary: ConversationSummary): string {
  const dateStr = new Date(summary.generatedAt).toLocaleString();
  
  let md = `# 📝 Cuunfaa Marii Afaan Oromoo AI (Conversation Summary)\n`;
  md += `*Yeroo: ${dateStr} | Ergaawwan: ${summary.stats.totalMessages} | Qabsiifaman: ${summary.stats.pinnedCount}*\n\n`;

  md += `## 📌 Cuunfaa Gabaabaa (Afaan Oromoo)\n${summary.summaryOromoo}\n\n`;
  md += `## 🌐 English Summary\n${summary.summaryEnglish}\n\n`;

  if (summary.keyTopics.length > 0) {
    md += `## 🎯 Mata-dureewwan Ijoo (Key Topics)\n`;
    summary.keyTopics.forEach((t, i) => {
      md += `${i + 1}. **${t.topicOromoo}** (${t.topicEnglish}): ${t.description}\n`;
    });
    md += `\n`;
  }

  if (summary.keyVocabulary.length > 0) {
    md += `## 📖 Jechoota Barbaachisoo (Key Vocabulary)\n`;
    summary.keyVocabulary.forEach(v => {
      md += `- **${v.term}**: ${v.meaningOromoo} — *${v.meaningEnglish}*`;
      if (v.example) {
        md += `\n  - *Fkn: ${v.example}*`;
      }
      md += `\n`;
    });
    md += `\n`;
  }

  if (summary.keyTakeaways.length > 0) {
    md += `## 💡 Guduunfaa (Key Takeaways)\n`;
    summary.keyTakeaways.forEach(item => {
      md += `- ${item}\n`;
    });
    md += `\n`;
  }

  md += `---\n*Generated by Afaan Oromoo AI Assistant with Gemini 3.8 Flash*`;
  return md;
}
