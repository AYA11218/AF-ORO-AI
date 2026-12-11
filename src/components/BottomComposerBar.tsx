import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Image as ImageIcon,
  Video,
  Shapes,
  Mic,
  MicOff,
  Square,
  Send,
  X,
  Sparkles,
} from 'lucide-react';

export type MediaStudioMode = 'none' | 'fakkii' | 'viidiyoo' | 'giraafiksii';

interface MediaOption {
  id: Exclude<MediaStudioMode, 'none'>;
  titleOm: string;
  titleEn: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
  badgeClass: string;
}

const MEDIA_OPTIONS: MediaOption[] = [
  {
    id: 'fakkii',
    titleOm: 'Fakkii',
    titleEn: 'Image',
    hint: 'Photo, scene, or realistic visual',
    icon: ImageIcon,
    badgeClass: 'bg-emerald-100 text-emerald-700',
  },
  {
    id: 'viidiyoo',
    titleOm: 'Viidiyoo',
    titleEn: 'Video',
    hint: 'Short motion clip or animated scene',
    icon: Video,
    badgeClass: 'bg-sky-100 text-sky-700',
  },
  {
    id: 'giraafiksii',
    titleOm: 'Giraafiksii',
    titleEn: 'Graphic',
    hint: 'Poster, diagram, logo, or layout',
    icon: Shapes,
    badgeClass: 'bg-amber-100 text-amber-700',
  },
];

interface BottomComposerBarProps {
  value: string;
  onChange: (val: string) => void;
  onSend: (payload: { text: string; mediaMode: MediaStudioMode }) => void;
  mediaMode: MediaStudioMode;
  onMediaModeChange: (mode: MediaStudioMode) => void;
  suggestions?: string[];
  micActive: boolean;
  onToggleMic: () => void;
  isBusy: boolean;
  onStop: () => void;
  placeholder?: string;
  voiceBanner?: React.ReactNode;
  onOpenFullStudio?: () => void;
}

export const BottomComposerBar: React.FC<BottomComposerBarProps> = ({
  value,
  onChange,
  onSend,
  mediaMode,
  onMediaModeChange,
  suggestions = [
    'Aadaa Oromoo ibsi',
    'Jechoota guyyaa guyyaa hiiki',
    'Fakkii bosonni Booranaa uumi',
    'Cuunfaa gabaabaa kenni',
  ],
  micActive,
  onToggleMic,
  isBusy,
  onStop,
  placeholder = 'Yaada kee barreessi ykn sagaleen dubbadhu...',
  voiceBanner,
  onOpenFullStudio,
}) => {
  const [studioOpen, setStudioOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Close Media Studio popover when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setStudioOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Auto-grow textarea height up to 144px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [value]);

  const activeOption = MEDIA_OPTIONS.find((opt) => opt.id === mediaMode);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isBusy) return;
    onSend({ text: trimmed, mediaMode });
    onChange('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const submitLabel =
    mediaMode === 'fakkii'
      ? 'Uumi Fakkii'
      : mediaMode === 'viidiyoo'
      ? 'Uumi Viidiyoo'
      : mediaMode === 'giraafiksii'
      ? 'Uumi Giraafiksii'
      : 'Uumi';

  return (
    <div className="sticky bottom-0 z-30 border-t border-slate-200/80 bg-gradient-to-t from-white via-white/95 to-white/85 px-3 pt-2.5 pb-4 backdrop-blur-md sm:px-4">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-2.5">
        {/* Optional active voice / hands-free live banner */}
        {voiceBanner}

        {/* Yaada Itti Aanu (Suggested Next Turns) */}
        {suggestions.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-500">
              <Sparkles className="h-3 w-3 text-emerald-600" />
              Yaada Itti Aanu:
            </span>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSend({ text: suggestion, mediaMode: 'none' })}
                disabled={isBusy}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {/* Composer Shell */}
        <form
          onSubmit={handleSubmit}
          className="relative rounded-2xl border border-slate-300 bg-white shadow-sm transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/15"
        >
          {/* Active Media Studio Mode Chip */}
          {activeOption && (
            <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${activeOption.badgeClass}`}
                >
                  <activeOption.icon className="h-3.5 w-3.5" />
                  Media Studio: {activeOption.titleOm} ({activeOption.titleEn})
                </span>
                <span className="hidden text-xs text-slate-500 sm:inline">
                  {activeOption.hint}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onMediaModeChange('none')}
                aria-label="Clear media mode"
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Input Row */}
          <div className="flex items-end gap-2 p-2">
            {/* Media Studio '+' Trigger & Popover */}
            <div className="relative" ref={popoverRef}>
              <button
                type="button"
                onClick={() => setStudioOpen((prev) => !prev)}
                aria-expanded={studioOpen}
                aria-label="Open Media Studio options"
                title="Media Studio (Fakkii, Viidiyoo, Giraafiksii)"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                  studioOpen || mediaMode !== 'none'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Plus
                  className={`h-4 w-4 transition-transform ${
                    studioOpen ? 'rotate-45' : ''
                  }`}
                />
              </button>

              {studioOpen && (
                <div
                  role="menu"
                  aria-label="Media Studio generator options"
                  className="absolute bottom-12 left-0 z-50 w-64 origin-bottom-left rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
                >
                  <div className="px-2.5 py-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Media Studio (Uumama)
                    </p>
                  </div>

                  <div className="space-y-1">
                    {MEDIA_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const isSelected = mediaMode === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isSelected}
                          onClick={() => {
                            onMediaModeChange(isSelected ? 'none' : option.id);
                            setStudioOpen(false);
                            textareaRef.current?.focus();
                          }}
                          className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-900'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${option.badgeClass}`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between text-xs font-semibold">
                              <span>
                                {option.titleOm}{' '}
                                <span className="font-normal text-slate-500">
                                  ({option.titleEn})
                                </span>
                              </span>
                              {isSelected && (
                                <span className="text-[10px] font-bold text-emerald-600">
                                  ACTIVE
                                </span>
                              )}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500">
                              {option.hint}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {onOpenFullStudio && (
                    <>
                      <div className="my-1.5 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          onOpenFullStudio();
                          setStudioOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        <span>Full Studio Modal ↗</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Auto-Resizing Prompt Input */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                activeOption
                  ? `${activeOption.titleOm} (${activeOption.titleEn}) maal akka uumamu barbaadda?`
                  : placeholder
              }
              className="max-h-36 min-h-[36px] flex-1 resize-none bg-transparent py-1.5 text-sm leading-5 text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />

            {/* Voice Mic Toggle */}
            <button
              type="button"
              onClick={onToggleMic}
              aria-pressed={micActive}
              aria-label={micActive ? 'Turn microphone off' : 'Turn microphone on'}
              title={micActive ? 'Mic: On (Dubbadhu)' : 'Mic: Off'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                micActive
                  ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {micActive ? (
                <Mic className="h-4 w-4 animate-pulse" />
              ) : (
                <MicOff className="h-4 w-4" />
              )}
            </button>

            {/* Primary Uumi (Generate) or Dhaabi (Stop) Button */}
            {isBusy ? (
              <button
                type="button"
                onClick={onStop}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Dhaabi</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!value.trim()}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitLabel}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
