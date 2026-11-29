/** Literal illustrative records only. This module must never import a real data client. */
export type GuestRole = "supervisor" | "worker";
export const isGuestRole = (value: string): value is GuestRole => value === "supervisor" || value === "worker";
export const guestIdentity = (role: GuestRole) => ({ guestMode: true as const, guestRole: role, isAuthenticated: false as const, displayName: role === "supervisor" ? "Demo Supervisor" : "Demo Worker" });
export const demoProject = { name: "Demo Construction Project", location: "Hyderabad · Illustrative site", budget: 150000, revenue: null, expenses: 24000, confirmedWages: 2400, paidWages: 1800 } as const;
export const demoWorkers = [
  { name: "Demo Worker", role: "Mason", dailyWage: 600, hours: 8 },
  { name: "Sample Lakshmi", role: "Site assistant", dailyWage: 500, hours: 8 },
  { name: "Sample Ravi", role: "Carpenter", dailyWage: 700, hours: 7 },
] as const;
export const demoReports = [
  { date: "27 Nov 2026", task: "Ground-floor brickwork", workerHours: 8, supervisorHours: 8, wage: 600, status: "Both confirmed", paid: true },
  { date: "26 Nov 2026", task: "Wall preparation", workerHours: 8, supervisorHours: 7, wage: null, status: "Needs clarification", paid: false },
  { date: "25 Nov 2026", task: "Foundation finishing", workerHours: 8, supervisorHours: 8, wage: 600, status: "Both confirmed", paid: false },
] as const;
export const demoMoney = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
