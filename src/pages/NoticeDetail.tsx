import { Link, useParams } from "react-router-dom";
import AnnouncementLayout from "../components/AnnouncementLayout";
import { findNotice, formatNoticeDate } from "../data/notices";
import "./Notices.css";

export default function NoticeDetail() {
  const { noticeId } = useParams();
  const notice = findNotice(noticeId);

  return (
    <AnnouncementLayout>
      {notice ? <article className="notice-detail-card">
        <header className="notice-detail-heading">
          <span className="notice-list-category">{notice.category}</span>
          <h1>{notice.title}</h1>
          <time dateTime={notice.date}>{formatNoticeDate(notice.date)}</time>
        </header>
        <div className="notice-detail-content">
          {notice.content.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <footer className="notice-detail-actions">
          <Link to="/notices" className="notice-list-button">공지사항 목록</Link>
        </footer>
      </article> : <section className="notice-detail-card notice-not-found">
        <h1>공지사항을 찾을 수 없어요.</h1>
        <Link to="/notices" className="notice-list-button">공지사항 목록</Link>
      </section>}
    </AnnouncementLayout>
  );
}
