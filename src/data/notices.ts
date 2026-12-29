export interface NoticeItem {
  id: string;
  category: string;
  title: string;
  date: string;
  content: string[];
}

// 화면 흐름 확인용 더미 공지입니다. 실제 공지 API 연결 전까지 사용합니다.
export const notices: NoticeItem[] = [
  {
    id: "2027-marathon-guide",
    category: "대회 안내",
    title: "2027 도봉 독서마라톤 안내",
    date: "2026-12-27",
    content: [
      "2027 도봉 독서마라톤 대회 안내를 확인해 주세요.",
      "운영 기간과 참가 신청 일정, 코스별 완주 기준은 대회 요강에서 확인할 수 있습니다.",
      "이 공지는 화면 확인을 위해 등록한 더미 공지입니다.",
    ],
  },
  {
    id: "reading-record-guide",
    category: "이용 안내",
    title: "독서기록 작성 방법 안내",
    date: "2026-12-20",
    content: [
      "읽은 날짜와 쪽수를 기록하고, 책을 다 읽은 뒤 독서 소감을 남겨 주세요.",
      "서평을 제출하면 관리자 심사 결과를 알림에서 확인할 수 있습니다.",
      "이 공지는 화면 확인을 위해 등록한 더미 공지입니다.",
    ],
  },
  {
    id: "library-service-info",
    category: "서비스 안내",
    title: "도봉 독서마라톤 서비스 이용 안내",
    date: "2026-12-12",
    content: [
      "내 서재에서 책과 독서기록을 관리하고, 독서달력에서 기록 현황을 확인할 수 있습니다.",
      "문의가 있으면 도봉도서관 담당자에게 연락해 주세요.",
      "이 공지는 화면 확인을 위해 등록한 더미 공지입니다.",
    ],
  },
];

export const latestNotice = notices[0];

export function findNotice(id: string | undefined): NoticeItem | undefined {
  return notices.find((notice) => notice.id === id);
}

export function formatNoticeDate(value: string): string {
  const [year, month, day] = value.split("-");
  return `${year}.${month}.${day}`;
}
