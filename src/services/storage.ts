import { GeneratedMedia } from '../types/media';
import { ConversationSummary } from '../types/summary';

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  isVoiceInput?: boolean;
  audioUrl?: string;
  media?: GeneratedMedia;
  timestamp?: number;
  isPinned?: boolean;
  pinnedAt?: number;
}

export interface AppSettings {
  speechLanguage: 'om-ET' | 'en-US' | 'am-ET';
  micEnabled: boolean;
  autoSpeechBack: boolean;
  speechBackPitch: number;
  speechRate: number;
  autoSend: boolean;
  autoRead: boolean;
  typingEffect: boolean;
  continuousMode: boolean;
  soundCuesEnabled: boolean;
}

const STORAGE_KEYS = {
  MESSAGES: 'afaan_oromoo_ai_messages_v2',
  SETTINGS: 'afaan_oromoo_ai_settings_v2',
  DRAFT: 'afaan_oromoo_ai_draft_v2',
  LAST_SAVED: 'afaan_oromoo_ai_last_saved_v2',
  SUMMARY: 'afaan_oromoo_ai_summary_v2'
};

export const DEFAULT_SETTINGS: AppSettings = {
  speechLanguage: 'om-ET',
  micEnabled: true,
  autoSpeechBack: true,
  speechBackPitch: 1.0,
  speechRate: 0.95,
  autoSend: false,
  autoRead: false,
  typingEffect: true,
  continuousMode: false,
  soundCuesEnabled: true
};

export const DEFAULT_WELCOME_MESSAGE: Message = {
  id: '1',
  role: 'model',
  text: "Akkam! Ani gargaaraa kee Gemini dha. Afaan Oromootiin si gargaaruu nan danda'a. Sagaleedhaan dubbachuu ni dandeessa! (Hello! I am your Gemini assistant. I can help you in Afaan Oromoo. You can also use voice input commands!)",
  timestamp: Date.now()
};

/**
 * Save messages to LocalStorage
 */
export function saveMessagesToStorage(messages: Message[]): void {
  try {
    // Avoid saving non-serializable blob URLs directly; persist metadata cleanly
    const sanitized = messages.map(m => ({
      ...m,
      audioUrl: m.audioUrl?.startsWith('blob:') ? undefined : m.audioUrl,
      timestamp: m.timestamp || Date.now()
    }));
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(sanitized));
    localStorage.setItem(STORAGE_KEYS.LAST_SAVED, Date.now().toString());
  } catch (err) {
    console.warn("Storage save error (quota exceeded or unavailable):", err);
  }
}

/**
 * Load messages from LocalStorage
 */
export function loadMessagesFromStorage(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MESSAGES);
    if (!raw) return [DEFAULT_WELCOME_MESSAGE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (err) {
    console.warn("Failed to load messages from storage:", err);
  }
  return [DEFAULT_WELCOME_MESSAGE];
}

/**
 * Save draft text
 */
export function saveDraftToStorage(draft: string): void {
  try {
    if (!draft || draft.trim() === '') {
      localStorage.removeItem(STORAGE_KEYS.DRAFT);
    } else {
      localStorage.setItem(STORAGE_KEYS.DRAFT, draft);
    }
  } catch (err) {
    console.warn("Failed to save draft:", err);
  }
}

/**
 * Load draft text
 */
export function loadDraftFromStorage(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.DRAFT) || '';
  } catch (err) {
    return '';
  }
}

/**
 * Save user app preferences
 */
export function saveSettingsToStorage(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    localStorage.setItem(STORAGE_KEYS.LAST_SAVED, Date.now().toString());
  } catch (err) {
    console.warn("Failed to save settings:", err);
  }
}

/**
 * Load user app preferences
 */
export function loadSettingsFromStorage(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch (err) {
    console.warn("Failed to load settings:", err);
  }
  return DEFAULT_SETTINGS;
}

/**
 * Get last saved timestamp
 */
export function getLastSavedTimestamp(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LAST_SAVED);
    return raw ? parseInt(raw, 10) : null;
  } catch (err) {
    return null;
  }
}

/**
 * Clear stored conversation history
 */
export function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.MESSAGES);
    localStorage.removeItem(STORAGE_KEYS.DRAFT);
    localStorage.removeItem(STORAGE_KEYS.SUMMARY);
  } catch (err) {
    console.warn("Failed to clear storage:", err);
  }
}

/**
 * Save conversation summary to LocalStorage
 */
export function saveSummaryToStorage(summary: ConversationSummary): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SUMMARY, JSON.stringify(summary));
  } catch (err) {
    console.warn("Failed to save summary to storage:", err);
  }
}

/**
 * Load conversation summary from LocalStorage
 */
export function loadSummaryFromStorage(): ConversationSummary | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUMMARY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn("Failed to load summary from storage:", err);
  }
  return null;
}

/**
 * Clear saved conversation summary
 */
export function clearSummaryFromStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.SUMMARY);
  } catch (err) {
    console.warn("Failed to clear summary storage:", err);
  }
}

/**
 * Export conversation data as formatted JSON / Markdown
 */
export function exportConversationData(messages: Message[]): void {
  try {
    const exportPayload = {
      app: "Afaan Oromoo AI Assistant",
      exportedAt: new Date().toISOString(),
      messageCount: messages.length,
      conversation: messages.map(m => ({
        id: m.id,
        role: m.role,
        text: m.text,
        isVoiceInput: m.isVoiceInput || false,
        media: m.media ? {
          type: m.media.type,
          title: m.media.titleOromoo,
          prompt: m.media.prompt,
          description: m.media.descriptionOromoo
        } : undefined,
        timestamp: m.timestamp ? new Date(m.timestamp).toLocaleString() : undefined
      }))
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Afaan_Oromoo_AI_Chat_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Failed to export data:", err);
  }
}
