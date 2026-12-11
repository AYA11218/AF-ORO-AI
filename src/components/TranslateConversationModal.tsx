import React, { useState } from 'react';
import { 
  Languages, 
  X, 
  ArrowRight, 
  RotateCcw, 
  Loader2, 
  CheckCircle2, 
  Sparkles, 
  Globe2, 
  HelpCircle,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Message } from '../services/storage';

interface TranslateConversationModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  onTranslate: (targetLanguage: string) => Promise<void>;
  isTranslating: boolean;
  originalBackupMessages: Message[] | null;
  onRestoreOriginal: () => void;
  translatedLanguage: string | null;
}

const SUPPORTED_LANGUAGES = [
  {
    code: 'om',
    name: 'Afaan Oromoo',
    nativeLabel: 'Afaan Oromoo',
    description: 'Qubee sirrii, dhimmoota aadaa fi seer-luga qulqulluu',
    flag: '🌳'
  },
  {
    code: 'en',
    name: 'English',
    nativeLabel: 'English',
    description: 'Natural, fluent international English with preserved formatting',
    flag: '🌐'
  },
  {
    code: 'am',
    name: 'Afaan Amaaraa',
    nativeLabel: 'አማርኛ (Amharic)',
    description: 'የአማርኛ ፊደል እና ትርጉም በሙሉ ቅርፅ',
    flag: '🇪🇹'
  }
];

export function TranslateConversationModal({
  isOpen,
  onClose,
  messages,
  onTranslate,
  isTranslating,
  originalBackupMessages,
  onRestoreOriginal,
  translatedLanguage
}: TranslateConversationModalProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<string>('English');

  if (!isOpen) return null;

  const validMessages = messages.filter(m => m.text.trim().length > 0);
  const userCount = validMessages.filter(m => m.role === 'user').length;
  const aiCount = validMessages.filter(m => m.role === 'model').length;

  const handleExecute = async () => {
    await onTranslate(selectedLanguage);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-200">
              <Languages size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <span>Marii Guutuu Hiiki</span>
                <span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-medium">
                  Gemini AI
                </span>
              </h2>
              <p className="text-xs text-stone-500">
                Translate entire conversation while preserving structure & speakers
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Currently Translated Notification */}
          {translatedLanguage && originalBackupMessages && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-amber-600 shrink-0" />
                <span>
                  Marii kun amma gara <strong>{translatedLanguage}</strong>tti hiikkameera.
                </span>
              </div>
              <button
                onClick={onRestoreOriginal}
                className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-800 font-semibold border border-amber-300 rounded-lg shadow-2xs flex items-center gap-1 transition-colors shrink-0"
              >
                <RotateCcw size={12} />
                <span>Jalqabatti Deebisi</span>
              </button>
            </div>
          )}

          {/* Conversation Statistics Card */}
          <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center justify-between text-xs text-stone-600">
            <div className="flex items-center gap-2">
              <MessageSquare size={16} className="text-emerald-600" />
              <span>Baay'ina Ergaa: <strong>{validMessages.length}</strong></span>
            </div>
            <div className="flex items-center gap-3">
              <span>👤 Fayyadamaa: {userCount}</span>
              <span>🤖 AI: {aiCount}</span>
            </div>
          </div>

          {/* Select Target Language */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
              <Globe2 size={14} className="text-emerald-600" />
              <span>Afaan Filadhu (Select Target Language)</span>
            </label>

            <div className="grid grid-cols-1 gap-2.5">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = selectedLanguage === lang.name;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setSelectedLanguage(lang.name)}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50/70'
                    }`}
                  >
                    <span className="text-2xl mt-0.5">{lang.flag}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-stone-900">
                          {lang.name}
                        </span>
                        <span className="text-xs text-stone-500 font-medium">
                          {lang.nativeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5 line-clamp-1">
                        {lang.description}
                      </p>
                    </div>
                    {isSelected && (
                      <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Translation Guarantees */}
          <div className="p-3 bg-stone-50/90 rounded-xl border border-stone-200 text-[11px] text-stone-500 space-y-1">
            <p className="font-semibold text-stone-700 flex items-center gap-1">
              <HelpCircle size={13} className="text-stone-400" />
              <span>Waan eegamu (What is guaranteed):</span>
            </p>
            <ul className="list-disc list-inside space-y-0.5 pl-1">
              <li>Ergaawwan hundi qoodiinsa speaker fi tartiiba isaanii eegu (Turn structure preserved)</li>
              <li>Ergaawwan qabsiifaman (pinned) fi miidiyaan hin badu (Pins and media intact)</li>
              <li>Yeroo barbaaddetti gara barreeffama jalqabaatti deebi'uu dandeessa (Reversible anytime)</li>
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isTranslating}
            className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-800 hover:bg-stone-200/60 rounded-xl transition-colors"
          >
            Dhiisi (Cancel)
          </button>

          <div className="flex items-center gap-2">
            {originalBackupMessages && (
              <button
                type="button"
                onClick={onRestoreOriginal}
                disabled={isTranslating}
                className="px-3.5 py-2 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-100 border border-stone-300 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <RotateCcw size={14} />
                <span>Original</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExecute}
              disabled={isTranslating || validMessages.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-900/20 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {isTranslating ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Hiikaa jira...</span>
                </>
              ) : (
                <>
                  <Languages size={15} />
                  <span>{selectedLanguage}tti Hiiki</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
