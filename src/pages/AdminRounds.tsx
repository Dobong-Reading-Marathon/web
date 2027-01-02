import { useEffect, useState } from "react";
import { getAdminRound, getAdminRounds, type AdminRoundDetail, type AdminRoundItem } from "../api/admin";
import AdminLayout from "../components/AdminLayout";
import { errorText } from "../utils/roundForm";
import AdminRoundCreate from "./AdminRoundCreate";
import AdminRoundEdit from "./AdminRoundEdit";
import "./AdminRounds.css";

// 우수 서평은 BE 개발 전이라 숨김. 기능이 생기면 "우수작 (개발 전)" 표시가 붙은 주석들을 풀고 예시 대신 API 값을 쓴다.
/* 우수작 (개발 전):
type FeaturedReview = { id: number; month: string; participant: string; book: string };
const initialFeatured: FeaturedReview[] = [
  { id: 1, month: "2026-10", participant: "한유진", book: "소년이 온다" },
  { id: 2, month: "2026-09", participant: "[참가자]", book: "[도서명]" },
];
const demoCandidates = [
  { participant: "한유진", book: "소년이 온다" },
  { participant: "이서윤", book: "모모" },
  { participant: "김도현", book: "데미안" },
];

function monthLabel(value: string) {
  const [year, month] = value.split("-");
  return `${year}년 ${Number(month)}월`;
}
*/

export default function AdminRounds() {
  const [rounds, setRounds] = useState<AdminRoundItem[] | null>(null);
  const [round, setRound] = useState<AdminRoundDetail | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [roundError, setRoundError] = useState("");
  // 우수작 (개발 전):
  // const [targetMonth, setTargetMonth] = useState("2026-10");
  // const [candidate, setCandidate] = useState("");
  // const [featured, setFeatured] = useState(initialFeatured);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getAdminRounds(controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setRounds(items); setRoundError("");
        // 처음에는 참가자 앱의 현재 회차를 고른다
        setSelectedId((current) => current ?? (items.find((item) => item.current) ?? items[0])?.id ?? null);
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setRoundError(errorText(cause, "회차 목록을 불러오지 못했습니다.")); });
    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    if (selectedId === null) return;
    const controller = new AbortController();
    getAdminRound(selectedId, controller.signal)
      .then((data) => { if (!controller.signal.aborted) { setRound(data); setRoundError(""); } })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setRoundError(errorText(cause, "회차 정보를 불러오지 못했습니다.")); });
    return () => controller.abort();
  }, [selectedId, refreshKey]);

  const refresh = () => setRefreshKey((value) => value + 1);
  const shownRound = round && round.id === selectedId ? round : null;
  const nextYear = Math.max(new Date().getFullYear() - 1, ...(rounds ?? []).map((item) => item.year)) + 1;

  /* 우수작 (개발 전):
  function selectFeatured(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!candidate) { setMessage("우수 서평 후보를 선택해 주세요."); return; }
    const selectedCandidate = demoCandidates[Number(candidate)];
    setFeatured((current) => [{ id: Date.now(), month: targetMonth, ...selectedCandidate }, ...current.filter((item) => item.month !== targetMonth)]);
    setMessage("선정 결과는 현재 화면에만 반영된 예시 데이터입니다. 우수 서평 API가 연결되지 않았습니다.");
    setCandidate("");
  }
  */

  return <AdminLayout active="rounds"><div className="admin-rounds-page">
    <section className="admin-rounds-hero"><h1>회차 관리</h1></section>
    {roundError && <p className="admin-rounds-error" role="alert">{roundError}</p>}
    <div className="admin-rounds-content">
      <section className="admin-round-card admin-round-select"><h2>회차 선택</h2><div className="admin-round-chips">
        {rounds?.map((item) => <button type="button" key={item.id} aria-pressed={!creating && selectedId === item.id} className={!creating && selectedId === item.id ? "is-active" : ""} onClick={() => { setSelectedId(item.id); setCreating(false); }}>{item.year} 회차{item.current && " · 진행 중"}</button>)}
        <button type="button" disabled={!rounds || (selectedId !== null && !shownRound)} aria-pressed={creating} className={creating ? "is-active" : ""} onClick={() => setCreating(true)}>+ 새 회차</button>
      </div></section>
      {creating
        ? <AdminRoundCreate base={shownRound} year={nextYear} onCancel={() => setCreating(false)} onCreated={(created) => { setCreating(false); setSelectedId(created.id); setMessage(`${created.year} 회차를 만들었습니다.`); refresh(); }} />
        : shownRound && <AdminRoundEdit key={shownRound.id} round={shownRound} onChanged={refresh} onMessage={setMessage} />}
      {/* 우수작 (개발 전):
      <section className="admin-featured-round admin-round-card"><h2>이달의 우수 서평</h2><form onSubmit={selectFeatured}><label>대상 월<input type="month" value={targetMonth} onChange={(event) => setTargetMonth(event.target.value)} /></label><label>심사평 <small>선택</small><select value={candidate} onChange={(event) => setCandidate(event.target.value)}><option value="">서평 선택</option>{demoCandidates.map((item, index) => <option key={`${item.participant}-${item.book}`} value={index}>{item.participant} · {item.book}</option>)}</select></label><button type="submit" className="admin-round-action dark">이 서평을 우수 서평으로 선정</button></form><h3>선정된 서평</h3><div className="admin-featured-list">{featured.map((item) => <div key={item.id}><span><b>{monthLabel(item.month)}</b> {item.participant} · {item.book}</span><button type="button" onClick={() => { setFeatured((current) => current.filter((featuredItem) => featuredItem.id !== item.id)); setMessage("해제 결과는 현재 화면에서만 반영된 예시입니다."); }}>선정 해제</button></div>)}</div><small className="admin-round-demo-note">선정 내역과 후보 도서는 API 명세가 없어 예시 데이터입니다.</small></section>
      */}
    </div>
    {message && <div className="admin-round-toast" role="status"><span>{message}</span><button type="button" onClick={() => setMessage("")} aria-label="닫기">×</button></div>}
  </div></AdminLayout>;
}
