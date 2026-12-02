import { PRACTICE_TEAMS, practiceDays, validPracticeDate } from './practiceSchedule.js';

export function practicePdfOptions(input) {
  const { start, end, teamIds } = input || {};
  if (![start,end].every(validPracticeDate)) throw new Error('กรุณาเลือกวันที่ระหว่าง 2 พฤศจิกายน–8 ธันวาคม 2569');
  if (start > end) throw new Error('วันเริ่มต้นต้องไม่เกินวันสิ้นสุด');
  if (!Array.isArray(teamIds) || !teamIds.length || teamIds.length > 5 || new Set(teamIds).size !== teamIds.length || teamIds.some(id => !PRACTICE_TEAMS.some(t => t.id === id))) throw new Error('กรุณาเลือกคณะสีอย่างน้อย 1 สี');
  const teams = PRACTICE_TEAMS.filter(t => teamIds.includes(t.id));
  const days = practiceDays(start, end, true);
  if (!days.length) throw new Error('ไม่มีวันรายงานเวรในช่วงที่เลือก');
  return { start, end, teamIds: teams.map(t => t.id), teams, days };
}
