import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { guestIdentity, isGuestRole } from "@/lib/guest-demo";
import { GuestProvider, useGuest } from "@/components/karya/guest/context";

describe("Guest identity isolation", () => {
  it("explores supervisor records without an authenticated identity", () => {
    expect(guestIdentity("supervisor")).toEqual({ guestMode: true, guestRole: "supervisor", isAuthenticated: false, displayName: "Demo Supervisor" });
  });
  it("explores worker records without an authenticated identity", () => {
    expect(guestIdentity("worker")).toEqual({ guestMode: true, guestRole: "worker", isAuthenticated: false, displayName: "Demo Worker" });
  });
  it("permits only the two demo roles", () => {
    expect(isGuestRole("supervisor")).toBe(true);
    expect(isGuestRole("worker")).toBe(true);
    expect(isGuestRole("admin")).toBe(false);
  });
  it("switches the local role without establishing a real session", () => {
    let role: "worker" | "supervisor" = "worker";
    const { result, rerender } = renderHook(useGuest, { wrapper: ({ children }) => <GuestProvider role={role}>{children}</GuestProvider> });
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.guestRole).toBe("worker");
    role = "supervisor";
    rerender();
    expect(result.current.guestRole).toBe("supervisor");
    expect(result.current.isAuthenticated).toBe(false);
  });
});
