export const PRACTICE_START = '2026-11-02';
export const PRACTICE_END = '2026-12-08';
export const PRACTICE_PERIOD_LABEL = '2–30 พฤศจิกายน และ 2, 3, 4, 7, 8 ธันวาคม 2569';
const decemberEvenings = ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-08'];

export function practiceSchedule(date) {
  if (decemberEvenings.includes(date)) return { enabled: true, start: null, end: '18:00', label: 'สิ้นสุด 18.00 น.' };
  if (date === '2026-12-07') return { enabled: true, start: '08:00', end: '16:00', label: '08.00–16.00 น.' };
  if (!/^2026-11-\d{2}$/.test(date || '') || date < PRACTICE_START || date > '2026-11-30') return { enabled: false, label: 'ไม่มีเวรฝึกซ้อมในวันที่เลือก' };
  if (date === '2026-11-07') return { enabled: false, label: 'งดซ้อม — 7 พฤศจิกายน 2569' };
  const day = new Date(`${date}T12:00:00+07:00`).getUTCDay();
  if (day === 0 || day === 6) return { enabled: true, start: '08:00', end: '16:00', label: '08.00–16.00 น.' };
  const end = date <= '2026-11-15' ? '19:00' : '20:00';
  return { enabled: true, start: null, end, label: `สิ้นสุด ${end.replace(':', '.')} น.` };
}

export function validPracticeDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= PRACTICE_START && date <= PRACTICE_END && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
}

export function practiceDays(start = PRACTICE_START, end = PRACTICE_END, includeCancelled = false) {
  if (!validPracticeDate(start) || !validPracticeDate(end) || start > end) return [];
  const days = [];
  for (const cursor = new Date(`${start}T00:00:00Z`); cursor.toISOString().slice(0, 10) <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const date = cursor.toISOString().slice(0, 10);
    if (practiceSchedule(date).enabled || (includeCancelled && date === '2026-11-07')) days.push(date);
  }
  return days;
}

export function practiceDefaultDate(today) {
  const days = practiceDays();
  return days.find(date => date >= today) || days.at(-1);
}
