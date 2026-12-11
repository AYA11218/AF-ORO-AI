import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Maximize2, Download } from 'lucide-react';
import { GeneratedMedia } from '../types/media';

interface VideoPlayerCanvasProps {
  media: GeneratedMedia;
  className?: string;
  autoPlay?: boolean;
}

export function VideoPlayerCanvas({ media, className = '', autoPlay = true }: VideoPlayerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  const animationFrameRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);
  const duration = media.videoConfig?.durationSeconds || 10;
  const audioContextRef = useRef<AudioContext | null>(null);
  const ambientOscRef = useRef<OscillatorNode | null>(null);

  // Aspect ratio calculation
  const getAspectRatioClasses = () => {
    switch (media.aspectRatio) {
      case '16:9':
        return 'aspect-video';
      case '9:16':
        return 'aspect-[9/16] max-h-[500px]';
      case '4:3':
        return 'aspect-[4/3]';
      case '1:1':
      default:
        return 'aspect-square';
    }
  };

  // Setup Ambient Audio Synthesizer
  useEffect(() => {
    if (!isMuted && isPlaying) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          if (!audioContextRef.current) {
            audioContextRef.current = new AudioContextClass();
          }
          const ctx = audioContextRef.current;
          if (ctx.state === 'suspended') {
            ctx.resume();
          }

          if (!ambientOscRef.current) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(140, ctx.currentTime); // Low cinematic ambient drone
            gain.gain.setValueAtTime(0.04, ctx.currentTime);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            ambientOscRef.current = osc;
          }
        }
      } catch (e) {
        console.warn("Audio ambient note:", e);
      }
    } else {
      if (ambientOscRef.current) {
        try {
          ambientOscRef.current.stop();
          ambientOscRef.current.disconnect();
        } catch (_) {}
        ambientOscRef.current = null;
      }
    }

    return () => {
      if (ambientOscRef.current) {
        try {
          ambientOscRef.current.stop();
          ambientOscRef.current.disconnect();
        } catch (_) {}
        ambientOscRef.current = null;
      }
    };
  }, [isPlaying, isMuted]);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 800;
    const height = media.aspectRatio === '16:9' ? 450 : media.aspectRatio === '9:16' ? 1422 : 800;
    canvas.width = width;
    canvas.height = height;

    const colors = media.videoConfig?.colors || ['#064e3b', '#0f172a', '#d97706', '#38bdf8'];
    const motion = media.videoConfig?.motion || 'cinematic-pan';

    let lastTimestamp = performance.now();

    const render = (now: number) => {
      const delta = (now - lastTimestamp) / 1000;
      lastTimestamp = now;

      if (isPlaying) {
        timeRef.current += delta * playbackSpeed;
        if (timeRef.current > duration) {
          timeRef.current = 0;
        }
        setProgress(timeRef.current / duration);
      }

      const t = timeRef.current;

      // 1. Dynamic Cinematic Sky Gradient
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      const skyHueShift = Math.sin(t * 0.4) * 15;
      grad.addColorStop(0, colors[0] || '#042f2e');
      grad.addColorStop(0.6, colors[1] || '#0f172a');
      grad.addColorStop(1, colors[2] || '#d97706');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // 2. Camera Motion Transforms (Pan / Zoom / Parallax)
      ctx.save();

      let cameraX = 0;
      let cameraY = 0;
      let cameraScale = 1.0;

      if (motion === 'cinematic-pan') {
        cameraX = Math.sin(t * 0.3) * 40;
      } else if (motion === 'zoom-in') {
        cameraScale = 1.0 + ((t % duration) / duration) * 0.18;
      } else if (motion === 'drone-flyover') {
        cameraX = Math.cos(t * 0.4) * 30;
        cameraY = Math.sin(t * 0.5) * 20;
        cameraScale = 1.05 + Math.sin(t * 0.3) * 0.05;
      } else if (motion === 'parallax-depth') {
        cameraX = Math.sin(t * 0.6) * 50;
      }

      ctx.translate(width / 2, height / 2);
      ctx.scale(cameraScale, cameraScale);
      ctx.translate(-width / 2 + cameraX, -height / 2 + cameraY);

      // 3. Sun / Celestial Body with Light Rays
      const sunX = width * 0.5 + Math.sin(t * 0.2) * 60;
      const sunY = height * 0.35 + Math.cos(t * 0.2) * 20;
      const sunRadius = 65;

      const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, sunRadius * 3);
      sunGlow.addColorStop(0, '#fef08a');
      sunGlow.addColorStop(0.4, 'rgba(245, 158, 11, 0.6)');
      sunGlow.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius * 3, 0, Math.PI * 2);
      ctx.fill();

      // 4. Background Mountain Ridge (Slow Parallax)
      ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
      ctx.beginPath();
      ctx.moveTo(-100, height);
      for (let x = -100; x <= width + 100; x += 60) {
        const peakY = height * 0.55 + Math.sin((x + t * 20) * 0.008) * 80 + Math.cos(x * 0.02) * 30;
        ctx.lineTo(x, peakY);
      }
      ctx.lineTo(width + 100, height);
      ctx.closePath();
      ctx.fill();

      // 5. Midground Mountain Ridge (Medium Parallax)
      ctx.fillStyle = 'rgba(4, 47, 46, 0.75)';
      ctx.beginPath();
      ctx.moveTo(-100, height);
      for (let x = -100; x <= width + 100; x += 40) {
        const peakY = height * 0.68 + Math.sin((x + t * 45) * 0.012) * 60;
        ctx.lineTo(x, peakY);
      }
      ctx.lineTo(width + 100, height);
      ctx.closePath();
      ctx.fill();

      // 6. Foreground Rolling Hill / Forest (Fast Parallax)
      ctx.fillStyle = '#022c22';
      ctx.beginPath();
      ctx.moveTo(-100, height);
      for (let x = -100; x <= width + 100; x += 30) {
        const hillY = height * 0.82 + Math.sin((x + t * 80) * 0.015) * 25;
        ctx.lineTo(x, hillY);
      }
      ctx.lineTo(width + 100, height);
      ctx.closePath();
      ctx.fill();

      // 7. Dynamic Floating Particles / Light Embers
      ctx.fillStyle = 'rgba(254, 240, 138, 0.8)';
      for (let i = 0; i < 25; i++) {
        const px = ((i * 137 + t * 60 * ((i % 3) + 1)) % (width + 80)) - 40;
        const py = height * 0.4 + Math.sin((i * 43 + t * 2)) * 120 + ((i * 31) % (height * 0.5));
        const pSize = (i % 4) + 1.5;
        ctx.beginPath();
        ctx.arc(px, py, pSize, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 8. Cinematic Vignette & Letterbox Overlay
      const vignette = ctx.createRadialGradient(width / 2, height / 2, width * 0.3, width / 2, height / 2, width * 0.7);
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      // 9. Overlay HUD Watermark
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(media.titleOromoo, 24, 34);

      ctx.fillStyle = 'rgba(52, 211, 153, 0.9)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`🎬 Afaan Oromoo AI Video Scene • ${motion.toUpperCase()}`, 24, 52);

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, playbackSpeed, media]);

  const toggleFullscreen = () => {
    if (containerRef.current) {
      if (!document.fullscreenElement) {
        containerRef.current.requestFullscreen().catch(err => console.warn(err));
      } else {
        document.exitFullscreen().catch(err => console.warn(err));
      }
    }
  };

  const handleDownloadSnapshot = () => {
    if (canvasRef.current) {
      const link = document.createElement('a');
      link.download = `${media.titleOromoo.replace(/\s+/g, '_')}_frame.png`;
      link.href = canvasRef.current.toDataURL('image/png');
      link.click();
    }
  };

  return (
    <div ref={containerRef} className={`relative rounded-2xl overflow-hidden bg-stone-950 border border-stone-800 shadow-2xl group ${className}`}>
      {/* Interactive Video Canvas */}
      <canvas
        ref={canvasRef}
        onClick={() => setIsPlaying(!isPlaying)}
        className={`w-full h-full object-cover cursor-pointer block ${getAspectRatioClasses()}`}
      />

      {/* Center Play/Pause Flash Overlay */}
      {!isPlaying && (
        <div 
          onClick={() => setIsPlaying(true)}
          className="absolute inset-0 bg-black/40 flex items-center justify-center cursor-pointer transition-opacity backdrop-blur-[1px]"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-600/90 text-white flex items-center justify-center shadow-xl hover:scale-110 transition-transform">
            <Play size={28} className="ml-1" />
          </div>
        </div>
      )}

      {/* Video Control Bar Overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 pt-6 flex flex-col gap-2 opacity-90 group-hover:opacity-100 transition-opacity">
        {/* Progress Bar */}
        <div 
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pos = (e.clientX - rect.left) / rect.width;
            timeRef.current = pos * duration;
            setProgress(pos);
          }}
          className="w-full h-1.5 bg-stone-700/80 hover:h-2 rounded-full cursor-pointer overflow-hidden transition-all"
        >
          <div 
            className="h-full bg-emerald-500 rounded-full transition-all"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        {/* Buttons Row */}
        <div className="flex items-center justify-between text-white text-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-emerald-400 hover:text-white"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            </button>

            <button
              onClick={() => {
                timeRef.current = 0;
                setProgress(0);
              }}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-stone-300 hover:text-white"
              title="Restart Video"
            >
              <RotateCcw size={15} />
            </button>

            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-stone-300 hover:text-white"
              title={isMuted ? "Unmute Ambient Audio" : "Mute Audio"}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} className="text-emerald-400" />}
            </button>

            <span className="text-[11px] font-mono text-stone-300">
              {(progress * duration).toFixed(1)}s / {duration}s
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Speed Selector */}
            <select
              value={playbackSpeed}
              onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
              className="bg-stone-800/90 text-stone-200 text-[10px] font-semibold px-2 py-0.5 rounded border border-stone-700 focus:outline-none"
            >
              <option value="0.5">0.5x</option>
              <option value="1">1.0x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2.0x</option>
            </select>

            <button
              onClick={handleDownloadSnapshot}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-stone-300 hover:text-white"
              title="Download Snapshot Frame"
            >
              <Download size={15} />
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-stone-300 hover:text-white"
              title="Toggle Fullscreen"
            >
              <Maximize2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
