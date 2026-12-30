import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createQuestion, FAQ_CATEGORIES, type FaqCategory } from "../api/faqQuestions";
import { getCurrentUser } from "../api/users";
import UserLayout from "../components/UserLayout";
import "./Faq.css";

export default function AddFaqQuestion() {
  const navigate = useNavigate();
  const [isMember, setIsMember] = useState(false);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<FaqCategory>(FAQ_CATEGORIES[0].value);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal)
      .then(() => { if (!controller.signal.aborted) setIsMember(true); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "회원 정보를 확인하지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isMember || saving) return;
    if (!content.trim()) {
      setError("문의 내용을 입력해 주세요.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createQuestion(category, content.trim());
      navigate("/my-questions");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "질문을 등록하지 못했어요.");
      setSaving(false);
    }
  }

  return (
    <UserLayout active="faq">
      <main className="faq-page">
        <section className="faq-hero faq-subpage-hero">
          <div className="faq-hero-copy">
            <span className="faq-eyebrow">MY QUESTIONS</span>
            <h1>질문 추가하기</h1>
            <p>질문할 분야를 선택하고 문의 내용을 적어 주세요.</p>
          </div>
          <Link className="faq-secondary-button" to="/my-questions">내 질문 목록</Link>
        </section>

        {loading ? <p className="faq-empty" role="status">회원 정보를 확인하는 중이에요.</p> : (
          <form className="faq-question-form faq-question-page-form" onSubmit={submit}>
            <label>
              <span>질문할 파트</span>
              <select value={category} onChange={(event) => setCategory(event.target.value as FaqCategory)}>
                {FAQ_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label>
              <span>문의 내용</span>
              <textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={3000} rows={8} placeholder="질문 내용을 자세히 적어 주세요." required />
            </label>
            <p>답변이 등록되면 알림으로 알려 드려요.</p>
            {error && <p className="faq-form-error" role="alert">{error}</p>}
            <div className="faq-form-actions">
              <Link className="faq-secondary-button" to="/my-questions">취소</Link>
              <button type="submit" className="faq-primary-button" disabled={saving || !isMember}>{saving ? "저장 중…" : "질문 등록"}</button>
            </div>
          </form>
        )}
      </main>
    </UserLayout>
  );
}
