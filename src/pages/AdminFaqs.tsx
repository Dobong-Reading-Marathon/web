import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { deleteFaq, getAdminFaqs } from "../api/adminInquiries";
import { faqCategoryLabel, type FaqItem } from "../api/faqQuestions";
import AdminInquiryTabs from "../components/AdminInquiryTabs";
import AdminLayout from "../components/AdminLayout";
import "./AdminInquiries.css";
import "./AdminNotices.css";

// 관리자: 등록한 자주 묻는 질문 목록
export default function AdminFaqs() {
  const location = useLocation();
  const navigate = useNavigate();
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  // 등록·수정 화면에서 저장하고 돌아오면 결과 문구를 보여 준다
  const [message, setMessage] = useState((location.state as { message?: string } | null)?.message ?? "");

  useEffect(() => {
    const controller = new AbortController();
    getAdminFaqs(controller.signal)
      .then((items) => { if (!controller.signal.aborted) setFaqs(items); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "FAQ 목록을 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  // 새로고침했을 때 결과 문구가 다시 나오지 않게 지운다
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  async function remove(faq: FaqItem) {
    if (deletingId !== null) return;
    if (!window.confirm(`"${faq.question}" FAQ를 삭제할까요? 삭제하면 되돌릴 수 없어요.`)) return;
    setDeletingId(faq.id);
    setMessage("");
    setError("");
    try {
      await deleteFaq(faq.id);
      setFaqs((items) => items.filter((item) => item.id !== faq.id));
      setMessage("FAQ를 삭제했어요.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "FAQ를 삭제하지 못했어요.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AdminLayout active="inquiries">
      <div className="admin-inquiry-page">
        <h1>질문 관리</h1>
        <AdminInquiryTabs active="faq" />

        <section className="admin-inquiry-card">
          <div className="admin-notice-heading">
            <h2>자주 묻는 질문{!loading && !loadError && ` ${faqs.length}건`}</h2>
            <Link className="admin-inquiry-button" to="/admin/faqs/new">FAQ 등록</Link>
          </div>
          {message && <p className="admin-inquiry-success" role="status">{message}</p>}
          {error && <p className="admin-inquiry-error" role="alert">{error}</p>}
          {loading ? <p className="admin-inquiry-empty" role="status">FAQ를 불러오는 중이에요…</p>
            : loadError ? <p className="admin-inquiry-error" role="alert">{loadError}</p>
              : faqs.length === 0 ? <p className="admin-inquiry-empty">아직 등록한 FAQ가 없어요.</p> : (
                <ul className="admin-notice-list">
                  {faqs.map((faq) => (
                    <li key={faq.id}>
                      <span className="admin-inquiry-category">{faqCategoryLabel(faq.category)}</span>
                      <span className="admin-notice-summary"><b>{faq.question}</b></span>
                      <span className="admin-notice-actions">
                        <Link className="admin-notice-action" to={`/admin/faqs/${faq.id}/edit`} aria-label={`${faq.question} 수정`}>수정</Link>
                        <button type="button" className="admin-notice-action is-delete" onClick={() => void remove(faq)} disabled={deletingId !== null} aria-label={`${faq.question} 삭제`}>
                          {deletingId === faq.id ? "삭제 중…" : "삭제"}
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
        </section>
      </div>
    </AdminLayout>
  );
}
