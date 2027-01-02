import { apiFetch } from "./client";
import type { FaqCategory, FaqItem } from "./faqQuestions";

// 참가자가 남긴 질문 한 건 (GET /api/admin/inquiries)
export type AdminInquiry = {
  id: number;
  userName: string;
  category: FaqCategory;
  question: string;
  createdAt: string;
  answered: boolean;
  answer: string | null;
  answeredAt: string | null;
};

// 서버가 보낸 오류 문구가 있으면 그 문구를, 없으면 기본 문구를 쓴다
async function readError(response: Response, fallback: string) {
  if (response.status === 401) return new Error("관리자 로그인이 필요합니다.");
  try {
    const body = await response.json() as { message?: string };
    if (body.message) return new Error(body.message);
  } catch { /* 기본 문구를 쓴다 */ }
  return new Error(fallback);
}

// 들어온 질문 전체 (최신순)
export async function getAdminInquiries(signal?: AbortSignal): Promise<AdminInquiry[]> {
  const response = await apiFetch("/api/admin/inquiries", { signal });
  if (!response.ok) throw await readError(response, "질문 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  return await response.json() as AdminInquiry[];
}

// 답변을 저장하면 발생한다. 관리자 메뉴의 답변 대기 개수가 이 이벤트로 갱신된다
export const INQUIRY_ANSWERED_EVENT = "dobonglibrary:inquiry-answered";

// 답변 대기 중인 질문 개수
export async function getWaitingInquiryCount(signal?: AbortSignal): Promise<number> {
  const response = await apiFetch("/api/admin/inquiries?answered=false", { signal });
  if (!response.ok) throw await readError(response, "답변 대기 개수를 불러오지 못했어요.");
  return (await response.json() as AdminInquiry[]).length;
}

// 질문 한 건. 한 건만 조회하는 API가 없어 목록에서 찾는다
export async function getAdminInquiry(id: number, signal?: AbortSignal): Promise<AdminInquiry | null> {
  const inquiries = await getAdminInquiries(signal);
  return inquiries.find((item) => item.id === id) ?? null;
}

// 답변 저장. 이미 답변한 질문이면 새 답변으로 바뀐다
export async function answerInquiry(id: number, answer: string): Promise<void> {
  const response = await apiFetch(`/api/admin/inquiries/${id}/answer`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer }),
  });
  if (!response.ok) throw await readError(response, "답변을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  window.dispatchEvent(new Event(INQUIRY_ANSWERED_EVENT));
}

export type FaqInput = { category: FaqCategory; question: string; answer: string };

// 등록한 자주 묻는 질문 전체 (최신순)
export async function getAdminFaqs(signal?: AbortSignal): Promise<FaqItem[]> {
  const response = await apiFetch("/api/admin/faqs", { signal });
  if (!response.ok) throw await readError(response, "FAQ 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  return await response.json() as FaqItem[];
}

// FAQ 한 건. 한 건만 조회하는 API가 없어 목록에서 찾는다
export async function getAdminFaq(id: number, signal?: AbortSignal): Promise<FaqItem | null> {
  const faqs = await getAdminFaqs(signal);
  return faqs.find((item) => item.id === id) ?? null;
}

// 자주 묻는 질문 등록
export async function createFaq(input: FaqInput): Promise<void> {
  const response = await apiFetch("/api/admin/faqs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await readError(response, "FAQ를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.");
}

// 자주 묻는 질문 수정
export async function updateFaq(id: number, input: FaqInput): Promise<void> {
  const response = await apiFetch(`/api/admin/faqs/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await readError(response, "FAQ를 수정하지 못했어요. 잠시 후 다시 시도해 주세요.");
}

// 자주 묻는 질문 삭제
export async function deleteFaq(id: number): Promise<void> {
  const response = await apiFetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
  if (!response.ok) throw await readError(response, "FAQ를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
}
