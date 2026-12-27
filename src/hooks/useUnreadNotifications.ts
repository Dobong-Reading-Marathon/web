import { useEffect, useState } from "react";
import { getNotifications, NOTIFICATIONS_CHANGED_EVENT } from "../api/notifications";

/**
 * 헤더 종 아이콘에 보여 줄 안 읽은 알림 수.
 * 화면을 옮길 때, 다른 탭에 있다가 돌아올 때, 알림을 읽음 처리했을 때 다시 불러옵니다.
 */
export default function useUnreadNotifications(): number {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let controller = new AbortController();

    function load() {
      controller.abort();
      controller = new AbortController();
      const { signal } = controller;
      getNotifications(signal, { quiet: true })
        .then((result) => { if (!signal.aborted) setUnreadCount(result.unreadCount); })
        .catch(() => { /* 알림 수를 못 불러와도 화면은 그대로 쓸 수 있게 둡니다. */ });
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") load();
    }

    load();
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, load);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      controller.abort();
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, load);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return unreadCount;
}
