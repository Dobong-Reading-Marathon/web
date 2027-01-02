import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Chip from "../components/Chip";
import Icon from "../components/Icon";
import Tower from "../components/Tower";
import UserLayout from "../components/UserLayout";
import { formatCourseSelectionCriteria, formatCourseName, useCurrentRound } from "../api/currentRound";
import { changeEnrollmentCourse, getCurrentEnrollment, type CurrentEnrollment } from "../api/enrollments";
import "./CourseChange.css";

export default function CourseChange() {
  const { round, loading: roundLoading, error: roundError } = useCurrentRound();
  const [enrollment, setEnrollment] = useState<CurrentEnrollment | null>(null);
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [familyRole, setFamilyRole] = useState<"LEADER" | "MEMBER">("LEADER");
  const [leaderLoginId, setLeaderLoginId] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const courses = round?.courses ?? [];
  const selectedCourse = courses.find((course) => course.id === selectedCourseId) ?? null;

  useEffect(() => {
    const controller = new AbortController();
    getCurrentEnrollment(controller.signal)
      .then((current) => {
        setEnrollment(current);
        setSelectedCourseId(current?.course.id ?? null);
        setFamilyRole(current?.family?.role ?? "LEADER");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setEnrollmentError(cause instanceof Error ? cause.message : "참가 정보를 불러오지 못했습니다.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setEnrollmentLoading(false);
      });
    return () => controller.abort();
  }, []);


  async function handleChange() {
    if (!enrollment || !selectedCourse || saving) return;
    if (selectedCourse.family && familyRole === "MEMBER" && (!leaderLoginId.trim() || !leaderName.trim())) {
      setSaveError("대표자의 아이디와 이름을 입력해 주세요.");
      return;
    }
    if (!window.confirm(`‘${formatCourseName(selectedCourse)}’ 코스로 변경할까요?\n기존 독서 기록은 유지됩니다.`)) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const updated = await changeEnrollmentCourse(enrollment.id, {
        courseId: selectedCourse.id,
        ...(selectedCourse.family ? {
          familyRole,
          ...(familyRole === "MEMBER" ? {
            familyLeaderLoginId: leaderLoginId.trim(),
            familyLeaderName: leaderName.trim(),
          } : {}),
        } : {}),
      });
      setEnrollment(updated);
      setSelectedCourseId(updated.course.id);
      setFamilyRole(updated.family?.role ?? "LEADER");
      setLeaderLoginId("");
      setLeaderName("");
      setSaveMessage("코스 변경이 완료됐어요.");
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "코스를 변경하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }

  const unchanged = selectedCourseId === enrollment?.course.id &&
    (!selectedCourse?.family || (familyRole === enrollment?.family?.role &&
      (familyRole === "LEADER" || (!leaderLoginId.trim() && !leaderName.trim()))));

  return (
    <UserLayout active="">
      <section className="content-section is-top">
        <div className="page-banner">
          <Tower w={380} />
          <div className="breadcrumb">
            <Link to="/rules">대회 요강</Link>
            <Icon n="chr" s={14} sw={1.8} />
            코스 변경
          </div>
          <div className="page-heading-row">
            <div>
              <h1 className="page-title">코스 변경</h1>
              <p className="page-description">현재 참가 코스와 변경할 코스를 확인해요.</p>
            </div>
          </div>
        </div>

        {(roundLoading || enrollmentLoading) && <p className="text-small text-muted" role="status">회차와 참가 정보를 불러오는 중입니다.</p>}
        {roundError && <p className="text-small" role="alert">{roundError}</p>}
        {enrollmentError && <p className="text-small" role="alert">{enrollmentError}</p>}
        {!enrollmentLoading && !enrollment && <div className="content-card" role="status">
          <p className="text-small">현재 참가 신청 정보가 없습니다.</p>
          <Link to="/join" className="button button--primary">코스 선택 · 참가 신청</Link>
        </div>}
        {enrollment && <>
          <div className="content-card content-card--mint">
            <div className="content-card-header">
              <h2 className="card-title">현재 신청 코스</h2>
              <Chip k="ok">{formatCourseName(enrollment.course)}</Chip>
            </div>
            <p className="text-small text-muted">{formatCourseSelectionCriteria(enrollment.course)}</p>
          </div>
          <div className="grid--three-columns">
            {courses.map((course) => (
              <label key={course.id} className={`content-card content-card--compact course-option${selectedCourseId === course.id ? " is-selected" : ""}`}>
                <span className="space-between-row">
                  <b className="card-title">{formatCourseName(course)}</b>
                  <input
                    type="radio"
                    name="course-change"
                    value={course.id}
                    checked={selectedCourseId === course.id}
                    onChange={() => setSelectedCourseId(course.id)}
                    style={{ width: "20px", height: "20px", accentColor: "#2F7D5F" }}
                    aria-label={course.name}
                  />
                </span>
                <span className="text-small text-muted">{formatCourseSelectionCriteria(course)}{course.family ? " · 가족 신청" : ""}</span>
                {course.id === enrollment.course.id && <Chip k="ok">현재 신청 코스</Chip>}
                {selectedCourseId === course.id && course.id !== enrollment.course.id && <Chip k="line">변경 선택</Chip>}
              </label>
            ))}
          </div>
          {round?.courses.length === 0 && !roundLoading && <p className="text-small text-muted">현재 회차에 등록된 코스가 없습니다.</p>}
          <div className="content-card">
            <div className="content-card-header"><h2 className="card-title">변경할 코스</h2></div>
            <div className="data-row" style={{ justifyContent: "space-between" }}><span className="text-muted">선택한 코스</span><b>{selectedCourse ? formatCourseName(selectedCourse) : "-"}</b></div>
            <div className="data-row" style={{ justifyContent: "space-between" }}><span className="text-muted">완주 기준</span><b>{selectedCourse ? formatCourseSelectionCriteria(selectedCourse) : "-"}</b></div>
            {selectedCourse?.family && <div className="course-change-family">
              <h3 className="card-title">가족 신청 정보</h3>
              <label className="form-field"><span>가족 역할</span>
                <select className="text-input" value={familyRole} onChange={(event) => setFamilyRole(event.target.value as "LEADER" | "MEMBER")}>
                  <option value="LEADER">대표</option>
                  <option value="MEMBER">구성원</option>
                </select>
              </label>
              {familyRole === "MEMBER" && <>
                <label className="form-field"><span>대표자 앱 아이디</span>
                  <input className="text-input" placeholder="대표자 앱 아이디 입력" value={leaderLoginId} maxLength={50} onChange={(event) => setLeaderLoginId(event.target.value)} />
                </label>
                <label className="form-field"><span>대표자 이름</span>
                  <input className="text-input" placeholder="대표자 이름 입력" value={leaderName} maxLength={50} onChange={(event) => setLeaderName(event.target.value)} />
                </label>
              </>}
              <p className="text-small text-muted">가족 대표에게 30권 대출 혜택이 있으며 완주는 각자 판정합니다.</p>
            </div>}
            <p className="text-small text-muted">신청 기간에만 변경할 수 있으며 기존 독서 기록은 유지됩니다.</p>
            {!round?.applyOpen && <p role="status">현재 코스 변경 기간이 아닙니다.</p>}
            {enrollment.status === "COMPLETED" && <p role="status">완주가 확정되어 변경할 수 없습니다.</p>}
            {saveError && <p role="alert">{saveError}</p>}
            {saveMessage && <p role="status">{saveMessage}</p>}
            <div className="action-group">
              <button type="button" className="button button--primary" disabled={saving || !round?.applyOpen || enrollment.status === "COMPLETED" || !selectedCourse || unchanged} onClick={() => void handleChange()}>{saving ? "변경 중…" : "코스 변경하기"}</button>
              <Link to="/rules" className="button">대회 요강으로</Link>
            </div>
          </div>
        </>}
      </section>
    </UserLayout>
  );
}
