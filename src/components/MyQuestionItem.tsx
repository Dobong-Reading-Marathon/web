import { useEffect, useId, useRef, useState } from "react";
import { faqCategoryLabel, type MyQuestion } from "../api/faqQuestions";
import { formatDateTime } from "../utils/formatDateTime";

// 내 질문 한 건. 답변이 있거나 질문이 2줄을 넘으면 눌러서 펼친다
export default function MyQuestionItem({ question, focused }: { question: MyQuestion; focused: boolean }) {
  const [open, setOpen] = useState(focused);
  const [clipped, setClipped] = useState(false);
  const itemRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const answerId = useId();
  const expandable = question.answered || clipped;

  // 알림에서 온 질문이면 그 위치로 이동
  useEffect(() => {
    if (focused) itemRef.current?.scrollIntoView({ block: "center" });
  }, [focused]);

  // 접힌 상태에서 질문이 2줄을 넘어 잘렸는지 확인 (화면 크기가 바뀌면 다시 확인)
  useEffect(() => {
    const text = textRef.current;
    if (!text || open) return;
    const observer = new ResizeObserver(() => setClipped(text.scrollHeight > text.clientHeight + 1));
    observer.observe(text);
    return () => observer.disconnect();
    // expandable이 바뀌면 글자 요소가 새로 만들어져 다시 연결한다
  }, [open, expandable]);

  const content = (
    <>
      <span className="faq-my-question-meta">
        <span className="faq-category-label">{faqCategoryLabel(question.category)}</span>
        <span className={`faq-answer-status${question.answered ? " is-answered" : ""}`}>{question.answered ? "답변 완료" : "답변 대기"}</span>
        <time dateTime={question.createdAt}>{formatDateTime(question.createdAt)}</time>
        <b>질문 {question.myNo}</b>
      </span>
      <span className="faq-my-question-row">
        <span ref={textRef} className={`faq-my-question-text${open ? "" : " is-clamped"}`}>{question.question}</span>
        {expandable && <span className="faq-toggle" aria-hidden="true">&gt;</span>}
      </span>
    </>
  );

  return (
    <article ref={itemRef} className={`faq-my-question${open ? " is-open" : ""}`}>
      {expandable ? (
        <button
          type="button"
          className="faq-my-question-head"
          aria-expanded={open}
          aria-controls={question.answered && open ? answerId : undefined}
          onClick={() => setOpen((value) => !value)}
        >
          {content}
        </button>
      ) : <div className="faq-my-question-head">{content}</div>}
      {question.answered && open && (
        <div className="faq-my-answer" id={answerId}>
          <b>답변</b>
          <p>{question.answer}</p>
          {question.answeredAt && <time dateTime={question.answeredAt}>{formatDateTime(question.answeredAt)}</time>}
        </div>
      )}
    </article>
  );
}
