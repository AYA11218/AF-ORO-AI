import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Settings2,
  Pin,
  MoreVertical,
  Volume2,
  Sparkles,
  Languages,
  Download,
  Share2,
  Radio,
  FileText,
  Wand2,
  Command,
  Trash2,
} from 'lucide-react';

export type LanguageCode = 'om' | 'en' | 'am';

export interface VoiceSettings {
  voiceEnabled: boolean;
  handsFree: boolean;
  pitch: number;
  rate: number;
  autoRead: boolean;
  autoSendVoice: boolean;
  autoSpeechBack: boolean;
  chimes: boolean;
  typingEffect: boolean;
}

export type TopBarAction =
  | 'summarize'
  | 'translate'
  | 'export'
  | 'export-pdf'
  | 'share'
  | 'media'
  | 'commands'
  | 'clear';

interface TopControlBarProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  settings: VoiceSettings;
  onUpdateSettings: (patch: Partial<VoiceSettings>) => void;
  onPreviewVoice?: (pitch: number) => void;
  pinnedCount: number;
  isSaved: boolean;
  summaryStale?: boolean;
  translatedLanguage?: string | null;
  onOpenPinned: () => void;
  onAction: (action: TopBarAction) => void;
}

export const TopControlBar: React.FC<TopControlBarProps> = ({
  language,
  onLanguageChange,
  settings,
  onUpdateSettings,
  onPreviewVoice,
  pinnedCount,
  isSaved,
  summaryStale = false,
  translatedLanguage = null,
  onOpenPinned,
  onAction,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        setDrawerOpen(false);
      }
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const languages: { code: LanguageCode; label: string; short: string }[] = [
    { code: 'om', label: 'Afaan Oromoo', short: 'OM' },
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'am', label: 'አማርኛ', short: 'AM' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
        {/* LEFT: Brand & Compact Sync Status */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
            <Volume2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-slate-900">
                Afaan Oromoo AI
              </h1>
              <span
                title={isSaved ? 'Auto-saved' : 'Saving...'}
                className={`h-2 w-2 shrink-0 rounded-full ${
                  isSaved ? 'bg-emerald-500' : 'animate-pulse bg-amber-400'
                }`}
              />
            </div>
            <p className="hidden truncate text-[11px] text-slate-500 sm:block">
              {settings.handsFree ? 'Harkaa-Bilisa Active' : 'Gargaaraa Sagalee'}
            </p>
          </div>
        </div>

        {/* CENTER: Language Switcher & Hands-Free Primary Control */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="Language selection"
            className="flex rounded-lg bg-slate-100 p-0.5"
          >
            {languages.map((item) => {
              const active = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onLanguageChange(item.code)}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="hidden md:inline">{item.label}</span>
                  <span className="md:hidden">{item.short}</span>
                </button>
              );
            })}
          </div>

          {/* Primary Hands-Free Toggle */}
          <button
            type="button"
            onClick={() => onUpdateSettings({ handsFree: !settings.handsFree })}
            title={
              settings.handsFree
                ? 'Disable Continuous Hands-Free Dialogue'
                : 'Enable Continuous Hands-Free Dialogue (Harkaa-Bilisa)'
            }
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              settings.handsFree
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Radio
              className={`h-3.5 w-3.5 ${
                settings.handsFree ? 'animate-pulse text-emerald-600' : 'text-slate-400'
              }`}
            />
            <span className="hidden sm:inline">Harkaa-Bilisa</span>
          </button>
        </div>

        {/* RIGHT: Voice Settings Drawer, Pinned & Tools Overflow */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Voice Settings Trigger + Popover Drawer */}
          <div className="relative" ref={drawerRef}>
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              title="Qindaa'ina Sagalee (Audio & Voice Settings)"
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                drawerOpen
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {settings.voiceEnabled ? (
                <Mic className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <MicOff className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span className="hidden lg:inline">Sagalee</span>
              <Settings2 className="h-3.5 w-3.5 opacity-70" />
            </button>

            {drawerOpen && (
              <div className="absolute right-0 mt-2 w-72 origin-top-right rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Qindaa&apos;ina Sagalee (Audio)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ voiceEnabled: !settings.voiceEnabled })
                    }
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      settings.voiceEnabled
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {settings.voiceEnabled ? 'Mic: On' : 'Mic: Off'}
                  </button>
                </div>

                {/* Pitch Slider */}
                <div className="mb-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Pitch (Olka&apos;iinsa)</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-slate-500">{settings.pitch.toFixed(2)}x</span>
                      {onPreviewVoice && (
                        <button
                          type="button"
                          onClick={() => onPreviewVoice(settings.pitch)}
                          className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                        >
                          Test
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.8"
                    step="0.05"
                    value={settings.pitch}
                    onChange={(e) => onUpdateSettings({ pitch: parseFloat(e.target.value) })}
                    className="h-1.5 w-full cursor-pointer accent-emerald-600"
                  />
                </div>

                {/* Speed Slider */}
                <div className="mb-4 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">Speed (Saffisa)</span>
                    <span className="font-mono text-slate-500">{settings.rate.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.5"
                    step="0.05"
                    value={settings.rate}
                    onChange={(e) => onUpdateSettings({ rate: parseFloat(e.target.value) })}
                    className="h-1.5 w-full cursor-pointer accent-emerald-600"
                  />
                </div>

                {/* Boolean Toggles */}
                <div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs">
                  {(
                    [
                      ['autoRead', 'Auto-Read Response (Dubbisi)'],
                      ['autoSendVoice', 'Auto-Send Voice (Ergi)'],
                      ['autoSpeechBack', 'Speech-Back Verify (Deebisi)'],
                      ['chimes', 'Audio Chimes (Sagalee)'],
                      ['typingEffect', 'Typing Effect (Barreessuu)'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between text-slate-700"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={settings[key]}
                        onChange={(e) => onUpdateSettings({ [key]: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pinned Messages Button */}
          <button
            type="button"
            onClick={onOpenPinned}
            title="Ergaa Qabsiifame (Pinned)"
            className="relative flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pin className={`h-3.5 w-3.5 ${pinnedCount > 0 ? 'text-amber-500' : ''}`} />
            {pinnedCount > 0 && (
              <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] font-semibold text-white">
                {pinnedCount}
              </span>
            )}
          </button>

          {/* Consolidated Tools Dropdown (Prevents Right-Edge Overflow) */}
          <div className="relative" ref={toolsRef}>
            <button
              type="button"
              onClick={() => setToolsOpen((prev) => !prev)}
              aria-label="More tools"
              aria-expanded={toolsOpen}
              className="relative flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
            >
              <MoreVertical className="h-3.5 w-3.5" />
              {(summaryStale || translatedLanguage) && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500" />
              )}
            </button>

            {toolsOpen && (
              <div className="absolute right-0 mt-2 w-52 origin-top-right rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl z-50">
                <button
                  type="button"
                  onClick={() => {
                    onAction('media');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  <Wand2 className="h-3.5 w-3.5 text-amber-500" />
                  <span>Media Studio (AI)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAction('summarize');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Cuunfaa (Summarize)</span>
                  </span>
                  {summaryStale && (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAction('translate');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  <span className="flex items-center gap-2.5">
                    <Languages className="h-3.5 w-3.5 text-blue-600" />
                    <span>Hiiki (Translate)</span>
                  </span>
                  {translatedLanguage && (
                    <span className="text-[10px] font-semibold text-emerald-700">
                      {translatedLanguage}
                    </span>
                  )}
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    onAction('export-pdf');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Export PDF (Waraqaa)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAction('export');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Export JSON Backup</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAction('share');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  <Share2 className="h-3.5 w-3.5 text-slate-500" />
                  <span>Qoodi (Share)</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    onAction('commands');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  <Command className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Commands (Sagalee)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAction('clear');
                    setToolsOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  <span>Clear Chat</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
