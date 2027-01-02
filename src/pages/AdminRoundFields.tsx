import type { CourseDraft, PeriodDraft } from "../utils/roundForm";

/** 운영·신청 기간과 시상 안내 입력칸. 새 회차와 회차 수정이 같이 쓴다 */
export function PeriodFields({ value, disabled, onChange }: { value: PeriodDraft; disabled?: boolean; onChange: (value: PeriodDraft) => void }) {
  const date = (key: "startDate" | "endDate" | "applyStart" | "applyEnd", label: string) =>
    <label>{label}<input required type="date" disabled={disabled} value={value[key]} onChange={(event) => onChange({ ...value, [key]: event.target.value })} /></label>;
  return <>
    <div className="admin-round-dates">{date("startDate", "운영 시작일")}{date("endDate", "운영 종료일")}{date("applyStart", "신청 시작일")}{date("applyEnd", "신청 마감일")}</div>
    <label>시상 안내<textarea rows={4} maxLength={1000} disabled={disabled} value={value.awardText} onChange={(event) => onChange({ ...value, awardText: event.target.value })} /></label>
  </>;
}

/** 코스 이름과 완주 기준 입력칸 */
export function CourseFields({ value, familyLocked, onChange }: { value: CourseDraft; familyLocked?: boolean; onChange: (value: CourseDraft) => void }) {
  const count = (key: "books" | "reviews" | "pages", label: string, max: number) =>
    <label>{label}<input required type="number" inputMode="numeric" min={0} max={max} step={1} value={value[key]} onChange={(event) => onChange({ ...value, [key]: event.target.value })} /></label>;
  return <>
    <label className="admin-course-name">코스 이름<input required maxLength={50} value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} /></label>
    {count("books", "대출 권수", 10000)}{count("reviews", "서평 편수", 10000)}{count("pages", "쪽수", 1000000)}
    <label className="admin-course-family"><input type="checkbox" disabled={familyLocked} checked={value.family} onChange={(event) => onChange({ ...value, family: event.target.checked })} />가족 코스</label>
  </>;
}
