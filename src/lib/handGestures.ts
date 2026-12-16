import { useEffect, useRef, useState, type RefObject } from 'react';
import type { GestureRecognizer as MPGestureRecognizer } from '@mediapipe/tasks-vision';
import { openCameraStream, stopStream } from '@/lib/kioskCamera';
import { getCameraSettings } from '@/lib/kioskSettings';
import { isLiteMode } from '@/lib/liteMode';

// Modo gestos (Ajustes → Cámara): el invitado maneja el kiosco con la mano, como el
// disparador Bluetooth pero sin botón. Reconocedor de gestos de MediaPipe, 100 % en el
// equipo (sin internet): el modelo viene en la app (public/mediapipe).
//
// Para no cargar la TV box: mira un cuadro chico (256 px) unas 5 veces por segundo y
// solo en las pantallas que esperan una seña; en la cuenta regresiva, la IA y la
// impresión está apagado. Donde la cámara del kiosco está prendida ("Mirá a la cámara")
// usa ese mismo video; en las demás abre la cámara en baja resolución.

export type HandGesture = 'open' | 'thumb' | 'point' | 'fist';

const CATEGORY: Record<string, HandGesture> = {
  Open_Palm: 'open',
  Thumb_Up: 'thumb',
  Pointing_Up: 'point',
  Closed_Fist: 'fist',
};

export const GESTURE_EMOJI: Record<HandGesture, string> = { open: '✋', thumb: '👍', point: '☝️', fist: '✊' };

/** Tiempo que hay que sostener la seña para que cuente (evita disparos por error). */
const HOLD_MS = 900;
const MIN_SCORE = 0.6;
const SIDE = 256;

// ─── Reconocedor (uno solo, se carga la primera vez) ───────────────────
let recognizer: Promise<MPGestureRecognizer> | null = null;
let forceCpu = false;

async function createRecognizer() {
  const { GestureRecognizer, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const fileset = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: '/mediapipe/gesture_recognizer.task', delegate },
    // Modo IMAGE, como las caras: el modo VIDEO no anda en algunas TV box
    runningMode: 'IMAGE' as const,
    numHands: 1,
    minHandDetectionConfidence: 0.5,
  });
  if (!forceCpu) {
    try {
      return await GestureRecognizer.createFromOptions(fileset, options('GPU'));
    } catch {
      forceCpu = true;
    }
  }
  return GestureRecognizer.createFromOptions(fileset, options('CPU'));
}

const getRecognizer = () => {
  recognizer ??= createRecognizer();
  recognizer.catch(() => { recognizer = null; });
  return recognizer;
};

/** Carga el modelo antes de que haga falta (la primera vez tarda unos segundos). */
export const preloadGestures = () => { getRecognizer().catch(() => {}); };

async function recognizeOn(canvas: HTMLCanvasElement): Promise<{ gesture: HandGesture | null; score: number }[]> {
  const run = async () => (await getRecognizer()).recognize(canvas).gestures ?? [];
  let hands;
  try {
    hands = await run();
  } catch (e) {
    if (forceCpu) throw e;
    forceCpu = true; // la GPU falló al reconocer: se rehace con la CPU
    const old = recognizer;
    recognizer = null;
    old?.then(r => r.close()).catch(() => {});
    hands = await run();
  }
  return hands.map(cats => {
    const top = cats[0];
    return { gesture: top ? CATEGORY[top.categoryName] ?? null : null, score: top?.score ?? 0 };
  });
}

/** Copia el cuadro del video, chico y derecho (con la cámara girada se endereza). */
function drawFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement, rotation: number) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return false;
  const rot = ((Math.round(rotation / 90) * 90) % 360 + 360) % 360;
  const sideways = rot === 90 || rot === 270;
  const scale = Math.min(1, SIDE / Math.max(w, h));
  const sw = Math.round(w * scale);
  const sh = Math.round(h * scale);
  const cw = sideways ? sh : sw;
  const ch = sideways ? sw : sh;
  if (canvas.width !== cw) canvas.width = cw;
  if (canvas.height !== ch) canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (rot === 90) { ctx.translate(sh, 0); ctx.rotate(Math.PI / 2); }
  else if (rot === 180) { ctx.translate(sw, sh); ctx.rotate(Math.PI); }
  else if (rot === 270) { ctx.translate(0, sw); ctx.rotate(-Math.PI / 2); }
  ctx.drawImage(video, 0, 0, sw, sh);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return true;
}

export interface GestureState {
  status: 'loading' | 'ready' | 'error';
  /** Seña que se está sosteniendo y cuánto falta (0 a 1) */
  holding: HandGesture | null;
  progress: number;
}

/**
 * Mientras el componente que lo usa está montado, mira la cámara y llama a la acción
 * de la seña sostenida. Después de cada acción hay que bajar la mano (o cambiar de
 * seña) para que cuente otra: así ✋ en "Imprimir" no manda diez copias.
 * `videoRef`: el video de la cámara del kiosco si está prendida; si no, abre la suya.
 */
export function useHandGestures(
  actions: Partial<Record<HandGesture, () => void>>,
  videoRef?: RefObject<HTMLVideoElement | null>,
): GestureState {
  const [state, setState] = useState<GestureState>({ status: 'loading', holding: null, progress: 0 });
  const actionsRef = useRef(actions);
  useEffect(() => { actionsRef.current = actions; });
  const useOwnCamera = !videoRef;

  useEffect(() => {
    let stopped = false;
    let timer = 0;
    let ownStream: MediaStream | null = null;
    let ownVideo: HTMLVideoElement | null = null;
    const canvas = document.createElement('canvas');
    const cam = getCameraSettings();
    const rotation = Number(cam.rotation) || 0;
    const interval = isLiteMode() ? 320 : 200;

    let candidate: HandGesture | null = null;
    let since = 0;
    let armed = true; // se rearma al bajar la mano o cambiar de seña
    let shown = { holding: null as HandGesture | null, progress: 0, status: 'loading' as GestureState['status'] };
    const show = (next: typeof shown) => {
      // Se redibuja solo si cambió algo que se ve (no en cada cuadro)
      if (next.status === shown.status && next.holding === shown.holding && Math.abs(next.progress - shown.progress) < 0.08) return;
      shown = next;
      setState(next);
    };

    const tick = async () => {
      if (stopped) return;
      const video = videoRef ? videoRef.current : ownVideo;
      try {
        if (!document.hidden && video && video.readyState >= 2 && drawFrame(video, canvas, rotation)) {
          const hands = await recognizeOn(canvas);
          if (stopped) return;
          const allowed = actionsRef.current;
          const hit = hands.find(h => h.gesture && h.score >= MIN_SCORE && allowed[h.gesture]);
          const g = hit?.gesture ?? null;
          const now = performance.now();
          if (g !== candidate) { candidate = g; since = now; armed = true; }
          if (!g || !armed) {
            show({ status: 'ready', holding: null, progress: 0 });
          } else {
            const progress = Math.min(1, (now - since) / HOLD_MS);
            show({ status: 'ready', holding: g, progress });
            if (progress >= 1) {
              armed = false;
              show({ status: 'ready', holding: null, progress: 0 });
              allowed[g]?.();
            }
          }
        }
      } catch (e) {
        console.warn('[gestos]', e);
        show({ status: 'error', holding: null, progress: 0 });
        return; // sin gestos: el kiosco sigue andando con la pantalla táctil
      }
      if (!stopped) timer = window.setTimeout(tick, interval);
    };

    (async () => {
      try {
        if (useOwnCamera) {
          // Cámara propia en baja resolución (en estas pantallas no se ve el video)
          ownStream = await openCameraStream(cam.deviceId, '480');
          if (stopped) { stopStream(ownStream); return; }
          ownVideo = document.createElement('video');
          ownVideo.muted = true;
          ownVideo.playsInline = true;
          ownVideo.setAttribute('playsinline', '');
          ownVideo.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';
          document.body.appendChild(ownVideo);
          ownVideo.srcObject = ownStream;
          await ownVideo.play().catch(() => {});
        }
        await getRecognizer();
        if (stopped) return;
        show({ status: 'ready', holding: null, progress: 0 });
        tick();
      } catch (e) {
        console.warn('[gestos]', e);
        if (!stopped) show({ status: 'error', holding: null, progress: 0 });
      }
    })();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stopStream(ownStream);
      ownStream = null;
      if (ownVideo) { ownVideo.srcObject = null; ownVideo.remove(); ownVideo = null; }
    };
  }, [useOwnCamera, videoRef]);

  return state;
}
