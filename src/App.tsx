/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Languages, 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  Loader2, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Command, 
  Globe, 
  Trash2, 
  HelpCircle,
  Radio,
  Check,
  CheckCircle2,
  AlertCircle,
  Share2,
  RotateCcw,
  Play,
  Pause,
  Repeat,
  Sliders,
  Film,
  Image as ImageIcon,
  Layers,
  Wand2,
  Download,
  HardDrive,
  Save,
  Pin,
  PinOff,
  Bookmark,
  BookOpen,
  Headphones,
  Hand,
  Bell,
  BellOff,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SpeechVisualizer } from './components/SpeechVisualizer';
import { VoiceCommandGuide } from './components/VoiceCommandGuide';
import { ShareModal } from './components/ShareModal';
import { TypewriterText } from './components/TypewriterText';
import { MediaCard } from './components/MediaCard';
import { MediaGeneratorModal } from './components/MediaGeneratorModal';
import { PinnedMessagesDrawer } from './components/PinnedMessagesDrawer';
import { ConversationSummaryModal } from './components/ConversationSummaryModal';
import { TranslateConversationModal } from './components/TranslateConversationModal';
import { ExportPdfModal } from './components/ExportPdfModal';
import { TopControlBar, LanguageCode, VoiceSettings, TopBarAction } from './components/TopControlBar';
import { BottomComposerBar } from './components/BottomComposerBar';
import { QuickContextBar } from './components/QuickContextBar';
import { getContextualSuggestions, ConversationalSuggestion } from './services/suggestions';
import { 
  playMicStartChime, 
  playMessageSentChime, 
  playResponseReadyChime, 
  playBargeInChime 
} from './utils/audioCues';
import { GeneratedMedia, MediaType, MediaStudioMode } from './types/media';
import { ConversationSummary } from './types/summary';
import { generateAiImage, generateAiVideo, generateAiGraphic } from './services/mediaGenerator';
import { generateConversationSummary, isSummaryStale, formatSummaryAsMarkdown } from './services/summarizer';
import { 
  saveMessagesToStorage, 
  loadMessagesFromStorage, 
  saveDraftToStorage, 
  loadDraftFromStorage, 
  saveSettingsToStorage, 
  loadSettingsFromStorage, 
  getLastSavedTimestamp, 
  clearStorage, 
  exportConversationData,
  saveSummaryToStorage,
  loadSummaryFromStorage,
  clearSummaryFromStorage,
  DEFAULT_SETTINGS,
  Message 
} from './services/storage';

// Web Speech API interface definitions
interface IWindow extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export default function App() {
  const initialSettings = useRef(loadSettingsFromStorage());

  const [messages, setMessages] = useState<Message[]>(() => loadMessagesFromStorage());
  const [input, setInput] = useState<string>(() => loadDraftFromStorage());
  const [isLoading, setIsLoading] = useState(false);
  
  // Auto-Save & Storage Persistence State
  const [lastSavedTimestamp, setLastSavedTimestamp] = useState<number | null>(() => getLastSavedTimestamp());
  const [isAutoSaving, setIsAutoSaving] = useState(false);

  // Voice Recognition States
  const [isListening, setIsListening] = useState(false);
  const [micEnabled, setMicEnabled] = useState(initialSettings.current.micEnabled);
  const [micPermissionGranted, setMicPermissionGranted] = useState<boolean | null>(null);
  const [speechLanguage, setSpeechLanguage] = useState<'om-ET' | 'en-US' | 'am-ET'>(initialSettings.current.speechLanguage);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [autoSend, setAutoSend] = useState(initialSettings.current.autoSend);
  const [autoSpeechBack, setAutoSpeechBack] = useState(initialSettings.current.autoSpeechBack); // Auto Speech-Back Confirmation toggle
  const [speechBackPitch, setSpeechBackPitch] = useState<number>(initialSettings.current.speechBackPitch); // Pitch adjustment for Speech-Back (0.5 to 1.8)
  const [speechRate, setSpeechRate] = useState<number>(initialSettings.current.speechRate ?? 0.95);
  const [voiceToast, setVoiceToast] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);

  // Audio Recording & Loopback States
  const [lastRecordedAudioUrl, setLastRecordedAudioUrl] = useState<string | null>(null);
  const [currentRecordedBlobUrl, setCurrentRecordedBlobUrl] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Text-To-Speech States
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [autoRead, setAutoRead] = useState(initialSettings.current.autoRead);

  // Typing Effect & Streaming States
  const [typingMessageId, setTypingMessageId] = useState<string | null>(null);
  const [typingEffect, setTypingEffect] = useState<boolean>(initialSettings.current.typingEffect);

  // Social Share States
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareText, setShareText] = useState('');
  const [shareTitle, setShareTitle] = useState("Hiriyyootaaf qoodi (Share)");

  // Media Generator Studio States
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [mediaModalType, setMediaModalType] = useState<MediaType>('image');
  const [mediaMode, setMediaMode] = useState<MediaStudioMode>('none');

  // Pinned Messages & Sidebar States
  const [isPinnedDrawerOpen, setIsPinnedDrawerOpen] = useState(false);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  // Conversation Summary & Context Recovery States
  const [summary, setSummary] = useState<ConversationSummary | null>(() => loadSummaryFromStorage());
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Translate Conversation States
  const [isTranslateModalOpen, setIsTranslateModalOpen] = useState(false);
  const [isTranslatingChat, setIsTranslatingChat] = useState(false);
  const [translatedLanguage, setTranslatedLanguage] = useState<string | null>(null);
  const [originalMessagesBackup, setOriginalMessagesBackup] = useState<Message[] | null>(null);

  // PDF Export States
  const [isExportPdfModalOpen, setIsExportPdfModalOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const chatAbortControllerRef = useRef<AbortController | null>(null);

  // Seamless Conversational & Hands-Free States
  const [continuousMode, setContinuousMode] = useState<boolean>(initialSettings.current.continuousMode ?? false);
  const [soundCuesEnabled, setSoundCuesEnabled] = useState<boolean>(initialSettings.current.soundCuesEnabled ?? true);
  const [contextualSuggestions, setContextualSuggestions] = useState<ConversationalSuggestion[]>(() => getContextualSuggestions(loadMessagesFromStorage()));

  const continuousModeRef = useRef(continuousMode);
  useEffect(() => {
    continuousModeRef.current = continuousMode;
  }, [continuousMode]);

  const soundCuesRef = useRef(soundCuesEnabled);
  useEffect(() => {
    soundCuesRef.current = soundCuesEnabled;
  }, [soundCuesEnabled]);

  const startListeningRef = useRef<((playChime?: boolean) => Promise<void>) | null>(null);

  // Update contextual suggestions whenever message history changes
  useEffect(() => {
    setContextualSuggestions(getContextualSuggestions(messages));
  }, [messages]);

  // Auto-save Messages
  useEffect(() => {
    setIsAutoSaving(true);
    saveMessagesToStorage(messages);
    setLastSavedTimestamp(Date.now());
    const timeout = setTimeout(() => setIsAutoSaving(false), 500);
    return () => clearTimeout(timeout);
  }, [messages]);

  // Auto-save Draft Input
  useEffect(() => {
    saveDraftToStorage(input);
  }, [input]);

  // Auto-save User Settings Preferences
  useEffect(() => {
    saveSettingsToStorage({
      speechLanguage,
      micEnabled,
      autoSpeechBack,
      speechBackPitch,
      speechRate,
      autoSend,
      autoRead,
      typingEffect,
      continuousMode,
      soundCuesEnabled
    });
    setLastSavedTimestamp(Date.now());
  }, [speechLanguage, micEnabled, autoSpeechBack, speechBackPitch, speechRate, autoSend, autoRead, typingEffect, continuousMode, soundCuesEnabled]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Check Web Speech API Support
  useEffect(() => {
    const win = window as unknown as IWindow;
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setIsSpeechSupported(false);
    }
  }, []);

  // Show temporary toast message
  const triggerToast = (text: string) => {
    setVoiceToast(text);
    setTimeout(() => setVoiceToast(null), 3000);
  };

  // Audio Playback Handler for User's Recorded Voice
  const playRecordedAudio = useCallback((audioUrl: string, id: string) => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }

    if (playingAudioId === id) {
      setPlayingAudioId(null);
      return;
    }

    try {
      const audio = new Audio(audioUrl);
      audioElementRef.current = audio;
      setPlayingAudioId(id);

      audio.onended = () => {
        setPlayingAudioId(null);
        audioElementRef.current = null;
      };

      audio.onerror = (e) => {
        console.warn("Audio playback error:", e);
        setPlayingAudioId(null);
        audioElementRef.current = null;
        triggerToast("⚠️ Could not play audio recording.");
      };

      audio.play().catch(err => {
        console.warn("Play error:", err);
        setPlayingAudioId(null);
      });
    } catch (err) {
      console.warn("Audio player error:", err);
      setPlayingAudioId(null);
    }
  }, [playingAudioId]);

  // Speech-Back Recognition (TTS Read-Back Verification of recognized text)
  const speakBackRecognized = useCallback((textToRead: string, prefixNotice?: string) => {
    if (!('speechSynthesis' in window) || !textToRead.trim()) return;

    window.speechSynthesis.cancel();
    const cleanText = textToRead.replace(/\([^)]*\)/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    utterance.lang = speechLanguage === 'om-ET' ? 'om-ET' : speechLanguage;
    utterance.rate = speechRate;
    utterance.pitch = speechBackPitch;

    utterance.onstart = () => {
      setSpeakingMessageId('speech-back-active');
      triggerToast(prefixNotice || `🔁 Speech-Back: "${cleanText.slice(0, 30)}..."`);
    };

    utterance.onend = () => {
      setSpeakingMessageId(null);
    };

    utterance.onerror = () => {
      setSpeakingMessageId(null);
    };

    window.speechSynthesis.speak(utterance);
  }, [speechLanguage, speechBackPitch, speechRate]);

  // Preview / Test current pitch
  const previewPitch = (pitchVal: number = speechBackPitch) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const sampleText = speechLanguage === 'om-ET' 
      ? "Sagalee Afaan Oromoo" 
      : speechLanguage === 'am-ET'
      ? "የድምጽ ሙከራ"
      : "Speech-back voice test";
    const utterance = new SpeechSynthesisUtterance(sampleText);
    utterance.lang = speechLanguage;
    utterance.rate = speechRate;
    utterance.pitch = pitchVal;
    triggerToast(`🔊 Pitch test (${pitchVal.toFixed(2)}x)`);
    window.speechSynthesis.speak(utterance);
  };

  // Text to Speech for Model Responses
  const speakText = useCallback((text: string, msgId: string) => {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();

    if (speakingMessageId === msgId) {
      setSpeakingMessageId(null);
      return;
    }

    // Clean brackets/translations for smoother speech
    const cleanText = text.replace(/\([^)]*\)/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Choose speech language
    utterance.lang = speechLanguage === 'om-ET' ? 'om-ET' : speechLanguage;
    utterance.rate = speechRate;
    utterance.pitch = speechBackPitch;

    utterance.onend = () => {
      setSpeakingMessageId(null);
      // Seamless Voice Turn-Taking Loop: Automatically reopen mic after AI finishes speaking
      if (continuousModeRef.current && micEnabled) {
        setTimeout(() => {
          startListeningRef.current?.(true);
        }, 450);
      }
    };
    utterance.onerror = () => setSpeakingMessageId(null);

    setSpeakingMessageId(msgId);
    window.speechSynthesis.speak(utterance);
  }, [speakingMessageId, speechLanguage, speechBackPitch, speechRate, micEnabled]);

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }
    setSpeakingMessageId(null);
    setPlayingAudioId(null);
  };

  const pinnedCount = messages.filter(m => m.isPinned).length;

  // Toggle pinning of an important message
  const togglePinMessage = (messageId: string) => {
    setMessages(prev => {
      const target = prev.find(m => m.id === messageId);
      const willBePinned = !target?.isPinned;
      const updated = prev.map(m => {
        if (m.id === messageId) {
          return {
            ...m,
            isPinned: willBePinned,
            pinnedAt: willBePinned ? Date.now() : undefined
          };
        }
        return m;
      });
      triggerToast(
        willBePinned 
          ? "📌 Ergaan qabsiifameera (Message pinned to sidebar)" 
          : "📌 Qabsiisni kaafameera (Message unpinned)"
      );
      return updated;
    });
  };

  // Unpin all messages
  const unpinAllMessages = () => {
    setMessages(prev => prev.map(m => ({ ...m, isPinned: false, pinnedAt: undefined })));
    triggerToast("📌 Ergaawwan qabsiifaman hundi kaafamaniiru (All messages unpinned)");
  };

  // Pin the most recent model response or message
  const handlePinLatestMessage = () => {
    const lastEligibleMsg = [...messages].reverse().find(m => m.text);
    if (lastEligibleMsg) {
      togglePinMessage(lastEligibleMsg.id);
    } else {
      triggerToast("ℹ️ Ergaan qabsiifamu hin jiru (No message to pin)");
    }
  };

  // Jump to specific message in chat with highlight pulse
  const jumpToMessage = (messageId: string) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMessageId(messageId);
      setTimeout(() => {
        setHighlightedMessageId(prev => prev === messageId ? null : prev);
      }, 2800);
      if (window.innerWidth < 768) {
        setIsPinnedDrawerOpen(false);
      }
    } else {
      triggerToast("ℹ️ Ergaan hin argamne");
    }
  };

  const isCurrentSummaryStale = isSummaryStale(summary, messages);

  // Generate or refresh conversation summary using Gemini 3.8 Flash
  const handleGenerateSummary = async (openModalOnComplete = false) => {
    if (messages.length === 0) {
      triggerToast("ℹ️ Ergaan cuunfamu hin jiru (No messages to summarize)");
      return;
    }
    try {
      setIsGeneratingSummary(true);
      if (openModalOnComplete) {
        setIsSummaryModalOpen(true);
      }
      triggerToast("🧠 Gemini 3.8 Flash: Cuunfaa marii qopheessaa jira...");
      const newSummary = await generateConversationSummary(messages);
      setSummary(newSummary);
      saveSummaryToStorage(newSummary);
      triggerToast("✅ Cuunfaan marii qophaa'eera! (Summary ready)");
    } catch (err) {
      console.error("Failed to generate summary:", err);
      triggerToast("⚠️ Cuunfaa qopheessuu hin dandeenye.");
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleOpenSummary = () => {
    if (!summary && messages.length > 1) {
      handleGenerateSummary(true);
    } else {
      setIsSummaryModalOpen(true);
    }
  };

  // Translate entire conversation using server-side Gemini
  const handleTranslateConversation = async (targetLanguage: string) => {
    const validMessages = messages.filter(m => m.text.trim().length > 0);
    if (validMessages.length === 0) {
      triggerToast("ℹ️ Ergaan hiikamu hin jiru (No messages to translate)");
      return;
    }

    setIsTranslatingChat(true);
    triggerToast(`🌐 Gemini: Marii guutuu gara ${targetLanguage}tti hiikaa jira...`);

    try {
      const res = await fetch('/api/translate-conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.map(m => ({
            id: m.id,
            role: m.role,
            text: m.text
          })),
          targetLanguage
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with ${res.status}`);
      }

      const data = await res.json();
      const translationsMap = new Map<string, string>();
      if (Array.isArray(data.translations)) {
        data.translations.forEach((t: { id: string; text: string }) => {
          if (t.id && typeof t.text === 'string') {
            translationsMap.set(String(t.id), t.text);
          }
        });
      }

      // Save original backup if not currently translated
      if (!originalMessagesBackup) {
        setOriginalMessagesBackup(messages);
      }

      // Update messages preserving pins, media, and timestamps
      setMessages(prev =>
        prev.map(m => {
          const translated = translationsMap.get(String(m.id));
          return translated ? { ...m, text: translated } : m;
        })
      );

      setTranslatedLanguage(targetLanguage);
      setIsTranslateModalOpen(false);
      triggerToast(`✅ Marii guutuun gara ${targetLanguage}tti hiikkameera!`);
    } catch (err: any) {
      console.error("Translation failed:", err);
      triggerToast("⚠️ Dogoggorri hiikaa uumameera. Maaloo irra deebi'ii yaali.");
    } finally {
      setIsTranslatingChat(false);
    }
  };

  // Revert back to original messages before translation
  const handleRestoreOriginalMessages = () => {
    if (originalMessagesBackup && originalMessagesBackup.length > 0) {
      setMessages(originalMessagesBackup);
      setOriginalMessagesBackup(null);
      setTranslatedLanguage(null);
      triggerToast("🔄 Marii duraatti deebi'eera (Restored original)");
      setIsTranslateModalOpen(false);
    }
  };

  // Execute Server-Side Gemini Message API with streaming, media routing, and typing effect
  const handleSend = async (
    overrideText?: string,
    wasVoice = false,
    explicitMediaMode?: MediaStudioMode
  ) => {
    const messageText = (overrideText ?? input).trim();
    if (!messageText || isLoading) return;

    const activeMediaMode: MediaStudioMode = explicitMediaMode ?? mediaMode;

    stopSpeaking();
    playMessageSentChime(soundCuesRef.current);

    const voiceClipUrl = wasVoice ? (currentRecordedBlobUrl || lastRecordedAudioUrl || undefined) : undefined;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: messageText,
      isVoiceInput: wasVoice,
      audioUrl: voiceClipUrl
    };

    const newMsgId = (Date.now() + 1).toString();

    // Optimistically add user message and empty model response message
    setMessages(prev => [
      ...prev, 
      userMessage,
      {
        id: newMsgId,
        role: 'model',
        text: ''
      }
    ]);
    
    setInput('');
    setMediaMode('none');
    setInterimTranscript('');
    setCurrentRecordedBlobUrl(null);
    setIsLoading(true);
    setTypingMessageId(newMsgId);

    const lower = messageText.toLowerCase();
    const isVideoKeyword = (lower.includes('viidiyoo') || lower.includes('video') || lower.includes('animation') || lower.includes('motion')) && 
                       (lower.includes('tolchi') || lower.includes('uumi') || lower.includes('generate') || lower.includes('create') || lower.includes('make') || lower.includes('show'));
    const isGraphicKeyword = (lower.includes('giraafiksii') || lower.includes('graphic') || lower.includes('vector') || lower.includes('svg') || lower.includes('diagram') || lower.includes('infographic') || lower.includes('mallattoo') || lower.includes('emblem')) && 
                         (lower.includes('tolchi') || lower.includes('uumi') || lower.includes('generate') || lower.includes('create') || lower.includes('make'));
    const isImageKeyword = (lower.includes('fakkii') || lower.includes('image') || lower.includes('picture') || lower.includes('suuraa') || lower.includes('photo') || lower.includes('draw')) && 
                       (lower.includes('tolchi') || lower.includes('uumi') || lower.includes('generate') || lower.includes('create') || lower.includes('make') || lower.includes('fakkasi'));

    const routeAsVideo = activeMediaMode === 'viidiyoo' || (activeMediaMode === 'none' && isVideoKeyword);
    const routeAsGraphic = activeMediaMode === 'giraafiksii' || (activeMediaMode === 'none' && isGraphicKeyword);
    const routeAsImage = activeMediaMode === 'fakkii' || (activeMediaMode === 'none' && isImageKeyword);

    // Specialized Media Generation Dispatch
    if (routeAsVideo || routeAsGraphic || routeAsImage) {
      try {
        let generatedMedia: GeneratedMedia;
        let responseNotice = '';

        if (routeAsVideo) {
          triggerToast("🎬 AI Video Generation in progress...");
          generatedMedia = await generateAiVideo(messageText, { motion: 'cinematic-pan' });
          responseNotice = `🎬 Kunoo viidiyoo sochii AI ati gaafatte (${generatedMedia.titleOromoo})!\n\n${generatedMedia.descriptionOromoo}`;
        } else if (routeAsGraphic) {
          triggerToast("📊 AI Vector Graphic Generation in progress...");
          generatedMedia = await generateAiGraphic(messageText, { graphicType: 'symbol' });
          responseNotice = `📊 Kunoo giraafiksii vector SVG ati gaafatte (${generatedMedia.titleOromoo})!\n\n${generatedMedia.descriptionOromoo}`;
        } else {
          triggerToast("🖼️ AI Image Generation in progress...");
          generatedMedia = await generateAiImage(messageText, { style: 'photorealistic' });
          responseNotice = `🖼️ Kunoo fakkii AI ati gaafatte (${generatedMedia.titleOromoo})!\n\n${generatedMedia.descriptionOromoo}`;
        }

        setMessages(prev => 
          prev.map(m => m.id === newMsgId ? { 
            ...m, 
            text: responseNotice,
            media: generatedMedia 
          } : m)
        );

        if (autoRead) {
          speakText(responseNotice, newMsgId);
        }
      } catch (err) {
        console.error("Media generation failed:", err);
        const errorText = "Dhiifama, miidiyaa uumuu irratti dogoggorri uumameera. (Sorry, media generation encountered an error.)";
        setMessages(prev => 
          prev.map(m => m.id === newMsgId ? { ...m, text: errorText } : m)
        );
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Standard Gemini Server-Side Streaming Conversational Response
    const controller = new AbortController();
    chatAbortControllerRef.current = controller;
    let fullText = '';
    let wasAborted = false;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role === 'model' ? 'model' : 'user',
            text: m.text
          })),
          stream: true
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server returned ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No readable stream response from server");
      }

      const decoder = new TextDecoder();
      let receivedFirstChunk = false;
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const payloadStr = trimmed.slice(6);
            if (payloadStr === '[DONE]') break;
            try {
              const parsed = JSON.parse(payloadStr);
              if (parsed.error) {
                const errStr = String(parsed.error);
                const isOverload = errStr.includes('503') || errStr.toLowerCase().includes('overloaded') || errStr.toLowerCase().includes('capacity');
                fullText = isOverload
                  ? `### ⚠️ Yeroof Sararri AI Baay'ee Qabameera (503 Overloaded)\n\nDeebii kennuuf yaaliin taasifamus, yeroo ammaa kanatti tajaajilli sarara Gemini baay'ee waan qabameef, deebii dhiyeessuun hin danda'amne.\n\n* **Maaloo:** Sekoondii muraasa booda furtuu **Irra Deebi'i (Retry)** cuqaasuun deebisaa yaalaa.\n* **Gorsa:** Gaaffii keessan gabaabsuun ykn bifa biraatiin dhiyeessuunis ni danda'ama.`
                  : `### ⚠️ Dogoggora Uumameera\n\n${errStr}`;
                setMessages(prev =>
                  prev.map(m => m.id === newMsgId ? { ...m, text: fullText } : m)
                );
                break;
              }
              if (parsed.text) {
                fullText += parsed.text;
                if (!receivedFirstChunk) {
                  receivedFirstChunk = true;
                  setIsLoading(false);
                  playResponseReadyChime(soundCuesRef.current);
                }
                setMessages(prev =>
                  prev.map(m => m.id === newMsgId ? { ...m, text: fullText } : m)
                );
              }
            } catch (e: any) {
              if (payloadStr !== '[DONE]') {
                console.warn("Parse stream chunk note:", e);
              }
            }
          }
        }
      }

      if (!fullText.trim()) {
        fullText = "Dhiifama, deebii kennuu hin dandeenye. Maaloo irra deebi'ii yaali. (Sorry, I couldn't provide a response. Please try again.)";
        setMessages(prev => 
          prev.map(m => m.id === newMsgId ? { ...m, text: fullText } : m)
        );
      }

      if (autoRead) {
        speakText(fullText, newMsgId);
      }
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        wasAborted = true;
        if (!fullText.trim()) {
          setMessages(prev =>
            prev.map(m => m.id === newMsgId ? { ...m, text: "✋ Dhaabbateera (Stopped)." } : m)
          );
        }
      } else {
        console.error("Error in server-side chat:", error);
        const errMsg = error?.message || '';
        const isOverload = errMsg.includes('503') || errMsg.toLowerCase().includes('overloaded') || errMsg.toLowerCase().includes('capacity');
        const errorText = isOverload
          ? "⚠️ Tajaajilli Gemini yeroo ammaa kanatti baay'ee qabameera (503 Overloaded). Maaloo furtuu 'Irra Deebi'i (Retry)' cuqaasi."
          : "Dogoggorri uumameera. Maaloo irra deebi'ii yaali. (An error occurred. Please try again.)";
        setMessages(prev => 
          prev.map(m => m.id === newMsgId ? { ...m, text: errorText } : m)
        );
      }
    } finally {
      if (chatAbortControllerRef.current === controller) {
        chatAbortControllerRef.current = null;
      }
      setIsLoading(false);
      // If continuous mode is active and autoRead is off, restart listening after a pause
      if (!wasAborted && continuousModeRef.current && !autoRead && micEnabled) {
        setTimeout(() => {
          startListeningRef.current?.(true);
        }, 550);
      }
    }
  };

  // Stop active generation stream, typing animation, or TTS playback
  const handleStopBusy = () => {
    if (chatAbortControllerRef.current) {
      chatAbortControllerRef.current.abort();
      chatAbortControllerRef.current = null;
    }
    stopSpeaking();
    setIsLoading(false);
    setTypingMessageId(null);
    playBargeInChime(soundCuesRef.current);
    triggerToast("✋ Dhaabbateera (Stopped)");
  };

  // Share Handlers
  const handleShareMessage = (textToShare: string, customTitle = "Maa'ii Qoodi (Share Translation)") => {
    setShareTitle(customTitle);
    setShareText(textToShare);
    setIsShareOpen(true);
  };

  const handleShareConversation = () => {
    const convoText = messages
      .map(m => `${m.role === 'user' ? '👤' : '🤖'}: ${m.text}`)
      .join('\n\n');
    handleShareMessage(convoText, "Marii Guutuu Qoodi (Share Conversation)");
  };

  // Voice Command Trigger Detection Logic
  const processVoiceCommand = useCallback((transcriptText: string): boolean => {
    const lower = transcriptText.toLowerCase().trim();

    // 1. Clear / Reset Chat Command
    if (
      lower.includes('qulqulleessi') || 
      lower.includes('haaraa jalqabi') || 
      lower.includes('seenaa haqi') ||
      lower === 'clear' || 
      lower === 'clear chat' || 
      lower === 'reset'
    ) {
      setMessages([
        {
          id: Date.now().toString(),
          role: 'model',
          text: "Marii qulqullaa'eera! Maal siif haa godhu? (Chat cleared! What can I do for you?)"
        }
      ]);
      triggerToast("🎤 Voice Command: Chat Cleared (Qulqulleeffameera)");
      setInput('');
      setInterimTranscript('');
      return true;
    }

    // 2. Share Command ("Qoodi" or "Share")
    if (
      lower.includes('qoodi') || 
      lower === 'share' || 
      lower === 'share chat' || 
      lower === 'share message'
    ) {
      const lastModelMessage = [...messages].reverse().find(m => m.role === 'model');
      if (lastModelMessage) {
        handleShareMessage(lastModelMessage.text, "Afaan Oromoo AI Translation");
      } else {
        handleShareConversation();
      }
      triggerToast("🎤 Voice Command: Opening Share Modal");
      return true;
    }

    // 3. Stop Listening / Barge-In / Interruption
    if (lower === 'dhaabi' || lower === 'stop' || lower === 'interrupt' || lower === 'cal' || lower === 'stop listening') {
      playBargeInChime(soundCuesRef.current);
      stopSpeaking();
      triggerToast("🛑 Voice Command: Interrupted & Stopped (Dhaabbateera)");
      return true;
    }

    // 4. Open Voice Command Help Guide
    if (lower.includes('gargaarsa') || lower === 'help' || lower === 'commands') {
      setShowGuide(true);
      triggerToast("🎤 Voice Command: Showing Guide");
      return true;
    }

    // 5. Speech-Back Recognition Command ("Deebisi" / "Speech Back" / "Read Back")
    if (
      lower.includes('deebisi') || 
      lower.includes('speech back') || 
      lower.includes('read back') || 
      lower.includes('sagalee deebisi') ||
      lower === 'repeat voice' ||
      lower === 'replay'
    ) {
      if (input.trim()) {
        speakBackRecognized(input.trim(), "🔁 Speech-Back: Reading current input");
      } else {
        const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
        if (lastUserMsg) {
          if (lastUserMsg.audioUrl) {
            playRecordedAudio(lastUserMsg.audioUrl, lastUserMsg.id);
            triggerToast("🔁 Playing back recorded voice input");
          } else {
            speakBackRecognized(lastUserMsg.text, "🔁 Speech-Back: Reading last user message");
          }
        } else {
          triggerToast("ℹ️ No recognized voice to speech-back.");
        }
      }
      return true;
    }

    // 6. Media Studio Voice Commands
    if (
      lower === 'media studio' || 
      lower === 'open studio' || 
      lower.includes('studio bani') ||
      lower.includes('miidiyaa uumi')
    ) {
      setIsMediaModalOpen(true);
      triggerToast("🎨 Voice Command: Opening AI Media Studio");
      return true;
    }

    // 7. Direct Voice Media Generation
    if (
      lower.startsWith('fakkii tolchi') || 
      lower.startsWith('fakkii uumi') || 
      lower.startsWith('generate image') ||
      lower.startsWith('draw') ||
      lower.startsWith('suuraa tolchi')
    ) {
      triggerToast("🖼️ Voice Command: Generating AI Image");
      handleSend(transcriptText, true);
      return true;
    }

    if (
      lower.startsWith('viidiyoo tolchi') || 
      lower.startsWith('viidiyoo uumi') || 
      lower.startsWith('generate video') ||
      lower.startsWith('create animation')
    ) {
      triggerToast("🎬 Voice Command: Generating AI Video");
      handleSend(transcriptText, true);
      return true;
    }

    if (
      lower.startsWith('giraafiksii tolchi') || 
      lower.startsWith('giraafiksii uumi') || 
      lower.startsWith('generate graphic') ||
      lower.startsWith('create vector')
    ) {
      triggerToast("📊 Voice Command: Generating AI Vector Graphic");
      handleSend(transcriptText, true);
      return true;
    }

    // 8. Auto-Saved Data Export Voice Commands
    if (
      lower === 'export pdf' ||
      lower === 'download pdf' ||
      lower === 'pdf buusi' ||
      lower === 'waraqaa pdf' ||
      lower === 'waraqaa baasi' ||
      lower.includes('pdf buusi') ||
      lower.includes('waraqaa pdf')
    ) {
      setIsExportPdfModalOpen(true);
      triggerToast("📄 Voice Command: Opening PDF Export Studio");
      return true;
    }

    if (
      lower === 'export data' ||
      lower === 'export chat' ||
      lower === 'download chat' ||
      lower.includes('kuusaa baasi') ||
      lower.includes('data buusi')
    ) {
      handleExportChat();
      return true;
    }

    // 9. Pinned Messages Voice Commands
    if (
      (lower.includes('qabsiis') && (lower.includes('agarsiisi') || lower.includes('bani') || lower.includes('ilaali'))) ||
      lower === 'show pinned' ||
      lower === 'open pinned' ||
      lower === 'pinned messages' ||
      lower === 'pinned translations'
    ) {
      setIsPinnedDrawerOpen(true);
      triggerToast("📌 Voice Command: Opening Pinned Messages");
      return true;
    }

    if (
      (lower.includes('qabsiis') && lower.includes('cufi')) ||
      lower === 'close pinned' ||
      lower === 'hide pinned'
    ) {
      setIsPinnedDrawerOpen(false);
      triggerToast("📌 Voice Command: Closed Pinned Messages");
      return true;
    }

    if (
      lower === 'ergaa qabsiisi' ||
      lower === 'pin message' ||
      lower === 'pin last' ||
      lower === 'pin last message' ||
      lower.includes('qabsiisi')
    ) {
      handlePinLatestMessage();
      return true;
    }

    // 11. Hands-Free Continuous Dialogue Mode ("Harkaa bilisa" / "Continuous mode")
    if (
      lower.includes('harkaa bilisa') ||
      lower.includes('hands free') ||
      lower === 'continuous' ||
      lower === 'continuous mode' ||
      lower === 'toggle hands free'
    ) {
      setContinuousMode(prev => {
        const next = !prev;
        triggerToast(
          next 
            ? "🎙️ Voice Command: Harkaa-Bilisa ON (Hands-Free continuous turn-taking active)" 
            : "🎙️ Voice Command: Harkaa-Bilisa OFF"
        );
        return next;
      });
      return true;
    }

    // 12. Conversational Sound Cues ("Sagalee chimes" / "Mute chimes")
    if (
      lower.includes('sagalee cufi') ||
      lower.includes('sagalee bani') ||
      lower.includes('chimes') ||
      lower === 'sound cues' ||
      lower === 'toggle sounds'
    ) {
      setSoundCuesEnabled(prev => {
        const next = !prev;
        triggerToast(next ? "🔔 Voice Command: Chimes ON" : "🔕 Voice Command: Chimes OFF");
        return next;
      });
      return true;
    }

    // 13. Translate Conversation Command ("Marii hiiki" / "Translate chat" / "Translate conversation")
    if (
      lower.includes('marii hiiki') ||
      lower.includes('afaan jijjiiri') ||
      lower === 'translate' ||
      lower === 'translate chat' ||
      lower === 'translate conversation'
    ) {
      setIsTranslateModalOpen(true);
      triggerToast("🌐 Voice Command: Opening Translate Conversation Studio");
      return true;
    }

    return false;
  }, [messages, input, speakBackRecognized, playRecordedAudio, handleSend, handlePinLatestMessage, handleOpenSummary, setIsTranslateModalOpen]);

  const handleSendToChatFromModal = (media: GeneratedMedia) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: `[UUMI / GENERATE]: ${media.titleOromoo}`
    };
    const modelMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: `Kunoo ${media.type === 'video' ? 'viidiyoo' : media.type === 'graphic' ? 'giraafiksii' : 'fakkii'} gaafatte qophaa'eera! (${media.titleOromoo})\n\n${media.descriptionOromoo}`,
      media: media
    };
    setMessages(prev => [...prev, userMsg, modelMsg]);
    if (autoRead) {
      speakText(modelMsg.text, modelMsg.id);
    }
  };

  // Request microphone permissions
  const requestMicrophoneAccess = async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      triggerToast("Microphone API not supported in this browser.");
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermissionGranted(true);
      setMicEnabled(true);
      return stream;
    } catch (err: any) {
      console.warn("Microphone access error:", err);
      setMicPermissionGranted(false);
      triggerToast("⚠️ Microphone access denied or blocked by browser.");
      return null;
    }
  };

  // Toggle Microphone Master Enable/Disable Switch
  const toggleMicEnabled = async () => {
    if (micEnabled) {
      // Disable Microphone
      if (isListening) {
        if (recognitionRef.current) {
          recognitionRef.current.stop();
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach(t => t.stop());
          mediaStreamRef.current = null;
        }
        setIsListening(false);
      }
      setMicEnabled(false);
      triggerToast("🔇 Microphone Disabled (Cufameera)");
    } else {
      // Enable Microphone
      setMicEnabled(true);
      triggerToast("🎙️ Microphone Enabled (Banaadha)");
      if (micPermissionGranted !== true) {
        const stream = await requestMicrophoneAccess();
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
      }
    }
  };

  // Stop active speech recognition and recording cleanly
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (_) {}
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  // Initialize Speech Recognition & Audio Loopback Recorder with chime feedback
  const startListening = useCallback(async (playChime = false) => {
    if (!micEnabled) {
      triggerToast("⚠️ Microphone is currently disabled. Enable it in settings.");
      return;
    }

    // Interruption / Barge-in: immediately stop AI playback if talking
    if (speakingMessageId || playingAudioId) {
      playBargeInChime(soundCuesRef.current);
      stopSpeaking();
    }

    if (playChime) {
      playMicStartChime(soundCuesRef.current);
    }

    const win = window as unknown as IWindow;
    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      triggerToast("Speech recognition is not supported in this browser.");
      return;
    }

    try {
      const stream = await requestMicrophoneAccess();
      if (!stream) return;

      mediaStreamRef.current = stream;

      // Initialize MediaRecorder for voice loopback audio recording
      try {
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          if (audioChunksRef.current.length > 0) {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const audioUrl = URL.createObjectURL(audioBlob);
            setLastRecordedAudioUrl(audioUrl);
            setCurrentRecordedBlobUrl(audioUrl);
          }
        };

        mediaRecorder.start(100);
      } catch (recErr) {
        console.warn("MediaRecorder initialization note:", recErr);
      }

      const recognition = new SpeechRecognitionClass();
      recognitionRef.current = recognition;

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = speechLanguage;

      recognition.onstart = () => {
        setIsListening(true);
        setMicPermissionGranted(true);
        triggerToast(`🎙️ Listening in ${speechLanguage === 'om-ET' ? 'Afaan Oromoo' : speechLanguage}...`);
      };

      recognition.onresult = (event: any) => {
        let currentInterim = '';
        let finalChunk = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalChunk += event.results[i][0].transcript;
          } else {
            currentInterim += event.results[i][0].transcript;
          }
        }

        if (finalChunk) {
          const isCommand = processVoiceCommand(finalChunk);
          if (!isCommand) {
            const updatedInput = (input ? input + ' ' : '') + finalChunk;
            const trimmed = updatedInput.trim();
            setInput(trimmed);

            // Trigger Automatic Speech-Back Verification if enabled
            if (autoSpeechBack && !autoSend) {
              speakBackRecognized(finalChunk, `🔁 Speech-Back: "${finalChunk}"`);
            }

            if (autoSend) {
              handleSend(trimmed, true);
            }
          }
        }

        setInterimTranscript(currentInterim);
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach(t => t.stop());
          mediaStreamRef.current = null;
        }

        if (event.error === 'not-allowed') {
          triggerToast("Microphone access denied. Please allow microphone permissions.");
        } else if (event.error !== 'no-speech') {
          triggerToast(`Voice input notice: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach(t => t.stop());
          mediaStreamRef.current = null;
        }
      };

      recognition.start();
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      setIsListening(false);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
        mediaStreamRef.current = null;
      }
    }
  }, [micEnabled, speakingMessageId, playingAudioId, speechLanguage, autoSpeechBack, autoSend, input, processVoiceCommand, speakBackRecognized, handleSend]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Toggle Microphone with Barge-in Interruption Support
  const toggleListening = async () => {
    if (speakingMessageId || playingAudioId) {
      playBargeInChime(soundCuesRef.current);
      stopSpeaking();
      triggerToast("✋ AI Interrupted (Barge-In)");
      return;
    }

    if (isListening) {
      stopListening();
    } else {
      startListening(true);
    }
  };

  const handleExportChat = () => {
    exportConversationData(messages);
    triggerToast("📥 Data auto-saved: Chat exported as JSON");
  };

  const clearChat = () => {
    clearStorage();
    clearSummaryFromStorage();
    setSummary(null);
    const resetMsg: Message = {
      id: Date.now().toString(),
      role: 'model',
      text: "Marii qulqullaa'eera! Maal siif haa godhu? (Chat cleared! What can I do for you?)",
      timestamp: Date.now()
    };
    setMessages([resetMsg]);
    setInput('');
    stopSpeaking();
    triggerToast("🗑️ Marii qulqullaa'eera (Chat reset & storage updated)");
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* Voice Command Toast */}
      <AnimatePresence>
        {voiceToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-stone-900 text-white text-xs font-medium rounded-full shadow-xl border border-stone-700 flex items-center gap-2"
          >
            <Radio size={14} className="text-emerald-400 animate-pulse" />
            <span>{voiceToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Consolidated Sticky Top Control Bar */}
      <TopControlBar
        language={
          speechLanguage === 'en-US'
            ? 'en'
            : speechLanguage === 'am-ET'
              ? 'am'
              : 'om'
        }
        onLanguageChange={(lang: LanguageCode) => {
          const mapped = lang === 'en' ? 'en-US' : lang === 'am' ? 'am-ET' : 'om-ET';
          setSpeechLanguage(mapped);
        }}
        settings={{
          voiceEnabled: micEnabled,
          handsFree: continuousMode,
          pitch: speechBackPitch,
          rate: speechRate,
          autoRead,
          autoSendVoice: autoSend,
          autoSpeechBack,
          chimes: soundCuesEnabled,
          typingEffect,
        }}
        onUpdateSettings={(patch: Partial<VoiceSettings>) => {
          if (patch.voiceEnabled !== undefined && patch.voiceEnabled !== micEnabled) {
            toggleMicEnabled();
          }
          if (patch.handsFree !== undefined) {
            setContinuousMode(patch.handsFree);
            triggerToast(
              patch.handsFree
                ? "🎙️ Harkaa-Bilisa ON: Continuous dialogue active (AI will listen automatically after speaking)"
                : "🎙️ Harkaa-Bilisa OFF: Standard mode"
            );
          }
          if (patch.pitch !== undefined) setSpeechBackPitch(patch.pitch);
          if (patch.rate !== undefined) setSpeechRate(patch.rate);
          if (patch.autoRead !== undefined) setAutoRead(patch.autoRead);
          if (patch.autoSendVoice !== undefined) setAutoSend(patch.autoSendVoice);
          if (patch.autoSpeechBack !== undefined) setAutoSpeechBack(patch.autoSpeechBack);
          if (patch.chimes !== undefined) setSoundCuesEnabled(patch.chimes);
          if (patch.typingEffect !== undefined) setTypingEffect(patch.typingEffect);
        }}
        onPreviewVoice={previewPitch}
        pinnedCount={pinnedCount}
        isSaved={!isAutoSaving}
        summaryStale={isCurrentSummaryStale}
        translatedLanguage={translatedLanguage}
        onOpenPinned={() => setIsPinnedDrawerOpen(true)}
        onAction={(action: TopBarAction) => {
          switch (action) {
            case 'media':
              setMediaModalType('image');
              setIsMediaModalOpen(true);
              break;
            case 'summarize':
              handleOpenSummary();
              break;
            case 'translate':
              setIsTranslateModalOpen(true);
              break;
            case 'export-pdf':
              setIsExportPdfModalOpen(true);
              break;
            case 'export':
              handleExportChat();
              break;
            case 'share':
              handleShareConversation();
              break;
            case 'commands':
              setShowGuide(true);
              break;
            case 'clear':
              clearChat();
              break;
          }
        }}
      />

      {/* Quick Context Recovery Bar */}
      <QuickContextBar
        summary={summary}
        messageCount={messages.length}
        isGenerating={isGeneratingSummary}
        isStale={isCurrentSummaryStale}
        onOpenModal={() => setIsSummaryModalOpen(true)}
        onGenerate={() => handleGenerateSummary(false)}
        onSpeak={(text) => speakText(text, 'quick_summary')}
        speakingId={speakingMessageId}
      />

      {/* Active Translation Indicator Banner */}
      {translatedLanguage && (
        <div className="bg-emerald-50 border-b border-emerald-200 py-2.5 px-4 shadow-2xs">
          <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-950 font-medium">
              <Globe size={15} className="text-emerald-600 shrink-0" />
              <span>
                Marii kun amma guutummaatti gara <strong>{translatedLanguage}</strong>tti hiikkameera.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRestoreOriginalMessages}
                className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-800 font-semibold border border-emerald-300 rounded-lg shadow-2xs flex items-center gap-1 transition-colors"
              >
                <RotateCcw size={12} />
                <span>Gara Jalqabaatti Deebisi</span>
              </button>
              <button
                onClick={() => setIsTranslateModalOpen(true)}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-2xs flex items-center gap-1 transition-colors"
              >
                <Languages size={12} />
                <span>Afaan Biraa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 pb-10">
        <div className="space-y-6">
          <AnimatePresence initial={false}>
            {(() => {
              return messages.map((msg, index) => {
                const isCurrentlyStreaming = msg.id === typingMessageId;
                const isEmptyModel = msg.role === 'model' && !msg.text;

                if (isEmptyModel && !isLoading) return null;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                  <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                      msg.role === 'user' ? 'bg-stone-800 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>

                    {/* Message Bubble */}
                    <div 
                      id={`msg-${msg.id}`}
                      className={`group relative p-4 rounded-2xl shadow-sm border transition-all duration-300 ${
                        highlightedMessageId === msg.id
                          ? 'ring-4 ring-amber-400 ring-offset-2 ring-offset-stone-50 border-amber-400 shadow-md'
                          : ''
                      } ${
                        msg.isPinned
                          ? msg.role === 'user'
                            ? 'border-amber-400/60 shadow-amber-900/10'
                            : 'border-amber-300/80 bg-amber-50/20 shadow-amber-100/30'
                          : ''
                      } ${
                        msg.role === 'user' 
                          ? 'bg-stone-900 text-white border-stone-800 rounded-tr-none' 
                          : 'bg-white text-stone-800 border-stone-200/90 rounded-tl-none'
                      }`}
                    >
                      {/* Floating Pin / Unpin Button on Hover */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePinMessage(msg.id);
                        }}
                        title={msg.isPinned ? "Qabsiisa kaasi (Unpin message)" : "Ergaa qabsiisi (Pin important translation)"}
                        className={`absolute -top-2.5 ${msg.role === 'user' ? '-left-2.5' : '-right-2.5'} z-10 flex items-center justify-center w-7 h-7 rounded-full shadow-md border transition-all duration-150 active:scale-90 ${
                          msg.isPinned
                            ? 'bg-amber-500 hover:bg-amber-600 border-amber-600 text-white scale-100 opacity-100 ring-2 ring-white'
                            : 'bg-white border-stone-200 text-stone-400 hover:text-amber-600 hover:border-amber-400 hover:bg-amber-50 opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100'
                        }`}
                      >
                        <Pin size={13} className={msg.isPinned ? "fill-white text-white" : ""} />
                      </button>

                      {/* Pinned Indicator Badge */}
                      {msg.isPinned && (
                        <div className={`flex items-center gap-1 text-[10px] font-bold mb-1.5 px-2 py-0.5 rounded-md inline-flex w-fit ${
                          msg.role === 'user' 
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                            : 'bg-amber-100/90 text-amber-800 border border-amber-200'
                        }`}>
                          <Pin size={10} className="fill-current text-amber-500" />
                          <span>QABSIISAMEERA (PINNED)</span>
                        </div>
                      )}
                      
                      {/* Voice Badge */}
                      {msg.isVoiceInput && (
                        <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-semibold mb-1.5">
                          <Mic size={11} className="text-emerald-400" />
                          <span>Voice Recognized Input</span>
                          {msg.audioUrl && (
                            <span className="bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded text-[9px]">
                              Audio Captured 🎙️
                            </span>
                          )}
                        </div>
                      )}

                      {/* Message Content */}
                      {isEmptyModel && isLoading ? (
                        <div className="flex items-center gap-2 py-1 text-stone-500 text-sm">
                          <Loader2 size={15} className="animate-spin text-emerald-600" />
                          <span className="italic text-xs">Gemini yaadaa jira... (Thinking / Generating...)</span>
                        </div>
                      ) : msg.role === 'model' && typingEffect && isCurrentlyStreaming ? (
                        <div className="leading-relaxed text-sm sm:text-base">
                          <TypewriterText
                            text={msg.text}
                            isTyping={isLoading || isCurrentlyStreaming}
                            onUpdate={scrollToBottom}
                            onComplete={() => {
                              if (!isLoading) {
                                setTypingMessageId(null);
                              }
                            }}
                          />
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap leading-relaxed text-sm sm:text-base">{msg.text}</p>
                      )}

                      {/* Render Attached Media (Video / Image / Vector Graphic) */}
                      {msg.media && (
                        <div className="mt-2">
                          <MediaCard
                            media={msg.media}
                            onShare={handleShareMessage}
                            onSpeak={(text) => speakBackRecognized(text)}
                            isSpeaking={speakingMessageId === msg.id}
                          />
                        </div>
                      )}

                      {/* Action Bar */}
                      {msg.text && (
                        <div className="mt-3 pt-2 border-t border-stone-100/20 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* Model TTS Read Button */}
                            {msg.role === 'model' && (
                              <button
                                onClick={() => speakText(msg.text, msg.id)}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                  speakingMessageId === msg.id
                                    ? 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse'
                                    : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                                }`}
                              >
                                {speakingMessageId === msg.id ? (
                                  <>
                                    <VolumeX size={14} className="text-amber-600" />
                                    <span>Stop Speech</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 size={14} className="text-emerald-600" />
                                    <span>Dubbisi (Read)</span>
                                  </>
                                )}
                              </button>
                            )}

                            {/* User Message: Speech-Back Recognition Read-Back */}
                            {msg.role === 'user' && msg.isVoiceInput && (
                              <button
                                onClick={() => speakBackRecognized(msg.text, "🔁 Speech-Back: Reading recognized text")}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-stone-800 hover:bg-stone-700 text-emerald-300 border border-stone-700 transition-colors"
                                title="Speech-back recognized transcription"
                              >
                                <Repeat size={12} className="text-emerald-400" />
                                <span>Speech-Back (🔁)</span>
                              </button>
                            )}

                            {/* User Message: Audio Loopback Recording Playback */}
                            {msg.role === 'user' && msg.audioUrl && (
                              <button
                                onClick={() => playRecordedAudio(msg.audioUrl!, msg.id)}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                  playingAudioId === msg.id
                                    ? 'bg-emerald-500 text-white animate-pulse'
                                    : 'bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700'
                                }`}
                                title="Play back captured user microphone audio"
                              >
                                {playingAudioId === msg.id ? (
                                  <>
                                    <Pause size={12} />
                                    <span>Playing Voice...</span>
                                  </>
                                ) : (
                                  <>
                                    <Play size={12} className="text-emerald-400" />
                                    <span>Play My Voice</span>
                                  </>
                                )}
                              </button>
                            )}

                            {/* Share Button */}
                            <button
                              onClick={() => handleShareMessage(msg.text, msg.role === 'model' ? "Afaan Oromoo AI Deebii (Share AI Response)" : "Afaan Oromoo Ergaa (Share Message)")}
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                msg.role === 'user'
                                  ? 'bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700'
                                  : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                              }`}
                            >
                              <Share2 size={13} className={msg.role === 'user' ? 'text-emerald-400' : 'text-emerald-600'} />
                              <span>Qoodi (Share)</span>
                            </button>

                            {/* Pin / Unpin Action Button */}
                            <button
                              onClick={() => togglePinMessage(msg.id)}
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                                msg.isPinned
                                  ? msg.role === 'user'
                                    ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : msg.role === 'user'
                                    ? 'bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700'
                                    : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                              }`}
                              title={msg.isPinned ? "Ergaa qabsiifame kaasi (Unpin from sidebar)" : "Ergaa kana qabsiisi (Pin to sidebar)"}
                            >
                              <Pin size={13} className={msg.isPinned ? "fill-amber-600 text-amber-600" : (msg.role === 'user' ? 'text-amber-400' : 'text-stone-500')} />
                              <span>{msg.isPinned ? "Qabsiifame (Pinned)" : "Qabsiisi (Pin)"}</span>
                            </button>

                            {/* Inline Retry Action for Overloaded or Error Response */}
                            {msg.role === 'model' && (msg.text.includes('503') || msg.text.includes('Dogoggorri') || msg.text.includes('Baay\'ee Qabameera') || msg.text.toLowerCase().includes('overloaded')) && !isLoading && (
                              <button
                                onClick={() => {
                                  const prevUserMsg = [...messages.slice(0, index)].reverse().find(m => m.role === 'user');
                                  if (prevUserMsg) {
                                    handleSend(prevUserMsg.text, prevUserMsg.isVoiceInput);
                                  }
                                }}
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition-all shadow-xs active:scale-95"
                                title="Irra deebi'i gaaffii kana gaafadhu (Retry this prompt)"
                              >
                                <RotateCcw size={13} className="text-emerald-700" />
                                <span>Irra Deebi'i (Retry)</span>
                              </button>
                            )}

                            {/* Skip typing animation button if currently typing */}
                            {isCurrentlyStreaming && typingEffect && (
                              <button
                                onClick={() => setTypingMessageId(null)}
                                className="text-[11px] text-stone-400 hover:text-stone-600 underline font-medium ml-1"
                              >
                                Fast forward ⏭
                              </button>
                            )}
                          </div>

                          {(speakingMessageId === msg.id || (playingAudioId === msg.id)) && (
                            <SpeechVisualizer 
                              isActive={true} 
                              color={playingAudioId === msg.id ? "emerald" : "amber"} 
                              label={playingAudioId === msg.id ? "Audio Loopback..." : "Speaking..."} 
                            />
                          )}
                        </div>
                      )}

                    </div>
                  </div>
                </motion.div>
              );
            });
          })()}
          </AnimatePresence>

          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Sticky Bottom Composer Bar with Scrollable Suggestion Chips & Media Studio '+' Popover */}
      <BottomComposerBar
        value={input}
        onChange={setInput}
        onSend={({ text, mediaMode: nextMode }) => handleSend(text, false, nextMode)}
        mediaMode={mediaMode}
        onMediaModeChange={setMediaMode}
        suggestions={contextualSuggestions.map((s) => s.textOromoo)}
        micActive={isListening}
        onToggleMic={toggleListening}
        isBusy={isLoading || Boolean(speakingMessageId) || Boolean(playingAudioId)}
        onStop={handleStopBusy}
        placeholder={
          isListening
            ? 'Sagalee dhaggeeffachaa jira...'
            : 'Yaada kee barreessi ykn sagaleen dubbadhu...'
        }
        onOpenFullStudio={() => {
          setMediaModalType('image');
          setIsMediaModalOpen(true);
        }}
        voiceBanner={
          (speakingMessageId || playingAudioId || continuousMode || isListening || interimTranscript || lastRecordedAudioUrl) ? (
            <div className="flex flex-col gap-2">
              {(speakingMessageId || playingAudioId) && (
                <div className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                    <span>AI Dubbisaa jira (AI is speaking)...</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleStopBusy}
                    className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-0.5 text-[11px] font-bold text-amber-900 shadow-xs hover:bg-stone-100"
                  >
                    <Hand size={12} className="text-amber-600" />
                    <span>Dhaabi (Stop)</span>
                  </button>
                </div>
              )}

              {continuousMode && !speakingMessageId && !playingAudioId && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-[11px] text-emerald-900">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isListening ? 'bg-red-500 animate-ping' : 'bg-emerald-500'
                      }`}
                    />
                    <span className="font-medium">
                      Harkaa-Bilisa: {isListening ? 'Dhaggeeffachaa jira...' : 'Eegaa jira'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setContinuousMode(false)}
                    className="font-semibold text-emerald-700 hover:text-emerald-950 underline"
                  >
                    Cufi
                  </button>
                </div>
              )}

              {(isListening || interimTranscript || lastRecordedAudioUrl) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white shadow-md">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Mic
                      size={15}
                      className={isListening ? 'shrink-0 animate-pulse text-emerald-400' : 'shrink-0 text-slate-400'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          {isListening ? `Listening (${speechLanguage})` : 'Voice Ready'}
                        </span>
                        {autoSpeechBack && (
                          <span className="text-[10px] text-emerald-300/80">• Speech-Back</span>
                        )}
                      </div>
                      <p className="truncate text-xs italic text-slate-200">
                        {interimTranscript || input || 'Dubbadhu (Speak now)...'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(input || interimTranscript) && (
                      <button
                        type="button"
                        onClick={() =>
                          speakBackRecognized(input || interimTranscript, '🔁 Speech-Back: Reading recognized text')
                        }
                        className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-slate-700"
                        title="Read back recognized speech"
                      >
                        <Repeat size={11} />
                        <span className="hidden sm:inline">Deebisi</span>
                      </button>
                    )}

                    {lastRecordedAudioUrl && (
                      <button
                        type="button"
                        onClick={() => playRecordedAudio(lastRecordedAudioUrl, 'live-recorder-preview')}
                        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          playingAudioId === 'live-recorder-preview'
                            ? 'bg-emerald-500 text-white animate-pulse'
                            : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {playingAudioId === 'live-recorder-preview' ? (
                          <Pause size={11} />
                        ) : (
                          <Play size={11} className="text-emerald-400" />
                        )}
                        <span className="hidden sm:inline">
                          {playingAudioId === 'live-recorder-preview' ? 'Stop' : 'Play'}
                        </span>
                      </button>
                    )}

                    <SpeechVisualizer isActive={isListening} color="emerald" />
                  </div>
                </div>
              )}
            </div>
          ) : undefined
        }
      />

      {/* Pinned Messages & Important Information Drawer */}
      <PinnedMessagesDrawer
        isOpen={isPinnedDrawerOpen}
        onClose={() => setIsPinnedDrawerOpen(false)}
        messages={messages}
        onUnpin={togglePinMessage}
        onUnpinAll={unpinAllMessages}
        onJumpTo={jumpToMessage}
        onSpeak={(text, id) => speakText(text, id)}
        speakingMessageId={speakingMessageId}
        onShare={handleShareMessage}
        onPinLatest={handlePinLatestMessage}
      />

      {/* Voice Commands Guide Modal */}
      <VoiceCommandGuide isOpen={showGuide} onClose={() => setShowGuide(false)} />

      {/* Social Media Share Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title={shareTitle}
        shareText={shareText}
      />

      {/* AI Media Generator Studio Modal */}
      <MediaGeneratorModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        onSendToChat={handleSendToChatFromModal}
        onShare={handleShareMessage}
        onSpeak={(text) => speakBackRecognized(text)}
        speakingMessageId={speakingMessageId}
        initialType={mediaModalType}
      />

      {/* Conversation Summary & Context Recovery Modal */}
      <ConversationSummaryModal
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        summary={summary}
        isGenerating={isGeneratingSummary}
        isStale={isCurrentSummaryStale}
        onRegenerate={() => handleGenerateSummary(false)}
        onSpeak={(text, id) => speakText(text, id)}
        speakingId={speakingMessageId}
        onShare={handleShareMessage}
      />

      {/* Translate Entire Conversation Modal */}
      <TranslateConversationModal
        isOpen={isTranslateModalOpen}
        onClose={() => setIsTranslateModalOpen(false)}
        messages={messages}
        onTranslate={handleTranslateConversation}
        isTranslating={isTranslatingChat}
        originalBackupMessages={originalMessagesBackup}
        onRestoreOriginal={handleRestoreOriginalMessages}
        translatedLanguage={translatedLanguage}
      />

      {/* Export Conversation as PDF Modal */}
      <ExportPdfModal
        isOpen={isExportPdfModalOpen}
        onClose={() => setIsExportPdfModalOpen(false)}
        messages={messages}
        summary={summary}
        originalBackupMessages={originalMessagesBackup}
        translatedLanguage={translatedLanguage}
        onExportJson={handleExportChat}
        onToast={triggerToast}
        onSummaryUpdated={(newSummary) => {
          setSummary(newSummary);
          saveSummaryToStorage(newSummary);
        }}
      />
    </div>
  );
}

