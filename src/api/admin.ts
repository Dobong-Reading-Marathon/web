import { apiFetch } from "./client";
import type { CurrentRound } from "./currentRound";

// APPROVAL_EXPECTED: 서평과 대출 권수는 채웠고 쪽수만 모자람 (완주 승인 예정, server #103)
export type AdminCompletionStatus = "IN_PROGRESS" | "APPROVAL_EXPECTED" | "PENDING_APPROVAL" | "COMPLETED";
export type AdminLogStatus = "DRAFT" | "SAVED" | "SUBMITTED" | "APPROVED" | "REVISION_REQUESTED";
export interface ProgressMeasure { current: number; target: number; remaining: number; percent: number }
export interface AdminProgress {
  pages: ProgressMeasure;
  reviews: ProgressMeasure;
  books: ProgressMeasure;
  readKm: number;
  completedBooks: number;
}
export interface AdminParticipant {
  enrollmentId: number;
  userId: number;
  name: string;
  phone: string;
  course: { id: number; name: string; family: boolean };
  status: AdminCompletionStatus;
  pages: ProgressMeasure;
  reviews: ProgressMeasure;
  books: ProgressMeasure;
  readKm: number;
  completedBooks: number;
  certificateNo: string | null;
  enrolledAt: string;
}
export interface AdminParticipantPage {
  roundId: number;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: AdminParticipant[];
}
export interface AdminReadingLog {
  readingLogId: number;
  readDate: string;
  startPage: number;
  endPage: number;
  status: AdminLogStatus;
  quote: string | null;
  review: string | null;
  reviewLength: number;
  librarianComment: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  counted: boolean;
}
export interface AdminEnrollmentBook {
  enrollmentBookId: number;
  bookId: number;
  title: string;
  author: string;
  totalPages: number;
  libraryOwned: boolean;
  children: boolean;
  registrationNo: string | null;
  loanDate: string | null;
  returnDate: string | null;
  readPages: number;
  completed: boolean;
  reviewCounted: boolean;
  logs: AdminReadingLog[];
}
/** 대출 권수. 판정 값 = 확인값 + (지금 예상값 - 확인 당시 예상값). 확인 전에는 예상값 */
export interface AdminLoanInfo {
  expected: number;
  verifiedCount: number | null;
  verifiedExpected: number | null;
  verifiedAt: string | null;
  booksAddedSinceVerified: number;
  judged: number;
}
export interface AdminEnrollmentDetail {
  enrollmentId: number;
  round: { id: number; year: number; roundNo: number };
  user: { id: number; name: string; phone: string; loanMemberNo: string | null };
  course: { id: number; name: string; family: boolean };
  status: AdminCompletionStatus;
  certificateNo: string | null;
  approvedAt: string | null;
  verifiedLoanCount: number | null;
  loan: AdminLoanInfo;
  approvalNote: string | null;
  enrolledAt: string;
  progress: AdminProgress;
  books: AdminEnrollmentBook[];
}
export interface CompletionApprovalResult {
  enrollmentId: number;
  status: "COMPLETED";
  certificateNo: string;
  verifiedLoanCount: number;
  approvalNote: string | null;
  approvedAt: string;
}

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(path, { signal });
  if (!response.ok) {
    let message = response.status === 401 ? "관리자 로그인이 필요합니다." : `관리자 데이터를 불러오지 못했습니다. (${response.status})`;
    try { const body = await response.json() as { message?: string }; if (body.message) message = body.message; } catch { /* Keep status fallback. */ }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export async function getAdminCurrentRound(signal?: AbortSignal): Promise<CurrentRound> {
  return requestJson<CurrentRound>("/api/rounds/current", signal);
}

export function getAdminParticipants(options: {
  roundId: number;
  page?: number;
  size?: number;
  keyword?: string;
  courseId?: number;
  status?: AdminCompletionStatus | "";
  signal?: AbortSignal;
}): Promise<AdminParticipantPage> {
  const params = new URLSearchParams({ page: String(options.page ?? 0), size: String(options.size ?? 8) });
  if (options.keyword?.trim()) params.set("keyword", options.keyword.trim());
  if (options.courseId) params.set("courseId", String(options.courseId));
  if (options.status) params.set("status", options.status);
  return requestJson<AdminParticipantPage>(`/api/admin/rounds/${options.roundId}/enrollments?${params}`, options.signal);
}

export function getAdminEnrollmentDetail(enrollmentId: number, signal?: AbortSignal): Promise<AdminEnrollmentDetail> {
  return requestJson<AdminEnrollmentDetail>(`/api/admin/enrollments/${enrollmentId}`, signal);
}

async function readAdminError(response: Response) {
  let message = response.status === 401 ? "관리자 로그인이 필요합니다." : `관리자 요청에 실패했습니다. (${response.status})`;
  try { const body = await response.json() as { message?: string }; if (body.message) message = body.message; } catch { /* Keep status fallback. */ }
  return new Error(message);
}

export async function approveAdminCompletion(enrollmentId: number, request: { verifiedLoanCount: number; note?: string }): Promise<CompletionApprovalResult> {
  const response = await apiFetch(`/api/admin/enrollments/${enrollmentId}/completion-approval`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw await readAdminError(response);
  return response.json() as Promise<CompletionApprovalResult>;
}

export interface VerifiedLoanCountResult {
  enrollmentId: number;
  status: AdminCompletionStatus;
  loan: AdminLoanInfo;
}

/** 확인한 대출 권수 저장·수정 (F-0803). null이면 저장한 값을 지운다. 완주 승인 전에만 바꿀 수 있다 */
export async function saveAdminVerifiedLoanCount(enrollmentId: number, verifiedLoanCount: number | null): Promise<VerifiedLoanCountResult> {
  const response = await apiFetch(`/api/admin/enrollments/${enrollmentId}/verified-loan-count`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ verifiedLoanCount }),
  });
  if (!response.ok) throw await readAdminError(response);
  return response.json() as Promise<VerifiedLoanCountResult>;
}

export async function exportAdminParticipants(options: { roundId: number; keyword?: string; courseId?: number; status?: AdminCompletionStatus | "" }): Promise<Blob> {
  const params = new URLSearchParams();
  if (options.keyword?.trim()) params.set("keyword", options.keyword.trim());
  if (options.courseId) params.set("courseId", String(options.courseId));
  if (options.status) params.set("status", options.status);
  const query = params.size ? `?${params.toString()}` : "";
  const response = await apiFetch(`/api/admin/rounds/${options.roundId}/enrollments/export${query}`);
  if (!response.ok) throw await readAdminError(response);
  return response.blob();
}
