import { useState, type FormEvent } from "react";
import { createAdminRound, type AdminRoundDetail } from "../api/admin";
import { emptyCourse, emptyPeriod, errorText, toCourseDraft, toCourseRequest, toPeriodRequest } from "../utils/roundForm";
import { CourseFields, PeriodFields } from "./AdminRoundFields";

const MAX_COURSES = 20;

/** 새 회차 만들기 (F-0806). 코스와 시상 안내는 직전 회차(base)의 값으로 채워 둔다 */
export default function AdminRoundCreate({ base, year: initialYear, onCancel, onCreated }: { base: AdminRoundDetail | null; year: number; onCancel: () => void; onCreated: (round: AdminRoundDetail) => void }) {
  const [year, setYear] = useState(String(initialYear));
  const [period, setPeriod] = useState({ ...emptyPeriod, awardText: base?.awardText ?? "" });
  const [courses, setCourses] = useState(() => (base?.courses.length ? base.courses.map(toCourseDraft) : [emptyCourse]).map((draft, key) => ({ key, draft })));
  const [nextKey, setNextKey] = useState(courses.length);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setError("");
    try { onCreated(await createAdminRound({ year: Number(year), ...toPeriodRequest(period), courses: courses.map(({ draft }) => toCourseRequest(draft)) })); }
    catch (cause) { setError(errorText(cause, "회차를 저장하지 못했습니다.")); setSaving(false); }
  }

  return <section className="admin-round-card admin-new-round"><h2>새 회차</h2>
    <form onSubmit={(event) => void handleSubmit(event)}>
      <label className="admin-round-year">연도<input required type="number" min={2000} max={2100} value={year} onChange={(event) => setYear(event.target.value)} /></label>
      <PeriodFields value={period} onChange={setPeriod} />
      <h3>코스</h3>
      {courses.map(({ key, draft }) => <div className="admin-course-form" key={key}>
        <CourseFields value={draft} onChange={(next) => setCourses((list) => list.map((item) => item.key === key ? { key, draft: next } : item))} />
        <div className="admin-course-buttons"><button type="button" className="admin-round-action outline" disabled={courses.length === 1} onClick={() => setCourses((list) => list.filter((item) => item.key !== key))}>빼기</button></div>
      </div>)}
      {courses.length < MAX_COURSES && <button type="button" className="admin-round-action outline" onClick={() => { setCourses((list) => [...list, { key: nextKey, draft: emptyCourse }]); setNextKey((value) => value + 1); }}>코스 추가</button>}
      {error && <p className="admin-rounds-error" role="alert">{error}</p>}
      <div className="admin-round-buttons"><button type="submit" className="admin-round-action dark" disabled={saving}>{saving ? "저장 중" : "새 회차 저장"}</button><button type="button" className="admin-round-action outline" disabled={saving} onClick={onCancel}>취소</button></div>
    </form>
  </section>;
}
