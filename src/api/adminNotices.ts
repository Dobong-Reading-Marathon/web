import { apiFetch } from "./client";

export type NoticeInput = { title: string; content: string };

// 서버의 제목 글자 수 제한과 같은 값
export const NOTICE_TITLE_MAX = 200;

// 서버가 보낸 오류 문구가 있으면 그 문구를, 없으면 기본 문구를 쓴다
async function readError(response: Response, fallback: string) {
  if (response.status === 401) return new Error("관리자 로그인이 필요합니다.");
  try {
    const body = await response.json() as { message?: string };
    if (body.message) return new Error(body.message);
  } catch { /* 기본 문구를 쓴다 */ }
  return new Error(fallback);
}

// 공지 등록
export async function createNotice(input: NoticeInput): Promise<void> {
  const response = await apiFetch("/api/admin/notices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await readError(response, "공지를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.");
}

// 공지 수정
export async function updateNotice(id: number, input: NoticeInput): Promise<void> {
  const response = await apiFetch(`/api/admin/notices/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await readError(response, "공지를 수정하지 못했어요. 잠시 후 다시 시도해 주세요.");
}

// 공지 삭제
export async function deleteNotice(id: number): Promise<void> {
  const response = await apiFetch(`/api/admin/notices/${id}`, { method: "DELETE" });
  if (!response.ok) throw await readError(response, "공지를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
}
