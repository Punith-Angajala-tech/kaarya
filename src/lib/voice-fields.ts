import { workerCopy } from "./worker-copy";
export type VoiceField = "attendance" | "hours" | "tasks" | "overtime_hours";
export function exactSpokenHours(text: string): string | null {
  const digitGroups = ["०१२३४५६७८९", "౦౧౨౩౪౫౬౭౮౯", "௦௧௨௩௪௫௬௭௮௯"];
  const value = text.trim().replace(/[०-९౦-౯௦-௯]/g, digit => String(digitGroups.find(group => group.includes(digit))?.indexOf(digit) ?? digit));
  // No guessing, rounding or extracting a number from an ambiguous sentence.
  return /^\d{1,2}(\.\d{1,2})?$/.test(value) && Number(value) <= 24 ? value : null;
}
export function exactAttendance(text: string): "present" | "half_day" | "absent" | null {
  const clean = text.trim().toLocaleLowerCase();
  for (const value of ["present", "half_day", "absent"] as const) {
    if (Object.values(workerCopy).some(copy => copy[value].toLocaleLowerCase() === clean)) return value;
  }
  return null;
}