import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { deleteNotice } from "../api/adminNotices";
import { getNotices, type NoticeSummary } from "../api/notices";
import AdminLayout from "../components/AdminLayout";
import { formatDateTime } from "../utils/formatDateTime";
import "./AdminInquiries.css";
import "./AdminNotices.css";

// 관리자: 공지사항 목록
export default function AdminNotices() {
  const location = useLocation();
  const navigate = useNavigate();
  const [notices, setNotices] = useState<NoticeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  // 등록·수정 화면에서 저장하고 돌아오면 결과 문구를 보여 준다
  const [message, setMessage] = useState((location.state as { message?: string } | null)?.message ?? "");

  useEffect(() => {
    const controller = new AbortController();
    getNotices(controller.signal)
      .then((items) => { if (!controller.signal.aborted) setNotices(items); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "공지사항을 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  // 새로고침했을 때 결과 문구가 다시 나오지 않게 지운다
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  async function remove(notice: NoticeSummary) {
    if (deletingId !== null) return;
    if (!window.confirm(`"${notice.title}" 공지를 삭제할까요? 삭제하면 되돌릴 수 없어요.`)) return;
    setDeletingId(notice.id);
    setMessage("");
    setError("");
    try {
      await deleteNotice(notice.id);
      setNotices((items) => items.filter((item) => item.id !== notice.id));
      setMessage("공지를 삭제했어요.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "공지를 삭제하지 못했어요.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AdminLayout active="notices">
      <div className="admin-inquiry-page">
        <h1>공지 관리</h1>

        <section className="admin-inquiry-card">
          <div className="admin-notice-heading">
            <h2>공지사항{!loading && !loadError && ` ${notices.length}건`}</h2>
            <Link className="admin-inquiry-button" to="/admin/notices/new">공지 등록</Link>
          </div>
          {message && <p className="admin-inquiry-success" role="status">{message}</p>}
          {error && <p className="admin-inquiry-error" role="alert">{error}</p>}
          {loading ? <p className="admin-inquiry-empty" role="status">공지사항을 불러오는 중이에요…</p>
            : loadError ? <p className="admin-inquiry-error" role="alert">{loadError}</p>
              : notices.length === 0 ? <p className="admin-inquiry-empty">아직 등록한 공지가 없어요.</p> : (
                <ul className="admin-notice-list">
                  {notices.map((notice) => (
                    <li key={notice.id}>
                      <span className="admin-notice-summary">
                        <b>{notice.title}</b>
                        <small>{formatDateTime(notice.createdAt)}</small>
                      </span>
                      <span className="admin-notice-actions">
                        <Link className="admin-inquiry-button is-secondary" to={`/admin/notices/${notice.id}/edit`} aria-label={`${notice.title} 수정`}>수정</Link>
                        <button type="button" className="admin-inquiry-button is-secondary admin-notice-delete" onClick={() => void remove(notice)} disabled={deletingId !== null} aria-label={`${notice.title} 삭제`}>
                          {deletingId === notice.id ? "삭제 중…" : "삭제"}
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
