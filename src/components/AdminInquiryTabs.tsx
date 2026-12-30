import { Link } from "react-router-dom";

// 질문 관리 안에서 화면을 오가는 탭
export default function AdminInquiryTabs({ active }: { active: "inquiries" | "faq" }) {
  return (
    <nav className="admin-inquiry-tabs" aria-label="질문 관리 메뉴">
      <Link to="/admin/inquiries" className={active === "inquiries" ? "is-active" : ""}>참가자 질문</Link>
      <Link to="/admin/faqs/new" className={active === "faq" ? "is-active" : ""}>FAQ 등록</Link>
    </nav>
  );
}
