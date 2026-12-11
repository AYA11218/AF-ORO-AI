import React, { useState } from 'react';
import { 
  BookOpen, 
  Sparkles, 
  RefreshCw, 
  Copy, 
  Check, 
  Share2, 
  Volume2, 
  VolumeX, 
  X, 
  Languages, 
  ListOrdered, 
  CheckCircle2, 
  MessageSquare, 
  Pin, 
  Film, 
  Clock, 
  Layers, 
  Search,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ConversationSummary } from '../types/summary';
import { formatSummaryAsMarkdown } from '../services/summarizer';

interface ConversationSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: ConversationSummary | null;
  isGenerating: boolean;
  isStale: boolean;
  onRegenerate: () => void;
  onSpeak: (text: string, id: string) => void;
  speakingId: string | null;
  onShare: (text: string, title?: string) => void;
}

export const ConversationSummaryModal: React.FC<ConversationSummaryModalProps> = ({
  isOpen,
  onClose,
  summary,
  isGenerating,
  isStale,
  onRegenerate,
  onSpeak,
  speakingId,
  onShare
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'topics' | 'vocab' | 'takeaways'>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [vocabSearch, setVocabSearch] = useState('');

  if (!isOpen) return null;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCopyFullSummary = () => {
    if (!summary) return;
    const md = formatSummaryAsMarkdown(summary);
    handleCopy(md, 'full_markdown');
  };

  const handleShareSummary = () => {
    if (!summary) return;
    const textToShare = `📝 Cuunfaa Marii Afaan Oromoo AI:\n\n${summary.summaryOromoo}\n\n🌐 English:\n${summary.summaryEnglish}\n\n💡 Guduunfaa:\n${summary.keyTakeaways.map(t => `• ${t}`).join('\n')}`;
    onShare(textToShare, "Cuunfaa Marii Qoodi (Share Summary)");
  };

  const filteredVocab = summary?.keyVocabulary.filter(v => 
    !vocabSearch.trim() || 
    v.term.toLowerCase().includes(vocabSearch.toLowerCase()) ||
    v.meaningOromoo.toLowerCase().includes(vocabSearch.toLowerCase()) ||
    v.meaningEnglish.toLowerCase().includes(vocabSearch.toLowerCase())
  ) || [];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/70">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-200">
                <BookOpen size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-stone-900 text-base sm:text-lg">Cuunfaa Marii</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Context Recovery
                  </span>
                </div>
                <p className="text-xs text-stone-500">
                  Afaan Oromoo & English Smart Conversation Summary
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onRegenerate}
                disabled={isGenerating}
                title="Haaromsi / Regenerate Summary"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 shadow-xs transition-all disabled:opacity-50"
              >
                <RefreshCw size={14} className={isGenerating ? "animate-spin text-emerald-600" : "text-stone-500"} />
                <span className="hidden sm:inline">{isGenerating ? "Cuunfaa jira..." : "Haaromsi"}</span>
              </button>
              
              <button
                onClick={onClose}
                className="p-2 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Quick Context & Stats Ribbon */}
          {summary && (
            <div className="px-6 py-2.5 bg-emerald-50/60 border-b border-emerald-100/70 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-emerald-900 font-semibold">
                  <MessageSquare size={13} className="text-emerald-700" />
                  {summary.stats.totalMessages} Ergaawwan
                </span>
                <span className="flex items-center gap-1.5 text-stone-600 font-medium">
                  <Pin size={13} className="text-amber-600" />
                  {summary.stats.pinnedCount} Qabsiifaman
                </span>
                {summary.stats.mediaCount > 0 && (
                  <span className="flex items-center gap-1.5 text-stone-600 font-medium">
                    <Film size={13} className="text-purple-600" />
                    {summary.stats.mediaCount} Miidiyaa
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-stone-500 text-[11px]">
                  <Clock size={12} className="text-stone-400" />
                  {new Date(summary.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              {isStale && (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-semibold text-[11px] border border-amber-200">
                  <AlertCircle size={12} className="text-amber-700" />
                  <span>Ergaawwan haaraa jiru • Haaromsi</span>
                </div>
              )}
            </div>
          )}

          {/* Tab Navigation */}
          <div className="flex items-center border-b border-stone-200 px-6 gap-2 bg-white">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'overview'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Languages size={15} />
              <span>Cuunfaa Waliigalaa</span>
            </button>
            <button
              onClick={() => setActiveTab('topics')}
              className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'topics'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Layers size={15} />
              <span>Mata-dureewwan ({summary?.keyTopics.length || 0})</span>
            </button>
            <button
              onClick={() => setActiveTab('vocab')}
              className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'vocab'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <BookOpen size={15} />
              <span>Jechoota ({summary?.keyVocabulary.length || 0})</span>
            </button>
            <button
              onClick={() => setActiveTab('takeaways')}
              className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'takeaways'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <ListOrdered size={15} />
              <span>Guduunfaa ({summary?.keyTakeaways.length || 0})</span>
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-stone-50/40">
            {isGenerating ? (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center animate-bounce">
                  <Sparkles size={24} />
                </div>
                <h4 className="font-bold text-stone-800 text-base">Gemini 3.8 Flash Cuunfaa Marii Qopheessaa Jira...</h4>
                <p className="text-xs text-stone-500 max-w-sm">
                  Ergaawwan marii keessanii xiinxaluun cuunfaa gabaabaa Afaan Oromoo fi Ingiliffaan dhiyeessaa jira.
                </p>
              </div>
            ) : !summary ? (
              <div className="py-16 text-center space-y-3">
                <BookOpen size={36} className="mx-auto text-stone-300" />
                <h4 className="font-semibold text-stone-700">Cuunfaan marii hin jiru</h4>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Marii keessan xiinxaluu fi cuunfaa argachuuf button haaromsi tuqaa.
                </p>
                <button
                  onClick={onRegenerate}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-all"
                >
                  Cuunfaa Jalqabi
                </button>
              </div>
            ) : (
              <>
                {/* 1. OVERVIEW TAB */}
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    {/* Afaan Oromoo Summary Card */}
                    <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-xs relative group">
                      <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-100">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                          <h4 className="font-bold text-stone-900 text-sm">Cuunfaa Gabaabaa (Afaan Oromoo)</h4>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onSpeak(summary.summaryOromoo, 'summary_oromoo')}
                            title={speakingId === 'summary_oromoo' ? "Stop Reading" : "Sagaleedhaan Dhaggeeffadhu (Read Aloud)"}
                            className={`p-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1 ${
                              speakingId === 'summary_oromoo'
                                ? 'bg-red-50 text-red-600 border-red-200'
                                : 'bg-stone-50 text-stone-600 hover:bg-emerald-50 hover:text-emerald-700 border-stone-200'
                            }`}
                          >
                            {speakingId === 'summary_oromoo' ? <VolumeX size={14} /> : <Volume2 size={14} />}
                            <span className="text-[11px] hidden sm:inline">Dubbisi</span>
                          </button>
                          <button
                            onClick={() => handleCopy(summary.summaryOromoo, 'oromoo_text')}
                            title="Copy Oromoo Summary"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors"
                          >
                            {copiedKey === 'oromoo_text' ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-stone-800 leading-relaxed font-normal">
                        {summary.summaryOromoo}
                      </p>
                    </div>

                    {/* English Summary Translation Card */}
                    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs relative group">
                      <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-100">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                          <h4 className="font-bold text-stone-900 text-sm">English Summary & Context</h4>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onSpeak(summary.summaryEnglish, 'summary_english')}
                            title={speakingId === 'summary_english' ? "Stop Reading" : "Read Aloud"}
                            className={`p-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1 ${
                              speakingId === 'summary_english'
                                ? 'bg-red-50 text-red-600 border-red-200'
                                : 'bg-stone-50 text-stone-600 hover:bg-blue-50 hover:text-blue-700 border-stone-200'
                            }`}
                          >
                            {speakingId === 'summary_english' ? <VolumeX size={14} /> : <Volume2 size={14} />}
                            <span className="text-[11px] hidden sm:inline">Read</span>
                          </button>
                          <button
                            onClick={() => handleCopy(summary.summaryEnglish, 'english_text')}
                            title="Copy English Summary"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors"
                          >
                            {copiedKey === 'english_text' ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-stone-700 leading-relaxed font-normal">
                        {summary.summaryEnglish}
                      </p>
                    </div>

                    {/* Quick Highlights Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="p-4 bg-emerald-50/70 border border-emerald-100 rounded-2xl">
                        <h5 className="font-bold text-emerald-900 text-xs uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                          <Layers size={13} className="text-emerald-700" />
                          Mata-dureewwan Ijoo
                        </h5>
                        <ul className="space-y-1 text-xs text-emerald-950 font-medium">
                          {summary.keyTopics.slice(0, 3).map((t, idx) => (
                            <li key={idx} className="truncate">• {t.topicOromoo}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 bg-amber-50/70 border border-amber-100 rounded-2xl">
                        <h5 className="font-bold text-amber-900 text-xs uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-amber-700" />
                          Guduunfaa Qabxii
                        </h5>
                        <p className="text-xs text-amber-950 line-clamp-2">
                          {summary.keyTakeaways[0] || "Marii bu'a-qabeessa taasifameera."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. KEY TOPICS TAB */}
                {activeTab === 'topics' && (
                  <div className="space-y-3">
                    {summary.keyTopics.length === 0 ? (
                      <p className="text-xs text-stone-500 text-center py-8">Mata-dureewwan addaa hin argamne.</p>
                    ) : (
                      summary.keyTopics.map((topic, idx) => (
                        <div key={idx} className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs hover:border-emerald-200 transition-colors">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <h4 className="font-bold text-stone-900 text-sm">{topic.topicOromoo}</h4>
                                <span className="text-[11px] font-semibold text-emerald-700 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-100">
                                  {topic.topicEnglish}
                                </span>
                              </div>
                              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                                {topic.description}
                              </p>
                            </div>
                            <button
                              onClick={() => handleCopy(`${topic.topicOromoo} (${topic.topicEnglish}): ${topic.description}`, `topic_${idx}`)}
                              title="Copy Topic"
                              className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors shrink-0"
                            >
                              {copiedKey === `topic_${idx}` ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* 3. KEY VOCABULARY TAB */}
                {activeTab === 'vocab' && (
                  <div className="space-y-3">
                    {/* Search Vocabulary Filter */}
                    <div className="relative">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={vocabSearch}
                        onChange={(e) => setVocabSearch(e.target.value)}
                        placeholder="Jechoota marii keessaa barbaadi (Search terms)..."
                        className="w-full bg-white pl-9 pr-4 py-2 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                    </div>

                    {filteredVocab.length === 0 ? (
                      <p className="text-xs text-stone-500 text-center py-8">
                        {vocabSearch ? "Jechoonni barbaaddan hin argamne." : "Jechoonni addaa hin galmoofne."}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {filteredVocab.map((vocab, idx) => (
                          <div key={idx} className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs hover:border-emerald-200 transition-colors flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-stone-100">
                                <span className="font-bold text-emerald-800 text-sm font-mono">{vocab.term}</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => onSpeak(vocab.term, `vocab_${idx}`)}
                                    title="Listen pronunciation"
                                    className="p-1 text-stone-400 hover:text-emerald-700 rounded-lg hover:bg-stone-50 transition-colors"
                                  >
                                    <Volume2 size={13} />
                                  </button>
                                  <button
                                    onClick={() => handleCopy(`${vocab.term}: ${vocab.meaningOromoo} — ${vocab.meaningEnglish}`, `vocab_${idx}`)}
                                    title="Copy term"
                                    className="p-1 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-50 transition-colors"
                                  >
                                    {copiedKey === `vocab_${idx}` ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                                  </button>
                                </div>
                              </div>
                              <p className="text-xs text-stone-800 font-medium mb-1">
                                <span className="text-stone-400 text-[10px] uppercase font-bold mr-1">Hiika:</span>
                                {vocab.meaningOromoo}
                              </p>
                              <p className="text-xs text-stone-600 mb-2">
                                <span className="text-stone-400 text-[10px] uppercase font-bold mr-1">English:</span>
                                {vocab.meaningEnglish}
                              </p>
                            </div>
                            {vocab.example && (
                              <div className="mt-2 pt-2 border-t border-stone-50 text-[11px] text-stone-500 italic bg-stone-50/50 p-1.5 rounded-lg">
                                "{vocab.example}"
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. KEY TAKEAWAYS TAB */}
                {activeTab === 'takeaways' && (
                  <div className="space-y-2.5">
                    {summary.keyTakeaways.length === 0 ? (
                      <p className="text-xs text-stone-500 text-center py-8">Guduunfaan addaa hin jiru.</p>
                    ) : (
                      summary.keyTakeaways.map((takeaway, idx) => (
                        <div key={idx} className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs flex items-start gap-3">
                          <CheckCircle2 size={17} className="text-emerald-600 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-xs sm:text-sm text-stone-800 leading-relaxed font-medium">
                              {takeaway}
                            </p>
                          </div>
                          <button
                            onClick={() => handleCopy(takeaway, `takeaway_${idx}`)}
                            title="Copy Takeaway"
                            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors shrink-0"
                          >
                            {copiedKey === `takeaway_${idx}` ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Action Bar */}
          <div className="px-6 py-4 border-t border-stone-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyFullSummary}
                disabled={!summary}
                className="flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition-all disabled:opacity-40"
              >
                {copiedKey === 'full_markdown' ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copiedKey === 'full_markdown' ? 'Waraabameera!' : 'Cuunfaa Guutuu Waraabi'}</span>
              </button>

              <button
                onClick={handleShareSummary}
                disabled={!summary}
                className="flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition-all disabled:opacity-40"
              >
                <Share2 size={14} />
                <span>Qoodi</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-200 transition-all active:scale-95"
            >
              Cufi (Close)
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
