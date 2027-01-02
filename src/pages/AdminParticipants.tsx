import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { approveAdminCompletion, exportAdminParticipants, getAdminCurrentRound, getAdminEnrollmentDetail, getAdminParticipants, saveAdminVerifiedLoanCount, saveAdminVerifiedPages, type AdminCompletionStatus, type AdminEnrollmentDetail, type AdminParticipantPage, type ProgressMeasure } from "../api/admin";
import type { CurrentRound } from "../api/currentRound";
import Chip, { type ChipKind } from "../components/Chip";
import Icon from "../components/Icon";
import AdminLayout from "../components/AdminLayout";
import { formatPhone } from "../utils/phone";
import AdminOfflineRegister from "./AdminOfflineRegister";
import "./AdminParticipants.css";

const PAGE_SIZE = 8;
const number = (value: number) => new Intl.NumberFormat("ko-KR").format(value);
const statusInfo = (status: AdminCompletionStatus): { label: string; chip: ChipKind } => {
  switch (status) {
    case "IN_PROGRESS": return { label: "진행 중", chip: "line" };
    case "APPROVAL_EXPECTED": return { label: "완주 승인 예정", chip: "info" };
    case "PENDING_APPROVAL": return { label: "완주 승인 대기", chip: "wait" };
    case "COMPLETED": return { label: "완주 승인", chip: "ok" };
  }
};
const logInfo = (status: string): { label: string; chip: ChipKind } => {
  switch (status) {
    case "DRAFT": return { label: "임시저장", chip: "draft" };
    case "SUBMITTED": return { label: "심사 대기", chip: "wait" };
    case "APPROVED": return { label: "승인", chip: "ok" };
    case "REVISION_REQUESTED": return { label: "보완요청", chip: "fix" };
    case "SAVED": return { label: "저장", chip: "ok" };
    default: return { label: "기록 없음", chip: "line" };
  }
};

type GoalKind = "loan" | "page" | "review";

// 완주 기준 하나를 막대와 "현재 / 목표"로 보여 준다. 기준을 채우면 진한 색, 모자라면 연한 색
function GoalCell({ kind, measure, unit }: { kind: GoalKind; measure: ProgressMeasure; unit: string }) {
  const met = measure.current >= measure.target;
  const width = measure.target > 0 ? Math.min(100, (measure.current / measure.target) * 100) : 100;
  return <div className={`admin-goal-cell ${kind}${met ? " is-met" : ""}`}><span><i style={{ width: `${width}%` }} /></span><b>{number(measure.current)} <small>/ {number(measure.target)}{unit}</small></b></div>;
}

export default function AdminParticipants() {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") as AdminCompletionStatus | null;
  const [round, setRound] = useState<CurrentRound | null>(null);
  const [roundError, setRoundError] = useState("");
  const [pageData, setPageData] = useState<AdminParticipantPage | null>(null);
  const [participantsError, setParticipantsError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [query, setQuery] = useState("");
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState<AdminCompletionStatus | "">(initialStatus ?? "");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminEnrollmentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loanInput, setLoanInput] = useState("");
  const [loanSaving, setLoanSaving] = useState(false);
  const [pagesInput, setPagesInput] = useState("");
  const [pagesSaving, setPagesSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getAdminCurrentRound(controller.signal).then(setRound).catch((cause: unknown) => {
      if (!controller.signal.aborted) setRoundError(cause instanceof Error ? cause.message : "회차 정보를 불러오지 못했습니다.");
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!round) return;
    const controller = new AbortController();
    setLoading(true); setParticipantsError(""); setDetail(null);
    getAdminParticipants({ roundId: round.id, page, size: PAGE_SIZE, keyword: query, courseId: courseId ? Number(courseId) : undefined, status, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setPageData(data);
        setSelectedId((current) => data.content.some((item) => item.enrollmentId === current) ? current : data.content[0]?.enrollmentId ?? null);
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setParticipantsError(cause instanceof Error ? cause.message : "참가자 목록을 불러오지 못했습니다."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [round, page, query, courseId, status, refreshKey]);

  useEffect(() => {
    if (!selectedId) { setDetail(null); return; }
    const controller = new AbortController();
    setDetailLoading(true); setDetailError("");
    getAdminEnrollmentDetail(selectedId, controller.signal)
      .then((data) => { if (!controller.signal.aborted) { setDetail(data); setLoanInput(data.loan.verifiedCount === null ? "" : String(data.loan.verifiedCount)); setPagesInput(data.pages.verifiedPages === null ? "" : String(data.pages.verifiedPages)); } })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setDetailError(cause instanceof Error ? cause.message : "참가자 상세를 불러오지 못했습니다."); })
      .finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
    return () => controller.abort();
  }, [selectedId, refreshKey]);

  const selectedParticipant = useMemo(() => pageData?.content.find((item) => item.enrollmentId === selectedId) ?? null, [pageData, selectedId]);
  const pageCount = pageData?.totalPages ?? 0;
  const visiblePages = Array.from({ length: Math.min(3, pageCount) }, (_, index) => Math.max(0, Math.min(page - 1, pageCount - 3)) + index);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPage(0); setQuery(keyword.trim());
  }
  function handlePasswordReset() {
    setActionMessage("비밀번호 초기화 API 명세가 없어 실제 초기화는 진행하지 않았습니다.");
  }
  async function handleXlsxExport() {
    if (!round) return;
    setActionMessage("");
    try {
      const blob = await exportAdminParticipants({ roundId: round.id, keyword: query, courseId: courseId ? Number(courseId) : undefined, status });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${round.year}-${round.roundNo}-participants.xlsx`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) { setActionMessage(cause instanceof Error ? cause.message : "XLSX 명단을 다운로드하지 못했습니다."); }
  }
  async function handleCompletion(enrollmentId = detail?.enrollmentId) {
    if (!enrollmentId) return;
    let targetDetail = detail?.enrollmentId === enrollmentId ? detail : null;
    if (!targetDetail) {
      try { targetDetail = await getAdminEnrollmentDetail(enrollmentId); }
      catch (cause) { setActionMessage(cause instanceof Error ? cause.message : "참가자 기록을 불러오지 못했습니다."); return; }
    }
    // 예상 대출 권수를 기본값으로 넣지 않는다. 사서가 확인 없이 승인하지 않게 하려고 (1117 회의)
    const countInput = window.prompt(`도서관 시스템에서 확인한 대출 권수를 입력해 주세요. (예상 대출 권수 ${number(targetDetail.loan.expected)}권)`, "");
    if (countInput === null) return;
    const verifiedLoanCount = Number(countInput);
    if (!Number.isInteger(verifiedLoanCount) || verifiedLoanCount < 0 || verifiedLoanCount > 10000) {
      setActionMessage("대출 권수는 0~10000 사이의 정수로 입력해 주세요."); return;
    }
    // 승인은 판정용 대출 권수가 아니라 지금 입력한 값으로 판단한다 (서버와 같은 기준)
    const { pages, reviews, books } = targetDetail.progress;
    const meetsCriteria = pages.current >= pages.target && reviews.current >= reviews.target && verifiedLoanCount >= books.target;
    let note: string | undefined;
    if (!meetsCriteria) {
      const approvalNote = window.prompt("앱의 완주 기준을 모두 충족하지 않아 승인 사유가 필요합니다.");
      if (approvalNote === null || !approvalNote.trim()) { setActionMessage("승인 기준 미달 시 사유를 입력해야 승인할 수 있어요."); return; }
      note = approvalNote.trim();
    }
    setActionMessage("");
    try {
      const result = await approveAdminCompletion(targetDetail.enrollmentId, { verifiedLoanCount, ...(note ? { note } : {}) });
      setActionMessage(`완주 승인 완료 · 인증서 번호 ${result.certificateNo}`);
      setRefreshKey((value) => value + 1);
    } catch (cause) { setActionMessage(cause instanceof Error ? cause.message : "완주 승인을 처리하지 못했습니다."); }
  }

  async function handleLoanSave(clear = false) {
    if (!detail) return;
    let verifiedLoanCount: number | null = null;
    if (!clear) {
      verifiedLoanCount = Number(loanInput);
      if (!loanInput.trim() || !Number.isInteger(verifiedLoanCount) || verifiedLoanCount < 0 || verifiedLoanCount > 10000) {
        setActionMessage("대출 권수는 0~10000 사이의 정수로 입력해 주세요."); return;
      }
    }
    setLoanSaving(true); setActionMessage("");
    try {
      const result = await saveAdminVerifiedLoanCount(detail.enrollmentId, verifiedLoanCount);
      setActionMessage(clear ? "확인한 대출 권수를 지웠습니다." : `대출 권수를 저장했습니다 · ${statusInfo(result.status).label}`);
      setRefreshKey((value) => value + 1);
    } catch (cause) { setActionMessage(cause instanceof Error ? cause.message : "대출 권수를 저장하지 못했습니다."); }
    finally { setLoanSaving(false); }
  }

  async function handlePagesSave(clear = false) {
    if (!detail) return;
    let verifiedPages: number | null = null;
    if (!clear) {
      verifiedPages = Number(pagesInput);
      if (!pagesInput.trim() || !Number.isInteger(verifiedPages) || verifiedPages < 0 || verifiedPages > 1000000) {
        setActionMessage("쪽수는 0~1000000 사이의 정수로 입력해 주세요."); return;
      }
    }
    setPagesSaving(true); setActionMessage("");
    try {
      const result = await saveAdminVerifiedPages(detail.enrollmentId, verifiedPages);
      setActionMessage(clear ? "확인한 쪽수를 지웠습니다." : `쪽수를 저장했습니다 · ${statusInfo(result.status).label}`);
      setRefreshKey((value) => value + 1);
    } catch (cause) { setActionMessage(cause instanceof Error ? cause.message : "쪽수를 저장하지 못했습니다."); }
    finally { setPagesSaving(false); }
  }

  return <AdminLayout active="participants"><div className="admin-participants-page">
    <section className="admin-participants-hero"><div><h1>참가자 관리</h1><p>{round ? `${round.year} 회차 참가자 ${number(pageData?.totalElements ?? 0)}명` : "참가자 목록을 불러오고 있어요."}</p></div><div className="admin-participants-hero-actions"><button type="button" className="admin-participant-button green" disabled={!pageData?.content.length} onClick={() => void handleXlsxExport()}><Icon n="download" s={16} /> 명단 다운로드 (XLSX)</button><button type="button" className="admin-participant-button dark" aria-expanded={offlineOpen} aria-controls="offline-register" disabled={!round || offlineOpen} onClick={() => setOfflineOpen(true)}><Icon n="plus" s={16} /> 오프라인 접수자 등록</button></div></section>
    {offlineOpen && round && <AdminOfflineRegister round={round} onClose={() => setOfflineOpen(false)} onRegistered={() => setRefreshKey((value) => value + 1)} />}
    {(roundError || participantsError) && <p className="admin-data-error" role="alert">{roundError || participantsError}</p>}
    <section className="admin-participant-list-panel">
      <div className="admin-participant-filter-row"><form className="admin-participant-search" onSubmit={handleSearch}><input value={keyword} maxLength={50} onChange={(event) => setKeyword(event.target.value)} placeholder="이름 또는 연락처 검색" aria-label="이름 또는 연락처 검색" /><button type="submit" aria-label="검색"><Icon n="search" s={18} /></button></form><label className="admin-select-wrap"><span className="sr-only">코스 필터</span><select value={courseId} onChange={(event) => { setCourseId(event.target.value); setPage(0); }}><option value="">코스 전체</option>{round?.courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label><label className="admin-select-wrap"><span className="sr-only">상태 필터</span><select value={status} onChange={(event) => { setStatus(event.target.value as AdminCompletionStatus | ""); setPage(0); }}><option value="">상태 전체</option><option value="IN_PROGRESS">진행 중</option><option value="APPROVAL_EXPECTED">완주 승인 예정</option><option value="PENDING_APPROVAL">완주 승인 대기</option><option value="COMPLETED">완주 승인</option></select></label></div>
      <div className="admin-participant-table-wrap"><table className="admin-participant-table"><thead><tr><th>완주 상태</th><th>이름</th><th>연락처</th><th className="admin-desktop-only admin-goal-head loan">대출 권수</th><th className="admin-desktop-only admin-goal-head page">읽은 쪽수</th><th className="admin-desktop-only admin-goal-head review">서평</th><th>코스</th></tr></thead><tbody>
        {pageData?.content.map((participant) => { const badge = statusInfo(participant.status); const selected = participant.enrollmentId === selectedId; return <tr key={participant.enrollmentId} className={selected ? "is-selected" : ""} onClick={() => { setSelectedId(participant.enrollmentId); setActionMessage(""); }}><td data-label="완주 상태"><Chip k={badge.chip}>{badge.label}</Chip></td><th><button type="button" className="admin-row-select" onClick={() => setSelectedId(participant.enrollmentId)}>{participant.name}</button></th><td data-label="연락처">{formatPhone(participant.phone)}</td><td className="admin-desktop-only"><GoalCell kind="loan" measure={participant.books} unit="권" /></td><td className="admin-desktop-only"><GoalCell kind="page" measure={participant.pages} unit="쪽" /></td><td className="admin-desktop-only"><GoalCell kind="review" measure={participant.reviews} unit="편" /></td><td data-label="코스">{participant.course.name.replace("(개인)", "")}</td></tr>; })}
        {!loading && pageData?.content.length === 0 && <tr><td colSpan={7} className="admin-empty-row">조건에 맞는 참가자가 없습니다.</td></tr>}
        {loading && <tr><td colSpan={7} className="admin-empty-row">참가자 목록을 불러오는 중이에요…</td></tr>}
      </tbody></table></div>
      <div className="admin-list-pagination"><span>{pageData ? `${number(pageData.totalElements)}명 중 ${number(pageData.content.length)}명 표시` : "목록을 불러오는 중"}</span><div>{visiblePages.map((pageNumber) => <button key={pageNumber} type="button" className={pageNumber === page ? "is-active" : ""} onClick={() => setPage(pageNumber)}>{pageNumber + 1}</button>)}<button type="button" disabled={!pageData || page >= pageCount - 1} onClick={() => setPage((current) => current + 1)}>다음›</button></div></div>
    </section>

    <article className="admin-participant-card selected-participant-card"><header><h2>{detailLoading ? "참가자 기록 불러오는 중…" : detail ? `${detail.user.name} · 사용자별 기록` : selectedParticipant ? `${selectedParticipant.name} · 사용자별 기록` : "사용자별 기록"}</h2>{detail && <Chip k={statusInfo(detail.status).chip}>{statusInfo(detail.status).label}</Chip>}</header>
      {detailError && <p className="admin-inline-error" role="alert">{detailError}</p>}
      {detail && <><p className="admin-detail-summary">{detail.course.name} · 대출 {number(detail.progress.books.current)}/{number(detail.progress.books.target)}권 · 서평 {number(detail.progress.reviews.current)}/{number(detail.progress.reviews.target)}편 · {number(detail.progress.pages.current)}/{number(detail.progress.pages.target)}쪽</p>
        <div className="admin-detail-grid">
          <div className="admin-verified-boxes">
          <section className="admin-loan-box" aria-label="대출 권수">
            <dl>
              <div><dt>예상 대출 권수</dt><dd>{number(detail.loan.expected)}권</dd></div>
              {/* 실제 대출 권수: 도서관 시스템에서 한 번이라도 확인했으면, 확인한 값에 그 뒤 등록한 책을 더한 값 (서버의 judged) */}
              <div><dt>실제 대출 권수</dt><dd>{detail.loan.verifiedCount === null ? "확인 전" : <b>{number(detail.loan.judged)}권</b>}</dd>{detail.loan.verifiedCount !== null && detail.loan.booksAddedSinceVerified !== 0 && <small>확인 {number(detail.loan.verifiedCount)}권 {detail.loan.booksAddedSinceVerified > 0 ? "+" : "−"} 이후 등록 {number(Math.abs(detail.loan.booksAddedSinceVerified))}권</small>}</div>
            </dl>
            {detail.status !== "COMPLETED" && <form className="admin-loan-form" onSubmit={(event) => { event.preventDefault(); void handleLoanSave(); }}>
              <label><span className="sr-only">확인한 대출 권수</span><input type="number" inputMode="numeric" min={0} max={10000} value={loanInput} placeholder="도서관 시스템에서 확인한 권수" onChange={(event) => setLoanInput(event.target.value)} /></label>
              <button type="submit" className="admin-participant-button dark" disabled={loanSaving}>저장</button>
              {detail.loan.verifiedCount !== null && <button type="button" className="admin-participant-button outline" disabled={loanSaving} onClick={() => void handleLoanSave(true)}>지우기</button>}
            </form>}
          </section>
          <section className="admin-loan-box" aria-label="쪽수">
            <dl>
              <div><dt>기록한 쪽수</dt><dd>{number(detail.pages.expected)}쪽</dd></div>
              <div><dt>실제 쪽수</dt><dd>{detail.pages.verifiedPages === null ? "확인 전" : <b>{number(detail.pages.judged)}쪽</b>}</dd>{detail.pages.verifiedPages !== null && detail.pages.pagesAddedSinceVerified !== 0 && <small>확인 {number(detail.pages.verifiedPages)}쪽 {detail.pages.pagesAddedSinceVerified > 0 ? "+" : "−"} 이후 기록 {number(Math.abs(detail.pages.pagesAddedSinceVerified))}쪽</small>}</div>
            </dl>
            {detail.status !== "COMPLETED" && <form className="admin-loan-form" onSubmit={(event) => { event.preventDefault(); void handlePagesSave(); }}>
              <label><span className="sr-only">확인한 쪽수</span><input type="number" inputMode="numeric" min={0} max={1000000} value={pagesInput} placeholder="확인한 쪽수" onChange={(event) => setPagesInput(event.target.value)} /></label>
              <button type="submit" className="admin-participant-button dark" disabled={pagesSaving}>저장</button>
              {detail.pages.verifiedPages !== null && <button type="button" className="admin-participant-button outline" disabled={pagesSaving} onClick={() => void handlePagesSave(true)}>지우기</button>}
            </form>}
          </section>
          </div>
          <div className="admin-detail-books">{detail.books.slice(0, 3).map((book) => { const log = book.logs.at(-1); const badge = log ? logInfo(log.status) : { label: "기록 없음", chip: "line" as const }; const pages = book.logs.length ? `${Math.min(...book.logs.map((entry) => entry.startPage))}–${Math.max(...book.logs.map((entry) => entry.endPage))}쪽` : "읽은 기록 없음"; return <div className="admin-detail-book" key={book.enrollmentBookId}><div><b>[{book.title}]</b><span>{pages} · {book.libraryOwned ? "소장도서" : "소장 아님"}</span></div><Chip k={badge.chip}>{badge.label}</Chip></div>; })}{detail.books.length === 0 && <p className="admin-empty-row">등록된 도서가 없습니다.</p>}</div>
          <div className="admin-detail-actions">
            <Link to={`/admin/participants/${detail.enrollmentId}/records`} className="admin-participant-button outline full">전체 독서기록 보기 · {number(detail.books.reduce((total, book) => total + book.logs.length, 0))}건</Link>
            {detail.status !== "COMPLETED" && <button type="button" className="admin-participant-button dark full" onClick={() => void handleCompletion()}>완주 승인 · 인증서 번호 부여</button>}
            <div className="admin-password-mini"><span><Icon n="lock" s={14} /> 비밀번호를 잊었다면</span><button type="button" onClick={handlePasswordReset}>임시 비밀번호로 초기화</button></div>
          </div>
        </div></>}
      {!detail && !detailLoading && !detailError && <p className="admin-empty-row">참가자를 선택하면 기록이 표시됩니다.</p>}
    </article>
    {actionMessage && <div className="admin-action-toast" role="status"><span>{actionMessage}</span><button type="button" onClick={() => setActionMessage("")} aria-label="닫기"><Icon n="x" s={16} /></button></div>}
  </div></AdminLayout>;
}
