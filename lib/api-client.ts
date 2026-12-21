export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export function loginUrl(returnTo: string): string {
  return `/login?next=${encodeURIComponent(returnTo)}`;
}

export function safeReturnTo(value: string | null): string {
  return value?.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}

type AuthSession = {
  access_token: string;
  user: { full_name: string; email: string; phone?: string | null; roles: string[] };
};

export function getStoredUser(): AuthSession["user"] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("reloop_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(data: AuthSession) {
  window.localStorage.setItem("reloop_access_token", data.access_token);
  window.localStorage.setItem("reloop_user", JSON.stringify(data.user));
  window.dispatchEvent(new Event("reloop:auth"));
  return data;
}

type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  errors: Record<string, string[]> | null;
};

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("reloop_access_token");
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      ...options,
      headers,
      signal: options.signal ?? AbortSignal.timeout(45000),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError("Không thể kết nối máy chủ. Vui lòng thử lại sau.", 0);
  }
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !payload?.success) {
    if (response.status === 401 && typeof window !== "undefined") {
      window.localStorage.removeItem("reloop_access_token");
      window.localStorage.removeItem("reloop_user");
      window.dispatchEvent(new Event("reloop:auth"));
    }
    const detail = payload?.errors ? Object.values(payload.errors).flat().join(" ") : "";
    throw new ApiError(detail || payload?.message || "Không thể kết nối máy chủ ReLoop.", response.status);
  }

  return payload.data;
}

export async function login(email: string, password: string) {
  const data = await apiRequest<AuthSession>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  return saveSession(data);
}

export async function register(input: { full_name: string; email: string; phone?: string; password: string; password_confirmation: string }) {
  const data = await apiRequest<AuthSession>("/auth/register", { method: "POST", body: JSON.stringify(input) });
  return saveSession(data);
}

export async function logout(): Promise<void> {
  if (typeof window === "undefined") return;
  if (getAccessToken()) await apiRequest("/auth/logout", { method: "POST" });
  window.localStorage.removeItem("reloop_access_token");
  window.localStorage.removeItem("reloop_user");
  window.dispatchEvent(new Event("reloop:auth"));
}

export type SavedGhnAddress = { name?: string; phone?: string; province?: string; province_id?: number; ward?: string; ward_id?: number; address?: string };

export function getSavedAddress(): SavedGhnAddress | null {
  if (typeof window === "undefined") return null;
  const user = getStoredUser();
  if (!user?.email) return null;
  try {
    const raw = window.localStorage.getItem(`reloop_saved_address:${user.email.toLowerCase()}`);
    return raw ? (JSON.parse(raw) as SavedGhnAddress) : null;
  } catch {
    return null;
  }
}

export function saveSavedAddress(address: SavedGhnAddress | null | undefined): void {
  if (typeof window === "undefined" || !address?.province_id || !address?.ward_id || !address?.address) return;
  const user = getStoredUser();
  if (!user?.email) return;
  try {
    window.localStorage.setItem(`reloop_saved_address:${user.email.toLowerCase()}`, JSON.stringify({
      name: address.name || user.full_name || "",
      phone: address.phone || user.phone || "",
      province: address.province || "",
      province_id: address.province_id,
      ward: address.ward || "",
      ward_id: address.ward_id,
      address: address.address,
    }));
  } catch {}
}

export type SavedBankAccount = { bank_bin: string; account_number: string; account_name: string };

export function toBankAccountName(value?: string | null): string {
  if (!value) return "";
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "D").replace(/[^a-zA-Z\s]/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
}

export function getSavedBank(): SavedBankAccount | null {
  if (typeof window === "undefined") return null;
  const user = getStoredUser();
  if (!user?.email) return null;
  try {
    const raw = window.localStorage.getItem(`reloop_saved_bank:${user.email.toLowerCase()}`);
    return raw ? (JSON.parse(raw) as SavedBankAccount) : null;
  } catch {
    return null;
  }
}

export function saveSavedBank(bank: Partial<SavedBankAccount> | null | undefined): void {
  if (typeof window === "undefined" || !bank?.bank_bin || !bank?.account_number || !bank?.account_name) return;
  const user = getStoredUser();
  if (!user?.email) return;
  try {
    window.localStorage.setItem(`reloop_saved_bank:${user.email.toLowerCase()}`, JSON.stringify({
      bank_bin: bank.bank_bin,
      account_number: bank.account_number.replace(/\D/g, ""),
      account_name: bank.account_name.trim().toUpperCase(),
    }));
  } catch {}
}
