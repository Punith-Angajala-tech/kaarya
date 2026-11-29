import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isCompleteOtp, useOtpControls } from "@/lib/otp-controls";

afterEach(() => vi.useRealTimers());
describe("Email OTP request controls", () => {
  it("requires exactly six numeric digits before provider verification", () => {
    expect(isCompleteOtp("123456")).toBe(true);
    for (const value of ["12345", "1234567", "abcdef", "12 3456", ""]) expect(isCompleteOtp(value)).toBe(false);
  });
  it("blocks resend for 60 seconds even after returning to email entry", () => {
    vi.useFakeTimers();
    const { result } = renderHook(useOtpControls);
    act(() => result.current.startCooldown());
    expect(result.current.remaining).toBe(60);
    expect(result.current.canResend()).toBe(false);
    act(() => vi.advanceTimersByTime(59000));
    expect(result.current.remaining).toBe(1);
    expect(result.current.canResend()).toBe(false);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remaining).toBe(0);
    expect(result.current.canResend()).toBe(true);
  });
  it("prevents simultaneous requests until role authorization has finished", async () => {
    const { result } = renderHook(useOtpControls);
    let release: (() => void) | undefined;
    const first = vi.fn(() => new Promise<void>(resolve => { release = resolve; }));
    const second = vi.fn(async () => {});
    let pending: Promise<void> | undefined;
    act(() => { pending = result.current.run(first); });
    await act(async () => { await result.current.run(second); });
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(true);
    await act(async () => { release?.(); await pending; });
    expect(result.current.busy).toBe(false);
    await act(async () => { await result.current.run(second); });
    expect(second).toHaveBeenCalledTimes(1);
  });
  it("releases the request lock after a network failure", async () => {
    const { result } = renderHook(useOtpControls);
    await act(async () => { await expect(result.current.run(async () => { throw new Error("offline"); })).rejects.toThrow("offline"); });
    const next = vi.fn(async () => {});
    await act(async () => { await result.current.run(next); });
    expect(next).toHaveBeenCalledTimes(1);
  });
});
