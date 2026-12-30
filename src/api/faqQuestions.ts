import { apiFetch } from "./client";

// 질문 카테고리. value는 서버 값(InquiryCategory), label은 화면에 보이는 이름
export const FAQ_CATEGORIES = [
  { value: "PARTICIPATION", label: "참가" },
  { value: "COURSE", label: "코스" },
  { value: "RECORD", label: "기록" },
  { value: "COMPLETION", label: "완주" },
  { value: "ACCOUNT", label: "계정" },
  { value: "ETC", label: "기타" },
] as const;

export type FaqCategory = (typeof FAQ_CATEGORIES)[number]["value"];

// 자주 묻는 질문 한 건 (GET /api/faqs)
export type FaqItem = {
  id: number;
  category: FaqCategory;
  question: string;
  answer: string;
};

// 내가 남긴 질문 한 건 (GET /api/inquiries)
export type MyQuestion = {
  id: number;
  myNo: number;
  category: FaqCategory;
  question: string;
  createdAt: string;
  answered: boolean;
  answer: string | null;
  answeredAt: string | null;
};

// 서버 값을 화면 이름으로 바꾸기
export function faqCategoryLabel(value: FaqCategory): string {
  return FAQ_CATEGORIES.find((item) => item.value === value)?.label ?? "기타";
}

// 자주 묻는 질문 목록
export async function getFaqs(signal?: AbortSignal): Promise<FaqItem[]> {
  const response = await apiFetch("/api/faqs", { signal }, { quiet: true });
  if (!response.ok) throw new Error("자주 묻는 질문을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  return await response.json() as FaqItem[];
}

// 내가 남긴 질문 목록 (최신순)
export async function getMyQuestions(signal?: AbortSignal): Promise<MyQuestion[]> {
  const response = await apiFetch("/api/inquiries", { signal });
  if (!response.ok) throw new Error("질문 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  return await response.json() as MyQuestion[];
}

// 질문 남기기
export async function createQuestion(category: FaqCategory, question: string): Promise<void> {
  const response = await apiFetch("/api/inquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, question }),
  });
  if (!response.ok) throw new Error("질문을 등록하지 못했어요. 잠시 후 다시 시도해 주세요.");
}
