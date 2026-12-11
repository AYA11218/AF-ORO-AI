import React from 'react';
import { Mic, X, Volume2, Sparkles, Command, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VoiceCommandGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VoiceCommandGuide: React.FC<VoiceCommandGuideProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const commands = [
    {
      oromo: "Fakkii tolchi / Generate Image",
      english: "Generates high quality AI image from your spoken prompt",
      trigger: '"Fakkii tolchi [prompt]" or "Generate image [prompt]"',
    },
    {
      oromo: "Viidiyoo tolchi / Generate Video",
      english: "Generates cinematic AI motion video scene from prompt",
      trigger: '"Viidiyoo tolchi [prompt]" or "Generate video [prompt]"',
    },
    {
      oromo: "Giraafiksii tolchi / Generate Graphic",
      english: "Generates SVG vector diagram, icon, or cultural badge",
      trigger: '"Giraafiksii tolchi [prompt]" or "Generate graphic [prompt]"',
    },
    {
      oromo: "Deebisii dubbisi / Speech Back",
      english: "Speaks back what speech recognition recognized for verification",
      trigger: '"Deebisi" or "Speech Back" or "Read Back"',
    },
    {
      oromo: "Ergi / Send",
      english: "Sends the currently spoken text as a message",
      trigger: '"Ergi" or "Send"',
    },
    {
      oromo: "Qoodi / Share",
      english: "Opens social media sharing options for latest response",
      trigger: '"Qoodi" or "Share"',
    },
    {
      oromo: "Qulqulleessi / Haaraa",
      english: "Clears the current chat history",
      trigger: '"Qulqulleessi" or "Clear"',
    },
    {
      oromo: "Waraqaa PDF Buusi / Export PDF",
      english: "Exports and downloads formatted conversation history as an official PDF document",
      trigger: '"PDF buusi" or "Export PDF" or "Waraqaa PDF"',
    },
    {
      oromo: "Kuusaa Baasi / Export Data",
      english: "Exports and downloads auto-saved conversation data as JSON file",
      trigger: '"Kuusaa baasi" or "Export data" or "Download chat"',
    },
    {
      oromo: "Ergaawwan Qabsiifaman / Pinned Messages",
      english: "Opens the pinned messages and translations sidebar",
      trigger: '"Ergaawwan qabsiifaman" or "Show pinned" or "Open pinned"',
    },
    {
      oromo: "Ergaa qabsiisi / Pin Message",
      english: "Pins the latest AI response to keep it accessible in the sidebar",
      trigger: '"Ergaa qabsiisi" or "Pin message" or "Pin last"',
    },
    {
      oromo: "Cuunfaa / Summarize Chat",
      english: "Generates or views smart bilingual summary for quick context recovery",
      trigger: '"Cuunfaa" or "Cuunfi" or "Summarize chat"',
    },
    {
      oromo: "Marii Hiiki / Translate Chat",
      english: "Translates entire conversation into another language keeping structure intact",
      trigger: '"Marii hiiki" or "Translate chat" or "Afaan jijjiiri"',
    },
    {
      oromo: "Harkaa-Bilisa / Continuous Dialogue",
      english: "Enables hands-free conversational turn-taking (AI listens automatically after speaking)",
      trigger: '"Harkaa bilisa" or "Continuous mode" or "Hands free"',
    },
    {
      oromo: "Dhaabi / Interrupt / Stop",
      english: "Instantly interrupts AI speech (barge-in) or stops voice listening",
      trigger: '"Dhaabi" or "Stop" or "Interrupt"',
    },
    {
      oromo: "Gargaarsa / Help",
      english: "Opens this voice command guide",
      trigger: '"Gargaarsa" or "Help"',
    },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 overflow-hidden"
        >
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Command size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-stone-900 text-lg">Sagalee Sagantaa (Voice Commands)</h3>
                <p className="text-xs text-stone-500">Afaan Oromoo & English Voice Control</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-3 text-xs text-emerald-800">
              <Sparkles size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Bara Sagalee (Voice Mode)</p>
                <p className="mt-0.5 leading-relaxed">
                  Press the microphone button and speak in Afaan Oromoo or English. You can speak your question or use quick voice commands!
                </p>
              </div>
            </div>

            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Available Voice Triggers</h4>

            <div className="space-y-2.5">
              {commands.map((cmd, idx) => (
                <div key={idx} className="p-3 bg-stone-50 rounded-xl border border-stone-100 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-stone-800">{cmd.oromo}</p>
                    <p className="text-xs text-stone-500">{cmd.english}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-white border border-stone-200 rounded-lg text-xs font-mono font-medium text-emerald-700 shrink-0">
                    {cmd.trigger}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-stone-100 space-y-2 text-xs text-stone-500">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-500" />
                <span>Speech-To-Text supports Afaan Oromoo (om-ET) & English (en-US).</span>
              </div>
              <div className="flex items-center gap-2">
                <Volume2 size={14} className="text-emerald-500" />
                <span>Click the speaker icon next to any message to listen to text-to-speech.</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium transition-colors shadow-md shadow-emerald-200"
            >
              Hubadheera (Got It)
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
