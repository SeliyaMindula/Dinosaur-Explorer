/** Capability checks used to pick a 2D fallback or graphics quality. */

let webglCache: boolean | null = null;

export function isWebGLAvailable(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    webglCache = !!gl;
  } catch {
    webglCache = false;
  }
  return webglCache;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0;
}

export type QualityLevel = 'low' | 'medium' | 'high';

let rendererCache: string | null = null;

/** The unmasked GPU name, when the browser exposes it (empty string otherwise). */
export function getGpuRenderer(): string {
  if (rendererCache !== null) return rendererCache;
  rendererCache = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    if (gl && ext) rendererCache = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    rendererCache = '';
  }
  return rendererCache;
}

/** Integrated, mobile or software GPUs, which need lighter settings. */
export function isLowPowerGpu(renderer = getGpuRenderer()): boolean {
  return /intel|uhd|iris|hd graphics|mali|adreno|powervr|apple gpu|swiftshader|llvmpipe|software|microsoft basic/i.test(renderer);
}

export function parseQuality(value: string | null | undefined): QualityLevel | null {
  return value === 'low' || value === 'medium' || value === 'high' ? value : null;
}

/**
 * Conservative default from the device: touch devices and low-power GPUs start
 * lower. The world also lowers resolution automatically if frames drop.
 */
export function suggestQuality(): QualityLevel {
  const cores = navigator.hardwareConcurrency ?? 4;
  const lowPower = isLowPowerGpu();
  if (isTouchDevice()) return cores >= 8 && !lowPower ? 'medium' : 'low';
  if (lowPower) return 'low';
  return cores >= 8 ? 'high' : 'medium';
}
