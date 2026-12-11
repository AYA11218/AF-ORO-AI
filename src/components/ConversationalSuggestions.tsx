/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, ArrowRight, BookOpen, Landmark, Wand2, MessageSquare, Quote } from 'lucide-react';
import { motion } from 'motion/react';
import { ConversationalSuggestion } from '../services/suggestions';

interface ConversationalSuggestionsProps {
  suggestions: ConversationalSuggestion[];
  onSelectSuggestion: (text: string) => void;
  isLoading?: boolean;
}

export const ConversationalSuggestions: React.FC<ConversationalSuggestionsProps> = ({
  suggestions,
  onSelectSuggestion,
  isLoading = false
}) => {
  if (!suggestions || suggestions.length === 0 || isLoading) return null;

  const getCategoryIcon = (category: ConversationalSuggestion['category']) => {
    switch (category) {
      case 'culture':
        return <Landmark size={13} className="text-amber-700" />;
      case 'language':
        return <BookOpen size={13} className="text-emerald-700" />;
      case 'proverb':
        return <Quote size={13} className="text-purple-700" />;
      case 'creative':
        return <Wand2 size={13} className="text-indigo-700" />;
      default:
        return <MessageSquare size={13} className="text-stone-600" />;
    }
  };

  return (
    <div className="mt-4 pt-3 border-t border-stone-200/60">
      <div className="flex items-center gap-1.5 mb-2.5 px-0.5">
        <Sparkles size={13} className="text-emerald-600" />
        <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
          Yaada Itti Aanu (Suggested Next Turns)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {suggestions.map((sug, index) => (
          <motion.button
            key={sug.id || index}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, delay: index * 0.05 }}
            onClick={() => onSelectSuggestion(sug.textOromoo)}
            disabled={isLoading}
            className="group relative flex flex-col justify-between text-left p-2.5 rounded-xl bg-stone-50/90 hover:bg-emerald-50/80 border border-stone-200/80 hover:border-emerald-300 transition-all shadow-xs hover:shadow-sm active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 rounded-md bg-white border border-stone-200/90 flex items-center justify-center shrink-0 mt-0.5 group-hover:border-emerald-300">
                {getCategoryIcon(sug.category)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-stone-800 group-hover:text-emerald-950 leading-snug line-clamp-2">
                  {sug.textOromoo}
                </p>
                <p className="text-[11px] text-stone-500 group-hover:text-emerald-700/80 line-clamp-1 mt-0.5">
                  {sug.translationEn}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-0.5">
                Dubbadhu / Ergi <ArrowRight size={10} />
              </span>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};
