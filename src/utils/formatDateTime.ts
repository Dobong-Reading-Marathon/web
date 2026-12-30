// 서버 시각을 "2026년 12월 30일 14:05" 모양으로 바꾸기
export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "날짜 정보 없음";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric", month: "long", day: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    timeZone: "Asia/Seoul",
  }).format(date);
}
