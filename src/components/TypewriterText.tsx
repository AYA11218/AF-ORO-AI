import React, { useState, useEffect, useRef } from 'react';

interface TypewriterTextProps {
  text: string;
  isTyping?: boolean;
  speed?: number; // base ms per character
  className?: string;
  onComplete?: () => void;
  onUpdate?: () => void;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  isTyping = false,
  speed = 12,
  className = '',
  onComplete,
  onUpdate,
}) => {
  const [displayedText, setDisplayedText] = useState(isTyping ? '' : text);
  const textRef = useRef(text);
  const isTypingRef = useRef(isTyping);
  textRef.current = text;
  isTypingRef.current = isTyping;

  useEffect(() => {
    // If not actively typing or if animation is not requested, show full text immediately
    if (!isTyping) {
      setDisplayedText(text);
      return;
    }

    let currentIndex = displayedText.length;
    let animationFrameId: number;
    let lastTime = performance.now();

    // If target text is already reached
    if (currentIndex >= text.length) {
      setDisplayedText(text);
      return;
    }

    const typeNextChar = (time: number) => {
      const targetText = textRef.current;
      
      // Calculate how many characters to add based on elapsed time
      // Add dynamic speed: punctuation gets a slightly longer pause, words flow smoothly
      const elapsed = time - lastTime;
      
      // If we are lagging far behind (e.g. large chunk arrived), catch up faster
      const backlog = targetText.length - currentIndex;
      const effectiveSpeed = backlog > 30 ? Math.max(2, speed / 3) : backlog > 10 ? Math.max(5, speed / 2) : speed;

      if (elapsed >= effectiveSpeed) {
        lastTime = time;
        
        // Add 1 to 3 characters depending on backlog
        const step = backlog > 40 ? 4 : backlog > 15 ? 2 : 1;
        currentIndex = Math.min(targetText.length, currentIndex + step);
        
        setDisplayedText(targetText.slice(0, currentIndex));
        onUpdate?.();
      }

      if (currentIndex < targetText.length || isTypingRef.current) {
        animationFrameId = requestAnimationFrame(typeNextChar);
      } else {
        setDisplayedText(targetText);
        onComplete?.();
      }
    };

    animationFrameId = requestAnimationFrame(typeNextChar);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [text, isTyping, speed]);

  return (
    <span className={`inline ${className}`}>
      <span className="whitespace-pre-wrap">{displayedText}</span>
      {isTyping && (
        <span 
          aria-hidden="true" 
          className="inline-block w-2 h-4 ml-0.5 -mb-0.5 bg-emerald-500 rounded-xs animate-pulse opacity-90 align-baseline shadow-xs" 
        />
      )}
    </span>
  );
};
