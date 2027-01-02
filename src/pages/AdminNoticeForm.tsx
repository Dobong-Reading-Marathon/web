import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createNotice, NOTICE_TITLE_MAX, updateNotice } from "../api/adminNotices";
import { getNotice } from "../api/notices";
import AdminLayout from "../components/AdminLayout";
import "./AdminInquiries.css";
import "./AdminNotices.css";

// 관리자: 공지 등록과 수정. editId가 있으면 수정 화면이 된다
export default function AdminNoticeForm({ editId }: { editId?: string }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(editId !== undefined);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // 수정할 때는 저장된 제목과 내용을 먼저 채운다
  useEffect(() => {
    if (editId === undefined) return;
    const controller = new AbortController();
    getNotice(editId, controller.signal)
      .then((notice) => {
        if (controller.signal.aborted) return;
        setTitle(notice.title);
        setContent(notice.content);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "공지사항을 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [editId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const input = { title: title.trim(), content: content.trim() };
    if (!input.title || !input.content) { setError("제목과 내용을 모두 입력해 주세요."); return; }
    setSaving(true);
    setError("");
    try {
      if (editId === undefined) await createNotice(input);
      else await updateNotice(Number(editId), input);
      navigate("/admin/notices", { state: { message: editId === undefined ? "공지를 등록했어요." : "공지를 수정했어요." } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "공지를 저장하지 못했어요.");
      setSaving(false);
    }
  }

  return (
    <AdminLayout active="notices">
      <div className="admin-inquiry-page">
        <h1>공지 관리</h1>

        <section className="admin-inquiry-card">
          <Link className="admin-inquiry-back" to="/admin/notices">← 공지 목록</Link>
          <h2>{editId === undefined ? "공지 등록" : "공지 수정"}</h2>
          {loading ? <p className="admin-inquiry-empty" role="status">공지사항을 불러오는 중이에요…</p>
            : loadError ? <p className="admin-inquiry-error" role="alert">{loadError}</p> : (
              <form className="admin-inquiry-form" onSubmit={submit}>
                <label>
                  <span>제목 ({title.length}/{NOTICE_TITLE_MAX}자)</span>
                  <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={NOTICE_TITLE_MAX} placeholder="공지 제목을 적어 주세요." required />
                </label>
                <label>
                  <span>내용</span>
                  <textarea value={content} onChange={(event) => setContent(event.target.value)} rows={12} placeholder="공지 내용을 적어 주세요." required />
                </label>
                <p className="admin-inquiry-note">저장하면 바로 공개되고, 로그인하지 않은 사람에게도 보여요. 이름이나 연락처 같은 개인정보가 없는지 확인해 주세요.</p>
                {error && <p className="admin-inquiry-error" role="alert">{error}</p>}
                <div className="admin-inquiry-actions">
                  <button type="submit" className="admin-inquiry-button" disabled={saving}>
                    {saving ? "저장 중…" : editId === undefined ? "공지 등록" : "수정 저장"}
                  </button>
                </div>
              </form>
            )}
        </section>
      </div>
    </AdminLayout>
  );
}
