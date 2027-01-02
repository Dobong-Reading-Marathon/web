import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Chip from "../components/Chip";
import Cover from "../components/Cover";
import Icon from "../components/Icon";
import UserLayout from "../components/UserLayout";
import calendarBanner from "../assets/calendar-banner.png";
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
    // 일반 쪽수 기록: 달력 칸의 흰 알약과 맞춰 흰색 칩
    case "SAVED": return { label: "저장", chip: "line" as const };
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

/** 모바일 칸에 찍는 점의 최대 개수. 넘으면 "+" */
const MAX_MOBILE_DOTS = 3;

function formatNumber(value: number) {
  return new Intl.NumberFormat("ko-KR").format(value);
}

export default function Calendar() {
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  // 상세를 연 날짜 (이 달의 일). 처음에는 닫힘(null)
  const [openDay, setOpenDay] = useState<number | null>(null);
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

  // 상세가 열리면 화면 밖으로 잘리지 않게 필요한 만큼만 스크롤
  useEffect(() => {
    if (openDay !== null) document.getElementById("calendar-day-detail")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [openDay]);

  const dayByDate = useMemo(() => new Map((calendar?.days ?? []).map((day) => [day.date, day])), [calendar]);
  const dateKey = (day: number) => `${year}-${String(monthNumber).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const daysInMonth = new Date(year, month.getMonth() + 1, 0).getDate();
  const firstWeekday = new Date(year, month.getMonth(), 1).getDay();
  const calendarDays: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    // 마지막 주 남는 자리를 빈 칸으로 채워 흰 칸 영역을 직사각형으로
    ...Array.from({ length: (7 - ((firstWeekday + daysInMonth) % 7)) % 7 }, () => null),
  ];
  const today = new Date();
  const monthLabel = `${year}년 ${monthNumber}월`;
  // 상세는 연 날짜가 있는 주의 마지막 칸(토요일, 마지막 주는 말일) 다음에 넣음
  const openIndex = openDay === null ? -1 : firstWeekday + openDay - 1;
  // 안쪽 구분 선만 긋기 위해 마지막 열·마지막 줄 칸을 표시 (바깥 테두리는 없음)
  const lastRowStart = Math.floor((calendarDays.length - 1) / 7) * 7;
  const edgeClass = (index: number) => `${index % 7 === 6 || index === calendarDays.length - 1 ? " is-col-last" : ""}${index >= lastRowStart ? " is-row-last" : ""}${index === 0 ? " is-corner-tl" : ""}${index === 6 ? " is-corner-tr" : ""}${index === lastRowStart ? " is-corner-bl" : ""}${index === calendarDays.length - 1 ? " is-corner-br" : ""}`;
  const detailAfterIndex = openIndex < 0 ? -1 : Math.min(Math.floor(openIndex / 7) * 7 + 6, calendarDays.length - 1);
  const moveMonth = (amount: number) => {
    setMonth(new Date(year, month.getMonth() + amount, 1));
    setOpenDay(null);
  };
  const goToToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setOpenDay(null);
  };
  // 같은 날짜를 다시 누르면 닫음
  const toggleDay = (day: number) => setOpenDay((current) => (current === day ? null : day));

  const renderDetail = (day: number) => {
    const date = new Date(year, month.getMonth(), day);
    const label = `${monthNumber}월 ${day}일 ${"일월화수목금토"[date.getDay()]}요일`;
    const entry = dayByDate.get(dateKey(day));
    return (
      <div key="detail" id="calendar-day-detail" className="calendar-inline-detail" role="region" aria-label={`${label} 기록`}>
        <div className="calendar-inline-detail-box">
        <div className="calendar-inline-detail-header">
          <h3 className="card-title">{label}</h3>
          <button type="button" onClick={() => setOpenDay(null)} className="calendar-inline-detail-close"><Icon n="x" s={14} sw={2} />닫기</button>
        </div>
        {entry?.logs.length
          ? <div className="calendar-inline-detail-logs">{entry.logs.map(renderLog)}</div>
          : <p className="text-muted calendar-inline-detail-empty">이날 등록된 독서 기록이 없어요.</p>}
        <div className="action-group calendar-inline-detail-actions"><Link to={`/records/new?date=${dateKey(day)}`} className="button">이날 기록 추가</Link></div>
        </div>
      </div>
    );
  };

  const renderLog = (log: CalendarLog) => {
    const status = statusPresentation(logStatus(log));
    return (
      <article key={log.readingLogId} className="reading-calendar-log">
        <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
          <Cover ch={log.bookTitle.slice(0, 1)} src={log.coverUrl} />
          {/* 제목은 위 줄, 상태 칩과 읽은 쪽은 아래 한 줄 */}
          <div className="calendar-log-text">
            <h3 className="card-title">{log.bookTitle}</h3>
            <div className="calendar-log-meta">
              <Chip k={status.chip}>{status.label}</Chip>
              <p className="text-small text-muted">읽은 쪽 {formatNumber(log.startPage)}–{formatNumber(log.endPage)}</p>
            </div>
          </div>
        </div>
        {!log.counted && <p className="text-extra-small text-muted">대회 누적 쪽수에 포함되지 않은 기록이에요.</p>}
      </article>
    );
  };

  return (
    <UserLayout active="cal">
      <section className="content-section is-top">
        <div className="page-banner page-banner--centered">
          <img src={calendarBanner} alt="" aria-hidden="true" className="decorative-illustration banner-icon" />
          <div className="page-heading-row">
            <div>
              <h1 className="page-title">독서달력</h1>
              <p className="page-description">날짜를 눌러 그날의 독서기록을 확인해 보세요.</p>
            </div>
          </div>
        </div>
        {error && <div className="content-card" role="alert">{error}</div>}
        {noEnrollment && <div className="content-card" role="status">현재 참가 중인 독서마라톤 정보가 없어요.</div>}
        {!noEnrollment && <div className="calendar-page-body">
          <div className="grid--three-columns calendar-summary-grid">
            <div className="content-card content-card--mint content-card--compact"><div className="metric"><span>이달의 독서 일수</span><b className="numeric-value">{loading ? "—" : `${calendar?.summary.readDays ?? 0}일`}</b><span>{monthLabel} 기준</span></div></div>
            <div className="content-card content-card--mint content-card--compact"><div className="metric"><span>이달에 읽은 책</span><b className="numeric-value">{loading ? "—" : `${formatNumber(calendar?.summary.books ?? 0)}권`}</b><span>월간 요약 기준</span></div></div>
            <div className="content-card content-card--mint content-card--compact"><div className="metric"><span>이달의 쪽수</span><b className="numeric-value">{loading ? "—" : `${formatNumber(calendar?.summary.pages ?? 0)}쪽`}</b><span>{loading ? "" : `약 ${((calendar?.summary.pages ?? 0) / 1000).toFixed(2)}km`}</span></div></div>
          </div>
          {/* 달력은 한 줄 전체. 날짜를 누르면 그 주 바로 아래에 상세가 열림 */}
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
                {calendarDays.flatMap((day, index) => {
                  const detail = index === detailAfterIndex && openDay !== null ? [renderDetail(openDay)] : [];
                  if (day === null) return [<div className={`calendar-day is-empty${edgeClass(index)}`} key={`empty-${index}`} />, ...detail];
                  const date = new Date(year, month.getMonth(), day);
                  const isSelected = day === openDay;
                  const isToday = date.toDateString() === today.toDateString();
                  const entry: CalendarDay | undefined = dayByDate.get(dateKey(day));
                  return [<button type="button" key={day} className={`calendar-day${edgeClass(index)}${entry ? " has-entry" : ""}${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`} aria-expanded={isSelected} aria-controls={isSelected ? "calendar-day-detail" : undefined} aria-label={`${monthNumber}월 ${day}일${entry ? `, ${entry.logs.length}개 기록, ${entry.pages}쪽` : ""}${isToday ? " 오늘" : ""}`} onClick={() => toggleDay(day)}>
                    <b className="calendar-day-number">{day}{isToday && <i className="calendar-day-today"> · 오늘</i>}</b>
                    {entry?.logs.slice(0, 2).map((log) => {
                      const tone = reviewTone(log);
                      const label = tone ? ` · 서평 ${statusPresentation(logStatus(log)).label}` : "";
                      return <span key={log.readingLogId} className={`calendar-day-title${tone ? ` is-review is-${tone}` : ""}`} title={`${log.bookTitle}${label} · ${log.startPage}–${log.endPage}쪽`}>{log.bookTitle}</span>;
                    })}
                    {!!entry && entry.logs.length > 2 && <span className="calendar-day-more">외 {entry.logs.length - 2}건</span>}
                    {/* 모바일: 기록 하나에 점 하나. 일반 기록은 흰 점, 서평은 상태 색 */}
                    {!!entry && <i className="calendar-day-dots" aria-hidden="true">
                      {entry.logs.slice(0, MAX_MOBILE_DOTS).map((log) => <i key={log.readingLogId} className={`calendar-day-dot is-${reviewTone(log) ?? "plain"}`} />)}
                      {entry.logs.length > MAX_MOBILE_DOTS && <i className="calendar-day-dot-more">+</i>}
                    </i>}
                  </button>, ...detail];
                })}
              </div>
              {loading && <p className="text-muted" role="status">독서달력을 불러오는 중이에요.</p>}
            </div>
          </div>
        </div>}
      </section>
    </UserLayout>
  );
}
