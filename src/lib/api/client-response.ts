export async function readJsonResponse<T>(
  response: Response,
  fallbackMessage: string,
): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string; code?: string })
    | { error?: string; code?: string }
    | null;

  if (!response.ok) {
    if (payload?.code === "MFA_REQUIRED" && typeof window !== "undefined") window.dispatchEvent(new Event("axia:office-mfa-required"));
    throw new Error(payload?.error || fallbackMessage);
  }

  return payload as T;
}
