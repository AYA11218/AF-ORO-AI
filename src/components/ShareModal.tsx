import React, { useState } from 'react';
import { 
  Share2, 
  X, 
  Copy, 
  Check, 
  Send, // Telegram icon substitute or Lucide Send
  MessageCircle, // WhatsApp
  Twitter, 
  Facebook, 
  Linkedin, 
  Smartphone,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  shareText: string;
  appUrl?: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  title = "Hiriyyootaaf qoodi (Share)",
  shareText,
  appUrl = window.location.href
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const fullShareMessage = `${shareText}\n\n— Generated with Afaan Oromoo AI (${appUrl})`;

  const encodedText = encodeURIComponent(fullShareMessage);
  const encodedUrl = encodeURIComponent(appUrl);
  const encodedShortText = encodeURIComponent(shareText);

  // Social Sharing Links
  const shareLinks = [
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      bgColor: 'bg-emerald-500 hover:bg-emerald-600 text-white',
      url: `https://api.whatsapp.com/send?text=${encodedText}`,
    },
    {
      name: 'Telegram',
      icon: Send,
      bgColor: 'bg-sky-500 hover:bg-sky-600 text-white',
      url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedShortText}`,
    },
    {
      name: 'X (Twitter)',
      icon: Twitter,
      bgColor: 'bg-stone-900 hover:bg-black text-white',
      url: `https://twitter.com/intent/tweet?text=${encodedText}`,
    },
    {
      name: 'Facebook',
      icon: Facebook,
      bgColor: 'bg-blue-600 hover:bg-blue-700 text-white',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedShortText}`,
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      bgColor: 'bg-blue-700 hover:bg-blue-800 text-white',
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
  ];

  const handleCopy = () => {
    navigator.clipboard.writeText(fullShareMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Afaan Oromoo AI Assistant',
          text: fullShareMessage,
          url: appUrl,
        });
      } catch (err) {
        console.warn('Native share cancelled or failed', err);
      }
    } else {
      handleCopy();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Share2 size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-stone-900 text-base sm:text-lg">{title}</h3>
                <p className="text-xs text-stone-500">Midiyaaleetti Qoodduu (Social Sharing)</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Message Preview Box */}
          <div className="my-4 p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-[11px] text-stone-500 font-semibold uppercase tracking-wider">
              <span>Maa'ii Qoodamuu (Preview)</span>
              <Sparkles size={12} className="text-emerald-600" />
            </div>
            <p className="text-xs text-stone-800 leading-relaxed max-h-24 overflow-y-auto line-clamp-4 font-mono bg-white p-2.5 rounded-lg border border-stone-100">
              {shareText}
            </p>
          </div>

          {/* Social Platforms Grid */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Midiyaa Filadhu (Choose Platform)</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {shareLinks.map((platform) => {
                const Icon = platform.icon;
                return (
                  <a
                    key={platform.name}
                    href={platform.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-2 p-2.5 rounded-xl ${platform.bgColor} text-xs font-semibold shadow-xs transition-transform active:scale-95 justify-center`}
                  >
                    <Icon size={16} />
                    <span>{platform.name}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Copy Link & Native Share Actions */}
          <div className="mt-5 pt-4 border-t border-stone-100 space-y-2">
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-semibold border border-stone-200 transition-colors"
              >
                {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                <span>{copied ? 'Waraabameera! (Copied)' : 'Waraabi (Copy Text)'}</span>
              </button>

              {'share' in navigator && (
                <button
                  onClick={handleNativeShare}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-200 transition-colors shrink-0"
                >
                  <Smartphone size={16} />
                  <span>Device Share</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
