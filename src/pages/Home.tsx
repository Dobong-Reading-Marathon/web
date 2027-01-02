import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { getCurrentUser } from "../api/users";
import { getBooks, type LibraryBook } from "../api/books";
import { getCurrentEnrollment } from "../api/enrollments";
import { formatCourseDistance, formatCourseName } from "../api/currentRound";
import { getEnrollmentProgress, getReadingCalendar, type EnrollmentProgress, type ReadingCalendar } from "../api/calendar";
import { apiFetch } from "../api/client";
import { getNotifications, markNotificationsRead, notificationLink, notificationTitle, type NotificationItem } from "../api/notifications";
import { getMyReadingLogs } from "../api/myReadingLogs";
import { countUnsubmittedReviews, displayStatus } from "../constants/readingStatus";
import Chip from "../components/Chip";
import Cover from "../components/Cover";
import AnnouncementBanner from "../components/AnnouncementBanner";
import Icon from "../components/Icon";
import type { IconName } from "../components/Icon";
import Tower from "../components/Tower";
import homeMarathonImage from "../assets/home-reading-marathon.webp";
import UserLayout from "../components/UserLayout";
import "./home.css";

type RecentLog = { id: number; readingLogId?: number; bookTitle: string; coverUrl?: string | null; author?: string; startPage?: number; endPage?: number; readDate?: string; status: string; reviewLength?: number };
const number = (n: number) => new Intl.NumberFormat("ko-KR").format(n);
const dateLabel = (value?: string) => value ? new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(new Date(`${value.slice(0, 10)}T00:00:00`)) : "날짜 정보 없음";
const statusInfo = (status: string) => ({
  DRAFT: { label: "임시저장", chip: "draft" as const }, SUBMITTED: { label: "심사 대기", chip: "wait" as const },
  APPROVED: { label: "승인", chip: "ok" as const }, REVISION_REQUESTED: { label: "보완요청", chip: "fix" as const },
  SAVED: { label: "저장", chip: "ok" as const },
}[status] ?? { label: status || "기록", chip: "line" as const });
const unwrapList = <T,>(body: unknown, keys: string[]): T[] => {
  if (Array.isArray(body)) return body as T[];
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    for (const key of keys) if (Array.isArray(record[key])) return record[key] as T[];
  }
  return [];
};

/** 홈 내 서재 카드의 표지. 이미지가 없거나 불러오지 못하면 파스텔 + 글자 한 자 */
function HomeBookCover({ book, bg, fg, children }: { book: LibraryBook; bg: string; fg: string; children: ReactNode }) {
  // 로딩에 실패한 주소를 기억한다. 주소가 바뀌면 다시 시도한다
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc !== null && failedSrc === book.coverUrl;
  const showImage = Boolean(book.coverUrl) && !failed;
  return (
    <div className="home-book-cover" style={{ background: bg, color: fg }}>
      {showImage
        ? <img src={book.coverUrl ?? undefined} alt="" loading="lazy" onError={() => setFailedSrc(book.coverUrl ?? null)} />
        : <strong>{book.title.slice(0, 1)}</strong>}
      {children}
    </div>
  );
}

export default function Home() {
  const [name, setName] = useState("독서인");
  const [progress, setProgress] = useState<EnrollmentProgress | null>(null);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [logs, setLogs] = useState<RecentLog[]>([]);
  const [notices, setNotices] = useState<NotificationItem[]>([]);
  const [noticesError, setNoticesError] = useState(false);
  const [unsubmitted, setUnsubmitted] = useState(0);
  const [calendar, setCalendar] = useState<ReadingCalendar | null>(null);
  const [loadError, setLoadError] = useState("");
  const carousel = useRef<HTMLDivElement>(null);
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      try {
        const [user, enrollment, userBooks] = await Promise.all([
          getCurrentUser(signal).catch(() => null), getCurrentEnrollment(signal).catch(() => null), getBooks({ signal }).catch(() => []),
        ]);
        if (signal.aborted) return;
        if (user?.name) setName(user.name);
        setBooks(userBooks);
        if (!enrollment) return;
        const progressTask = getEnrollmentProgress(enrollment.id, signal).catch(() => null);
        const calendarTask = getReadingCalendar(year, month, signal).catch(() => null);
        const recentTask = apiFetch(`/api/enrollments/${enrollment.id}/recent-logs`, { signal }).then(async (r) => r.ok ? unwrapList<RecentLog>(await r.json(), ["logs", "items", "content"]) : [] as RecentLog[]).catch(() => [] as RecentLog[]);
        // 제출하지 않은 서평 수는 내 독서기록 전체로 셉니다 (서평 500자 이상인 저장 기록).
        const unsubmittedTask = getMyReadingLogs(signal).then((result) => countUnsubmittedReviews(result?.logs ?? [])).catch(() => 0);
        const [progressData, calendarData, recentData, unsubmittedCount] = await Promise.all([progressTask, calendarTask, recentTask, unsubmittedTask]);
        if (signal.aborted) return;
        setProgress(progressData);
        setCalendar(calendarData);
        setLogs(recentData);
        setUnsubmitted(unsubmittedCount);
      } catch (error) {
        if (!signal.aborted) setLoadError(error instanceof Error ? error.message : "홈 정보를 불러오지 못했습니다.");
      }
    })();
    return () => controller.abort();
  }, [year, month]);

  // 알림은 참가 신청이 없어도 보여 줍니다. 다른 탭에 있다가 돌아오면 다시 불러옵니다.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    function loadNotices() {
      getNotifications(signal, { quiet: true })
        .then((result) => {
          if (signal.aborted) return;
          setNotices(result.notifications);
          setNoticesError(false);
        })
        .catch(() => { if (!signal.aborted) setNoticesError(true); });
    }
    function handleVisibility() {
      if (document.visibilityState === "visible") loadNotices();
    }
    loadNotices();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const calendarDays = useMemo(() => {
    const count = new Date(year, month, 0).getDate();
    const offset = new Date(year, month - 1, 1).getDay();
    const recorded = new Set((calendar?.days ?? []).filter((day) => day.logs.length > 0).map((day) => day.date.slice(0, 10)));
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: count }, (_, i) => i + 1)].map((day, index) => {
      const key = day ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
      return <div key={day ?? `blank-${index}`} className={`home-calendar-day${day && recorded.has(key) ? " has-read" : ""}${day === today.getDate() ? " is-today" : ""}`}>{day}</div>;
    });
  }, [calendar, year, month, today]);

  // 코스에 있는 기준만 쓴다. 2027 코스는 쪽수 기준이 0이라 대출 권수와 서평만 남는다
  const goals = progress ? [
    { label: "대출", unit: "권", ...progress.books },
    { label: "서평", unit: "편", ...progress.reviews },
    { label: "쪽수", unit: "쪽", ...progress.pages },
  ].filter((goal) => goal.target > 0) : [];
  const goalPercent = goals.length ? Math.floor(goals.reduce((sum, goal) => sum + goal.percent, 0) / goals.length) : 0;
  const remainingText = goals.filter((goal) => goal.remaining > 0).map((goal) => `${goal.label} ${number(goal.remaining)}${goal.unit}`).join(", ");
  const heroText = !progress ? "오늘 읽은 한 쪽이 완주의 기록이 돼요."
    : progress.status === "COMPLETED" ? "완주를 축하해요!"
      : remainingText ? `완주까지 ${remainingText} 남았어요.` : "완주 기준을 모두 채웠어요.";
  const unread = notices.filter((notice) => !notice.read).length;
  const bookStatus = (status: LibraryBook["status"]) => statusInfo(status === "NO_RECORD" ? "DRAFT" : status);

  return <UserLayout active="home"><main className="home-page">
    {loadError && <p className="home-error" role="alert">{loadError}</p>}
    <div className="home-top">
      <AnnouncementBanner />
      <section className="home-hero"><img className="home-hero-image" src={homeMarathonImage} alt="책의 흔적을 남기며 결승선으로 달리는 사람" /><div className="home-hero-copy">
      <span className="home-tag">{progress?.course ? formatCourseName(progress.course) : "독서마라톤"}{progress?.course ? ` · ${formatCourseDistance(progress.course)}` : ""}</span>
      <h1>{name}님,<br />오늘도 한 쪽부터</h1>
      <p>{heroText}</p>
      <div className="home-actions"><Link to="/records/new" className="home-button light">독서기록 쓰기</Link><Link to="/register" className="home-button outline">도서 등록</Link></div>
      {unsubmitted > 0 && <Link to="/library?status=DRAFT" className="home-unsubmitted">제출하지 않은 서평 {unsubmitted}편이 남았어요 →</Link>}
      </div></section>
    </div>

    <section className="home-overview"><div className="home-section-intro"><h2>내 기록<br />한눈에</h2><p>{progress ? progress.course.name : "참가 신청 후 독서 기록 현황을 확인할 수 있어요."}</p>{progress && <><div className="home-progress-track"><i style={{ width: `${goalPercent}%` }} /><b style={{ left: `${goalPercent}%` }} /></div><div className="home-track-label"><span>진행률</span><span>{goalPercent}%</span></div><Link to="/course-change" className="home-text-link">코스 변경</Link></>}</div>
      <div className="home-metrics">
        <div><b>{progress ? number(progress.books.current) : "—"}<small>권</small></b><span>대출 권수{progress && progress.books.target > 0 && ` · 목표 ${number(progress.books.target)}권 (${progress.books.percent}%)`}</span></div>
        <div><b>{progress ? number(progress.reviews.current) : "—"}<small>편</small></b><span>서평{progress && progress.reviews.target > 0 && ` · 목표 ${number(progress.reviews.target)}편 (${progress.reviews.percent}%)`}</span></div>
        <div><b>{progress ? number(progress.pages.current) : "—"}<small>쪽</small></b><span>읽은 쪽수{progress && (progress.pages.target > 0 ? ` · 목표 ${number(progress.pages.target)}쪽 (${progress.pages.percent}%)` : ` · ${progress.readKm.toFixed(2)}km`)}</span></div>
        <div><b>{progress ? number(progress.completedBooks) : "—"}<small>권</small></b><span>완독 권수</span></div>
      </div>
    </section>

<section className="home-library">
  <div className="home-section-intro">
    <h2>내 서재</h2>
    <p>등록한 도서와 독서기록을 상태별로 모아 볼 수 있어요.</p>
    <Link to="/library" className="home-button dark">내 서재 전체 보기</Link>
  </div>
  <div className="home-carousel-wrap">
    <div className="home-book-carousel" ref={carousel}>
      {books.map((book, index) => {
        const status = bookStatus(book.status);
        const colors = [["#e8ddf0", "#4a2b6b"], ["#dcebe0", "#2f7d5f"], ["#e3ecdd", "#2f5a2a"]][index % 3];
        return (
          <Link to="/library" className="home-book" key={book.enrollmentBookId}>
            <HomeBookCover book={book} bg={colors[0]} fg={colors[1]}>
              <Chip k={status.chip}>{status.label}</Chip>
            </HomeBookCover>
            <b>{book.title}</b>
            <span>{book.author} · {status.label}</span>
          </Link>
        );
      })}
      {books.length === 0 && <p className="home-empty">등록한 도서가 없어요.</p>}
    </div>
    <div className="home-carousel-controls">
      <button type="button" aria-label="이전 도서" onClick={() => carousel.current?.scrollBy({ left: -220, behavior: "smooth" })}>
        <Icon n="chl" s={18} sw={1.8} />
      </button>
      <button type="button" aria-label="다음 도서" onClick={() => carousel.current?.scrollBy({ left: 220, behavior: "smooth" })}>
        <Icon n="chr" s={18} sw={1.8} />
      </button>
    </div>
  </div>
</section>

    <section className="home-steps"><div className="home-step-art"><Tower w={460} /><Link to="/rules" className="home-step-badge">대회 요강<br />보기</Link></div><div className="home-step-copy"><div><h2>이렇게<br />참여해요</h2><p>책을 읽고, 기록하고, 제출하는 과정을 한 곳에서 끝내요.</p></div><ul>{[
      ["camera", "도서 등록", "바코드 촬영이나 제목 검색으로 책 정보를 자동으로 채워요.", "/register"], ["pen", "독서기록 작성", "읽은 쪽과 글귀, 500자 이상 서평을 남겨요.", "/records/new"], ["send", "저장 · 서평 제출", "서평을 500자 이상 쓰면 제출해서 관리자 심사를 받아요.", "/library"], ["bell", "심사 결과 확인", "승인 · 보완요청 결과를 알림으로 받아요.", "/notifications"], ["award", "완주 인증서 · 상장", "기준을 채우면 관리자 승인 뒤 인증서를 받아요.", "/certificate"],
    ].map(([icon, title, description, href]) => <li key={title}><span className="home-step-icon"><Icon n={icon as IconName} s={22} sw={1.8} /></span><div><b>{title}</b><p>{description}</p></div><Link to={href} aria-label={`${title} 페이지로 이동`}><Icon n="arrow" s={18} sw={1.8} /></Link></li>)}</ul></div></section>

    <section className="home-feed"><div className="home-feed-card"><header><h2>최근 기록</h2><Link to="/library" className="home-text-link">모두 보기 →</Link></header><ul>{logs.slice(0, 4).map((log) => { const status = statusInfo(displayStatus(log.status, log.reviewLength)); return <li key={log.readingLogId ?? log.id}><Cover ch={log.bookTitle?.slice(0, 1) ?? "책"} src={log.coverUrl} /><div><b>{log.bookTitle}</b><span>{log.author ? `${log.author} · ` : ""}{log.startPage != null ? `${number(log.startPage)}–${number(log.endPage ?? log.startPage)}쪽 · ` : ""}{dateLabel(log.readDate)}</span></div><Chip k={status.chip}>{status.label}</Chip><Link to="/library" className="home-text-link">보기</Link></li>; })}{logs.length === 0 && <li className="home-empty">최근 독서 기록이 없어요.</li>}</ul></div><aside className="home-feed-card notices"><header><h2>알림</h2><Chip k="fix">새 알림 {unread}</Chip></header><ul>{notices.slice(0, 3).map((notice) => <li key={notice.id}><div><b>{notificationTitle(notice.type)}</b><span>{notice.message}</span></div>{!notice.read && <Chip k="fix">새 알림</Chip>}<Link to={notificationLink(notice) ?? "/notifications"} className="home-text-link" onClick={() => { if (!notice.read) void markNotificationsRead([notice.id]).catch(() => undefined); }}>보기</Link></li>)}{notices.length === 0 && <li className="home-empty">{noticesError ? "알림을 불러오지 못했어요." : "새 알림이 없어요."}</li>}</ul><Link to="/notifications" className="home-button dark full">알림 모두 보기</Link></aside></section>

    <section className="home-calendar"><div className="home-calendar-summary"><h2>{month}월,<br />읽은 날을 모았어요</h2><p>{calendar ? `${number(calendar.summary.pages)}쪽 · ${number(calendar.summary.books)}권 · 이달의 독서 기록이에요.` : "이번 달 독서 기록을 달력에서 확인해요."}</p><div><span>이번 달 독서 일수</span><b>{calendar ? `${calendar.summary.readDays}일` : "불러오는 중"}</b></div><div><span>이달의 쪽수</span><b>{calendar ? `${number(calendar.summary.pages)}쪽` : "—"}</b></div><div className="home-actions"><Link to="/calendar" className="home-button light">독서달력 보기</Link><Link to="/rules" className="home-button outline">대회 요강</Link></div></div><div className="home-calendar-grid">{["일", "월", "화", "수", "목", "금", "토"].map((day) => <b className="home-calendar-weekday" key={day}>{day}</b>)}{calendarDays}</div></section>
  </main></UserLayout>;
}
