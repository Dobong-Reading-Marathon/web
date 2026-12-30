import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Chip from "../components/Chip";
import Icon from "../components/Icon";
import Tower from "../components/Tower";
import UserLayout from "../components/UserLayout";
import { formatCourseSelectionCriteria, formatCourseName, formatDate, useCurrentRound } from "../api/currentRound.ts";
import { applyForEnrollment, EnrollmentApiError, getCurrentEnrollment, type CurrentEnrollment } from "../api/enrollments";
import "./CourseChange.css";
//피그마12_참가신청

export default function Join() {
  const navigate = useNavigate();
  const { round, loading, error } = useCurrentRound();
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [currentEnrollment, setCurrentEnrollment] = useState<CurrentEnrollment | null>(null);
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applicationError, setApplicationError] = useState<string | null>(null);
  const [applicationMessage, setApplicationMessage] = useState<string | null>(null);
  const [familyRole, setFamilyRole] = useState<"LEADER" | "MEMBER">("LEADER");
  const [leaderLoginId, setLeaderLoginId] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const courses = round?.courses ?? [];
  const selectedCourse = courses.find((course) => course.id === selectedCourseId) ?? null;

  useEffect(() => {
    const controller = new AbortController();
    getCurrentEnrollment(controller.signal)
      .then((enrollment) => setCurrentEnrollment(enrollment))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setApplicationError(cause instanceof Error ? cause.message : "참가 정보를 불러오지 못했습니다.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setEnrollmentLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (currentEnrollment) {
      setSelectedCourseId(currentEnrollment.course.id);
    } else if (selectedCourseId === null && courses.length > 0) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, currentEnrollment, selectedCourseId]);

  useEffect(() => {
    if (!currentEnrollment || enrollmentLoading) return;
    const timeoutId = window.setTimeout(() => navigate("/", { replace: true }), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [currentEnrollment, enrollmentLoading, navigate]);

  async function handleApply() {
    if (selectedCourseId === null) return;
    if (selectedCourse?.family && familyRole === "MEMBER" && (!leaderLoginId.trim() || !leaderName.trim())) {
      setApplicationError("대표자의 앱 아이디와 이름을 입력해 주세요.");
      return;
    }
    setApplicationLoading(true);
    setApplicationError(null);
    setApplicationMessage(null);
    try {
      const enrollment = await applyForEnrollment(selectedCourseId, selectedCourse?.family ? {
        familyRole,
        ...(familyRole === "MEMBER" ? {
          familyLeaderLoginId: leaderLoginId.trim(),
          familyLeaderName: leaderName.trim(),
        } : {}),
      } : undefined);
      setCurrentEnrollment(enrollment);
      setApplicationMessage(`${formatCourseName(enrollment.course)} 신청이 완료됐어요.`);
    } catch (cause) {
      if (cause instanceof EnrollmentApiError && cause.code === "ALREADY_ENROLLED") {
        setApplicationError("이미 이번 회차에 참가 신청했어요. 코스 변경은 별도 변경 기능이 필요합니다.");
        const enrollment = await getCurrentEnrollment().catch(() => null);
        setCurrentEnrollment(enrollment);
      } else {
        setApplicationError(cause instanceof Error ? cause.message : "참가 신청을 완료하지 못했습니다.");
      }
    } finally {
      setApplicationLoading(false);
    }
  }

  return (
    <UserLayout active="">
      <section className="content-section is-top">
        <div className="page-banner">
          <Tower w={380} />
          <div className="breadcrumb">
            <Link to="/rules">대회 요강</Link>
            <Icon n="chr" s={14} sw={1.8} />
            코스 선택 · 참가 신청
          </div>
          <div className="page-heading-row">
            <div>
              <h1 className="page-title">코스 선택 · 참가 신청</h1>
              <p className="page-description">코스를 고르고 이번 회차에 참가 신청해요.</p>
            </div>
            <div className="action-group"></div>
          </div>
        </div>
        {(loading || enrollmentLoading) && <p className="text-small text-muted" role="status">회차와 참가 정보를 불러오는 중입니다.</p>}
        {error && <p className="text-small" role="alert">{error}</p>}
        {applicationError && <p className="text-small" role="alert">{applicationError}</p>}
        {applicationMessage && <p className="text-small" role="status">{applicationMessage}</p>}
        {!loading && !error && courses.length === 0 && <p className="text-small" role="status">현재 회차에 등록된 코스가 없습니다.</p>}
        <div className="grid--three-columns">
          {courses.map((course) => (
            <label
              key={course.id}
              className={`content-card content-card--compact course-option${selectedCourseId === course.id ? " is-selected" : ""}`}
            >
              <span className="space-between-row">
                <b className="card-title">{formatCourseName(course)}</b>
                <input
                  type="radio"
                  name="course"
                  value={course.id}
                  checked={selectedCourseId === course.id}
                  onChange={() => setSelectedCourseId(course.id)}
                  style={{ width: "20px", height: "20px", accentColor: "#2F7D5F" }}
                  aria-label={course.name}
                />
              </span>
              <span className="text-small text-muted">{formatCourseSelectionCriteria(course)}{course.family ? " · 가족 신청" : ""}</span>
              {currentEnrollment?.course.id === course.id && <Chip k="ok">현재 신청 코스</Chip>}
              {!currentEnrollment && selectedCourseId === course.id && <Chip k="line">선택한 코스</Chip>}
            </label>
          ))}
        </div>
        <div className="grid--two-columns" style={{ alignItems: "start" }}>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "24px" }}
          >
            <div className="content-card ">
              <div className="content-card-header">
                <h2 className="card-title">회차 참가 신청</h2>
              </div>
              <div
                className="step-list"
                style={{ gridTemplateColumns: "repeat(3,1fr)" }}
              >
                <div>
                  <span className="step-number">1</span>
                  <b>회원가입</b>
                  <span>완료</span>
                </div>
                <div>
                  <span className="step-number">2</span>
                  <b>코스 선택</b>
                  <span>{selectedCourse ? formatCourseName(selectedCourse) : loading ? "불러오는 중…" : "선택된 코스 없음"}</span>
                </div>
                <div className="is-active">
                  <span className="step-number">3</span>
                  <b>참가 신청</b>
                  <span>지금 단계</span>
                </div>
              </div>
              <div className="data-row" style={{ justifyContent: "space-between" }}>
                <span className="text-muted">회차</span>
                <b>{round ? `${round.year}년 ${round.roundNo}회차` : loading ? "불러오는 중…" : "-"}</b>
              </div>
              <div className="data-row" style={{ justifyContent: "space-between" }}>
                <span className="text-muted">코스</span>
                <b>{selectedCourse ? formatCourseName(selectedCourse) : "-"}</b>
              </div>
              <div className="data-row" style={{ justifyContent: "space-between" }}>
                <span className="text-muted">완주 기준</span>
                <b>{selectedCourse ? formatCourseSelectionCriteria(selectedCourse) : "-"}</b>
              </div>
              {selectedCourse?.family && !currentEnrollment && <div className="course-change-family join-family-fields">
                <h3 className="card-title">가족 신청 정보</h3>
                <label className="form-field"><span>가족 역할</span>
                  <select className="text-input" value={familyRole} onChange={(event) => setFamilyRole(event.target.value as "LEADER" | "MEMBER")}>
                    <option value="LEADER">대표</option>
                    <option value="MEMBER">구성원</option>
                  </select>
                </label>
                {familyRole === "MEMBER" && <>
                  <label className="form-field"><span>대표자 앱 아이디</span>
                    <input className="text-input" placeholder="대표자 앱 아이디 입력" maxLength={50} value={leaderLoginId} onChange={(event) => setLeaderLoginId(event.target.value)} />
                  </label>
                  <label className="form-field"><span>대표자 이름</span>
                    <input className="text-input" placeholder="대표자 이름 입력" maxLength={50} value={leaderName} onChange={(event) => setLeaderName(event.target.value)} />
                  </label>
                </>}
                <p className="text-small text-muted">가족 대표에게 30권 대출 혜택이 있으며 완주는 각자 판정합니다.</p>
              </div>}
              {currentEnrollment ? (
                <div className="notice notice--success">
                  <Icon n="lock" s={18} sw={1.8} />
                  <div><b>{formatCourseName(currentEnrollment.course)} 코스가 확정됐어요.</b><br />3초 후 홈 화면으로 이동합니다.</div>
                </div>
              ) : round?.applyOpen ? (
                <button type="button" className="button button--primary button--extra-large is-large" onClick={() => void handleApply()} disabled={loading || enrollmentLoading || applicationLoading || selectedCourseId === null}>
                  {applicationLoading ? "신청 중…" : "참가 신청하기"}
                </button>
              ) : (
                <button type="button" className="button button--primary button--extra-large is-large" disabled>참가 신청 기간이 아닙니다</button>
              )}
              {round && <p className="text-extra-small text-muted">신청 기간: {formatDate(round.applyStart ?? round.startDate)} ~ {formatDate(round.applyEnd ?? round.endDate)}</p>}
              <p className="text-extra-small text-muted">
                첫 가입이라면 가입 직후 이어서 신청해요. 2년 차부터 기존 회원은
                가입 없이 로그인 후 바로 신청해요.
              </p>
            </div>
            {currentEnrollment && <div className="content-card content-card--mint">
              <div className="content-card-header">
                <h2 className="card-title">현재 참가 신청</h2>
              </div>
              <p className="text-small text-muted">{formatCourseName(currentEnrollment.course)} · {formatCourseSelectionCriteria(currentEnrollment.course)}</p>
              <Link to="/course-change" className="button">코스 변경 화면 보기</Link>
              <p className="text-extra-small text-muted">신청 기간에는 코스 변경 화면에서 신청 내용을 바꿀 수 있어요.</p>
            </div>}
          </div>
        </div>
      </section>
    </UserLayout>
  );
}
