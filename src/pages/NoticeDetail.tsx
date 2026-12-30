import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import AnnouncementLayout from "../components/AnnouncementLayout";
import { getNotice, formatNoticeDate, type NoticeDetail as NoticeDetailData } from "../api/notices";
import "./Notices.css";

export default function NoticeDetail() {
  const { noticeId } = useParams();
  const [result, setResult] = useState<{ id: string; notice?: NoticeDetailData; error?: string } | null>(null);
  useEffect(() => {
    if (!noticeId) return;
    const controller = new AbortController();
    getNotice(noticeId, controller.signal)
      .then((notice) => setResult({ id: noticeId, notice }))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setResult({ id: noticeId, error: cause instanceof Error ? cause.message : "공지사항을 불러오지 못했어요." });
      });
    return () => controller.abort();
  }, [noticeId]);
  const current = result?.id === noticeId ? result : null;
  const notice = current?.notice;

  return (
    <AnnouncementLayout>
      {!current && noticeId ? <p role="status">공지사항을 불러오는 중이에요.</p> : notice ? <article className="notice-detail-card">
        <header className="notice-detail-heading">
          <span className="notice-list-category">공지</span>
          <h1>{notice.title}</h1>
          <time dateTime={notice.createdAt}>{formatNoticeDate(notice.createdAt)}</time>
        </header>
        <div className="notice-detail-content">
          <p style={{ whiteSpace: "pre-wrap" }}>{notice.content}</p>
        </div>
        <footer className="notice-detail-actions">
          <Link to="/notices" className="notice-list-button">공지사항 목록</Link>
        </footer>
      </article> : <section className="notice-detail-card notice-not-found">
        <h1>{current?.error ?? "공지사항을 찾을 수 없어요."}</h1>
        <Link to="/notices" className="notice-list-button">공지사항 목록</Link>
      </section>}
    </AnnouncementLayout>
  );
}
