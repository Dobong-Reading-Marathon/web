import { apiFetch } from "./client";

export interface NoticeSummary {
  id: number;
  title: string;
  createdAt: string;
}

export interface NoticeDetail extends NoticeSummary {
  content: string;
  updatedAt: string | null;
}

async function fetchNotice<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(path, { signal }, { authenticated: false });
  if (!response.ok) throw new Error(response.status === 404
    ? "공지사항을 찾을 수 없어요."
    : `공지사항을 불러오지 못했어요. (${response.status})`);
  return response.json() as Promise<T>;
}

export function getNotices(signal?: AbortSignal): Promise<NoticeSummary[]> {
  return fetchNotice("/api/notices", signal);
}

export function getNotice(id: string, signal?: AbortSignal): Promise<NoticeDetail> {
  return fetchNotice(`/api/notices/${encodeURIComponent(id)}`, signal);
}

export function formatNoticeDate(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(value)).replace(/\.\s*/g, ".").replace(/\.$/, "");
}
