import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyFaqQuestions, type SubmittedQuestion } from "../api/faqQuestions";
import { getCurrentUser } from "../api/users";
import UserLayout from "../components/UserLayout";
import "./Faq.css";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "날짜 정보 없음";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

export default function MyFaqQuestions() {
  const [questions, setQuestions] = useState<SubmittedQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) setQuestions(getMyFaqQuestions(user.id));
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "질문 목록을 불러오지 못했어요.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <UserLayout active="faq">
      <main className="faq-page">
        <section className="faq-hero faq-subpage-hero">
          <div className="faq-hero-copy">
            <span className="faq-eyebrow">MY QUESTIONS</span>
            <h1>내가 질문한 내용</h1>
            <p>작성한 질문과 접수 날짜를 확인할 수 있어요.</p>
          </div>
          <Link className="faq-primary-button faq-add-question-button" to="/my-questions/new">질문 추가하기</Link>
        </section>

        <section className="faq-my-questions-page" aria-label="내 질문 목록">
          <div className="faq-my-questions-title"><h2>질문 목록</h2><span>{questions.length}건</span></div>
          <p className="faq-storage-note">현재 질문은 이 브라우저에 임시 저장됩니다.</p>
          {loading ? <p className="faq-empty" role="status">질문 목록을 불러오는 중이에요.</p>
            : error ? <p className="faq-empty" role="alert">{error}</p>
              : questions.length === 0 ? <p className="faq-empty">아직 작성한 질문이 없어요. 질문 추가하기를 눌러 첫 질문을 남겨 주세요.</p>
                : <div className="faq-my-question-list">{questions.map((question) => (
                  <article className="faq-my-question" key={question.id}>
                    <div className="faq-my-question-meta">
                      <span className="faq-category-label">{question.category}</span>
                      <time dateTime={question.createdAt}>{formatDate(question.createdAt)}</time>
                      <b>{question.id}</b>
                    </div>
                    <h3>{question.title}</h3>
                    <p>{question.content}</p>
                  </article>
                ))}</div>}
        </section>
      </main>
    </UserLayout>
  );
}
