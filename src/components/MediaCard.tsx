import { useState } from 'react';
import { 
  Download, 
  Share2, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Code, 
  Check, 
  Copy, 
  Film, 
  Image as ImageIcon, 
  Sparkles,
  Layers,
  X
} from 'lucide-react';
import { GeneratedMedia } from '../types/media';
import { VideoPlayerCanvas } from './VideoPlayerCanvas';

interface MediaCardProps {
  media: GeneratedMedia;
  onShare?: (text: string, title?: string) => void;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
}

export function MediaCard({ media, onShare, onSpeak, isSpeaking = false }: MediaCardProps) {
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  const handleCopySvg = () => {
    if (media.svgCode) {
      navigator.clipboard.writeText(media.svgCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (media.type === 'image' && media.imageUrl) {
      const link = document.createElement('a');
      link.download = `${media.titleOromoo.replace(/\s+/g, '_')}.png`;
      link.href = media.imageUrl;
      link.click();
    } else if (media.type === 'graphic' && media.svgCode) {
      const blob = new Blob([media.svgCode], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `${media.titleOromoo.replace(/\s+/g, '_')}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleSpeech = () => {
    if (onSpeak) {
      const textToRead = `${media.titleOromoo}. ${media.descriptionOromoo}`;
      onSpeak(textToRead);
    }
  };

  const getTypeBadge = () => {
    switch (media.type) {
      case 'video':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
            <Film size={11} />
            <span>Viidiyoo (Video)</span>
          </span>
        );
      case 'graphic':
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-wider">
            <Layers size={11} />
            <span>Giraafiksii (Graphic)</span>
          </span>
        );
      case 'image':
      default:
        return (
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
            <ImageIcon size={11} />
            <span>Fakkii (Image)</span>
          </span>
        );
    }
  };

  return (
    <>
      <div className="w-full my-3 rounded-2xl overflow-hidden bg-stone-900 border border-stone-800 text-stone-100 shadow-xl transition-all">
        
        {/* Header Title Bar */}
        <div className="p-3.5 bg-stone-950/80 border-b border-stone-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-hidden">
            {getTypeBadge()}
            <span className="text-xs font-semibold text-stone-300 truncate">
              {media.titleOromoo}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onSpeak && (
              <button
                onClick={handleSpeech}
                title="Dubbisi (Read Description)"
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  isSpeaking ? 'bg-amber-500 text-white animate-pulse' : 'text-stone-400 hover:text-white hover:bg-stone-800'
                }`}
              >
                {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            )}

            {media.type === 'graphic' && (
              <button
                onClick={() => setShowCode(!showCode)}
                title={showCode ? "Hide SVG Code" : "Show SVG Code"}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  showCode ? 'bg-indigo-600 text-white' : 'text-stone-400 hover:text-white hover:bg-stone-800'
                }`}
              >
                <Code size={14} />
              </button>
            )}

            {media.type === 'image' && (
              <button
                onClick={() => setIsZoomed(true)}
                title="Zoom Fullscreen"
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
              >
                <Maximize2 size={14} />
              </button>
            )}

            {(media.type === 'image' || media.type === 'graphic') && (
              <button
                onClick={handleDownload}
                title="Download Asset"
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
              >
                <Download size={14} />
              </button>
            )}

            {onShare && (
              <button
                onClick={() => onShare(`${media.titleOromoo}\n\n${media.descriptionOromoo}\n\n[${media.type.toUpperCase()}]: ${media.prompt}`, `Qoodi: ${media.titleOromoo}`)}
                title="Share Media"
                className="p-1.5 rounded-lg text-stone-400 hover:text-emerald-400 hover:bg-stone-800 transition-colors"
              >
                <Share2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Media Content Display */}
        <div className="p-3 bg-stone-950/40">
          {media.type === 'video' ? (
            <VideoPlayerCanvas media={media} />
          ) : media.type === 'graphic' ? (
            <div>
              {showCode ? (
                <div className="relative p-3 bg-stone-950 rounded-xl border border-stone-800 text-[11px] font-mono text-emerald-400 max-h-64 overflow-auto">
                  <button
                    onClick={handleCopySvg}
                    className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-[10px]"
                  >
                    {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copied ? 'Waraabame!' : 'Copy SVG'}</span>
                  </button>
                  <pre className="whitespace-pre-wrap break-all">{media.svgCode}</pre>
                </div>
              ) : (
                <div 
                  className="w-full flex items-center justify-center p-4 bg-stone-950 rounded-xl border border-stone-800/80 shadow-inner overflow-hidden max-h-[420px]"
                  dangerouslySetInnerHTML={{ __html: media.svgCode || '' }}
                />
              )}
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden border border-stone-800 bg-stone-950 group">
              <img
                src={media.imageUrl}
                alt={media.titleOromoo}
                className="w-full h-auto max-h-[440px] object-contain mx-auto cursor-pointer hover:scale-[1.01] transition-transform"
                onClick={() => setIsZoomed(true)}
                referrerPolicy="no-referrer"
              />
              <div 
                onClick={() => setIsZoomed(true)}
                className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity backdrop-blur-[1px]"
              >
                <div className="px-3 py-1.5 rounded-full bg-stone-900/90 text-white text-xs font-medium border border-stone-700 flex items-center gap-1.5">
                  <Maximize2 size={13} />
                  <span>Bal'isi (Zoom)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Description */}
        <div className="p-3 bg-stone-900 border-t border-stone-800/80 space-y-1.5 text-xs">
          <p className="text-stone-200 leading-relaxed font-medium">
            {media.descriptionOromoo}
          </p>
          {media.descriptionEnglish && (
            <p className="text-[11px] text-stone-400 italic">
              {media.descriptionEnglish}
            </p>
          )}
          <div className="pt-1 flex items-center justify-between text-[10px] text-stone-500 border-t border-stone-800/50">
            <span className="truncate">Prompt: "{media.prompt}"</span>
            <span className="shrink-0 uppercase font-mono">{media.style || media.aspectRatio}</span>
          </div>
        </div>
      </div>

      {/* Fullscreen Zoom Modal for Image */}
      {isZoomed && media.imageUrl && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsZoomed(false)}
        >
          <button
            onClick={() => setIsZoomed(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-stone-800 text-white hover:bg-stone-700 transition-colors"
          >
            <X size={20} />
          </button>
          <div className="max-w-4xl max-h-[90vh] flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <img
              src={media.imageUrl}
              alt={media.titleOromoo}
              className="max-h-[80vh] w-auto rounded-xl shadow-2xl border border-stone-800 object-contain"
              referrerPolicy="no-referrer"
            />
            <div className="flex items-center gap-3 text-white text-xs bg-stone-900/90 px-4 py-2 rounded-full border border-stone-800">
              <span className="font-semibold">{media.titleOromoo}</span>
              <span>•</span>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1 text-emerald-400 hover:underline font-semibold"
              >
                <Download size={13} />
                <span>Download HD</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
