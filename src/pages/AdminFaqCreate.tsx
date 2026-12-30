import { useState, type FormEvent } from "react";
import { createFaq } from "../api/adminInquiries";
import { FAQ_CATEGORIES, type FaqCategory } from "../api/faqQuestions";
import AdminInquiryTabs from "../components/AdminInquiryTabs";
import AdminLayout from "../components/AdminLayout";
import "./AdminInquiries.css";

// 관리자: 자주 묻는 질문 등록
export default function AdminFaqCreate() {
  const [category, setCategory] = useState<FaqCategory>(FAQ_CATEGORIES[0].value);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setMessage("");
    if (!question.trim() || !answer.trim()) { setError("질문과 답변을 모두 입력해 주세요."); return; }
    // 수정·삭제 API가 아직 없어 한 번 더 확인한다
    if (!window.confirm("FAQ 게시판에 바로 공개되고, 등록한 뒤에는 수정하거나 삭제할 수 없어요. 등록할까요?")) return;
    setSaving(true);
    setError("");
    try {
      await createFaq({ category, question: question.trim(), answer: answer.trim() });
      setQuestion("");
      setAnswer("");
      setMessage("FAQ를 등록했어요. 참가자의 FAQ 게시판에 바로 보여요.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "FAQ를 등록하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout active="inquiries">
      <div className="admin-inquiry-page">
        <h1>질문 관리</h1>
        <AdminInquiryTabs active="faq" />

        <section className="admin-inquiry-card">
          <h2>자주 묻는 질문 등록</h2>
          <form className="admin-inquiry-form" onSubmit={submit}>
            <label>
              <span>카테고리</span>
              <select value={category} onChange={(event) => setCategory(event.target.value as FaqCategory)}>
                {FAQ_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label>
              <span>질문</span>
              <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={3} placeholder="참가자들이 많이 하는 질문을 적어 주세요." required />
            </label>
            <label>
              <span>답변</span>
              <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} rows={8} placeholder="질문에 대한 답변을 적어 주세요." required />
            </label>
            <p className="admin-inquiry-note">모든 참가자에게 보여요. 이름이나 연락처 같은 개인정보가 없는지 확인해 주세요.</p>
            {error && <p className="admin-inquiry-error" role="alert">{error}</p>}
            {message && <p className="admin-inquiry-success" role="status">{message}</p>}
            <div className="admin-inquiry-actions">
              <button type="submit" className="admin-inquiry-button" disabled={saving}>{saving ? "등록 중…" : "FAQ 등록"}</button>
            </div>
          </form>
        </section>
      </div>
    </AdminLayout>
  );
}
