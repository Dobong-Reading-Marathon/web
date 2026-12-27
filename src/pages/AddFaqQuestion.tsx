import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { saveFaqQuestion } from "../api/faqQuestions";
import { getCurrentUser } from "../api/users";
import UserLayout from "../components/UserLayout";
import "./Faq.css";

const QUESTION_CATEGORIES = ["참가", "코스", "기록", "완주", "계정", "기타"];

export default function AddFaqQuestion() {
  const navigate = useNavigate();
  const [ownerId, setOwnerId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(QUESTION_CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal)
      .then((user) => { if (!controller.signal.aborted) setOwnerId(user.id); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "회원 정보를 확인하지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ownerId === null) return;
    setSaving(true);
    setError("");
    try {
      saveFaqQuestion({ ownerId, category, title: title.trim(), content: content.trim() });
      navigate("/my-questions");
    } catch {
      setError("질문을 이 브라우저에 저장하지 못했어요. 저장 공간을 확인해 주세요.");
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
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {QUESTION_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              <span>질문</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="궁금한 내용을 한 문장으로 적어 주세요." required />
            </label>
            <label>
              <span>문의 내용</span>
              <textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={3000} rows={8} placeholder="질문 내용을 자세히 적어 주세요." required />
            </label>
            <p>현재 질문은 이 브라우저에 임시 저장되며, DB 연결 후 서버 저장으로 전환할 예정이에요.</p>
            {error && <p className="faq-form-error" role="alert">{error}</p>}
            <div className="faq-form-actions">
              <Link className="faq-secondary-button" to="/my-questions">취소</Link>
              <button type="submit" className="faq-primary-button" disabled={saving || ownerId === null}>{saving ? "저장 중…" : "질문 등록"}</button>
            </div>
          </form>
        )}
      </main>
    </UserLayout>
  );
}
