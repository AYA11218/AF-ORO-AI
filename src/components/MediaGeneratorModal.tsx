import { useState } from 'react';
import { 
  X, 
  Sparkles, 
  Image as ImageIcon, 
  Film, 
  Layers, 
  Loader2, 
  Send, 
  Download, 
  Mic, 
  Sliders, 
  Wand2, 
  Check, 
  RefreshCw 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MediaType, AspectRatio, ImageStyle, VideoMotion, GraphicType, GeneratedMedia } from '../types/media';
import { generateAiImage, generateAiVideo, generateAiGraphic } from '../services/mediaGenerator';
import { MediaCard } from './MediaCard';

interface MediaGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToChat: (media: GeneratedMedia) => void;
  onShare: (text: string, title?: string) => void;
  onSpeak: (text: string) => void;
  speakingMessageId: string | null;
  initialType?: MediaType;
}

const PRESETS: Record<MediaType, Array<{ title: string; prompt: string }>> = {
  image: [
    { title: "🌳 Oda Tree & Gadaa Heritage", prompt: "A majestic ancient Oda tree in a lush golden meadow during sunrise, cultural sacred atmosphere, high resolution photorealistic" },
    { title: "🦌 Bale Mountains Nyala", prompt: "Majestic Mountain Nyala standing on the scenic alpine plateau of Bale Mountains, misty morning light, national geographic wildlife photography" },
    { title: "☕ Oromo Coffee Ceremony", prompt: "Traditional Oromo coffee ceremony with clay Jebena pouring fragrant steaming coffee, grass on floor, glowing warm light, cinematic cultural photo" },
    { title: "👗 Cultural Attire Waaqeffanna", prompt: "Traditional Oromo festive attire with intricate embroidery and beaded jewelry, smiling model, elegant portrait photography" },
    { title: "🏙️ Finfinne Modern Skyline", prompt: "Modern architectural cityscape of Finfinne Addis Ababa at twilight with glowing lights and futuristic Ethiopian cultural elements" }
  ],
  video: [
    { title: "🌅 Cinematic Oromia Sunrise", prompt: "Cinematic drone flyover across the rolling green highlands and mountain ranges of Oromia as golden sunrise illuminates the mist" },
    { title: "🌊 Rift Valley Lakes Journey", prompt: "Smooth gliding camera movement over sparkling waters of Lake Wonchi crater with lush green volcanic hills in background" },
    { title: "🐎 Oromo Horsemen Gallop", prompt: "Epic slow motion cinematic tracking shot of traditional Oromo horsemen galloping across the open savannah plain" },
    { title: "🌾 Harvest Winds in Arsi", prompt: "Golden wheat and teff fields swaying gracefully in the gentle breeze under a vibrant blue sky with drifting clouds" }
  ],
  graphic: [
    { title: "🛡️ Oromo Gadaa Emblem Badge", prompt: "Modern minimalist vector badge emblem featuring the sacred Oda tree, Gadaa tricolor black red white banner, clean SVG vector" },
    { title: "☕ Traditional Jebena Vector Icon", prompt: "Elegant geometric vector icon illustration of traditional Ethiopian coffee pot Jebena with steam curves and coffee beans" },
    { title: "📊 Agricultural Growth Infographic", prompt: "Clean modern infographic diagram showing sustainable coffee and teff agriculture lifecycle, bilingual labels" },
    { title: "🔆 Solar & Clean Energy Diagram", prompt: "Vector diagram explaining solar power clean energy transition in rural Oromia communities with clean icons and arrows" }
  ]
};

export function MediaGeneratorModal({
  isOpen,
  onClose,
  onSendToChat,
  onShare,
  onSpeak,
  speakingMessageId,
  initialType = 'image'
}: MediaGeneratorModalProps) {
  const [activeType, setActiveType] = useState<MediaType>(initialType);
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [imageStyle, setImageStyle] = useState<ImageStyle>('photorealistic');
  const [videoMotion, setVideoMotion] = useState<VideoMotion>('cinematic-pan');
  const [graphicType, setGraphicType] = useState<GraphicType>('symbol');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<GeneratedMedia | null>(null);
  const [statusText, setStatusText] = useState('');

  if (!isOpen) return null;

  const handleGenerate = async () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isGenerating) return;

    setIsGenerating(true);
    setGeneratedResult(null);

    if (activeType === 'image') {
      setStatusText("Fakkii AI uumaa jira... (Synthesizing visual image...)");
      try {
        const media = await generateAiImage(trimmedPrompt, {
          aspectRatio,
          style: imageStyle
        });
        setGeneratedResult(media);
      } catch (e) {
        console.error(e);
      }
    } else if (activeType === 'video') {
      setStatusText("Viidiyoo sochii AI qopheessaa jira... (Generating motion video scene...)");
      try {
        const media = await generateAiVideo(trimmedPrompt, {
          motion: videoMotion,
          aspectRatio: aspectRatio === '1:1' ? '16:9' : aspectRatio
        });
        setGeneratedResult(media);
      } catch (e) {
        console.error(e);
      }
    } else if (activeType === 'graphic') {
      setStatusText("Giraafiksii vector SVG qindeessaa jira... (Generating vector illustration...)");
      try {
        const media = await generateAiGraphic(trimmedPrompt, {
          graphicType,
          aspectRatio
        });
        setGeneratedResult(media);
      } catch (e) {
        console.error(e);
      }
    }

    setIsGenerating(false);
  };

  const handlePostToChat = () => {
    if (generatedResult) {
      onSendToChat(generatedResult);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-3xl bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-stone-950 border-b border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-900/50">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
                AI Media Studio (Fakkii, Viidiyoo & Giraafiksii)
              </h2>
              <p className="text-xs text-stone-400">
                Afaan Oromootiin fakkii, viidiyoo fi vector giraafiksii uumi
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-3 gap-2 p-1 bg-stone-950 rounded-2xl border border-stone-800">
            <button
              onClick={() => {
                setActiveType('image');
                setGeneratedResult(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeType === 'image'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950'
                  : 'text-stone-400 hover:text-white hover:bg-stone-800'
              }`}
            >
              <ImageIcon size={16} />
              <span>Fakkii (Image)</span>
            </button>

            <button
              onClick={() => {
                setActiveType('video');
                setGeneratedResult(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeType === 'video'
                  ? 'bg-amber-600 text-white shadow-lg shadow-amber-950'
                  : 'text-stone-400 hover:text-white hover:bg-stone-800'
              }`}
            >
              <Film size={16} />
              <span>Viidiyoo (Video)</span>
            </button>

            <button
              onClick={() => {
                setActiveType('graphic');
                setGeneratedResult(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeType === 'graphic'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
                  : 'text-stone-400 hover:text-white hover:bg-stone-800'
              }`}
            >
              <Layers size={16} />
              <span>Giraafiksii (Graphic)</span>
            </button>
          </div>

          {/* Prompt Input Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-300">
              <label className="font-semibold flex items-center gap-1.5">
                <Wand2 size={13} className="text-emerald-400" />
                <span>Wanta uumamuu barbaaddu ibsi (Describe prompt):</span>
              </label>
              <span className="text-[11px] text-stone-500 font-mono">Afaan Oromoo ykn English</span>
            </div>

            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  activeType === 'image'
                    ? "Fkn: Fakkii Gaara Baale fi Bosona Oromiyaa barii yeroo aduun baatu..."
                    : activeType === 'video'
                    ? "Fkn: Viidiyoo sochii barii aduun baatu bosona Oda keessatti..."
                    : "Fkn: Mallattoo Gadaa Oda tree emblem vector badge..."
                }
                rows={3}
                className="w-full p-3.5 bg-stone-950 border border-stone-800 rounded-2xl text-stone-100 placeholder-stone-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-sm leading-relaxed"
              />
            </div>
          </div>

          {/* Cultural Prompt Presets Pills */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
              Fakkeenya Qophaa'e (Quick Presets):
            </span>
            <div className="flex flex-wrap gap-2">
              {PRESETS[activeType].map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => setPrompt(preset.prompt)}
                  className="px-3 py-1.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-800 text-stone-300 hover:text-white text-xs font-medium transition-colors text-left"
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>

          {/* Options & Settings Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-stone-950/60 rounded-2xl border border-stone-800/80 text-xs">
            {/* Aspect Ratio */}
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-300">Guddina (Aspect Ratio):</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['1:1', '16:9', '9:16', '4:3'] as AspectRatio[]).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all text-center ${
                      aspectRatio === ratio
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                        : 'bg-stone-900 text-stone-400 border-stone-800 hover:text-stone-200'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode-Specific Style/Motion Control */}
            {activeType === 'image' && (
              <div className="space-y-1.5">
                <label className="font-semibold text-stone-300">Akkaataa Fakkii (Style):</label>
                <select
                  value={imageStyle}
                  onChange={(e) => setImageStyle(e.target.value as ImageStyle)}
                  className="w-full p-2 bg-stone-900 border border-stone-800 rounded-lg text-stone-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="photorealistic">Photorealistic (Dhugoomsaa)</option>
                  <option value="cinematic">Cinematic (Haala Fiilmii)</option>
                  <option value="cultural-art">Cultural Art (Aadaa Oromoo)</option>
                  <option value="digital-painting">Digital Painting</option>
                  <option value="3d-render">3D Anime / CGI</option>
                  <option value="minimalist-vector">Minimalist Vector</option>
                  <option value="watercolor">Watercolor Painting</option>
                </select>
              </div>
            )}

            {activeType === 'video' && (
              <div className="space-y-1.5">
                <label className="font-semibold text-stone-300">Sochii Viidiyoo (Motion Type):</label>
                <select
                  value={videoMotion}
                  onChange={(e) => setVideoMotion(e.target.value as VideoMotion)}
                  className="w-full p-2 bg-stone-900 border border-stone-800 rounded-lg text-stone-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="cinematic-pan">Cinematic Pan (Sochii Bal'aa)</option>
                  <option value="drone-flyover">Drone Flyover (Sochii Samii)</option>
                  <option value="slow-motion">Slow Motion (Suuta Socho'u)</option>
                  <option value="zoom-in">Zoom In (Dhiyeessuu)</option>
                  <option value="parallax-depth">Parallax 3D Depth</option>
                </select>
              </div>
            )}

            {activeType === 'graphic' && (
              <div className="space-y-1.5">
                <label className="font-semibold text-stone-300">Gosa Giraafiksii (Graphic Type):</label>
                <select
                  value={graphicType}
                  onChange={(e) => setGraphicType(e.target.value as GraphicType)}
                  className="w-full p-2 bg-stone-900 border border-stone-800 rounded-lg text-stone-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="symbol">Mallattoo / Cultural Symbol</option>
                  <option value="badge">Waraqaa / Emblem Badge</option>
                  <option value="diagram">Diagram / Flowchart</option>
                  <option value="infographic">Infographic Banner</option>
                  <option value="pattern">Aadaa Geometric Pattern</option>
                </select>
              </div>
            )}
          </div>

          {/* Action Trigger Button */}
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-xl transition-all ${
              activeType === 'image'
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
                : activeType === 'video'
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-950'
            } disabled:opacity-40 disabled:hover:scale-100 active:scale-98`}
          >
            {isGenerating ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>{statusText || "Uumaa jira..."}</span>
              </>
            ) : (
              <>
                <Sparkles size={18} />
                <span>
                  {activeType === 'image'
                    ? "Fakkii Uumi (Generate Image)"
                    : activeType === 'video'
                    ? "Viidiyoo Uumi (Generate Video)"
                    : "Giraafiksii Uumi (Generate Graphic)"}
                </span>
              </>
            )}
          </button>

          {/* Generated Result Preview Area */}
          {generatedResult && (
            <div className="pt-4 border-t border-stone-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Check size={14} />
                  <span>Uumameera! (Generated Successfully)</span>
                </span>

                <button
                  onClick={handlePostToChat}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-950 transition-all"
                >
                  <Send size={13} />
                  <span>Mariitti Ergi (Send to Chat)</span>
                </button>
              </div>

              <MediaCard
                media={generatedResult}
                onShare={onShare}
                onSpeak={onSpeak}
                isSpeaking={speakingMessageId === generatedResult.id}
              />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
