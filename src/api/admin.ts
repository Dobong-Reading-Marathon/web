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
export type FamilyRole = "LEADER" | "MEMBER";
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
  /** 가족 코스가 아니면 null */
  family: { role: FamilyRole; leaderEnrollmentId: number | null; leaderName: string | null; memberCount: number; leaderMissing: boolean } | null;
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
/** 누적 쪽수. 판정 값 = 확인값 + (지금 기록한 쪽수 - 확인 당시 기록한 쪽수). 확인 전에는 기록한 쪽수 */
export interface AdminPagesInfo {
  expected: number;
  verifiedPages: number | null;
  verifiedExpected: number | null;
  verifiedAt: string | null;
  pagesAddedSinceVerified: number;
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
  pages: AdminPagesInfo;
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

/** 서버 오류 코드(code)를 함께 담은 오류 */
export class AdminRequestError extends Error {
  readonly code: string | null;
  constructor(message: string, code: string | null) { super(message); this.code = code; }
}

async function readAdminError(response: Response) {
  let message = response.status === 401 ? "관리자 로그인이 필요합니다." : `관리자 요청에 실패했습니다. (${response.status})`;
  let code: string | null = null;
  try {
    const body = await response.json() as { code?: string; message?: string; fieldErrors?: { message?: string }[] };
    code = body.code ?? null;
    message = body.fieldErrors?.[0]?.message || body.message || message;
  } catch { /* Keep status fallback. */ }
  return new AdminRequestError(message, code);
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

export interface OfflineEnrollmentResult {
  userId: number;
  loginId: string;
  name: string;
  enrollmentId: number;
  courseName: string;
  /** 새 회원 등록 응답에서 한 번만 온다. 기존 회원이면 null */
  temporaryPassword: string | null;
  temporaryPasswordExpiresAt: string | null;
}
export interface ExistingMemberEnrollRequest {
  name: string;
  phone: string;
  loanMemberNo?: string;
  adultConfirmed: boolean;
  courseId: number;
  familyRole?: FamilyRole;
  familyLeaderEnrollmentId?: number;
}
export interface OfflineRegistrationRequest extends ExistingMemberEnrollRequest {
  loginId?: string;
  writtenConsentConfirmed: boolean;
}

async function sendJson<T>(method: "POST" | "PUT", path: string, request: unknown): Promise<T> {
  const response = await apiFetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw await readAdminError(response);
  return response.json() as Promise<T>;
}

/** 오프라인 접수자 등록 (F-0805). 회원 생성과 참가 신청을 한 번에 */
export const registerOfflineMember = (roundId: number, request: OfflineRegistrationRequest) =>
  sendJson<OfflineEnrollmentResult>("POST", `/api/admin/rounds/${roundId}/offline-registrations`, request);

/** 이미 가입한 회원의 참가 등록 (F-0805). 전화번호와 이름이 모두 맞아야 한다 */
export const enrollExistingMember = (roundId: number, request: ExistingMemberEnrollRequest) =>
  sendJson<OfflineEnrollmentResult>("POST", `/api/admin/rounds/${roundId}/enrollments`, request);

/** 가족 코스의 대표 전체. 구성원을 등록할 때 고른다 */
export async function getAdminFamilyLeaders(roundId: number, courseId: number, signal?: AbortSignal): Promise<AdminParticipant[]> {
  const leaders: AdminParticipant[] = [];
  for (let page = 0, totalPages = 1; page < totalPages; page++) {
    const data = await getAdminParticipants({ roundId, courseId, page, size: 100, signal });
    totalPages = data.totalPages;
    leaders.push(...data.content.filter((item) => item.family?.role === "LEADER"));
  }
  return leaders;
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

export interface AdminRoundItem {
  id: number;
  year: number;
  roundNo: number;
  startDate: string;
  endDate: string;
  applyStart: string;
  applyEnd: string;
  /** 참가자 앱의 현재 회차와 같은 회차 */
  current: boolean;
}
export interface AdminCourseItem {
  id: number;
  name: string;
  family: boolean;
  targetPages: number;
  targetBooks: number;
  targetReviews: number;
  distanceKm: number;
  sortOrder: number;
  enrollmentCount: number;
}
export interface AdminRoundDetail {
  id: number;
  year: number;
  roundNo: number;
  startDate: string;
  endDate: string;
  applyStart: string;
  applyEnd: string;
  applyOpen: boolean;
  /** 운영 종료일이 지났으면 true. 수정할 수 없다 */
  ended: boolean;
  awardText: string | null;
  courses: AdminCourseItem[];
}
export interface RoundPeriodRequest {
  startDate: string;
  endDate: string;
  applyStart: string;
  applyEnd: string;
  awardText: string | null;
}
export interface CourseRequest {
  name: string;
  family: boolean;
  targetPages: number;
  targetBooks: number;
  targetReviews: number;
}

/** 회차 관리 (F-0806) */
export const getAdminRounds = (signal?: AbortSignal) => requestJson<AdminRoundItem[]>("/api/admin/rounds", signal);
export const getAdminRound = (roundId: number, signal?: AbortSignal) => requestJson<AdminRoundDetail>(`/api/admin/rounds/${roundId}`, signal);
export const createAdminRound = (request: RoundPeriodRequest & { year: number; courses: CourseRequest[] }) =>
  sendJson<AdminRoundDetail>("POST", "/api/admin/rounds", request);
export const updateAdminRound = (roundId: number, request: RoundPeriodRequest) =>
  sendJson<AdminRoundDetail>("PUT", `/api/admin/rounds/${roundId}`, request);
export const addAdminCourse = (roundId: number, request: CourseRequest) =>
  sendJson<AdminCourseItem>("POST", `/api/admin/rounds/${roundId}/courses`, request);
export const updateAdminCourse = (courseId: number, request: CourseRequest & { sortOrder: number }) =>
  sendJson<AdminCourseItem>("PUT", `/api/admin/courses/${courseId}`, request);
export async function deleteAdminCourse(courseId: number): Promise<void> {
  const response = await apiFetch(`/api/admin/courses/${courseId}`, { method: "DELETE" });
  if (!response.ok) throw await readAdminError(response);
}

export interface VerifiedPagesResult {
  enrollmentId: number;
  status: AdminCompletionStatus;
  pages: AdminPagesInfo;
}

/** 확인한 누적 쪽수 저장·수정. null이면 저장한 값을 지운다. 완주 승인 전에만 바꿀 수 있다 */
export function saveAdminVerifiedPages(enrollmentId: number, verifiedPages: number | null): Promise<VerifiedPagesResult> {
  return sendJson("PUT", `/api/admin/enrollments/${enrollmentId}/verified-pages`, { verifiedPages });
}
