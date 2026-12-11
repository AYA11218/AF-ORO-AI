export interface KeyTopic {
  topicOromoo: string;
  topicEnglish: string;
  description: string;
}

export interface VocabularyItem {
  term: string;
  meaningOromoo: string;
  meaningEnglish: string;
  example?: string;
}

export interface ConversationSummaryStats {
  totalMessages: number;
  userMessages: number;
  aiMessages: number;
  pinnedCount: number;
  mediaCount: number;
  firstMessageTime?: number;
  lastMessageTime?: number;
}

export interface ConversationSummary {
  id: string;
  generatedAt: number;
  messageCountAtSummary: number;
  summaryOromoo: string;
  summaryEnglish: string;
  keyTopics: KeyTopic[];
  keyVocabulary: VocabularyItem[];
  keyTakeaways: string[];
  stats: ConversationSummaryStats;
}
