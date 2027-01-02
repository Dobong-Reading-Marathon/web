import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createFaq, getAdminFaq, updateFaq } from "../api/adminInquiries";
import { FAQ_CATEGORIES, type FaqCategory } from "../api/faqQuestions";
import AdminInquiryTabs from "../components/AdminInquiryTabs";
import AdminLayout from "../components/AdminLayout";
import "./AdminInquiries.css";

// 관리자: 자주 묻는 질문 등록과 수정. editId가 있으면 수정 화면이 된다
export default function AdminFaqForm({ editId }: { editId?: string }) {
  const navigate = useNavigate();
  const [category, setCategory] = useState<FaqCategory>(FAQ_CATEGORIES[0].value);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(editId !== undefined);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // 수정할 때는 저장된 내용을 먼저 채운다
  useEffect(() => {
    if (editId === undefined) return;
    const controller = new AbortController();
    getAdminFaq(Number(editId), controller.signal)
      .then((faq) => {
        if (controller.signal.aborted) return;
        if (!faq) { setLoadError("FAQ를 찾을 수 없어요. 이미 삭제됐을 수 있어요."); return; }
        setCategory(faq.category);
        setQuestion(faq.question);
        setAnswer(faq.answer);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "FAQ를 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [editId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const input = { category, question: question.trim(), answer: answer.trim() };
    if (!input.question || !input.answer) { setError("질문과 답변을 모두 입력해 주세요."); return; }
    setSaving(true);
    setError("");
    try {
      if (editId === undefined) await createFaq(input);
      else await updateFaq(Number(editId), input);
      navigate("/admin/faqs", { state: { message: editId === undefined ? "FAQ를 등록했어요." : "FAQ를 수정했어요." } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "FAQ를 저장하지 못했어요.");
      setSaving(false);
    }
  }

  return (
    <AdminLayout active="inquiries">
      <div className="admin-inquiry-page">
        <h1>질문 관리</h1>
        <AdminInquiryTabs active="faq" />

        <section className="admin-inquiry-card">
          <Link className="admin-inquiry-back" to="/admin/faqs">← FAQ 목록</Link>
          <h2>{editId === undefined ? "FAQ 등록" : "FAQ 수정"}</h2>
          {loading ? <p className="admin-inquiry-empty" role="status">FAQ를 불러오는 중이에요…</p>
            : loadError ? <p className="admin-inquiry-error" role="alert">{loadError}</p> : (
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
                <p className="admin-inquiry-note">저장하면 모든 참가자에게 바로 보여요. 이름이나 연락처 같은 개인정보가 없는지 확인해 주세요.</p>
                {error && <p className="admin-inquiry-error" role="alert">{error}</p>}
                <div className="admin-inquiry-actions">
                  <button type="submit" className="admin-inquiry-button" disabled={saving}>
                    {saving ? "저장 중…" : editId === undefined ? "FAQ 등록" : "수정 저장"}
                  </button>
                </div>
              </form>
            )}
        </section>
      </div>
    </AdminLayout>
  );
}
