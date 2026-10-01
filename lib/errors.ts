export type ActionState = { ok: boolean; message?: string };

export function ok(message?: string): ActionState {
  return { ok: true, message };
}

export function fail(message: string): ActionState {
  return { ok: false, message };
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
