import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { getNotices, formatNoticeDate, type NoticeSummary } from "../api/notices";
import "./AnnouncementBanner.css";

export default function AnnouncementBanner() {
  const [latestNotice, setLatestNotice] = useState<NoticeSummary | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    getNotices(controller.signal)
      .then((notices) => {
        setLatestNotice(notices[0] ?? null);
        setState("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, []);
  if (!latestNotice) return <Link className="announcement-banner" to="/notices">
    <span className="announcement-banner-label">공지사항</span>
    <strong>{state === "loading" ? "불러오는 중" : state === "error" ? "공지사항을 불러오지 못했어요" : "없음"}</strong>
    <span className="announcement-banner-arrow" aria-hidden="true">→</span>
  </Link>;
  return (
    <Link className="announcement-banner" to={`/notices/${latestNotice.id}`} aria-label={`최신 공지사항: ${latestNotice.title}`}>
      <span className="announcement-banner-label">공지사항</span>
      <time dateTime={latestNotice.createdAt}>{formatNoticeDate(latestNotice.createdAt)}</time>
      <strong>{latestNotice.title}</strong>
      <span className="announcement-banner-arrow" aria-hidden="true">→</span>
    </Link>
  );
}
