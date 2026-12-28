import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentEnrollment } from "../api/enrollments";
import { formatCourseName } from "../api/currentRound";
import { getCurrentUser, type CurrentUser, withdrawCurrentUser } from "../api/users";
import { clearAuthToken } from "../api/client";
import UserLayout from "../components/UserLayout";
import "./MyPage.css";

export default function MyPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentCourse, setCurrentCourse] = useState<string | null>(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState(false);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [withdrawalConfirmed, setWithdrawalConfirmed] = useState(false);
  const [withdrawalPassword, setWithdrawalPassword] = useState("");
  const [withdrawalLoading, setWithdrawalLoading] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState("");

  async function handleWithdrawal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWithdrawalLoading(true);
    setWithdrawalError("");
    try {
      await withdrawCurrentUser(withdrawalPassword);
      window.alert("회원 탈퇴가 완료되었어요. 계정과 독서 기록은 삭제되어 복구할 수 없습니다.");
      clearAuthToken();
      navigate("/", { replace: true });
    } catch (cause) {
      setWithdrawalError(cause instanceof Error ? cause.message : "회원 탈퇴를 처리하지 못했어요.");
    } finally {
      setWithdrawalLoading(false);
    }
  }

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
              </div>
              <dl className="my-info-list">
                <div><dt>이름</dt><dd>{user.name}</dd></div>
                <div><dt>로그인 아이디</dt><dd>{user.loginId}</dd></div>
                <div>
                  <dt>현재 코스</dt>
                  <dd className="my-course-value">
                    <span>{courseLoading ? "불러오는 중…" : courseError ? "코스 정보를 불러오지 못했어요." : currentCourse || "참가 신청 정보 없음"}</span>
                  </dd>
                </div>
                <div>
                  <dt>독서 독려 알림</dt>
                  <dd><span className={`my-status${user.reminderAgreed ? "" : " is-muted"}`}>{user.reminderAgreed ? "수신 동의" : "수신 미동의"}</span></dd>
                </div>
              </dl>
            </section>

            <section className="my-account-management" aria-labelledby="my-account-management-title">
              <div className="my-account-management-heading">
                <div>
                  <h2 id="my-account-management-title">계정 관리</h2>
                  <p>탈퇴하면 회원 정보, 참가 신청, 등록 도서와 독서 기록이 삭제되고 복구할 수 없어요.</p>
                </div>
                {!withdrawalOpen && <button className="my-withdrawal-trigger" type="button" onClick={() => setWithdrawalOpen(true)}>회원 탈퇴</button>}
              </div>
              {withdrawalOpen && !withdrawalConfirmed && <div className="my-withdrawal-form">
                <h3>정말 탈퇴하시겠어요?</h3>
                <p>회원 정보와 참가 신청, 등록 도서, 독서 기록이 모두 삭제되며 다시 복구할 수 없어요.</p>
                <div className="my-withdrawal-actions">
                  <button className="my-withdrawal-cancel" type="button" onClick={() => setWithdrawalOpen(false)}>취소</button>
                  <button className="my-withdrawal-confirm" type="button" onClick={() => setWithdrawalConfirmed(true)}>탈퇴 계속하기</button>
                </div>
              </div>}
              {withdrawalOpen && withdrawalConfirmed && <form className="my-withdrawal-form" onSubmit={(event) => void handleWithdrawal(event)}>
                <h3>비밀번호 확인</h3>
                <label htmlFor="withdrawal-password">현재 비밀번호를 입력해 본인 확인을 해주세요.</label>
                <input
                  id="withdrawal-password"
                  type="password"
                  autoComplete="current-password"
                  value={withdrawalPassword}
                  onChange={(event) => setWithdrawalPassword(event.target.value)}
                  required
                  disabled={withdrawalLoading}
                />
                {withdrawalError && <p className="my-withdrawal-error" role="alert">{withdrawalError}</p>}
                <div className="my-withdrawal-actions">
                  <button className="my-withdrawal-cancel" type="button" disabled={withdrawalLoading} onClick={() => { setWithdrawalOpen(false); setWithdrawalConfirmed(false); setWithdrawalPassword(""); setWithdrawalError(""); }}>취소</button>
                  <button className="my-withdrawal-confirm" type="submit" disabled={withdrawalLoading || !withdrawalPassword.trim()}>{withdrawalLoading ? "탈퇴 처리 중…" : "탈퇴하기"}</button>
                </div>
              </form>}
            </section>
          </>
        ) : null}
      </main>
    </UserLayout>
  );
}
