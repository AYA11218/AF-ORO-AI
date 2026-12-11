export type MediaType = 'image' | 'video' | 'graphic';

export type MediaStudioMode = 'none' | 'fakkii' | 'viidiyoo' | 'giraafiksii';

export type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3';

export type ImageStyle = 
  | 'cinematic' 
  | 'photorealistic' 
  | 'cultural-art' 
  | 'digital-painting' 
  | '3d-render' 
  | 'minimalist-vector'
  | 'watercolor';

export type VideoMotion = 
  | 'cinematic-pan' 
  | 'drone-flyover' 
  | 'slow-motion' 
  | 'zoom-in' 
  | 'parallax-depth'
  | 'dynamic-particles';

export type GraphicType = 
  | 'badge' 
  | 'symbol' 
  | 'diagram' 
  | 'infographic' 
  | 'banner' 
  | 'pattern';

export interface GeneratedMedia {
  id: string;
  type: MediaType;
  title: string;
  titleOromoo: string;
  prompt: string;
  imageUrl?: string;
  videoConfig?: {
    motion: VideoMotion;
    fps: number;
    durationSeconds: number;
    sceneType: string;
    colors: string[];
    elements: Array<{
      type: 'circle' | 'rect' | 'path' | 'text' | 'star' | 'wave' | 'mountain' | 'tree' | 'sun';
      x: number;
      y: number;
      size: number;
      color: string;
      speed: number;
      label?: string;
    }>;
  };
  svgCode?: string;
  aspectRatio: AspectRatio;
  style?: string;
  descriptionOromoo: string;
  descriptionEnglish: string;
  createdAt: number;
}
