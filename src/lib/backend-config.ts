// Whether the managed backend connection values were provided at build/start time.
// Guest screens (/explore) never need them; signed-in features do.
export function hasBackendConfig(): boolean {
  const env = import.meta.env as Record<string, string | undefined>;
  return Boolean(env["VITE_SUPABASE_URL"] && env["VITE_SUPABASE_PUBLISHABLE_KEY"]);
}

export const BACKEND_MISSING_MESSAGE =
  "Sign-in and saved records need the managed backend, which is not configured here. You can still explore the demo.";
