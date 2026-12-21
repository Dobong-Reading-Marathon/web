import type { ChipKind } from "../components/Chip";

/** 독서기록 상태 이름 */
export const READING_STATUS_LABELS: Record<string, string> = {
  DRAFT: "임시저장",
  SUBMITTED: "심사 대기",
  APPROVED: "승인",
  REVISION_REQUESTED: "보완요청",
  SAVED: "저장",
};

/** 독서기록 상태 칩 색 */
export const READING_STATUS_CHIPS: Record<string, ChipKind> = {
  DRAFT: "draft",
  SUBMITTED: "wait",
  APPROVED: "ok",
  REVISION_REQUESTED: "fix",
  SAVED: "ok", // 승인과 같은 초록색
};

/** 상태 필터와 점 범례에 쓰는 순서 */
export const READING_STATUS_ORDER = ["DRAFT", "SUBMITTED", "SAVED", "APPROVED", "REVISION_REQUESTED"] as const;

export const readingStatusLabel = (status: string) => READING_STATUS_LABELS[status] ?? status;
export const readingStatusChip = (status: string): ChipKind => READING_STATUS_CHIPS[status] ?? "line";

/** 서평이 이 길이 이상이어야 제출(심사 요청)할 수 있습니다 (서버 규칙과 같음). */
export const MIN_REVIEW_LENGTH = 500;

/**
 * 화면에 보여 줄 상태.
 * 서버의 저장(SAVED) 기록 중 서평이 500자 이상이면 아직 제출하지 않은 "임시저장"(DRAFT)으로 보여 줍니다.
 */
export function displayStatus(status: string, reviewLength = 0): string {
  return status === "SAVED" && reviewLength >= MIN_REVIEW_LENGTH ? "DRAFT" : status;
}

/** 제출하지 않은 서평(서평 500자 이상인 저장 기록) 수 */
export function countUnsubmittedReviews(records: { status: string; reviewLength: number }[]): number {
  return records.filter((record) => displayStatus(record.status, record.reviewLength) === "DRAFT").length;
}

/** 수정은 저장·보완요청 상태에서 됩니다 (서버 규칙과 같음). */
export const isEditableRecord = (status: string) => status === "SAVED" || status === "REVISION_REQUESTED" || status === "DRAFT";

/** 삭제는 제출 전(저장) 기록만 됩니다 (서버 규칙과 같음). */
export const isDeletableRecord = (status: string) => status === "SAVED" || status === "DRAFT";

/** 수정 버튼 이름 (displayStatus 값으로 찾음) */
export const EDIT_LABELS: Record<string, string> = {
  REVISION_REQUESTED: "고쳐서 다시 제출",
  SAVED: "수정",
  DRAFT: "수정 · 제출",
};

/** 2026-11-10 → 11월 10일 */
export function formatMonthDay(date: string) {
  const [, month, day] = date.slice(0, 10).split("-").map(Number);
  return `${month}월 ${day}일`;
}
