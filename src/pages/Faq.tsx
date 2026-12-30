import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FAQ_CATEGORIES, faqCategoryLabel, getFaqs, type FaqCategory, type FaqItem } from "../api/faqQuestions";
import { getCurrentUser } from "../api/users";
import Icon from "../components/Icon";
import UserLayout, { PlainLayout } from "../components/UserLayout";
import "./Faq.css";

// 기본 안내. 관리자가 등록한 FAQ 뒤에 보여 준다
const DEFAULT_FAQS: Omit<FaqItem, "id">[] = [
  { category: "PARTICIPATION", question: "독서마라톤은 누구나 참가할 수 있나요?", answer: "도봉구민과 도봉구 소재 학교·직장 구성원이라면 참가할 수 있어요. 자세한 자격과 신청 기간은 대회 요강을 확인해 주세요." },
  { category: "PARTICIPATION", question: "참가 신청은 어디에서 하나요?", answer: "회원가입과 로그인을 마친 뒤 코스를 선택하고 참가 신청을 해 주세요. 신청 기간 안에 접수해야 이번 회차에 참여할 수 있어요." },
  { category: "COURSE", question: "신청한 코스를 변경할 수 있나요?", answer: "대회 운영 기준에 따라 변경 가능 기간과 횟수가 정해져 있어요. 로그인 후 코스 변경 메뉴에서 현재 변경 가능 여부를 확인할 수 있습니다." },
  { category: "RECORD", question: "독서기록은 어떻게 제출하나요?", answer: "내 서재에서 책을 등록한 뒤 읽은 날짜와 쪽수, 독서 소감을 입력해 저장해 주세요. 서평을 작성하면 심사 제출이 가능하며, 승인된 기록이 완주 거리에 반영됩니다." },
  { category: "RECORD", question: "기록을 수정하거나 삭제할 수 있나요?", answer: "심사 상태에 따라 내 서재에서 수정할 수 있는 기록이 달라요. 심사 중인 기록은 결과가 나온 뒤 수정하거나 보완해 주세요." },
  { category: "RECORD", question: "승인 또는 보완요청 결과는 어디에서 확인하나요?", answer: "상단 알림 메뉴와 내 서재에서 확인할 수 있어요. 보완요청을 받았다면 심사 의견을 읽고 내용을 수정해 다시 제출해 주세요." },
  { category: "COMPLETION", question: "완주 기준을 달성하면 인증서는 바로 발급되나요?", answer: "완주 기준을 채운 뒤 담당자 확인과 승인이 완료되면 인증서 페이지에서 확인할 수 있어요." },
  { category: "ACCOUNT", question: "로그인 정보를 잊어버렸어요.", answer: "현재 서비스에서 아이디·비밀번호 찾기를 제공하지 않는 경우 도봉도서관 담당자에게 문의해 주세요. 본인 확인을 위해 계정 정보를 준비해 주시면 안내가 빠릅니다." },
];

export default function Faq() {
  const [category, setCategory] = useState<FaqCategory | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [isMember, setIsMember] = useState(false);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal).then(() => setIsMember(true)).catch(() => setIsMember(false));
    return () => controller.abort();
  }, []);

  // 등록된 FAQ는 로그인한 참가자만 불러올 수 있다
  useEffect(() => {
    if (!isMember) return;
    const controller = new AbortController();
    getFaqs(controller.signal)
      .then((result) => { if (!controller.signal.aborted) setFaqs(result); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "자주 묻는 질문을 불러오지 못했어요.");
      });
    return () => controller.abort();
  }, [isMember]);

  const filtered = useMemo(() => [...faqs, ...DEFAULT_FAQS].filter((item) =>
    (category === "ALL" || item.category === category)
      && (!query.trim() || `${item.question} ${item.answer}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),
  ), [category, faqs, query]);

  const content = (
    <main className="faq-page">
      <section className="faq-hero">
        <div className="faq-hero-copy">
          <span className="faq-eyebrow">도봉도서관 독서마라톤 안내</span>
          <h1>자주 묻는 질문</h1>
          <p>참가부터 완주까지, 궁금한 내용을 빠르게 찾아보세요.</p>
        </div>
        <div className="faq-hero-mark" aria-hidden="true"><span>Q</span></div>
      </section>

      <section className="faq-board" aria-label="FAQ 게시판">
        <div className="faq-board-heading">
          <div><span>FAQ BOARD</span><h2>무엇이 궁금하신가요?</h2></div>
          <label className="faq-search">
            <Icon n="search" s={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="질문 검색" aria-label="질문 검색" />
          </label>
        </div>

        <div className="faq-categories" role="group" aria-label="질문 분류">
          {[{ value: "ALL" as const, label: "전체" }, ...FAQ_CATEGORIES].map((item) => <button key={item.value} type="button" className={category === item.value ? "is-selected" : ""} onClick={() => setCategory(item.value)}>{item.label}</button>)}
        </div>

        {error && <p className="faq-form-error" role="alert">{error}</p>}
        <div className="faq-list">
          {filtered.map((item, index) => (
            <details className="faq-item" key={"id" in item ? `faq-${item.id}` : item.question}>
              <summary>
                <span className="faq-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="faq-category-label">{faqCategoryLabel(item.category)}</span>
                <strong>{item.question}</strong>
                <span className="faq-toggle" aria-hidden="true">&gt;</span>
              </summary>
              <div className="faq-answer"><span aria-hidden="true">→</span><p>{item.answer}</p></div>
            </details>
          ))}
          {filtered.length === 0 && <p className="faq-empty">조건에 맞는 질문이 없어요. 다른 분류나 검색어로 찾아보세요.</p>}
        </div>
      </section>

      <section className="faq-questions-link">
        <Link className="faq-primary-button faq-my-questions-button" to={isMember ? "/my-questions" : "/login"}>
          {isMember ? "내 질문 모아보기" : "로그인하고 질문하기"}
        </Link>
      </section>

    </main>
  );

  return isMember ? <UserLayout active="faq">{content}</UserLayout> : <PlainLayout>{content}</PlainLayout>;
}
