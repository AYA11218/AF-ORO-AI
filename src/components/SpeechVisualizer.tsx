import React from 'react';
import { motion } from 'motion/react';

interface SpeechVisualizerProps {
  isActive: boolean;
  color?: 'emerald' | 'amber' | 'blue';
  label?: string;
}

export const SpeechVisualizer: React.FC<SpeechVisualizerProps> = ({
  isActive,
  color = 'emerald',
  label
}) => {
  if (!isActive) return null;

  const colorClasses = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    blue: 'bg-blue-500',
  };

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200">
      <div className="flex items-center gap-1 h-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.span
            key={i}
            className={`w-1 rounded-full ${colorClasses[color]}`}
            animate={{
              height: isActive ? [6, 18, 8, 22, 10][i] : 4,
            }}
            transition={{
              repeat: Infinity,
              repeatType: 'reverse',
              duration: 0.4 + i * 0.1,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
      {label && <span className="text-xs font-medium text-stone-600">{label}</span>}
    </div>
  );
};
