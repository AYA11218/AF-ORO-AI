import React, { useState } from 'react';
import { 
  BookOpen, 
  Sparkles, 
  RefreshCw, 
  ChevronRight, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle, 
  CheckCircle2, 
  Volume2, 
  VolumeX,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ConversationSummary } from '../types/summary';

interface QuickContextBarProps {
  summary: ConversationSummary | null;
  messageCount: number;
  isGenerating: boolean;
  isStale: boolean;
  onOpenModal: () => void;
  onGenerate: () => void;
  onSpeak?: (text: string) => void;
  speakingId?: string | null;
}

export const QuickContextBar: React.FC<QuickContextBarProps> = ({
  summary,
  messageCount,
  isGenerating,
  isStale,
  onOpenModal,
  onGenerate,
  onSpeak,
  speakingId
}) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // If user dismissed it for now, allow them to hide it
  if (isDismissed) return null;

  // If there are less than 2 messages, don't show the context bar
  if (messageCount < 2 && !summary) return null;

  return (
    <div className="w-full px-4 pt-3 pb-1">
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-emerald-50 via-teal-50 to-stone-50 border border-emerald-200/80 rounded-2xl p-3 shadow-xs transition-all"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <BookOpen size={14} />
              </div>
              
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-emerald-950 uppercase tracking-wide">
                    Context Recovery
                  </span>
                  {summary && isStale && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                      <AlertCircle size={10} />
                      Ergaa Haaraa
                    </span>
                  )}
                  {summary && !isStale && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 size={10} />
                      Cuunfameera
                    </span>
                  )}
                </div>

                <p className="text-xs text-stone-700 truncate font-medium mt-0.5">
                  {summary ? (
                    <span>
                      <strong className="text-stone-900 font-semibold">Cuunfaa: </strong>
                      {summary.summaryOromoo}
                    </span>
                  ) : (
                    <span>Marii kana cuunfitee yeroo gabaabaa keessatti hubadhu (Summarize chat for quick context recovery)</span>
                  )}
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              {summary ? (
                <>
                  <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    title={isExpanded ? "Collapse preview" : "Expand preview"}
                    className="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-white/60 rounded-lg transition-colors hidden sm:flex"
                  >
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  <button
                    onClick={onGenerate}
                    disabled={isGenerating}
                    title="Haaromsi / Refresh Summary"
                    className="p-1.5 text-stone-500 hover:text-emerald-700 hover:bg-white/80 rounded-lg transition-colors disabled:opacity-40"
                  >
                    <RefreshCw size={14} className={isGenerating ? "animate-spin text-emerald-600" : ""} />
                  </button>

                  <button
                    onClick={onOpenModal}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all active:scale-95"
                  >
                    <span>Ilaali</span>
                    <ChevronRight size={13} />
                  </button>
                </>
              ) : (
                <button
                  onClick={onGenerate}
                  disabled={isGenerating}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all active:scale-95 disabled:opacity-50"
                >
                  <Sparkles size={13} className={isGenerating ? "animate-spin" : "animate-pulse"} />
                  <span>{isGenerating ? "Cuunfaa jira..." : "Cuunfi (Summarize)"}</span>
                </button>
              )}

              <button
                onClick={() => setIsDismissed(true)}
                title="Dismiss context bar"
                className="p-1 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200/50 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Collapsible Expanded Preview */}
          <AnimatePresence>
            {isExpanded && summary && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 pt-3 border-t border-emerald-200/60 text-xs space-y-2 overflow-hidden"
              >
                <div className="bg-white/80 rounded-xl p-3 border border-emerald-100">
                  <p className="text-stone-800 font-medium leading-relaxed">
                    {summary.summaryOromoo}
                  </p>
                  <p className="text-stone-500 italic mt-1.5 pt-1.5 border-t border-stone-100 text-[11px]">
                    {summary.summaryEnglish}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {summary.keyTopics.map((topic, i) => (
                      <span key={i} className="px-2 py-0.5 bg-white border border-stone-200 rounded-md text-[10px] font-semibold text-emerald-800">
                        {topic.topicOromoo}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={onOpenModal}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline flex items-center gap-1"
                  >
                    <span>Cuunfaa guutuu fi jechoota ilaali</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
};
