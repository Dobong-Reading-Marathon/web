import { useState, type FormEvent } from "react";
import { addAdminCourse, deleteAdminCourse, updateAdminCourse, updateAdminRound, type AdminCourseItem, type AdminRoundDetail } from "../api/admin";
import { emptyCourse, errorText, toCourseDraft, toCourseRequest, toPeriodRequest, type CourseDraft } from "../utils/roundForm";
import { CourseFields, PeriodFields } from "./AdminRoundFields";

const number = (value: number) => new Intl.NumberFormat("ko-KR").format(value);

/** 코스 추가와 수정. course가 없으면 추가 */
function CourseForm({ course, onSave, onCancel }: { course?: AdminCourseItem; onSave: (draft: CourseDraft, sortOrder: number) => Promise<void>; onCancel: () => void }) {
  const [draft, setDraft] = useState<CourseDraft>(course ? toCourseDraft(course) : emptyCourse);
  const [sortOrder, setSortOrder] = useState(String(course?.sortOrder ?? 0));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (course && course.enrollmentCount > 0) {
      const next = toCourseRequest(draft);
      const changed = next.targetBooks !== course.targetBooks || next.targetReviews !== course.targetReviews || next.targetPages !== course.targetPages;
      if (changed && !window.confirm(`참가자 ${number(course.enrollmentCount)}명의 완주 기준이 바뀝니다. 저장할까요?`)) return;
    }
    setSaving(true); setError("");
    try { await onSave(draft, Number(sortOrder)); }
    catch (cause) { setError(errorText(cause, "코스를 저장하지 못했습니다.")); setSaving(false); }
  }

  return <form className="admin-course-form" onSubmit={(event) => void handleSubmit(event)}>
    <CourseFields value={draft} familyLocked={Boolean(course?.enrollmentCount)} onChange={setDraft} />
    {course && <label>순서<input required type="number" inputMode="numeric" min={0} max={999} step={1} value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} /></label>}
    <div className="admin-course-buttons"><button type="submit" className="admin-round-action dark" disabled={saving}>저장</button><button type="button" className="admin-round-action outline" disabled={saving} onClick={onCancel}>취소</button></div>
    {error && <p className="admin-rounds-error" role="alert">{error}</p>}
  </form>;
}

/** 회차 한 개의 기간·시상 안내와 코스 (F-0806, F-0204). 운영이 끝난 회차는 보기만 한다 */
export default function AdminRoundEdit({ round, onChanged, onMessage }: { round: AdminRoundDetail; onChanged: () => void; onMessage: (message: string) => void }) {
  const [period, setPeriod] = useState({ startDate: round.startDate, endDate: round.endDate, applyStart: round.applyStart, applyEnd: round.applyEnd, awardText: round.awardText ?? "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [courseError, setCourseError] = useState("");
  const [editing, setEditing] = useState<number | "NEW" | null>(null);

  async function savePeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setError("");
    try { await updateAdminRound(round.id, toPeriodRequest(period)); onMessage("회차 정보를 저장했습니다."); onChanged(); }
    catch (cause) { setError(errorText(cause, "회차 정보를 저장하지 못했습니다.")); }
    finally { setSaving(false); }
  }

  async function removeCourse(course: AdminCourseItem) {
    if (!window.confirm(`${course.name} 코스를 삭제할까요?`)) return;
    setCourseError("");
    try { await deleteAdminCourse(course.id); onMessage("코스를 삭제했습니다."); onChanged(); }
    catch (cause) { setCourseError(errorText(cause, "코스를 삭제하지 못했습니다.")); }
  }

  const finish = (message: string) => { setEditing(null); setCourseError(""); onMessage(message); onChanged(); };

  return <>
    <section className="admin-round-card"><h2>{round.year} 회차 정보{round.ended && " · 종료"}</h2>
      <form onSubmit={(event) => void savePeriod(event)}>
        <PeriodFields value={period} disabled={round.ended} onChange={setPeriod} />
        {error && <p className="admin-rounds-error" role="alert">{error}</p>}
        {!round.ended && <div className="admin-round-buttons"><button type="submit" className="admin-round-action dark" disabled={saving}>{saving ? "저장 중" : "저장"}</button></div>}
      </form>
    </section>
    <section className="admin-round-card"><header className="admin-round-card-head"><h2>코스</h2>{!round.ended && <button type="button" className="admin-round-action outline" disabled={editing !== null} onClick={() => setEditing("NEW")}>코스 추가</button>}</header>
      {courseError && <p className="admin-rounds-error" role="alert">{courseError}</p>}
      <ul className="admin-course-list">
        {round.courses.map((course) => <li key={course.id}>{editing === course.id
          ? <CourseForm course={course} onCancel={() => setEditing(null)} onSave={async (draft, sortOrder) => { await updateAdminCourse(course.id, { ...toCourseRequest(draft), sortOrder }); finish("코스를 저장했습니다."); }} />
          : <div className="admin-course-row">
            <div><b>{course.name}</b><span>대출 {number(course.targetBooks)}권 · 서평 {number(course.targetReviews)}편{course.targetPages > 0 && ` · ${number(course.targetPages)}쪽`}{course.family && " · 가족"} · 참가자 {number(course.enrollmentCount)}명</span></div>
            {!round.ended && <div className="admin-course-buttons"><button type="button" className="admin-round-action outline" disabled={editing !== null} onClick={() => setEditing(course.id)}>수정</button><button type="button" className="admin-round-action danger" disabled={editing !== null || course.enrollmentCount > 0 || round.courses.length === 1} onClick={() => void removeCourse(course)}>삭제</button></div>}
          </div>}</li>)}
        {editing === "NEW" && <li><CourseForm onCancel={() => setEditing(null)} onSave={async (draft) => { await addAdminCourse(round.id, toCourseRequest(draft)); finish("코스를 추가했습니다."); }} /></li>}
      </ul>
    </section>
  </>;
}
