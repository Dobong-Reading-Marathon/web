import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FAQ_CATEGORIES, faqCategoryLabel, getFaqs, type FaqCategory, type FaqItem } from "../api/faqQuestions";
import Icon from "../components/Icon";
import UserLayout from "../components/UserLayout";
import "./Faq.css";

export default function Faq() {
  const [category, setCategory] = useState<FaqCategory | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 로그인한 참가자만 들어오는 화면 (App.tsx의 RequireUser)
  useEffect(() => {
    const controller = new AbortController();
    getFaqs(controller.signal)
      .then((result) => { if (!controller.signal.aborted) setFaqs(result); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "자주 묻는 질문을 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const filtered = useMemo(() => faqs.filter((item) =>
    (category === "ALL" || item.category === category)
      && (!query.trim() || `${item.question} ${item.answer}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),
  ), [category, faqs, query]);

  const content = (
    <main className="faq-page">
      <section className="page-banner page-banner--centered faq-main-banner">
        <div className="faq-banner-mark" aria-hidden="true"><span>Q</span></div>
        <div className="page-heading-row">
          <div>
            <h1 className="page-title">자주 묻는 질문</h1>
          </div>
          <div className="faq-banner-tools">
            <Link className="button" to="/my-questions">내 질문 모아보기</Link>
            <Link className="button button--primary" to="/my-questions/new">질문 추가하기</Link>
          </div>
        </div>
      </section>

      <section className="faq-board" aria-label="자주 묻는 질문">
        <div className="faq-board-heading">
          <div><span>FAQ BOARD</span><h2>무엇이 궁금하신가요?</h2></div>
        </div>

        <div className="faq-filters">
          <div className="faq-categories" role="group" aria-label="질문 분류">
            {[{ value: "ALL" as const, label: "전체" }, ...FAQ_CATEGORIES].map((item) => <button key={item.value} type="button" className={category === item.value ? "is-selected" : ""} onClick={() => setCategory(item.value)}>{item.label}</button>)}
          </div>
          <label className="faq-search">
            <Icon n="search" s={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="질문 검색" aria-label="질문 검색" />
          </label>
        </div>

        {error && <p className="faq-form-error" role="alert">{error}</p>}
        <div className="faq-list">
          {filtered.map((item, index) => (
            <details className="faq-item" key={item.id}>
              <summary>
                <span className="faq-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="faq-category-label">{faqCategoryLabel(item.category)}</span>
                <strong>{item.question}</strong>
                <span className="faq-toggle" aria-hidden="true">&gt;</span>
              </summary>
              <div className="faq-answer"><span aria-hidden="true">→</span><p>{item.answer}</p></div>
            </details>
          ))}
          {loading && <p className="faq-empty" role="status">자주 묻는 질문을 불러오는 중이에요.</p>}
          {!loading && !error && filtered.length === 0 && <p className="faq-empty">조건에 맞는 질문이 없어요. 다른 분류나 검색어로 찾아보세요.</p>}
        </div>
      </section>
    </main>
  );

  return <UserLayout active="faq">{content}</UserLayout>;
}
