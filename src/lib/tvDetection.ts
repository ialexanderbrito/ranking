const TV_SESSION_OVERRIDE_KEY = 'ojogodoranking_tv_override_v1';

/**
 * Known Smart TV & living-room console User-Agent patterns:
 * - Samsung Tizen (The Frame, QLED, Crystal UHD): SMART-TV, Tizen, TV Safari, Maple
 * - LG webOS / NetCast: Web0S, webOS, NetCast
 * - Android TV / Google TV / Sony Bravia / Nvidia Shield / Mi Box / Fire TV:
 *   Android TV, GoogleTV, BRAVIA, SHIELD, MIBOX, AFT*, CrKey
 * - Hisense VIDAA, Panasonic Viera, Roku, Apple TV, HbbTV, Opera TV, Consoles
 */
const SMART_TV_UA_PATTERN =
  /\b(SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|Android\s*TV|GoogleTV|BRAVIA|VIDAA|Viera|HbbTV|Opera\s*TV|Roku|AppleTV|CrKey|FireTV|AFT[A-Z0-9]{1,5}|MIBOX|SHIELD\s*Android\s*TV|TV\s*Safari|Maple|CE-HTML|Large\s*Screen|Xbox|PlayStation|Nintendo)\b/i;

export type TvOverride = 'auto' | 'force' | 'off';

interface TvWindowGlobals extends Window {
  tizen?: unknown;
  webOS?: unknown;
  webapis?: unknown;
}

export function detectSmartTvUserAgent(
  userAgent: string = typeof navigator !== 'undefined'
    ? navigator.userAgent
    : '',
): boolean {
  if (!userAgent) return false;
  if (SMART_TV_UA_PATTERN.test(userAgent)) {
    return true;
  }

  // Samsung Internet on some Tizen TVs reports "SamsungBrowser" alongside "TV"
  if (/SamsungBrowser/i.test(userAgent) && /\bTV\b/i.test(userAgent)) {
    return true;
  }

  return false;
}

export function detectSmartTvEnvironment(): boolean {
  if (typeof window === 'undefined') return false;

  const tvWindow = window as TvWindowGlobals;
  if (tvWindow.tizen || tvWindow.webOS || tvWindow.webapis) {
    return true;
  }

  return detectSmartTvUserAgent(navigator.userAgent);
}

export function readTvQueryOverride(): TvOverride | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('tv')?.trim().toLowerCase();
    if (!raw) return null;
    if (raw === '1' || raw === 'true' || raw === 'on') return 'force';
    if (raw === '0' || raw === 'false' || raw === 'off') return 'off';
    return null;
  } catch {
    return null;
  }
}

export function loadTvSessionOverride(): TvOverride {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.sessionStorage.getItem(TV_SESSION_OVERRIDE_KEY);
    if (raw === 'force' || raw === 'off') return raw;
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveTvSessionOverride(override: TvOverride): void {
  if (typeof window === 'undefined') return;
  try {
    if (override === 'auto') {
      window.sessionStorage.removeItem(TV_SESSION_OVERRIDE_KEY);
    } else {
      window.sessionStorage.setItem(TV_SESSION_OVERRIDE_KEY, override);
    }
  } catch {
    // ignore storage errors
  }
}
