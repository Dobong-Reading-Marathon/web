import { apiFetch, clearAuthToken } from "./client";

export interface AuthUser {
  id: number;
  loginId: string;
  name: string;
  mustChangePassword: boolean;
  reminderAgreed: boolean;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

export interface SignupRequest {
  loginId: string;
  name: string;
  phone: string;
  password: string;
  loanMemberNo: string;
  privacyAgreed: true;
  adultConfirmed: true;
  reminderAgreed: boolean;
  consentFormVersion: number;
  privacyPolicyVersion: number;
}

export interface ConsentForm {
  version: number;
  effectiveFrom: string;
  sections: { title: string; body: string }[];
}

export interface PrivacyConsent {
  consentFormVersion: number;
  privacyAgreedAt: string;
  latestConsentFormVersion: number;
  optionalAgreed: boolean;
  optionalAgreedAt: string | null;
  reminderAgreed: boolean;
  reminderAgreedAt: string | null;
  adultConfirmedAt: string | null;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

interface ApiErrorBody {
  code?: string;
  message?: string;
  fieldErrors?: ApiFieldError[];
}

export class AuthApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fieldErrors: ApiFieldError[];

  constructor(message: string, status: number, code?: string, fieldErrors: ApiFieldError[] = []) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function readApiError(response: Response) {
  let body: ApiErrorBody = {};
  try {
    body = await response.json() as ApiErrorBody;
  } catch {
    // 상태 코드만 있는 응답도 처리합니다.
  }
  const fallback = response.status === 429
    ? "요청이 너무 많아요. 잠시 후 다시 시도해 주세요."
    : response.status >= 500
      ? "일시적인 오류입니다. 잠시 후 다시 시도해 주세요."
      : `요청을 처리하지 못했습니다. (${response.status})`;
  return new AuthApiError(body.message || fallback, response.status, body.code, body.fieldErrors ?? []);
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }, { authenticated: false });
  } catch {
    throw new Error("API 서버에 연결할 수 없어요. 서버 실행 상태와 주소를 확인해 주세요.");
  }
  if (!response.ok) throw await readApiError(response);
  return response.json() as Promise<T>;
}

export function login(loginId: string, password: string, rememberMe: boolean) {
  return postJson<AuthSession>("/api/auth/login", { loginId, password, rememberMe });
}

export function signup(payload: SignupRequest) {
  return postJson<AuthSession>("/api/auth/signup", payload);
}

export function findLoginId(name: string, phone: string) {
  return postJson<{ maskedLoginId: string }>("/api/auth/login-id/find", { name, phone });
}

export async function getConsentForm(signal?: AbortSignal): Promise<ConsentForm> {
  let response: Response;
  try {
    response = await apiFetch("/api/consent-form", { signal }, { authenticated: false });
  } catch {
    throw new Error("개인정보 수집·이용 동의문을 불러오지 못했어요. API 서버 연결을 확인해 주세요.");
  }
  if (!response.ok) throw await readApiError(response);
  return response.json() as Promise<ConsentForm>;
}

export async function getPrivacyConsent(signal?: AbortSignal): Promise<PrivacyConsent> {
  const response = await apiFetch("/api/users/me/privacy-consent", { signal });
  if (!response.ok) throw await readApiError(response);
  return response.json() as Promise<PrivacyConsent>;
}

export async function logout() {
  // apiFetch captures the current token in the request headers synchronously.
  const request = apiFetch("/api/auth/logout", { method: "POST" });
  clearAuthToken();
  const response = await request;
  if (!response.ok) throw await readApiError(response);
}
