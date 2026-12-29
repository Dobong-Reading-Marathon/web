import { Link } from "react-router-dom";
import { latestNotice, formatNoticeDate } from "../data/notices";
import "./AnnouncementBanner.css";

export default function AnnouncementBanner() {
  return (
    <Link className="announcement-banner" to={`/notices/${latestNotice.id}`} aria-label={`최신 공지사항: ${latestNotice.title}`}>
      <span className="announcement-banner-label">공지사항</span>
      <span className="announcement-banner-category">{latestNotice.category}</span>
      <time dateTime={latestNotice.date}>{formatNoticeDate(latestNotice.date)}</time>
      <strong>{latestNotice.title}</strong>
      <span className="announcement-banner-arrow" aria-hidden="true">→</span>
    </Link>
  );
}
