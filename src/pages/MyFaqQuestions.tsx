import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getMyQuestions, type MyQuestion } from "../api/faqQuestions";
import MyQuestionItem from "../components/MyQuestionItem";
import UserLayout from "../components/UserLayout";
import "./Faq.css";

export default function MyFaqQuestions() {
  // 알림의 "답변 보기"로 들어오면 주소에 질문 id가 있다 (/my-questions?question=3)
  const [searchParams] = useSearchParams();
  const focusedId = Number(searchParams.get("question"));
  const [questions, setQuestions] = useState<MyQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getMyQuestions(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setQuestions(result);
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
            <p>작성한 질문과 답변을 확인할 수 있어요.</p>
          </div>
          <Link className="faq-primary-button faq-add-question-button" to="/my-questions/new">질문 추가하기</Link>
        </section>

        <section className="faq-my-questions-page" aria-label="내 질문 목록">
          <div className="faq-my-questions-title"><h2>질문 목록</h2><span>{questions.length}건</span></div>
          {loading ? <p className="faq-empty" role="status">질문 목록을 불러오는 중이에요.</p>
            : error ? <p className="faq-empty" role="alert">{error}</p>
              : questions.length === 0 ? <p className="faq-empty">아직 작성한 질문이 없어요. 질문 추가하기를 눌러 첫 질문을 남겨 주세요.</p>
                : <div className="faq-my-question-list">{questions.map((question) => (
                  <MyQuestionItem key={question.id} question={question} focused={question.id === focusedId} />
                ))}</div>}
        </section>
      </main>
    </UserLayout>
  );
}
