import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Chip from "../components/Chip";
import Cover from "../components/Cover";
import Icon from "../components/Icon";
import Tower from "../components/Tower";
import UserLayout from "../components/UserLayout";
import { getCurrentEnrollment } from "../api/enrollments";
import {
  getReadingCalendar,
  type CalendarDay,
  type CalendarLog,
  type ReadingCalendar,
} from "../api/calendar";
import { displayStatus } from "../constants/readingStatus";

/** 화면에 보여 줄 상태. 서평 500자 이상인 저장 기록은 임시저장(DRAFT). 응답에 reviewLength가 없으면 저장으로 봄 */
function logStatus(log: CalendarLog) {
  return displayStatus(log.status, log.reviewLength ?? 0);
}

function statusPresentation(status: string) {
  switch (status) {
    case "APPROVED": return { label: "승인", chip: "ok" as const };
    case "SAVED": return { label: "저장", chip: "ok" as const };
    case "SUBMITTED": return { label: "심사 대기", chip: "wait" as const };
    case "REVISION_REQUESTED": return { label: "보완요청", chip: "fix" as const };
    default: return { label: "임시저장", chip: "draft" as const };
  }
}

type ReviewTone = "draft" | "pending" | "approved" | "fix-requested";

/** 서평 기록의 칸 색. 일반 기록(서평 500자 미만인 저장 기록)은 색이 없음(null) */
function reviewTone(log: CalendarLog): ReviewTone | null {
  switch (logStatus(log)) {
    case "DRAFT": return "draft";
    case "SUBMITTED": return "pending";
    case "APPROVED": return "approved";
    case "REVISION_REQUESTED": return "fix-requested";
    default: return null;
  }
}

/** 모바일 칸의 점 색 클래스 (styles.css의 is-waiting / is-fix-requested / is-draft). 승인과 일반 기록은 기본 초록 */
const MOBILE_DOT_CLASS: Record<ReviewTone, string> = {
  draft: "is-draft",
  pending: "is-waiting",
  approved: "",
  "fix-requested": "is-fix-requested",
};

const REVIEW_LEGEND: Array<{ tone: ReviewTone; label: string }> = [
  { tone: "draft", label: "임시저장" },
  { tone: "pending", label: "심사 대기" },
  { tone: "approved", label: "승인" },
  { tone: "fix-requested", label: "보완요청" },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("ko-KR").format(value);
}

export default function Calendar() {
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [calendar, setCalendar] = useState<ReadingCalendar | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [noEnrollment, setNoEnrollment] = useState(false);
  const year = month.getFullYear();
  const monthNumber = month.getMonth() + 1;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setNoEnrollment(false);
    setCalendar(null);

    async function loadMonth() {
      try {
        const enrollment = await getCurrentEnrollment(controller.signal);
        if (!enrollment) {
          if (!controller.signal.aborted) {
            setNoEnrollment(true);
            setLoading(false);
          }
          return;
        }
        const monthData = await getReadingCalendar(year, monthNumber, controller.signal);
        if (!controller.signal.aborted) {
          setCalendar(monthData);
          setLoading(false);
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : "독서달력을 불러오지 못했습니다.");
        setLoading(false);
      }
    }

    void loadMonth();
    return () => controller.abort();
  }, [year, monthNumber]);

  const dayByDate = useMemo(() => new Map((calendar?.days ?? []).map((day) => [day.date, day])), [calendar]);
  const selectedKey = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(2, "0")}`;
  const selectedDay = dayByDate.get(selectedKey);
  const daysInMonth = new Date(year, month.getMonth() + 1, 0).getDate();
  const firstWeekday = new Date(year, month.getMonth(), 1).getDay();
  const calendarDays: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const today = new Date();
  const monthLabel = `${year}년 ${monthNumber}월`;
  const selectedLabel = `${selectedDate.getMonth() + 1}월 ${selectedDate.getDate()}일 ${"일월화수목금토"[selectedDate.getDay()]}요일`;
  const moveMonth = (amount: number) => {
    const nextMonth = new Date(year, month.getMonth() + amount, 1);
    setMonth(nextMonth);
    setSelectedDate(nextMonth);
  };
  const goToToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(now);
  };

  const renderLog = (log: CalendarLog) => {
    const status = statusPresentation(logStatus(log));
    return (
      <article key={log.readingLogId} className="reading-calendar-log">
        <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
          <Cover ch={log.bookTitle.slice(0, 1)} src={log.coverUrl} />
          <div>
            <h3 className="card-title">{log.bookTitle}</h3>
            <p className="text-small text-muted">읽은 쪽 {formatNumber(log.startPage)}–{formatNumber(log.endPage)}</p>
          </div>
          <Chip k={status.chip}>{status.label}</Chip>
        </div>
        {!log.counted && <p className="text-extra-small text-muted">대회 누적 쪽수에 포함되지 않은 기록이에요.</p>}
      </article>
    );
  };

  return (
    <UserLayout active="cal">
      <section className="content-section is-top">
        <div className="page-banner">
          <Tower w={380} />
          <div className="page-heading-row">
            <div>
              <h1 className="page-title">독서달력</h1>
              <p className="page-description">날짜를 누르면 그날의 기록을 볼 수 있어요.</p>
            </div>
          </div>
        </div>
        {error && <div className="content-card" role="alert">{error}</div>}
        {noEnrollment && <div className="content-card" role="status">현재 참가 중인 독서마라톤 정보가 없어요.</div>}
        {!noEnrollment && <>
          <div className="grid--three-columns calendar-summary-grid">
            <div className="content-card content-card--mint content-card--compact"><div className="metric"><span>이달의 독서 일수</span><b className="numeric-value">{loading ? "—" : `${calendar?.summary.readDays ?? 0}일`}</b><span>{monthLabel} 기준</span></div></div>
            <div className="content-card content-card--mint content-card--compact"><div className="metric"><span>이달에 읽은 책</span><b className="numeric-value">{loading ? "—" : `${formatNumber(calendar?.summary.books ?? 0)}권`}</b><span>월간 요약 기준</span></div></div>
            <div className="content-card content-card--mint content-card--compact"><div className="metric"><span>이달의 쪽수</span><b className="numeric-value">{loading ? "—" : `${formatNumber(calendar?.summary.pages ?? 0)}쪽`}</b><span>{loading ? "" : `약 ${((calendar?.summary.pages ?? 0) / 1000).toFixed(2)}km`}</span></div></div>
          </div>
          {/* 달력은 한 줄 전체, 아래 줄에 월별 독서 요약(1) : 날짜 상세(3) */}
          <div className="calendar-layout">
            <div className="content-card">
              <div className="space-between-row">
                <div className="action-group">
                  <button type="button" onClick={() => moveMonth(-1)} className="icon-button" aria-label="이전 달"><Icon n="chl" s={18} sw={1.8} /></button>
                  <h2 className="section-title">{monthLabel}</h2>
                  <button type="button" onClick={() => moveMonth(1)} className="icon-button" aria-label="다음 달"><Icon n="chr" s={18} sw={1.8} /></button>
                </div>
                <button type="button" onClick={goToToday} className="button is-small">오늘</button>
              </div>
              <div className="calendar-grid">
                {["일", "월", "화", "수", "목", "금", "토"].map((weekday) => <div className="calendar-weekday" key={weekday}>{weekday}</div>)}
                {calendarDays.map((day, index) => {
                  if (day === null) return <div className="calendar-day is-empty" key={`empty-${index}`} />;
                  const date = new Date(year, month.getMonth(), day);
                  const isSelected = date.toDateString() === selectedDate.toDateString();
                  const isToday = date.toDateString() === today.toDateString();
                  const key = `${year}-${String(monthNumber).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                  const entry: CalendarDay | undefined = dayByDate.get(key);
                  // 모바일 점 색: 그날 첫 번째 서평 기록의 상태. 서평이 없으면 기본 초록
                  const firstTone = entry?.logs.map(reviewTone).find((tone) => tone !== null);
                  const dotClass = firstTone ? MOBILE_DOT_CLASS[firstTone] : "";
                  return <button type="button" key={day} className={`calendar-day${entry ? " has-entry" : ""}${dotClass ? ` ${dotClass}` : ""}${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`} aria-pressed={isSelected} aria-label={`${monthNumber}월 ${day}일${entry ? `, ${entry.logs.length}개 기록, ${entry.pages}쪽` : ""}${isToday ? " 오늘" : ""}`} onClick={() => setSelectedDate(date)}>
                    <b className="calendar-day-number">{day}{isToday && <i className="calendar-day-today"> · 오늘</i>}</b>
                    {entry?.logs.slice(0, 2).map((log) => {
                      const tone = reviewTone(log);
                      const label = tone ? ` · 서평 ${statusPresentation(logStatus(log)).label}` : "";
                      return <span key={log.readingLogId} className={`calendar-day-title${tone ? ` is-review is-${tone}` : ""}`} title={`${log.bookTitle}${label} · ${log.startPage}–${log.endPage}쪽`}>{log.bookTitle}</span>;
                    })}
                    {!!entry && entry.logs.length > 2 && <span className="calendar-day-more">외 {entry.logs.length - 2}건</span>}
                  </button>;
                })}
              </div>
              <div className="chip-list calendar-legend" style={{ alignItems: "center" }}>
                <span className="calendar-day-title is-plain text-small">일반 기록</span>
                <span className="text-small">서평</span>
                {REVIEW_LEGEND.map((item) => <span key={item.tone} className={`calendar-day-title is-review is-${item.tone} text-small`}>{item.label}</span>)}
              </div>
              <p className="text-extra-small text-muted">흰색은 일반 기록, 색이 있는 것은 서평이에요. 날짜를 누르면 읽은 쪽을 볼 수 있어요.</p>
              {loading && <p className="text-muted" role="status">독서달력을 불러오는 중이에요.</p>}
            </div>
            <div className="calendar-detail-row">
              <div className="content-card content-card--mint calendar-month-summary">
                <div className="content-card-header"><h2 className="card-title">월별 독서 요약</h2></div>
                <div className="data-row" style={{ justifyContent: "space-between" }}><b>{monthNumber}월</b><span className="text-muted">{loading ? "불러오는 중" : `${calendar?.summary.readDays ?? 0}일 · ${calendar?.summary.books ?? 0}권 · ${formatNumber(calendar?.summary.pages ?? 0)}쪽`}</span></div>
                <p className="text-extra-small text-muted">달력 기록은 임시저장·제출 상태와 관계없이 표시돼요. 대회 누적 쪽수 반영 여부는 각 기록의 상태와 집계 여부를 따릅니다.</p>
              </div>
              <div className="content-card calendar-day-detail">
                <div className="content-card-header"><h2 className="card-title">{selectedLabel}</h2></div>
                {loading ? <p className="text-muted">기록을 불러오는 중이에요.</p> : selectedDay?.logs.length ? <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{selectedDay.logs.map(renderLog)}</div> : <p className="text-muted">선택한 날짜에 등록된 독서 기록이 없어요.</p>}
                {!loading && <div className="action-group"><Link to={`/records/new?date=${selectedKey}`} className="button">이날 기록 추가</Link></div>}
              </div>
            </div>
          </div>
        </>}
      </section>
    </UserLayout>
  );
}
