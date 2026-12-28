import { apiFetch } from "./client";

export interface CurrentUser {
  id: number;
  loginId: string;
  name: string;
  phone?: string;
  mustChangePassword?: boolean;
  reminderAgreed?: boolean;
}

export class CurrentUserApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CurrentUserApiError";
    this.status = status;
  }
}

export async function getCurrentUser(signal?: AbortSignal): Promise<CurrentUser> {
  const response = await apiFetch("/api/users/me", { signal });
  if (!response.ok) {
    throw new CurrentUserApiError(response.status === 401
      ? "로그인 정보가 만료됐어요. 다시 로그인해 주세요."
      : `사용자 정보를 불러오지 못했습니다. (${response.status})`, response.status);
  }
  return response.json() as Promise<CurrentUser>;
}

export async function withdrawCurrentUser(password: string): Promise<void> {
  let response: Response;
  try {
    response = await apiFetch("/api/users/me/withdrawal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
  } catch {
    throw new Error("탈퇴 요청을 보내지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  if (response.ok) return;

  let message = "회원 탈퇴를 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
  try {
    const body = await response.json() as { message?: string };
    if (body.message) message = body.message;
  } catch {
    // 오류 응답이 비어 있어도 안내 문구를 표시합니다.
  }
  throw new Error(message);
}
