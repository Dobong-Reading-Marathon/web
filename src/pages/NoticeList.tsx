import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import AnnouncementLayout from "../components/AnnouncementLayout";
import { formatNoticeDate, getNotices, type NoticeSummary } from "../api/notices";
import "./Notices.css";

export default function NoticeList() {
  const [notices, setNotices] = useState<NoticeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    getNotices(controller.signal)
      .then(setNotices)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "공지사항을 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  return (
    <AnnouncementLayout>
      <header className="notice-page-heading">
        <span>NOTICE</span>
        <h1>공지사항</h1>
        <p>도봉 독서마라톤의 새 소식과 이용 안내를 확인해 주세요.</p>
      </header>
      <section className="notice-list-card" aria-label="공지사항 목록">
        <div className="notice-list-caption"><strong>전체 공지</strong><span>{notices.length}건</span></div>
        {loading && <div className="notice-list-state" role="status"><p>공지사항을 불러오는 중이에요.</p></div>}
        {error && <div className="notice-list-state" role="alert"><p>{error}</p></div>}
        {!loading && !error && notices.length === 0 && <div className="notice-list-state notice-list-empty" role="status">
          <span className="notice-empty-icon" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h9l4 4v14H6z" />
              <path d="M14 3v5h5M9 12h7M9 16h5" />
            </svg>
          </span>
          <strong>아직 등록된 공지사항이 없어요</strong>
          <p>새로운 소식이 등록되면 이곳에서 확인할 수 있어요.</p>
        </div>}
        <ul>
          {notices.map((notice) => (
            <li key={notice.id}>
              <Link to={`/notices/${notice.id}`}>
                <span className="notice-list-category">공지</span>
                <strong>{notice.title}</strong>
                <time dateTime={notice.createdAt}>{formatNoticeDate(notice.createdAt)}</time>
                <span className="notice-list-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </AnnouncementLayout>
  );
}
