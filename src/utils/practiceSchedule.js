export { PRACTICE_START, PRACTICE_END, PRACTICE_PERIOD_LABEL, practiceSchedule, practiceDays, practiceDefaultDate, validPracticeDate } from '../../supabase/functions/_shared/practiceCalendar.js';
export const PRACTICE_TEAMS = [
  { id: 'maen', name: 'แม้นนฤมิตร', color: 'สีม่วง', accent: '#7C3AED', soft: '#F3E8FF' },
  { id: 'yaowaman', name: 'เยาวมาลย์อุทิศ', color: 'สีน้ำเงิน', accent: '#2563EB', soft: '#DBEAFE' },
  { id: 'nipha', name: 'นิภานภดล', color: 'สีแสด', accent: '#F97316', soft: '#FFEDD5' },
  { id: 'piyarat', name: 'ปิยราชบพิตร', color: 'สีชมพู', accent: '#EC4899', soft: '#FCE7F3' },
  { id: 'phanu', name: 'ภาณุรังษี', color: 'สีแดง', accent: '#DC2626', soft: '#FEE2E2' }
];

export function practiceDateLabel(date) { return new Intl.DateTimeFormat('th-TH', { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date(`${date}T12:00:00+07:00`)); }
