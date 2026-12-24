import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import UserLayout from "../components/UserLayout";
import "./Notifications.css";

type NotificationItem = {
  id: number;
  readingLogId: number | null;
  type: "APPROVED" | "REVISION_REQUESTED" | string;
  message: string;
  read: boolean;
  createdAt: string;
};

type NotificationResponse = {
  unreadCount: number;
  notifications: NotificationItem[];
};

const EMPTY_RESPONSE: NotificationResponse = { unreadCount: 0, notifications: [] };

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
  return { label: "알림", className: "notice-waiting" };
}

export default function Notifications() {
  const [data, setData] = useState<NotificationResponse>(EMPTY_RESPONSE);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async (signal?: AbortSignal) => {
    const response = await apiFetch("/api/notifications", { signal });
    if (!response.ok) throw new Error("알림을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    const result = await response.json() as NotificationResponse;
    setData({
      unreadCount: Number(result.unreadCount) || 0,
      notifications: Array.isArray(result.notifications) ? result.notifications : [],
    });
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

  async function markAsRead(id: number) {
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      if (!response.ok) throw new Error("알림 읽음 처리에 실패했어요.");
      await loadNotifications();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "알림 읽음 처리에 실패했어요.");
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    const unread = data.notifications.filter((notice) => !notice.read);
    if (unread.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const responses = await Promise.all(unread.map((notice) =>
        apiFetch(`/api/notifications/${notice.id}/read`, { method: "PATCH" }),
      ));
      if (responses.some((response) => !response.ok)) throw new Error("일부 알림을 읽음 처리하지 못했어요. 다시 시도해 주세요.");
      await loadNotifications();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "알림 읽음 처리에 실패했어요.");
      await loadNotifications().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  return (
    <UserLayout active="">
      <main className="notifications-page">
        <section className="notifications-hero">
          <div className="notifications-hero-copy">
            <h1>알림</h1>
            <p>심사 결과 알림을 모아서 보여 드려요.</p>
            <button
              className="notifications-button notifications-button-light"
              type="button"
              onClick={markAllRead}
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
                  return (
                    <li className={`notification-item${notice.read ? "" : " is-unread"}`} key={notice.id}>
                      <span className={`unread-dot${notice.read ? " is-hidden" : ""}`} aria-hidden="true" />
                      <div className="notification-copy">
                        <h3>{type.label}{notice.readingLogId ? ` · 독서기록 ${notice.readingLogId}` : ""}</h3>
                        <p>{notice.message}</p>
                        <small>{formatDate(notice.createdAt)}</small>
                      </div>
                      <span className={`status-badge ${type.className}`}>{type.label}</span>
                      {!notice.read && (
                        <button
                          className="notification-read-button"
                          type="button"
                          onClick={() => void markAsRead(notice.id)}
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
            <p>관리자가 독서기록 심사를 완료하면 승인 또는 보완요청 알림이 여기에 표시돼요.</p>
            <p className="notifications-settings-note">알림 상태와 읽음 수는 서버에서 불러옵니다.</p>
          </aside>
        </div>
      </main>
    </UserLayout>
  );
}
