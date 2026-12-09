import { Platform, Vibration } from 'react-native';

type AudioCtx = {
  currentTime: number;
  state: string;
  resume: () => Promise<void>;
  destination: unknown;
  createOscillator: () => {
    type: string;
    frequency: { value: number };
    connect: (n: unknown) => void;
    start: (t: number) => void;
    stop: (t: number) => void;
  };
  createGain: () => {
    gain: { setValueAtTime: (v: number, t: number) => void; exponentialRampToValueAtTime: (v: number, t: number) => void };
    connect: (n: unknown) => void;
  };
};

let ctx: AudioCtx | null = null;

/** Cal cridar-ho des d'un toc de l'usuari perquè el so funcione després (sobretot en iPhone). */
export function unlockAudio() {
  if (Platform.OS !== 'web') return;
  const g = globalThis as { AudioContext?: new () => AudioCtx; webkitAudioContext?: new () => AudioCtx };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (!Ctor) return;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** Pitits curts amb l'àudio del navegador. */
export function beep(times = 1, freq = 880) {
  if (Platform.OS !== 'web' || !ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < times; i++) {
    const t = now + i * 0.28;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }
}

export function vibrate(pattern: number[]) {
  if (Platform.OS !== 'web') {
    Vibration.vibrate([0, ...pattern]);
    return;
  }
  (globalThis.navigator as { vibrate?: (p: number[]) => boolean } | undefined)?.vibrate?.(pattern);
}

type NotificationCtor = {
  permission: 'default' | 'granted' | 'denied';
  requestPermission: () => Promise<'default' | 'granted' | 'denied'>;
};

function notificationApi(): NotificationCtor | null {
  if (Platform.OS !== 'web') return null;
  return ((globalThis as { Notification?: NotificationCtor }).Notification ?? null) as NotificationCtor | null;
}

export function notificationsSupported(): boolean {
  return notificationApi() != null;
}

export function notificationPermission(): string {
  return notificationApi()?.permission ?? 'unsupported';
}

export async function requestNotifications(): Promise<boolean> {
  const api = notificationApi();
  if (!api) return false;
  if (api.permission === 'granted') return true;
  return (await api.requestPermission()) === 'granted';
}

/** Mostra una notificació (només si l'app no està en primer pla). */
export function notify(title: string, body: string) {
  const api = notificationApi();
  if (!api || api.permission !== 'granted') return;
  const doc = (globalThis as { document?: Document }).document;
  if (doc?.visibilityState === 'visible') return;
  const sw = (globalThis.navigator as { serviceWorker?: { ready: Promise<{ showNotification: (t: string, o: object) => Promise<void> }> } })
    ?.serviceWorker;
  const opts = { body, tag: 'gym-descans', renotify: true, icon: 'icon-192.png', vibrate: [300, 150, 300] };
  if (sw) sw.ready.then((reg) => reg.showNotification(title, opts)).catch(() => {});
}

type SwLike = { controller?: { postMessage: (m: unknown) => void } | null };

/** Programa l'avís de «descans acabat» en el service worker (funciona amb el mòbil bloquejat). Torna si s'ha pogut. */
export function scheduleRestNotice(endsAt: number | null, body?: string): boolean {
  const api = notificationApi();
  const sw = (globalThis.navigator as { serviceWorker?: SwLike } | undefined)?.serviceWorker;
  const ctl = sw?.controller;
  if (!api || api.permission !== 'granted' || !ctl) return false;
  ctl.postMessage(endsAt == null ? { type: 'rest-cancel' } : { type: 'rest', endsAt, title: 'Descans acabat', body: body ?? 'A per la següent sèrie!' });
  return true;
}
