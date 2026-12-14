// Recordatoris com a esdeveniments de calendari: el calendari del mòbil els avisa
// encara que l'app estiga tancada (una web no pot programar avisos per si sola).
import type { AppState, Reminders } from '@/data/types';
import { addDays } from './body';
import { measureDayOf } from './checkin';
import { localDateKey } from './dates';

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

const pad = (n: number) => String(n).padStart(2, '0');
const compactDate = (key: string) => key.replace(/-/g, '');
const compactTime = (hhmm: string) => hhmm.replace(':', '') + '00';

function esc(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
}

/** Primer dia (des de hui) que cau en un dels dies de la setmana. */
function firstMatching(weekdays: number[], from = new Date()): string {
  for (let i = 0; i < 7; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    if (weekdays.includes(d.getDay())) return localDateKey(d);
  }
  return localDateKey(from);
}

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const t = (h * 60 + m + minutes + 24 * 60) % (24 * 60);
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

type Ev = {
  uid: string;
  date: string;
  time: string;
  minutes: number;
  title: string;
  description: string;
  byday?: number[];
  alarmBefore: number;
};

function buildEvents(state: AppState, r: Reminders, dayNamesText: string): Ev[] {
  const evs: Ev[] = [];
  const days = state.settings.trainingWeekdays;
  if (r.training && days.length) {
    evs.push({
      uid: 'gym-entrenament',
      date: firstMatching(days),
      time: r.trainingTime,
      minutes: 75,
      title: '🏋️ Gimnàs',
      description: `Toca entrenar. Obri l’app Gym per a vore quin dia et toca (${dayNamesText}).`,
      byday: days,
      alarmBefore: r.minutesBefore,
    });
  }
  if (r.weigh && r.weighWeekdays.length) {
    evs.push({
      uid: 'gym-pes',
      date: firstMatching(r.weighWeekdays),
      time: r.weighTime,
      minutes: 5,
      title: '⚖️ Pesa’t (en dejú)',
      description: 'Pesa’t en dejú i apunta-ho en l’app Gym (Cos).',
      byday: r.weighWeekdays,
      alarmBefore: 0,
    });
  }
  const mDay = measureDayOf(state.settings);
  if (r.waist && mDay != null) {
    evs.push({
      uid: 'gym-mesures',
      date: firstMatching([mDay]),
      time: r.weighTime,
      minutes: 5,
      title: '📸 Mesures: pes, cintura, pit i foto',
      description: 'Pesa’t en dejú, mesura la cintura (melic) i el pit (mugrons) i fes-te la foto (davant i perfil). Apunta-ho en l’app Gym.',
      byday: [mDay],
      alarmBefore: 0,
    });
  } else if (r.waist) {
    const start = state.startDate ?? localDateKey(new Date());
    const today = localDateKey(new Date());
    [1, 15, 29].forEach((d) => {
      const date = addDays(start, d - 1);
      if (date < today) return;
      evs.push({
        uid: `gym-cintura-${start}-${d}`,
        date,
        time: r.weighTime,
        minutes: 5,
        title: `📏 Mesura la cintura (dia ${d})`,
        description: 'Mesura la cintura a l’altura del melic i apunta-ho en l’app Gym (Cos).',
        alarmBefore: 0,
      });
    });
  }
  return evs;
}

/** Fitxer .ics amb tots els recordatoris (iPhone, Samsung, Outlook…). */
export function remindersIcs(state: AppState, dayNamesText: string): string {
  const r = state.settings.reminders;
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gym//Recordatoris//CA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of buildEvents(state, r, dayNamesText)) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@gym-app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${compactDate(e.date)}T${compactTime(e.time)}`,
      `DURATION:PT${e.minutes}M`,
      `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc(e.description)}`,
    );
    if (e.byday) lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${e.byday.map((d) => BYDAY[d]).join(',')}`);
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-PT${e.alarmBefore}M`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Enllaços per a afegir cada recordatori a Google Calendar (Android). */
export function googleCalendarLinks(state: AppState, dayNamesText: string): { label: string; url: string }[] {
  const r = state.settings.reminders;
  return buildEvents(state, r, dayNamesText).map((e) => {
    const start = `${compactDate(e.date)}T${compactTime(e.time)}`;
    const endTime = addMinutes(e.time, e.minutes);
    const endDate = endTime < e.time ? addDays(e.date, 1) : e.date;
    const end = `${compactDate(endDate)}T${compactTime(endTime)}`;
    const params = [
      'action=TEMPLATE',
      `text=${encodeURIComponent(e.title)}`,
      `dates=${start}/${end}`,
      `details=${encodeURIComponent(e.description)}`,
    ];
    if (e.byday) params.push(`recur=${encodeURIComponent(`RRULE:FREQ=WEEKLY;BYDAY=${e.byday.map((d) => BYDAY[d]).join(',')}`)}`);
    return { label: e.title, url: `https://calendar.google.com/calendar/render?${params.join('&')}` };
  });
}

export const WEEKDAY_SHORT = [
  { d: 1, label: 'Dl' },
  { d: 2, label: 'Dt' },
  { d: 3, label: 'Dc' },
  { d: 4, label: 'Dj' },
  { d: 5, label: 'Dv' },
  { d: 6, label: 'Ds' },
  { d: 0, label: 'Dg' },
];
