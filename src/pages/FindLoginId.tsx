import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthApiError, findLoginId } from "../api/auth";
import { PlainLayout } from "../components/UserLayout";
import "./Login.css";

function normalizePhone(value: string) {
  return value.replace(/[\s.-]/g, "");
}

export default function FindLoginId() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [maskedLoginId, setMaskedLoginId] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!name.trim() || !normalizePhone(phone)) {
      setMessage("이름과 전화번호를 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await findLoginId(name.trim(), normalizePhone(phone));
      setMaskedLoginId(result.maskedLoginId);
    } catch (error) {
      setMaskedLoginId("");
      setMessage(error instanceof AuthApiError && error.status === 429
        ? "요청이 많아요. 잠시 후 다시 시도해 주세요."
        : error instanceof Error ? error.message : "아이디를 찾지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PlainLayout>
      <main className="auth-page login-page">
        <section className="login-welcome">
          <div className="login-welcome-content">
            <span className="login-season-badge">도봉도서관 독서마라톤</span>
            <h1>아이디 찾기</h1>
            <p>회원가입 때 등록한 이름과 전화번호로 아이디를 확인해요.</p>
          </div>
        </section>
        <div className="login-right-column">
          <section className="auth-panel login-panel">
            {maskedLoginId ? (
              <div className="login-id-result" role="status">
                <h2>아이디를 찾았어요</h2>
                <p className="login-id-masked">{maskedLoginId}</p>
                <p>그래도 기억나지 않으면 도서관에 문의해 주세요.</p>
                <Link className="login-submit-button login-id-back" to="/login">로그인하러 가기</Link>
              </div>
            ) : (
              <>
                <div className="auth-panel-heading"><h2>아이디 찾기</h2></div>
                <form className="login-form" onSubmit={handleSubmit}>
                  <label className="auth-field">
                    <span>이름</span>
                    <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
                  </label>
                  <label className="auth-field">
                    <span>전화번호</span>
                    <input type="tel" autoComplete="tel" placeholder="010-0000-0000" value={phone} onChange={(event) => setPhone(event.target.value)} />
                  </label>
                  {message && <p className="auth-message" role="alert">{message}</p>}
                  <button className="login-submit-button" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "확인 중…" : "아이디 확인"}
                  </button>
                </form>
                <div className="login-links"><Link to="/login">로그인으로 돌아가기</Link></div>
              </>
            )}
          </section>
        </div>
      </main>
    </PlainLayout>
  );
}
