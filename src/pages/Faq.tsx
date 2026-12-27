import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentUser } from "../api/users";
import Icon from "../components/Icon";
import UserLayout, { PlainLayout } from "../components/UserLayout";
import "./Faq.css";

const FAQS = [
  { category: "참가", question: "독서마라톤은 누구나 참가할 수 있나요?", answer: "도봉구민과 도봉구 소재 학교·직장 구성원이라면 참가할 수 있어요. 자세한 자격과 신청 기간은 대회 요강을 확인해 주세요." },
  { category: "참가", question: "참가 신청은 어디에서 하나요?", answer: "회원가입과 로그인을 마친 뒤 코스를 선택하고 참가 신청을 해 주세요. 신청 기간 안에 접수해야 이번 회차에 참여할 수 있어요." },
  { category: "코스", question: "신청한 코스를 변경할 수 있나요?", answer: "대회 운영 기준에 따라 변경 가능 기간과 횟수가 정해져 있어요. 로그인 후 코스 변경 메뉴에서 현재 변경 가능 여부를 확인할 수 있습니다." },
  { category: "기록", question: "독서기록은 어떻게 제출하나요?", answer: "내 서재에서 책을 등록한 뒤 읽은 날짜와 쪽수, 독서 소감을 입력해 저장해 주세요. 서평을 작성하면 심사 제출이 가능하며, 승인된 기록이 완주 거리에 반영됩니다." },
  { category: "기록", question: "기록을 수정하거나 삭제할 수 있나요?", answer: "심사 상태에 따라 내 서재에서 수정할 수 있는 기록이 달라요. 심사 중인 기록은 결과가 나온 뒤 수정하거나 보완해 주세요." },
  { category: "기록", question: "승인 또는 보완요청 결과는 어디에서 확인하나요?", answer: "상단 알림 메뉴와 내 서재에서 확인할 수 있어요. 보완요청을 받았다면 심사 의견을 읽고 내용을 수정해 다시 제출해 주세요." },
  { category: "완주", question: "완주 기준을 달성하면 인증서는 바로 발급되나요?", answer: "완주 기준을 채운 뒤 담당자 확인과 승인이 완료되면 인증서 페이지에서 확인할 수 있어요." },
  { category: "계정", question: "로그인 정보를 잊어버렸어요.", answer: "현재 서비스에서 아이디·비밀번호 찾기를 제공하지 않는 경우 도봉도서관 담당자에게 문의해 주세요. 본인 확인을 위해 계정 정보를 준비해 주시면 안내가 빠릅니다." },
];

const CATEGORIES = ["전체", "참가", "코스", "기록", "완주", "계정"];

export default function Faq() {
  const [category, setCategory] = useState("전체");
  const [query, setQuery] = useState("");
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal).then(() => setIsMember(true)).catch(() => setIsMember(false));
    return () => controller.abort();
  }, []);

  const filtered = useMemo(() => FAQS.filter((item) =>
    (category === "전체" || item.category === category)
      && (!query.trim() || `${item.question} ${item.answer}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),
  ), [category, query]);

  const content = (
    <main className="faq-page">
      <section className="faq-hero">
        <div className="faq-hero-copy">
          <span className="faq-eyebrow">도봉도서관 독서마라톤 안내</span>
          <h1>자주 묻는 질문</h1>
          <p>참가부터 완주까지, 궁금한 내용을 빠르게 찾아보세요.</p>
        </div>
        <div className="faq-hero-mark" aria-hidden="true"><span>Q</span><i>?</i></div>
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
          {CATEGORIES.map((item) => <button key={item} type="button" className={category === item ? "is-selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}
        </div>

        <div className="faq-list">
          {filtered.map((item, index) => (
            <details className="faq-item" key={item.question}>
              <summary>
                <span className="faq-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="faq-category-label">{item.category}</span>
                <strong>{item.question}</strong>
                <span className="faq-toggle" aria-hidden="true">&gt;</span>
              </summary>
              <div className="faq-answer"><span>A</span><p>{item.answer}</p></div>
            </details>
          ))}
          {filtered.length === 0 && <p className="faq-empty">검색 결과가 없어요. 다른 검색어를 입력해 주세요.</p>}
        </div>
      </section>

      <section className="faq-questions-link">
        <Link className="faq-primary-button faq-my-questions-button" to={isMember ? "/my-questions" : "/login"}>
          {isMember ? "내 질문 모아보기" : "로그인하고 질문하기"}
        </Link>
      </section>

      <aside className="faq-contact">
        <div><span className="faq-contact-icon">✉</span><div><h2>찾는 답변이 없나요?</h2><p>내 질문 모아보기에서 질문을 추가할 수 있어요.</p></div></div>
        <Link to="/rules">대회 요강 확인하기 <span aria-hidden="true">↗</span></Link>
      </aside>
    </main>
  );

  return isMember ? <UserLayout active="faq">{content}</UserLayout> : <PlainLayout>{content}</PlainLayout>;
}
