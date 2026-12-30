import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getNotifications, markNotificationsRead, notificationLink, notificationTitle, type NotificationItem, type NotificationList,
} from "../api/notifications";
import UserLayout from "../components/UserLayout";
import "./Notifications.css";

const EMPTY_RESPONSE: NotificationList = { unreadCount: 0, notifications: [] };

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "날짜 정보 없음";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function typeLabel(type: NotificationItem["type"]) {
  if (type === "APPROVED") return { label: "승인", className: "notice-approved" };
  if (type === "REVISION_REQUESTED") return { label: "보완요청", className: "notice-revision" };
  if (type === "COMPLETION_APPROVED") return { label: "완주", className: "notice-approved" };
  if (type === "INQUIRY_ANSWERED") return { label: "답변", className: "notice-approved" };
  return { label: "알림", className: "notice-waiting" };
}

export default function Notifications() {
  const [data, setData] = useState<NotificationList>(EMPTY_RESPONSE);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async (signal?: AbortSignal) => {
    const result = await getNotifications(signal);
    if (!signal?.aborted) setData(result);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadNotifications(controller.signal)
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) setError(loadError instanceof Error ? loadError.message : "알림을 불러오지 못했어요.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadNotifications]);

  // 다른 탭에 있다가 돌아오면 목록도 다시 불러와 종 숫자와 맞춥니다. 실패하면 보던 목록을 그대로 둡니다.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    function handleVisibility() {
      if (document.visibilityState !== "visible") return;
      getNotifications(signal, { quiet: true })
        .then((result) => {
          if (signal.aborted) return;
          setData(result);
          setError("");
        })
        .catch(() => undefined);
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  async function markAsRead(ids: number[]) {
    if (ids.length === 0) return;
    setBusy(true);
    setError("");
    try {
      await markNotificationsRead(ids);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "알림 읽음 처리에 실패했어요.");
    }
    // 일부만 성공했을 수도 있어 서버 값으로 다시 맞춥니다.
    await loadNotifications().catch(() => {
      setError("알림 목록을 새로 불러오지 못했어요. 화면을 새로고침해 주세요.");
    });
    setBusy(false);
  }

  // 알림을 눌러 기록으로 이동할 때는 기다리지 않고 읽음 처리만 보냅니다.
  function readOnOpen(notice: NotificationItem) {
    if (!notice.read) void markNotificationsRead([notice.id]).catch(() => undefined);
  }

  return (
    <UserLayout active="">
      <main className="notifications-page">
        <section className="notifications-hero">
          <div className="notifications-hero-copy">
            <h1>알림</h1>
            <p>심사 결과, 완주 승인, 질문 답변 알림을 모아서 보여 드려요.</p>
            <button
              className="notifications-button notifications-button-light"
              type="button"
              onClick={() => void markAsRead(data.notifications.filter((notice) => !notice.read).map((notice) => notice.id))}
              disabled={busy || data.unreadCount === 0}
            >
              모두 읽음
            </button>
          </div>
          <div className="notifications-hero-art" aria-hidden="true">
            <span className="notifications-art-building notifications-art-back" />
            <span className="notifications-art-building notifications-art-front" />
            <span className="notifications-art-building notifications-art-small" />
          </div>
        </section>

        <div className="notifications-content">
          <section className="notifications-panel notifications-list-panel">
            <div className="notifications-panel-heading">
              <h2>최근 알림</h2>
              <span className="notifications-new-count">새 알림 {data.unreadCount}</span>
            </div>

            {error && <p className="notifications-error" role="alert">{error}</p>}
            {loading ? (
              <p className="notifications-empty" role="status">알림을 불러오는 중이에요.</p>
            ) : data.notifications.length > 0 ? (
              <ul className="notification-list">
                {data.notifications.map((notice) => {
                  const type = typeLabel(notice.type);
                  const link = notificationLink(notice);
                  return (
                    <li className={`notification-item${notice.read ? "" : " is-unread"}`} key={notice.id}>
                      <span className={`unread-dot${notice.read ? " is-hidden" : ""}`} aria-hidden="true" />
                      <div className="notification-copy">
                        <h3>{notificationTitle(notice.type)}</h3>
                        <p>{notice.message}</p>
                        <small>{formatDate(notice.createdAt)}</small>
                        {link && <Link to={link} className="notification-open-link" onClick={() => readOnOpen(notice)}>{notice.type === "INQUIRY_ANSWERED" ? "답변 보기" : "기록 보기"} →</Link>}
                      </div>
                      <span className={`status-badge ${type.className}`}>{type.label}</span>
                      {!notice.read && (
                        <button
                          className="notification-read-button"
                          type="button"
                          onClick={() => void markAsRead([notice.id])}
                          disabled={busy}
                        >
                          읽음
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="notifications-empty">표시할 알림이 없어요.</p>
            )}
          </section>

          <aside className="notifications-panel notifications-settings-panel">
            <h2>알림 안내</h2>
            <p>관리자가 독서기록 심사를 완료하면 승인 또는 보완요청 알림이, 완주를 승인하면 완주 알림이, 질문에 답변하면 답변 알림이 여기에 표시돼요.</p>
            <p className="notifications-settings-note">알림 상태와 읽음 수는 서버에서 불러옵니다.</p>
          </aside>
        </div>
      </main>
    </UserLayout>
  );
}
