import { Link } from "react-router-dom";
import AnnouncementLayout from "../components/AnnouncementLayout";
import { formatNoticeDate, notices } from "../data/notices";
import "./Notices.css";

export default function NoticeList() {
  return (
    <AnnouncementLayout>
      <header className="notice-page-heading">
        <span>NOTICE</span>
        <h1>공지사항</h1>
        <p>도봉 독서마라톤의 새 소식과 이용 안내를 확인해 주세요.</p>
      </header>
      <section className="notice-list-card" aria-label="공지사항 목록">
        <div className="notice-list-caption"><strong>전체 공지</strong><span>{notices.length}건</span></div>
        <ul>
          {notices.map((notice) => (
            <li key={notice.id}>
              <Link to={`/notices/${notice.id}`}>
                <span className="notice-list-category">{notice.category}</span>
                <strong>{notice.title}</strong>
                <time dateTime={notice.date}>{formatNoticeDate(notice.date)}</time>
                <span className="notice-list-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </AnnouncementLayout>
  );
}
