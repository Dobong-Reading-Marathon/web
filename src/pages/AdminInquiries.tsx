import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminInquiries, type AdminInquiry } from "../api/adminInquiries";
import { faqCategoryLabel } from "../api/faqQuestions";
import AdminInquiryTabs from "../components/AdminInquiryTabs";
import AdminLayout from "../components/AdminLayout";
import Chip from "../components/Chip";
import { formatDateTime } from "../utils/formatDateTime";
import "./AdminInquiries.css";

type Filter = "waiting" | "answered" | "all";

const EMPTY_TEXT: Record<Filter, string> = {
  waiting: "답변을 기다리는 질문이 없어요.",
  answered: "아직 답변한 질문이 없어요.",
  all: "아직 들어온 질문이 없어요.",
};

// 관리자: 참가자가 남긴 질문 목록
export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [filter, setFilter] = useState<Filter>("waiting");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getAdminInquiries(controller.signal)
      .then((items) => { if (!controller.signal.aborted) setInquiries(items); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "질문 목록을 불러오지 못했어요.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const waiting = inquiries.filter((item) => !item.answered);
  const answered = inquiries.filter((item) => item.answered);
  const list = { waiting, answered, all: inquiries }[filter];
  const filters: Array<[Filter, string, number]> = [
    ["waiting", "답변 대기", waiting.length],
    ["answered", "답변 완료", answered.length],
    ["all", "전체", inquiries.length],
  ];

  return (
    <AdminLayout active="inquiries">
      <div className="admin-inquiry-page">
        <h1>질문 관리</h1>
        <AdminInquiryTabs active="inquiries" />

        <section className="admin-inquiry-card">
          <h2>참가자가 남긴 질문</h2>
          {loading ? <p className="admin-inquiry-empty" role="status">질문을 불러오는 중이에요…</p>
            : error ? <p className="admin-inquiry-error" role="alert">{error}</p>
              : <>
                <div className="admin-inquiry-filters" role="group" aria-label="답변 여부">
                  {filters.map(([value, label, count]) => (
                    <button
                      type="button"
                      key={value}
                      className={filter === value ? "is-active" : ""}
                      aria-pressed={filter === value}
                      onClick={() => setFilter(value)}
                    >
                      {label} {count}
                    </button>
                  ))}
                </div>
                {list.length === 0 ? <p className="admin-inquiry-empty">{EMPTY_TEXT[filter]}</p> : (
                  <ul className="admin-inquiry-list">
                    {list.map((item) => (
                      <li key={item.id}>
                        <Link to={`/admin/inquiries/${item.id}`}>
                          <span className="admin-inquiry-category">{faqCategoryLabel(item.category)}</span>
                          <span className="admin-inquiry-summary">
                            <b>{item.question}</b>
                            <small>{item.userName} · {formatDateTime(item.createdAt)}</small>
                          </span>
                          <Chip k={item.answered ? "ok" : "wait"}>{item.answered ? "답변 완료" : "답변 대기"}</Chip>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>}
        </section>
      </div>
    </AdminLayout>
  );
}
