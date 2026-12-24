import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentEnrollment } from "../api/enrollments";
import { formatCourseName } from "../api/currentRound";
import { getCurrentUser, type CurrentUser } from "../api/users";
import Icon from "../components/Icon";
import UserLayout from "../components/UserLayout";
import "./MyPage.css";

export default function MyPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentCourse, setCurrentCourse] = useState<string | null>(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal)
      .then((currentUser) => setUser(currentUser))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "회원 정보를 불러오지 못했어요.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentEnrollment(controller.signal)
      .then((enrollment) => setCurrentCourse(enrollment ? formatCourseName(enrollment.course) : null))
      .catch(() => {
        if (!controller.signal.aborted) setCourseError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCourseLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <UserLayout active="my">
      <main className="my-page">
        <section className="my-hero">
          <div>
            <span className="my-eyebrow">MY PAGE</span>
            <h1>{user ? `${user.name}님, 반가워요` : "마이페이지"}</h1>
            <p>회원 정보와 독서마라톤 설정을 확인할 수 있어요.</p>
          </div>
          <span className="my-avatar" aria-hidden="true">{user?.name?.slice(0, 1) || "나"}</span>
        </section>

        {loading ? (
          <p className="my-state" role="status">회원 정보를 불러오는 중이에요.</p>
        ) : error ? (
          <p className="my-state my-state-error" role="alert">{error}</p>
        ) : user ? (
          <>
            <section className="my-info-card">
              <div className="my-card-heading">
                <div><span>ACCOUNT</span><h2>내 회원 정보</h2></div>
                <span className="my-member-badge">회원 #{user.id}</span>
              </div>
              <dl className="my-info-list">
                <div><dt>이름</dt><dd>{user.name}</dd></div>
                <div><dt>로그인 아이디</dt><dd>{user.loginId}</dd></div>
                <div><dt>휴대전화</dt><dd>{user.phone || "서버에서 정보를 제공하지 않아요."}</dd></div>
                <div>
                  <dt>현재 코스</dt>
                  <dd className="my-course-value">
                    <span>{courseLoading ? "불러오는 중…" : courseError ? "코스 정보를 불러오지 못했어요." : currentCourse || "참가 신청 정보 없음"}</span>
                    <Link className="my-course-button" to="/course-change">코스 변경하기</Link>
                  </dd>
                </div>
                <div>
                  <dt>독서 독려 알림</dt>
                  <dd><span className={`my-status${user.reminderAgreed ? "" : " is-muted"}`}>{user.reminderAgreed ? "수신 동의" : "수신 미동의"}</span></dd>
                </div>
              </dl>
            </section>

            <section className="my-shortcuts" aria-label="바로가기">
              <Link to="/library"><span><Icon n="book" s={20} /></span><div><strong>내 서재</strong><small>등록한 책과 독서기록</small></div><b aria-hidden="true">→</b></Link>
              <Link to="/calendar"><span><Icon n="cal" s={20} /></span><div><strong>독서달력</strong><small>읽은 날과 기록 확인</small></div><b aria-hidden="true">→</b></Link>
              <Link to="/course-change"><span><Icon n="flag" s={20} /></span><div><strong>코스 변경하기</strong><small>참가 코스 확인 및 변경</small></div><b aria-hidden="true">→</b></Link>
              <Link to="/notifications"><span><Icon n="bell" s={20} /></span><div><strong>알림</strong><small>심사 결과 확인</small></div><b aria-hidden="true">→</b></Link>
            </section>
          </>
        ) : null}
      </main>
    </UserLayout>
  );
}
