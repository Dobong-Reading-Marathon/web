import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { answerInquiry, getAdminInquiry, type AdminInquiry } from "../api/adminInquiries";
import { faqCategoryLabel } from "../api/faqQuestions";
import AdminInquiryTabs from "../components/AdminInquiryTabs";
import AdminLayout from "../components/AdminLayout";
import Chip from "../components/Chip";
import { formatDateTime } from "../utils/formatDateTime";
import "./AdminInquiries.css";
import "./AdminNotices.css";

// 관리자: 질문 한 건을 확인하고 답변하기
export default function AdminInquiryAnswer() {
  const inquiryId = Number(useParams().inquiryId);
  const [inquiry, setInquiry] = useState<AdminInquiry | null>(null);
  const [answer, setAnswer] = useState("");
  // 저장한 답변은 잠그고, "답변 수정"을 눌러야 고칠 수 있다
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getAdminInquiry(inquiryId, controller.signal)
      .then((item) => {
        if (controller.signal.aborted) return;
        setInquiry(item);
        setAnswer(item?.answer ?? "");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "질문을 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [inquiryId]);

  function startEdit() {
    setMessage("");
    setEditing(true);
  }

  // 고치던 내용을 버리고 저장된 답변으로 되돌린다
  function cancelEdit() {
    setAnswer(inquiry?.answer ?? "");
    setError("");
    setEditing(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = answer.trim();
    if (!inquiry || saving) return;
    setMessage("");
    if (!text) { setError("답변 내용을 입력해 주세요."); return; }
    setSaving(true);
    setError("");
    try {
      await answerInquiry(inquiry.id, text);
      // 알림은 첫 답변 때만 간다
      setMessage(inquiry.answered ? "답변을 수정했어요." : "답변을 저장했어요. 참가자에게 알림이 가요.");
      setInquiry({ ...inquiry, answered: true, answer: text, answeredAt: new Date().toISOString() });
      setAnswer(text);
      setEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "답변을 저장하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout active="inquiries">
      <div className="admin-inquiry-page">
        <h1>질문 관리</h1>
        <AdminInquiryTabs active="inquiries" />

        <section className="admin-inquiry-card">
          <Link className="admin-inquiry-back" to="/admin/inquiries">← 질문 목록</Link>
          {loading ? <p className="admin-inquiry-empty" role="status">질문을 불러오는 중이에요…</p>
            : !inquiry ? <p className="admin-inquiry-error" role="alert">{error || "질문을 찾을 수 없어요."}</p>
              : <>
                <div className="admin-inquiry-heading">
                  <h2>{inquiry.userName}님의 질문</h2>
                  <Chip k={inquiry.answered ? "ok" : "wait"}>{inquiry.answered ? "답변 완료" : "답변 대기"}</Chip>
                </div>
                <p className="admin-inquiry-meta">{faqCategoryLabel(inquiry.category)} · {formatDateTime(inquiry.createdAt)}</p>
                <p className="admin-inquiry-question">{inquiry.question}</p>

                {inquiry.answered && !editing ? (
                  <div className="admin-inquiry-form">
                    <div className="admin-inquiry-saved">
                      <b>답변</b>
                      <p className="admin-inquiry-question">{inquiry.answer}</p>
                    </div>
                    {inquiry.answeredAt && <p className="admin-inquiry-note">{formatDateTime(inquiry.answeredAt)}에 답변했어요.</p>}
                    {message && <p className="admin-inquiry-success" role="status">{message}</p>}
                    <div className="admin-inquiry-actions">
                      <button type="button" className="admin-notice-action" onClick={startEdit}>답변 수정</button>
                    </div>
                  </div>
                ) : (
                  <form className="admin-inquiry-form" onSubmit={submit}>
                    <label>
                      <span>답변</span>
                      <textarea
                        value={answer}
                        onChange={(event) => setAnswer(event.target.value)}
                        rows={8}
                        placeholder="참가자에게 보낼 답변을 적어 주세요."
                        autoFocus={editing}
                        required
                      />
                    </label>
                    <p className="admin-inquiry-note">
                      {editing ? "수정한 답변은 참가자 화면에 바로 보이고, 알림은 다시 가지 않아요." : "답변을 저장하면 참가자에게 알림이 가요."}
                    </p>
                    {error && <p className="admin-inquiry-error" role="alert">{error}</p>}
                    <div className="admin-inquiry-actions">
                      <button type="submit" className="admin-inquiry-button" disabled={saving}>
                        {saving ? "저장 중…" : editing ? "수정 저장" : "답변 저장"}
                      </button>
                      {editing && <button type="button" className="admin-inquiry-button is-secondary" onClick={cancelEdit} disabled={saving}>취소</button>}
                    </div>
                  </form>
                )}
              </>}
        </section>
      </div>
    </AdminLayout>
  );
}
