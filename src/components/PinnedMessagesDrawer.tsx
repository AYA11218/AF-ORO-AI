import React, { useState, useMemo } from 'react';
import { 
  Pin, 
  PinOff, 
  X, 
  Search, 
  Volume2, 
  VolumeX, 
  Copy, 
  Check, 
  Share2, 
  ArrowUpRight, 
  Bot, 
  User, 
  Mic, 
  Sparkles,
  Download,
  Trash2,
  Calendar,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Message } from '../services/storage';

interface PinnedMessagesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  onUnpin: (messageId: string) => void;
  onUnpinAll: () => void;
  onJumpTo: (messageId: string) => void;
  onSpeak: (text: string, messageId: string) => void;
  speakingMessageId: string | null;
  onShare: (text: string, title?: string) => void;
  onPinLatest?: () => void;
}

export const PinnedMessagesDrawer: React.FC<PinnedMessagesDrawerProps> = ({
  isOpen,
  onClose,
  messages,
  onUnpin,
  onUnpinAll,
  onJumpTo,
  onSpeak,
  speakingMessageId,
  onShare,
  onPinLatest
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<'all' | 'model' | 'user'>('all');

  const pinnedMessages = useMemo(() => {
    return messages.filter(m => m.isPinned);
  }, [messages]);

  const filteredMessages = useMemo(() => {
    return pinnedMessages.filter(m => {
      const matchesSearch = !searchQuery.trim() || 
        m.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.media?.titleOromoo?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = filterRole === 'all' || m.role === filterRole;
      return matchesSearch && matchesRole;
    });
  }, [pinnedMessages, searchQuery, filterRole]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(prev => prev === id ? null : prev);
    }, 2000);
  };

  const handleExportPinned = () => {
    if (pinnedMessages.length === 0) return;
    const content = pinnedMessages.map((m, idx) => {
      const roleStr = m.role === 'model' ? 'Gemini AI' : 'User';
      const timeStr = m.timestamp ? new Date(m.timestamp).toLocaleString() : '';
      return `--- [${idx + 1}] ${roleStr} (${timeStr}) ---\n${m.text}\n`;
    }).join('\n\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `afaan-oromoo-pinned-translations-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTimestamp = (ts?: number) => {
    if (!ts) return '';
    const date = new Date(ts);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
        {/* Backdrop for mobile / tablet */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs transition-opacity"
        />

        {/* Sidebar Panel */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="relative w-full max-w-md bg-white border-l border-stone-200 shadow-2xl h-full flex flex-col z-10"
        >
          {/* Header */}
          <div className="p-4 border-b border-stone-200 bg-stone-50/90 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 flex items-center justify-center shadow-2xs">
                  <Pin size={18} className="fill-amber-500 text-amber-700" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-stone-900">
                      Ergaawwan Qabsiifaman
                    </h2>
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                      {pinnedMessages.length}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 font-medium">
                    Pinned translations & key information
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {pinnedMessages.length > 0 && (
                  <button
                    onClick={handleExportPinned}
                    title="Buusi / Export Pinned Translations as Text"
                    className="p-2 text-stone-600 hover:text-emerald-700 hover:bg-stone-200/70 rounded-xl transition-colors"
                  >
                    <Download size={16} />
                  </button>
                )}
                {pinnedMessages.length > 0 && (
                  <button
                    onClick={onUnpinAll}
                    title="Hunda kaasi / Unpin All"
                    className="p-2 text-stone-400 hover:text-red-600 hover:bg-stone-200/70 rounded-xl transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/70 rounded-xl transition-colors"
                  aria-label="Cufi"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Search and Filters if we have pinned messages */}
            {pinnedMessages.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Barbaadi / Search pinned translations..."
                    className="w-full pl-9 pr-7 py-1.5 bg-white border border-stone-200 rounded-xl text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-stone-400"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setFilterRole('all')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        filterRole === 'all'
                          ? 'bg-stone-800 text-white'
                          : 'bg-stone-200/70 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      Hunda ({pinnedMessages.length})
                    </button>
                    <button
                      onClick={() => setFilterRole('model')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        filterRole === 'model'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-200/70 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      Gemini ({pinnedMessages.filter(m => m.role === 'model').length})
                    </button>
                    <button
                      onClick={() => setFilterRole('user')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        filterRole === 'user'
                          ? 'bg-stone-700 text-white'
                          : 'bg-stone-200/70 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      User ({pinnedMessages.filter(m => m.role === 'user').length})
                    </button>
                  </div>

                  <span className="text-[11px] text-stone-400">
                    {filteredMessages.length} argame
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* List Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {pinnedMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-500">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mb-4 shadow-sm">
                  <Pin size={30} className="fill-amber-400/40 text-amber-600" />
                </div>
                <h3 className="text-base font-bold text-stone-800 mb-1">
                  Ergaan qabsiifame hin jiru
                </h3>
                <p className="text-xs text-stone-500 max-w-xs mb-4 leading-relaxed">
                  Ergaawwan marii irratti mallattoo qabsiisaa (📌) cuqaasuun hiikaafi odeeffannoo barbaachisaa asitti kuufadhaa.
                </p>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-left text-xs text-stone-600 space-y-2 mb-4 w-full">
                  <div className="flex items-start gap-2">
                    <span className="text-amber-600 font-bold">1.</span>
                    <span>Ergaa kamiyyuu irratti qaree harkaa (hover) geessaa.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-amber-600 font-bold">2.</span>
                    <span>Mallattoo <span className="font-semibold text-stone-800">📌 Pin</span> cuqaasaa.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-amber-600 font-bold">3.</span>
                    <span>Sagaleedhaanis: <span className="italic font-semibold text-emerald-700">"Ergaa qabsiisi"</span> jedhaa!</span>
                  </div>
                </div>

                {onPinLatest && (
                  <button
                    onClick={onPinLatest}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                  >
                    <Pin size={13} className="fill-white" />
                    <span>Ergaa dhumaa qabsiisi (Pin latest message)</span>
                  </button>
                )}
              </div>
            ) : filteredMessages.length === 0 ? (
              <div className="text-center py-12 text-stone-500 text-xs">
                <Search size={24} className="mx-auto mb-2 text-stone-400" />
                <p>Ergaan walsimu hin argamne: <span className="font-semibold">"{searchQuery}"</span></p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-2 text-emerald-700 font-medium hover:underline"
                >
                  Barbaacha qulqulleessi
                </button>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isModel = msg.role === 'model';
                const isSpeakingThis = speakingMessageId === msg.id;

                return (
                  <motion.div
                    key={msg.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group relative bg-white border border-stone-200/90 hover:border-amber-400/80 rounded-2xl p-3.5 shadow-2xs hover:shadow-sm transition-all"
                  >
                    {/* Card Top Row */}
                    <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-stone-100">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                          isModel ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-800 text-white'
                        }`}>
                          {isModel ? <Bot size={14} /> : <User size={14} />}
                        </div>
                        <span className="text-xs font-bold text-stone-800">
                          {isModel ? 'Gemini AI' : 'Ergaa Kee (You)'}
                        </span>
                        {msg.isVoiceInput && (
                          <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Mic size={10} /> Sagalee
                          </span>
                        )}
                        {msg.media && (
                          <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <Sparkles size={10} /> {msg.media.type}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {msg.timestamp && (
                          <span className="text-[10px] text-stone-400 font-mono">
                            {formatTimestamp(msg.timestamp)}
                          </span>
                        )}
                        <button
                          onClick={() => onUnpin(msg.id)}
                          title="Qabsiisa kaasi (Unpin this message)"
                          className="p-1 text-amber-600 hover:text-stone-400 hover:bg-stone-100 rounded-lg transition-colors ml-1"
                        >
                          <PinOff size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Message Text */}
                    <div className="text-xs sm:text-[13px] text-stone-700 leading-relaxed whitespace-pre-wrap line-clamp-6 select-text mb-3">
                      {msg.text}
                    </div>

                    {/* Media Thumbnail preview if applicable */}
                    {msg.media && (
                      <div className="mb-3 p-2 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center gap-2.5">
                        {msg.media.type === 'graphic' && msg.media.svgCode ? (
                          <div 
                            className="w-12 h-12 bg-white rounded-lg border border-stone-200 p-1 shrink-0 flex items-center justify-center overflow-hidden"
                            dangerouslySetInnerHTML={{ __html: msg.media.svgCode }}
                          />
                        ) : msg.media.imageUrl ? (
                          <img 
                            src={msg.media.imageUrl} 
                            alt={msg.media.titleOromoo}
                            className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                            <Layers size={18} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-stone-800 truncate">
                            {msg.media.titleOromoo}
                          </p>
                          <p className="text-[10px] text-stone-500 truncate">
                            {msg.media.title}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Card Actions Row */}
                    <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-xs">
                      <div className="flex items-center gap-1">
                        {/* Jump to Message button */}
                        <button
                          onClick={() => onJumpTo(msg.id)}
                          title="Iddoo ergaa kanatti ce'i (Jump to message in conversation)"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-amber-100 hover:text-amber-900 text-stone-700 rounded-lg font-semibold text-[11px] transition-colors"
                        >
                          <ArrowUpRight size={12} className="text-amber-600" />
                          <span>Ce'i (Jump)</span>
                        </button>

                        {/* Read out loud */}
                        <button
                          onClick={() => onSpeak(msg.text, msg.id)}
                          title="Sagaleedhaan dubbisi (Listen to translation)"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-colors ${
                            isSpeakingThis
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                          }`}
                        >
                          {isSpeakingThis ? (
                            <>
                              <VolumeX size={12} className="text-amber-600 animate-pulse" />
                              <span>Dhaabi</span>
                            </>
                          ) : (
                            <>
                              <Volume2 size={12} className="text-emerald-600" />
                              <span>Dubbisi</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {/* Copy button */}
                        <button
                          onClick={() => handleCopy(msg.text, msg.id)}
                          title="Garagalchi (Copy text)"
                          className="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition-colors"
                        >
                          {copiedId === msg.id ? (
                            <Check size={13} className="text-emerald-600" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>

                        {/* Share button */}
                        <button
                          onClick={() => onShare(msg.text, isModel ? "Afaan Oromoo Pinned Translation" : "Afaan Oromoo Pinned Note")}
                          title="Qoodi (Share translation)"
                          className="p-1.5 text-stone-500 hover:text-emerald-700 hover:bg-stone-100 rounded-lg transition-colors"
                        >
                          <Share2 size={13} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Footer with summary */}
          {pinnedMessages.length > 0 && (
            <div className="p-3 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500 font-medium">
              <span className="flex items-center gap-1.5">
                <Pin size={12} className="fill-amber-500 text-amber-600" />
                <span>{pinnedMessages.length} kuufameera (pinned)</span>
              </span>
              <button
                onClick={handleExportPinned}
                className="text-emerald-700 hover:text-emerald-900 font-semibold hover:underline flex items-center gap-1"
              >
                <Download size={12} />
                <span>Download as .txt</span>
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
