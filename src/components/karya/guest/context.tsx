import { createContext, useContext, type ReactNode } from "react";
import { guestIdentity, type GuestRole } from "@/lib/guest-demo";
const GuestContext = createContext<ReturnType<typeof guestIdentity> | null>(null);
export function GuestProvider({ role, children }: { role: GuestRole; children: ReactNode }) {
  return <GuestContext.Provider value={guestIdentity(role)}>{children}</GuestContext.Provider>;
}
export function useGuest() {
  const guest = useContext(GuestContext);
  if (!guest) throw new Error("Guest views require an isolated guest context");
  return guest;
}
