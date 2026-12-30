import { apiFetch } from "./client";

/** 알림 한 건 (GET /api/notifications) */
export type NotificationItem = {
  id: number;
  readingLogId: number | null;
  inquiryId: number | null;
  type: "APPROVED" | "REVISION_REQUESTED" | "COMPLETION_APPROVED" | "INQUIRY_ANSWERED" | string;
  message: string;
  read: boolean;
  createdAt: string;
};

export type NotificationList = {
  unreadCount: number;
  notifications: NotificationItem[];
};

/** 읽음 처리가 끝나면 발생합니다. 헤더의 종 숫자가 이 이벤트로 바로 갱신됩니다. */
export const NOTIFICATIONS_CHANGED_EVENT = "dobonglibrary:notifications-changed";

/**
 * 내 알림 목록(최신순)과 안 읽은 개수.
 * quiet: 화면 뒤에서 저절로 조회할 때 씁니다. 로그인이 만료돼도 로그인 화면으로 넘어가지 않아 쓰던 글이 지워지지 않습니다.
 */
export async function getNotifications(signal?: AbortSignal, options: { quiet?: boolean } = {}): Promise<NotificationList> {
  const response = await apiFetch("/api/notifications", { signal }, options);
  if (!response.ok) throw new Error("알림을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  const result = await response.json() as NotificationList;
  return {
    unreadCount: Number(result.unreadCount) || 0,
    notifications: Array.isArray(result.notifications) ? result.notifications : [],
  };
}

/** 알림 읽음 처리. 여러 건이면 모두 보낸 뒤 헤더 숫자를 한 번만 갱신합니다. */
export async function markNotificationsRead(ids: number[]): Promise<void> {
  const results = await Promise.allSettled(ids.map((id) =>
    apiFetch(`/api/notifications/${id}/read`, { method: "PATCH", keepalive: true }),
  ));
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
  if (results.some((result) => result.status === "rejected" || !result.value.ok)) {
    throw new Error("알림 읽음 처리에 실패했어요. 다시 시도해 주세요.");
  }
}

/** 알림 종류별 제목 */
export function notificationTitle(type: NotificationItem["type"]): string {
  if (type === "APPROVED") return "서평이 승인됐어요";
  if (type === "REVISION_REQUESTED") return "서평 보완요청이 왔어요";
  if (type === "COMPLETION_APPROVED") return "완주가 승인됐어요";
  if (type === "INQUIRY_ANSWERED") return "질문에 답변이 달렸어요";
  return "새 알림";
}

/** 알림을 누르면 이동할 곳. 심사 결과는 그 기록의 수첩 화면(사서 코멘트, 다시 제출 버튼이 있음)입니다. 완주 승인처럼 기록이 없는 알림은 null입니다. */
export function notificationLink(notice: NotificationItem): string | null {
  // 질문 답변 알림은 내 질문 목록으로 이동해 그 질문을 펼친다
  if (notice.type === "INQUIRY_ANSWERED") return notice.inquiryId ? `/my-questions?question=${notice.inquiryId}` : "/my-questions";
  return notice.readingLogId ? `/library/notes?log=${notice.readingLogId}` : null;
}
