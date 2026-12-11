import { GeneratedMedia, AspectRatio, ImageStyle, VideoMotion, GraphicType } from "../types/media";

// Helper to create high-resolution artistic canvas rendering when direct image generation is synthesized locally
export function renderCanvasArtwork(
  prompt: string,
  style: string,
  aspectRatio: AspectRatio,
  colors: string[],
  title: string
): string {
  const canvas = document.createElement('canvas');
  let width = 800;
  let height = 800;

  if (aspectRatio === '16:9') {
    width = 960;
    height = 540;
  } else if (aspectRatio === '9:16') {
    width = 540;
    height = 960;
  } else if (aspectRatio === '4:3') {
    width = 800;
    height = 600;
  }

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  const c1 = colors[0] || '#064e3b';
  const c2 = colors[1] || '#0f172a';
  const c3 = colors[2] || '#d97706';

  bgGrad.addColorStop(0, c1);
  bgGrad.addColorStop(0.5, c2);
  bgGrad.addColorStop(1, c3);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Atmospheric lighting rings
  for (let i = 0; i < 6; i++) {
    const radGrad = ctx.createRadialGradient(
      width * (0.3 + (i * 0.12) % 0.6),
      height * (0.2 + (i * 0.15) % 0.6),
      20,
      width * 0.5,
      height * 0.5,
      width * 0.6
    );
    radGrad.addColorStop(0, `rgba(255, 255, 255, ${0.08 - i * 0.01})`);
    radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.5, width * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Geometric landscape silhouette
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.7);
  ctx.quadraticCurveTo(width * 0.25, height * 0.55, width * 0.5, height * 0.68);
  ctx.quadraticCurveTo(width * 0.75, height * 0.8, width, height * 0.6);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Foreground silhouette (e.g. Oda tree or mountain peak)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.82);
  ctx.bezierCurveTo(width * 0.3, height * 0.75, width * 0.4, height * 0.88, width * 0.7, height * 0.8);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Centerpiece Icon / Sun / Badge
  const sunGrad = ctx.createRadialGradient(width * 0.5, height * 0.35, 10, width * 0.5, height * 0.35, 120);
  sunGrad.addColorStop(0, '#fef08a');
  sunGrad.addColorStop(0.3, '#f59e0b');
  sunGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.35, 120, 0, Math.PI * 2);
  ctx.fill();

  // Decorative border vignette
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, width - 32, height - 32);

  // Artistic Label
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, width * 0.5, height - 40);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Afaan Oromoo AI Generated • ${style.toUpperCase()}`, width * 0.5, height - 20);

  return canvas.toDataURL('image/png');
}

/**
 * Generate AI Image by calling the server-side Gemini & Imagen API
 */
export async function generateAiImage(
  prompt: string,
  options: {
    aspectRatio?: AspectRatio;
    style?: ImageStyle;
  } = {}
): Promise<GeneratedMedia> {
  const aspectRatio = options.aspectRatio || '1:1';
  const style = options.style || 'photorealistic';

  let responseData: any = null;

  try {
    const res = await fetch('/api/media/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'image',
        prompt,
        style,
        aspectRatio
      })
    });

    if (res.ok) {
      responseData = await res.json();
    }
  } catch (err) {
    console.warn("Server-side media generation notice:", err);
  }

  const titleOromoo = responseData?.titleOromoo || `Fakkii: ${prompt.slice(0, 30)}`;
  const titleEnglish = responseData?.titleEnglish || `AI Image: ${prompt.slice(0, 30)}`;
  const descriptionOromoo = responseData?.descriptionOromoo || `Fakkii AI "${prompt}" jedhuun qophaa'e.`;
  const descriptionEnglish = responseData?.descriptionEnglish || `AI generated image representing "${prompt}".`;
  const colors = responseData?.colorPalette || ['#065f46', '#0f172a', '#b45309', '#fbbf24'];

  let imageUrl = responseData?.imageUrl || '';
  if (!imageUrl) {
    imageUrl = renderCanvasArtwork(prompt, style, aspectRatio, colors, titleOromoo);
  }

  return {
    id: 'img_' + Date.now(),
    type: 'image',
    title: titleEnglish,
    titleOromoo: titleOromoo,
    prompt: prompt,
    imageUrl: imageUrl,
    aspectRatio: aspectRatio,
    style: style,
    descriptionOromoo: descriptionOromoo,
    descriptionEnglish: descriptionEnglish,
    createdAt: Date.now()
  };
}

/**
 * Generate Scalable Vector Graphics (SVG) and Infographics / Badges using server-side Gemini
 */
export async function generateAiGraphic(
  prompt: string,
  options: {
    graphicType?: GraphicType;
    aspectRatio?: AspectRatio;
  } = {}
): Promise<GeneratedMedia> {
  const graphicType = options.graphicType || 'symbol';
  const aspectRatio = options.aspectRatio || '1:1';

  let width = 600;
  let height = 600;
  if (aspectRatio === '16:9') {
    width = 800;
    height = 450;
  } else if (aspectRatio === '4:3') {
    width = 800;
    height = 600;
  }

  let responseData: any = null;

  try {
    const res = await fetch('/api/media/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'graphic',
        prompt,
        style: graphicType,
        aspectRatio
      })
    });

    if (res.ok) {
      responseData = await res.json();
    }
  } catch (err) {
    console.error("Server SVG generation notice:", err);
  }

  // Fallback SVG if server response is unavailable or invalid
  let svgCode = responseData?.svg || '';
  if (!svgCode || !svgCode.includes('<svg')) {
    svgCode = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#064e3b"/>
          <stop offset="50%" stop-color="#047857"/>
          <stop offset="100%" stop-color="#022c22"/>
        </linearGradient>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
        <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" flood-opacity="0.3"/>
        </filter>
      </defs>
      <rect width="${width}" height="${height}" rx="24" fill="url(#bgGrad)"/>
      <circle cx="${width/2}" cy="${height/2 - 20}" r="${Math.min(width, height)*0.32}" fill="none" stroke="url(#goldGrad)" stroke-width="6" filter="url(#shadow)"/>
      <path d="M ${width/2 - 60} ${height/2 + 60} Q ${width/2} ${height/2 - 80} ${width/2 + 60} ${height/2 + 60} Z" fill="url(#goldGrad)"/>
      <circle cx="${width/2}" cy="${height/2 - 30}" r="36" fill="#ffffff" opacity="0.9"/>
      <text x="${width/2}" y="${height - 60}" font-family="system-ui, sans-serif" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
        ${prompt.slice(0, 30)}
      </text>
      <text x="${width/2}" y="${height - 35}" font-family="system-ui, sans-serif" font-size="14" fill="#a7f3d0" text-anchor="middle">
        Afaan Oromoo AI Vector Graphics
      </text>
    </svg>
    `;
  }

  return {
    id: 'gfx_' + Date.now(),
    type: 'graphic',
    title: responseData?.titleEnglish || `Vector Graphic: ${prompt.slice(0, 30)}`,
    titleOromoo: responseData?.titleOromoo || `Giraafiksii: ${prompt.slice(0, 30)}`,
    prompt: prompt,
    svgCode: svgCode,
    aspectRatio: aspectRatio,
    style: graphicType,
    descriptionOromoo: responseData?.descriptionOromoo || `Giraafiksii vector "${prompt}" jedhuun uumame.`,
    descriptionEnglish: responseData?.descriptionEnglish || `Vector illustration created for "${prompt}".`,
    createdAt: Date.now()
  };
}

/**
 * Generate AI Cinematic Video / Motion Animation Scene using server-side Gemini Storyboarding
 */
export async function generateAiVideo(
  prompt: string,
  options: {
    motion?: VideoMotion;
    aspectRatio?: AspectRatio;
  } = {}
): Promise<GeneratedMedia> {
  const motion = options.motion || 'cinematic-pan';
  const aspectRatio = options.aspectRatio || '16:9';

  let responseData: any = null;

  try {
    const res = await fetch('/api/media/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'video',
        prompt,
        style: motion,
        aspectRatio
      })
    });

    if (res.ok) {
      responseData = await res.json();
    }
  } catch (err) {
    console.error("Server Video Generation notice:", err);
  }

  const titleOromoo = responseData?.titleOromoo || `Viidiyoo: ${prompt.slice(0, 30)}`;
  const titleEnglish = responseData?.titleEnglish || `AI Video Scene: ${prompt.slice(0, 30)}`;
  const descriptionOromoo = responseData?.descriptionOromoo || `Viidiyoo sochii "${prompt}" jedhuun qophaa'e.`;
  const descriptionEnglish = responseData?.descriptionEnglish || `Cinematic motion video scene generated for "${prompt}".`;
  const colors = responseData?.colors || ['#042f2e', '#0f172a', '#d97706', '#38bdf8'];
  const elements = responseData?.elements || [
    { type: 'sun', x: 0.5, y: 0.3, size: 70, color: '#f59e0b', speed: 0.3 },
    { type: 'mountain', x: 0.3, y: 0.7, size: 200, color: '#064e3b', speed: 0.6 },
    { type: 'mountain', x: 0.75, y: 0.75, size: 240, color: '#047857', speed: 0.9 },
    { type: 'tree', x: 0.5, y: 0.8, size: 100, color: '#022c22', speed: 1.2 }
  ];

  return {
    id: 'vid_' + Date.now(),
    type: 'video',
    title: titleEnglish,
    titleOromoo: titleOromoo,
    prompt: prompt,
    aspectRatio: aspectRatio,
    style: motion,
    descriptionOromoo: descriptionOromoo,
    descriptionEnglish: descriptionEnglish,
    videoConfig: {
      motion: motion,
      fps: 30,
      durationSeconds: 10,
      sceneType: responseData?.sceneType || 'landscape',
      colors: colors,
      elements: elements
    },
    createdAt: Date.now()
  };
}
