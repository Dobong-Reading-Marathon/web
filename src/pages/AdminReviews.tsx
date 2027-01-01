import { useEffect, useMemo, useState, type FormEvent } from "react";
import { approveSubmission, cancelSubmissionApproval, getAdminSubmissionDetail, getAdminSubmissions, requestSubmissionRevision, type AdminSubmission, type AdminSubmissionDetail, type SubmissionStatus } from "../api/adminSubmissions";
import Chip from "../components/Chip";
import AdminLayout from "../components/AdminLayout";
import Icon from "../components/Icon";
import "./AdminReviews.css";

// 우수작은 BE 개발 전이라 숨김. 기능이 생기면 "우수작 (개발 전)" 표시가 붙은 주석들을 풀고 예시 대신 API 값을 쓴다.
type ReviewFilter = SubmissionStatus; // 우수작 (개발 전): | "FEATURED"
// AI 작성 의심 검사는 아직 개발 전이라 숨김. 기능이 생기면 아래 주석들을 풀고 예시 점수 대신 API 값을 쓴다.
// const demoAiScores = [18, 18, 48, 82, 35, 24];
const statusLabel: Record<SubmissionStatus, string> = { SUBMITTED: "대기", APPROVED: "승인", REVISION_REQUESTED: "보완요청" };
const statusChip: Record<SubmissionStatus, "wait" | "ok" | "fix"> = { SUBMITTED: "wait", APPROVED: "ok", REVISION_REQUESTED: "fix" };

function formatSubmitted(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }).format(new Date(value));
}

export default function AdminReviews() {
  const [filter, setFilter] = useState<ReviewFilter>("SUBMITTED");
  const [keyword, setKeyword] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<AdminSubmission[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminSubmissionDetail | null>(null);
  const [detailError, setDetailError] = useState<{ id: number; message: string } | null>(null);
  // 우수작 (개발 전): const [featuredIds, setFeaturedIds] = useState<Set<number>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // 쓰던 사유가 다른 기록에 남지 않게 기록 번호와 함께 둔다
  const [commentDraft, setCommentDraft] = useState<{ id: number; text: string } | null>(null);
  const [visibleCount, setVisibleCount] = useState(6);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(""); setVisibleCount(6);
    getAdminSubmissions({ keyword: query, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setItems(response.items);
        setPendingCount(response.pendingCount);
        setSelectedId((current) => response.items.some((item) => item.id === current) ? current : response.items[0]?.id ?? null);
        // 우수작 (개발 전): 승인된 첫 기록을 예시로 표시하던 코드
        // const approved = response.items.filter((item) => item.status === "APPROVED");
        // setFeaturedIds(new Set(approved.slice(0, 1).map((item) => item.id)));
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "심사 접수함을 불러오지 못했습니다."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, refreshKey]);

  const list = useMemo(() => {
    // 우수작 (개발 전): if (filter === "FEATURED") return items.filter((item) => featuredIds.has(item.id));
    if (filter === "APPROVED" || filter === "REVISION_REQUESTED") return items.filter((item) => item.status === filter);
    return items.filter((item) => item.status === "SUBMITTED");
  }, [filter, items]);
  const statusCounts = useMemo(() => ({
    submitted: items.filter((item) => item.status === "SUBMITTED").length,
    approved: items.filter((item) => item.status === "APPROVED").length,
    revision: items.filter((item) => item.status === "REVISION_REQUESTED").length,
  }), [items]);

  const selected = list.find((item) => item.id === selectedId) ?? list[0] ?? null;
  // AI 검사 (개발 전)
  // const selectedIndex = selected ? Math.max(0, items.findIndex((item) => item.id === selected.id)) : 0;
  // const aiScore = demoAiScores[selectedIndex % demoAiScores.length];

  // 화면에 보이는 기록(selected)의 상세만 쓴다. selectedId로 불러오면 목록이 바뀐 직후 다른 기록의 상세가 섞인다
  const selectedKey = selected?.id ?? null;
  useEffect(() => {
    if (selectedKey === null) return;
    const controller = new AbortController();
    getAdminSubmissionDetail(selectedKey, controller.signal)
      .then((value) => { if (!controller.signal.aborted) setDetail(value); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setDetailError({ id: selectedKey, message: cause instanceof Error ? cause.message : "기록을 불러오지 못했습니다." }); });
    return () => controller.abort();
  }, [selectedKey, refreshKey]);
  const record = detail && detail.id === selectedKey ? detail : null;
  const comment = commentDraft && commentDraft.id === selectedKey ? commentDraft.text : "";
  const selectedSubmitted = formatSubmitted(selected?.submittedAt ?? null);

  function submitSearch(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setQuery(keyword.trim()); }
  async function runAction(action: "approve" | "revision" | "cancel") {
    if (!selected) return;
    if (action === "revision" && !comment.trim()) { setError("보완요청 사유를 입력해 주세요."); return; }
    setBusy(true); setError("");
    try {
      if (action === "approve") await approveSubmission(selected.id);
      else if (action === "revision") await requestSubmissionRevision(selected.id, comment.trim());
      else await cancelSubmissionApproval(selected.id);
      setCommentDraft(null); setRefreshKey((value) => value + 1);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "심사 결과를 저장하지 못했습니다."); }
    finally { setBusy(false); }
  }

  return <AdminLayout active="reviews"><div className="admin-reviews-page">
    <section className="admin-reviews-hero"><h1>기록 심사</h1></section>
    {error && <p className="admin-review-error" role="alert">{error}</p>}
    <section className="admin-review-workspace">
      <article className="admin-review-inbox">
        <header><h2>접수함</h2><Chip k="wait">심사 대기 {pendingCount}건</Chip></header>
        <form className="admin-review-search" onSubmit={submitSearch}><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="이름 · 도서 검색" aria-label="이름 또는 도서 검색" /><button type="submit" aria-label="검색"><Icon n="search" s={17} /></button></form>
        <div className="admin-review-filters">{([
          ["SUBMITTED", `심사 대기 ${statusCounts.submitted}`], ["APPROVED", `승인 ${statusCounts.approved}`], ["REVISION_REQUESTED", `보완요청 ${statusCounts.revision}`], /* 우수작 (개발 전): ["FEATURED", "우수작"], */
        ] as const).map(([value, label]) => <button type="button" key={value} className={filter === value ? "is-active" : ""} onClick={() => { setFilter(value); setSelectedId(null); }}>{label}</button>)}</div>
        <div className="admin-review-list">{loading && <p className="admin-review-empty">접수함을 불러오는 중이에요…</p>}{!loading && list.slice(0, visibleCount).map((item) => { /* AI 검사 (개발 전): const originalIndex = Math.max(0, items.findIndex((entry) => entry.id === item.id)); const score = demoAiScores[originalIndex % demoAiScores.length]; const ai = score < 30 ? "AI 낮음" : score >= 70 ? "AI 높음" : "AI 보통"; */ const submitted = formatSubmitted(item.submittedAt); /* 우수작 (개발 전): const featured = featuredIds.has(item.id); */ return <button type="button" key={item.id} className={`admin-review-item${item.id === selected?.id ? " is-selected" : ""}`} onClick={() => setSelectedId(item.id)}><span className="admin-review-item-main"><b>{item.participantName} · {item.bookTitle}</b><small>{submitted && `${submitted} · `}서평 {numberText(item.reviewLength)}자</small></span><span className="admin-review-item-badges">{/* 우수작 (개발 전): {featured && <Chip k="star">우수작 예시</Chip>} */}{/* AI 검사 (개발 전): {item.status === "SUBMITTED" && <Chip k={score < 30 ? "ok" : score >= 70 ? "fix" : "wait"}>{ai}</Chip>} */}<Chip k={statusChip[item.status]}>{statusLabel[item.status]}</Chip></span></button>; })}{!loading && list.length === 0 && <p className="admin-review-empty">표시할 기록이 없습니다.</p>}</div>
        <footer><span>{numberText(list.length)}건 중 {numberText(Math.min(visibleCount, list.length))}건 표시{/* 우수작 (개발 전): {filter === "FEATURED" && " · 우수작은 시안용 예시"} */}</span>{list.length > visibleCount && <button type="button" className="admin-review-more" onClick={() => setVisibleCount((count) => count + 6)}>더 보기</button>}</footer>
      </article>
      <article className="admin-review-detail">
        {!selected ? <p className="admin-review-empty">기록을 선택하면 상세 내용을 볼 수 있어요.</p> : <>
          <header><h2>{selected.bookTitle}</h2><Chip k={statusChip[selected.status]}>{statusLabel[selected.status]}</Chip></header>
          <p className="admin-review-meta">{[
            selected.participantName, record?.author, `읽은 쪽 ${numberText(selected.startPage)}–${numberText(selected.endPage)}`, `읽은 날짜 ${selected.readDate}`, selectedSubmitted && `제출 ${selectedSubmitted}`,
          ].filter(Boolean).join(" · ")}</p>
          {!record && detailError?.id === selected.id && <p className="admin-review-error" role="alert">{detailError.message}</p>}
          {record?.quote?.trim() && <div className="admin-review-section"><h3>마음에 드는 글귀</h3><p>{record.quote}</p></div>}
          <div className="admin-review-section"><div className="admin-review-section-heading"><h3>서평</h3><b>{numberText(selected.reviewLength)}자 · 500자 {selected.reviewLength >= 500 ? "충족" : "미달"}</b></div><p className="admin-review-body">{selected.review}</p></div>
          {selected.status === "REVISION_REQUESTED" && record?.librarianComment && <div className="admin-review-section"><h3>보완요청 사유</h3><p>{record.librarianComment}</p></div>}
          {/* AI 검사 (개발 전): <section className="admin-ai-review"><header><b>서평 AI 검사</b><Chip k="info">AI 작성 가능성 낮음 · {aiScore}% · 예시</Chip></header><div className="admin-ai-track"><i style={{ width: `${aiScore}%` }} /></div><p>AI 판정 API가 없어 화면 예시 점수를 표시합니다. 승인과 보완요청은 사서가 직접 결정해요.</p></section> */}
          {selected.status === "SUBMITTED" && <label className="admin-revision-label">보완요청 사유<textarea value={comment} onChange={(event) => setCommentDraft({ id: selected.id, text: event.target.value })} maxLength={1000} /></label>}
          {selected.status === "SUBMITTED" && <div className="admin-review-actions"><button type="button" className="admin-review-action approve" disabled={busy} onClick={() => void runAction("approve")}>승인</button><button type="button" className="admin-review-action revision" disabled={busy} onClick={() => void runAction("revision")}>보완요청</button></div>}
          {selected.status === "APPROVED" && <div className="admin-review-actions"><button type="button" className="admin-review-action revision" disabled={busy} onClick={() => void runAction("cancel")}>승인 취소</button></div>}
        </>}
      </article>
    </section>
  </div></AdminLayout>;
}

function numberText(value: number) { return new Intl.NumberFormat("ko-KR").format(value); }
