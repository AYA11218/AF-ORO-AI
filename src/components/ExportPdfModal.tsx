import React, { useState } from 'react';
import { 
  FileText, 
  X, 
  FileDown, 
  Calendar, 
  Layers, 
  Pin, 
  Sparkles, 
  FileCode,
  Sliders,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Message } from '../services/storage';
import { ConversationSummary } from '../types/summary';
import { exportConversationToPdf, PdfExportOptions, PdfLanguageMode } from '../services/pdfExporter';
import { generateConversationSummary } from '../services/summarizer';

interface ExportPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  summary: ConversationSummary | null;
  originalBackupMessages?: Message[] | null;
  translatedLanguage?: string | null;
  onExportJson: () => void;
  onToast: (msg: string) => void;
  onSummaryUpdated?: (summary: ConversationSummary) => void;
}

const TARGET_LANGUAGES = [
  { name: 'English', label: 'English 🌐' },
  { name: 'Afaan Oromoo', label: 'Afaan Oromoo 🌳' },
  { name: 'Afaan Amaaraa', label: 'አማርኛ 🇪🇹' }
];

export const ExportPdfModal: React.FC<ExportPdfModalProps> = ({
  isOpen,
  onClose,
  messages,
  summary,
  originalBackupMessages,
  translatedLanguage,
  onExportJson,
  onToast,
  onSummaryUpdated
}) => {
  const [docTitle, setDocTitle] = useState("Waraqaa Galmee Marii Afaan Oromoo AI");
  const [languageMode, setLanguageMode] = useState<PdfLanguageMode>('original');
  const [targetLanguage, setTargetLanguage] = useState<string>(translatedLanguage || 'English');
  const [includeSummary, setIncludeSummary] = useState(true);
  const [includeTimestamps, setIncludeTimestamps] = useState(true);
  const [includeMediaDetails, setIncludeMediaDetails] = useState(true);
  const [scope, setScope] = useState<'all' | 'pinned'>('all');
  const [paperSize, setPaperSize] = useState<'a4' | 'letter'>('a4');
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  const isSummaryOnly = languageMode === 'summary-only';
  const pinnedCount = messages.filter(m => m.isPinned).length;
  const userCount = messages.filter(m => m.role === 'user').length;
  const aiCount = messages.filter(m => m.role === 'model').length;
  const targetCount = isSummaryOnly ? 1 : scope === 'pinned' ? pinnedCount : messages.length;

  const handleDownloadPdf = async () => {
    try {
      setIsExporting(true);
      let msgsToExport = messages;
      let summaryToExport = summary;

      // 1. Resolve Language Mode Content
      if (languageMode === 'original') {
        // If chat is currently translated in state, restore original messages for PDF
        msgsToExport = originalBackupMessages && originalBackupMessages.length > 0
          ? originalBackupMessages
          : messages;
      } else if (languageMode === 'translated') {
        // If active chat is already translated to targetLanguage, use it
        if (translatedLanguage === targetLanguage) {
          msgsToExport = messages;
        } else {
          // Translate on the fly for the PDF
          onToast(`🌐 Marii gara ${targetLanguage}tti hiikaa jira...`);
          const baseMsgs = originalBackupMessages && originalBackupMessages.length > 0
            ? originalBackupMessages
            : messages;

          const res = await fetch('/api/translate-conversation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: baseMsgs.map(m => ({ id: m.id, role: m.role, text: m.text })),
              targetLanguage
            })
          });

          if (res.ok) {
            const data = await res.json();
            const map = new Map<string, string>();
            if (Array.isArray(data.translations)) {
              data.translations.forEach((t: { id: string; text: string }) => {
                if (t.id && typeof t.text === 'string') map.set(String(t.id), t.text);
              });
            }
            msgsToExport = baseMsgs.map(m => ({
              ...m,
              text: map.get(String(m.id)) || m.text
            }));
          } else {
            throw new Error("Hiikni afaanii hin milkoofne");
          }
        }
      }

      // 2. Ensure summary is generated if required (either summary-only mode or includeSummary toggled on)
      if ((isSummaryOnly || includeSummary) && !summaryToExport && messages.length > 0) {
        onToast("🧠 Cuunfaa waraqaaf qopheessaa jira...");
        summaryToExport = await generateConversationSummary(msgsToExport);
        if (onSummaryUpdated && summaryToExport) {
          onSummaryUpdated(summaryToExport);
        }
      }

      const options: PdfExportOptions = {
        documentTitle: docTitle.trim() || undefined,
        includeSummary: includeSummary && !!summaryToExport,
        includeTimestamps,
        includeMediaDetails,
        pinnedOnly: scope === 'pinned' && !isSummaryOnly,
        paperSize,
        languageMode,
        targetLanguageName: targetLanguage
      };

      await exportConversationToPdf(msgsToExport, summaryToExport, options);
      onToast("📄 Waraqaan PDF milkaa'inaan buufameera! (PDF exported successfully)");
      setIsExporting(false);
      onClose();
    } catch (err: any) {
      console.error("PDF export error:", err);
      setIsExporting(false);
      onToast(`⚠️ Dogoggora PDF: ${err?.message || "PDF uumuu hin dandeenye"}`);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between pb-4 border-b border-stone-100 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-xs">
                <FileText size={22} />
              </div>
              <div>
                <h3 className="font-bold text-stone-900 text-base flex items-center gap-2">
                  <span>Waraqaa PDF Buusi</span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    jsPDF Document
                  </span>
                </h3>
                <p className="text-xs text-stone-500">
                  Export formatted conversation history as an official PDF document
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Modal Body */}
          <div className="py-4 space-y-4 overflow-y-auto text-xs text-stone-700 pr-1">
            
            {/* Quick Metrics Badge Banner */}
            <div className="grid grid-cols-3 gap-2.5 bg-stone-50 p-3 rounded-xl border border-stone-200/80">
              <div className="text-center p-1.5 bg-white rounded-lg border border-stone-200/60 shadow-xs">
                <span className="text-[10px] text-stone-400 font-medium block">Ergaa Hunda</span>
                <span className="text-sm font-bold text-stone-800">{messages.length}</span>
              </div>
              <div className="text-center p-1.5 bg-white rounded-lg border border-stone-200/60 shadow-xs">
                <span className="text-[10px] text-stone-400 font-medium block">Gaaffii / Deebii</span>
                <span className="text-sm font-bold text-emerald-700">{userCount} / {aiCount}</span>
              </div>
              <div className="text-center p-1.5 bg-white rounded-lg border border-stone-200/60 shadow-xs">
                <span className="text-[10px] text-stone-400 font-medium block">Qabsiifaman</span>
                <span className="text-sm font-bold text-rose-600">{pinnedCount}</span>
              </div>
            </div>

            {/* Language & Content Mode Radio Selection (Original, Translated, Summary only) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-stone-800 font-semibold text-xs">
                  Afaan Waraqaa (Language & Content Format):
                </label>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {languageMode === 'original' 
                    ? 'Original' 
                    : languageMode === 'translated' 
                      ? `Translated (${targetLanguage})` 
                      : 'Summary only'}
                </span>
              </div>

              <div className="space-y-2" role="radiogroup" aria-label="Language selection for generated PDF">
                {/* Radio 1: Original */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    languageMode === 'original'
                      ? 'border-emerald-500 bg-emerald-50/70 text-stone-900 ring-1 ring-emerald-400/80 shadow-xs'
                      : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="pdfLanguageMode"
                    value="original"
                    checked={languageMode === 'original'}
                    onChange={() => setLanguageMode('original')}
                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-stone-900">Afaan Jalqabaa (Original)</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-stone-100 text-stone-600 border border-stone-200 font-medium">
                        Afaan Oromoo / Native
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5 leading-normal">
                      Waraqaa marii bifa fi afaan duraaniitiin buusa (Original transcript as recorded).
                    </p>
                  </div>
                </label>

                {/* Radio 2: Translated */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    languageMode === 'translated'
                      ? 'border-emerald-500 bg-emerald-50/70 text-stone-900 ring-1 ring-emerald-400/80 shadow-xs'
                      : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="pdfLanguageMode"
                    value="translated"
                    checked={languageMode === 'translated'}
                    onChange={() => setLanguageMode('translated')}
                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-stone-900">Marii Hiikkame (Translated)</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 font-medium">
                        Multilingual
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5 leading-normal">
                      Marii gara afaan filatameetti hiikuun waraqaa PDF uuma (Translated transcript preserving formatting).
                    </p>

                    {/* Sub-selector for Target Language when Translated is active */}
                    {languageMode === 'translated' && (
                      <div className="mt-2.5 pt-2 border-t border-emerald-200/60 flex items-center gap-2">
                        <span className="text-[11px] font-medium text-stone-700 shrink-0">Afaan:</span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {TARGET_LANGUAGES.map(lang => (
                            <button
                              key={lang.name}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTargetLanguage(lang.name);
                              }}
                              className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-all ${
                                targetLanguage === lang.name
                                  ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                                  : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                              }`}
                            >
                              {lang.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </label>

                {/* Radio 3: Summary only */}
                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    languageMode === 'summary-only'
                      ? 'border-emerald-500 bg-emerald-50/70 text-stone-900 ring-1 ring-emerald-400/80 shadow-xs'
                      : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="pdfLanguageMode"
                    value="summary-only"
                    checked={languageMode === 'summary-only'}
                    onChange={() => setLanguageMode('summary-only')}
                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-stone-900">Cuunfaa Qofa (Summary only)</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200 font-medium">
                        Executive Brief
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5 leading-normal">
                      Waraqaa cuunfaa gabaabaa, jechoota furtuu fi qabxiilee ijoo qofa buusa (Executive briefing & glossary without message history).
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Document Title Input */}
            <div>
              <label className="block text-stone-700 font-semibold mb-1">
                Mata-duree Waraqaa (Document Title):
              </label>
              <input
                type="text"
                value={docTitle}
                onChange={e => setDocTitle(e.target.value)}
                placeholder="Waraqaa Galmee Marii Afaan Oromoo AI"
                className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            {/* Export Scope (All vs Pinned) - hidden or disabled if summary-only */}
            {!isSummaryOnly && (
              <div>
                <label className="block text-stone-700 font-semibold mb-1.5">
                  Qabiyyee Baafamu (Export Scope):
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all ${
                      scope === 'all'
                        ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-400 font-semibold'
                        : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                    }`}
                  >
                    <Layers size={14} className={scope === 'all' ? 'text-emerald-700' : 'text-stone-400'} />
                    <div>
                      <span className="block text-xs font-semibold">Marii Guutuu</span>
                      <span className="block text-[10px] text-stone-500">All {messages.length} messages</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScope('pinned')}
                    disabled={pinnedCount === 0}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all ${
                      pinnedCount === 0 ? 'opacity-40 cursor-not-allowed bg-stone-50' : ''
                    } ${
                      scope === 'pinned'
                        ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-400 font-semibold'
                        : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                    }`}
                  >
                    <Pin size={14} className={scope === 'pinned' ? 'text-rose-600' : 'text-stone-400'} />
                    <div>
                      <span className="block text-xs font-semibold">Qabsiifaman Qofa</span>
                      <span className="block text-[10px] text-stone-500">{pinnedCount} pinned messages</span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Customization Options */}
            <div className="space-y-2 pt-1 border-t border-stone-100">
              <label className="block text-stone-700 font-semibold">
                Filannoowwan Biroo (Formatting Options):
              </label>

              {/* Include Summary Toggle (if not in summary-only mode) */}
              {!isSummaryOnly && (
                <label className={`flex items-center justify-between p-2 rounded-xl border transition-colors ${
                  summary ? 'hover:bg-stone-50 border-stone-200 cursor-pointer' : 'opacity-60 border-stone-100 cursor-pointer'
                }`}>
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-emerald-600" />
                    <div>
                      <span className="font-medium text-stone-800">Cuunfaa Marii Dabaladhu (Include Summary)</span>
                      <span className="block text-[10px] text-stone-400">
                        {summary ? 'Executive summary, key topics & takeaways' : 'Will generate summary if selected'}
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeSummary}
                    onChange={e => setIncludeSummary(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                  />
                </label>
              )}

              {/* Include Timestamps (if not summary-only) */}
              {!isSummaryOnly && (
                <label className="flex items-center justify-between p-2 rounded-xl border border-stone-200 hover:bg-stone-50 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-stone-500" />
                    <div>
                      <span className="font-medium text-stone-800">Sa'aatii fi Guyyaa (Include Timestamps)</span>
                      <span className="block text-[10px] text-stone-400">Print message timestamps on log cards</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeTimestamps}
                    onChange={e => setIncludeTimestamps(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                  />
                </label>
              )}

              {/* Include Media details (if not summary-only) */}
              {!isSummaryOnly && (
                <label className="flex items-center justify-between p-2 rounded-xl border border-stone-200 hover:bg-stone-50 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2">
                    <Sliders size={14} className="text-stone-500" />
                    <div>
                      <span className="font-medium text-stone-800">Ibsa Miidiyaa AI (AI Media Details)</span>
                      <span className="block text-[10px] text-stone-400">Include prompt & title details for generated media</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeMediaDetails}
                    onChange={e => setIncludeMediaDetails(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                  />
                </label>
              )}
            </div>

            {/* Paper Size selector */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-stone-600 font-medium">Gosa Waraqaa (Paper Size):</span>
              <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-lg border border-stone-200">
                <button
                  type="button"
                  onClick={() => setPaperSize('a4')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                    paperSize === 'a4' ? 'bg-white text-emerald-800 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  A4 (Standard)
                </button>
                <button
                  type="button"
                  onClick={() => setPaperSize('letter')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                    paperSize === 'letter' ? 'bg-white text-emerald-800 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  US Letter
                </button>
              </div>
            </div>

          </div>

          {/* Modal Footer Actions */}
          <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2 shrink-0">
            {/* Alternative: JSON Export */}
            <button
              type="button"
              onClick={() => {
                onExportJson();
                onClose();
              }}
              title="Download raw data backup as JSON"
              className="flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl border border-stone-200 transition-colors"
            >
              <FileCode size={14} className="text-stone-500" />
              <span>JSON Backup</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-stone-600 hover:text-stone-900 text-xs font-semibold rounded-xl hover:bg-stone-100 transition-colors"
              >
                Dhaabi (Cancel)
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isExporting || (!isSummaryOnly && targetCount === 0)}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all hover:shadow active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Qopheessaa jira...</span>
                  </>
                ) : (
                  <>
                    <FileDown size={15} />
                    <span>
                      {isSummaryOnly 
                        ? 'PDF Cuunfaa Buusi' 
                        : languageMode === 'translated' 
                          ? `PDF Buusi (${targetLanguage})` 
                          : `PDF Buusi (${targetCount})`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
