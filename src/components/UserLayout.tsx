import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Icon, { type IconName } from "./Icon";
import logo from "../assets/logo.png";
import { getCurrentUser } from "../api/users";
import { logout } from "../api/auth";
import useUnreadNotifications from "../hooks/useUnreadNotifications";

export type UserNav = "home" | "lib" | "cal" | "search" | "my" | "rules" | "faq" | "";

const NAV: { key: UserNav; label: string; to: string; icon: IconName }[] = [
  { key: "home", label: "홈", to: "/", icon: "home" },
  { key: "lib", label: "내 서재", to: "/library", icon: "book" },
  { key: "cal", label: "독서달력", to: "/calendar", icon: "cal" },
  { key: "search", label: "검색", to: "/search", icon: "search" },
];

function UserHeader({ active }: { active: UserNav }) {
  const navigate = useNavigate();
  const [userName, setUserName] = useState("사용자");
  const unreadCount = useUnreadNotifications();
  const [loginId, setLoginId] = useState("");
  const [contentZoom, setContentZoom] = useState(() => {
    const saved = Number(localStorage.getItem("content-zoom"));
    return saved === 1 || saved === 2 ? saved : 0;
  });

  useEffect(() => {
    document.body.classList.toggle("content-zoomed", contentZoom > 0);
    document.body.classList.toggle("content-zoomed-more", contentZoom > 1);
    localStorage.setItem("content-zoom", String(contentZoom));
    return () => {
      document.body.classList.remove("content-zoomed", "content-zoomed-more");
    };
  }, [contentZoom]);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal)
      .then((user) => {
        setUserName(user.name?.trim() || "사용자");
        setLoginId(user.loginId?.trim() || "");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setUserName("사용자");
          setLoginId("");
        }
      });
    return () => controller.abort();
  }, []);

  async function handleLogout() {
    if (!window.confirm("로그아웃할까요?")) return;
    const pendingLogout = logout();
    navigate("/", { replace: true });
    try { await pendingLogout; } catch { /* The local session is cleared even when the server is unreachable. */ }
  }

  return (
    <header className="site-header">
      <Link className="site-brand" to="/">
        <img src={logo} alt="도봉도서관 로고" className="brand-logo" />
      </Link>
      <nav className="primary-navigation" aria-label="주요 메뉴">
        {NAV.map((n) => (
          <Link key={n.key} to={n.to} className={n.key === active ? "is-active" : ""}>
            <Icon n={n.icon} s={18} />
            {n.label}
          </Link>
        ))}
        <Link to="/rules" className={active === "rules" ? "is-active" : ""}>
          대회 요강
        </Link>
        <Link to="/faq" className={active === "faq" ? "is-active" : ""}>
          FAQ 게시판
        </Link>
      </nav>
      <div className="header-actions">
        <Link className="mobile-faq-link" to="/faq">FAQ</Link>
        <button
          className="content-zoom-button"
          type="button"
          aria-label={`화면 글자 크기: ${["기본", "크게", "더 크게"][contentZoom]}. 누르면 다음 크기로 변경`}
          onClick={() => setContentZoom((zoom) => (zoom + 1) % 3)}
        >
          글자 { ["기본", "크게", "더 크게"][contentZoom] }
        </button>
        <Link className="button button--primary is-small" to="/records/new">
          <Icon n="pen" s={16} />
          기록 쓰기
        </Link>
        <Link className="icon-button" to="/notifications" aria-label={unreadCount > 0 ? `알림, 안 읽은 알림 ${unreadCount}개` : "알림"}>
          <Icon n="bell" s={20} />
          {unreadCount > 0 && <b aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</b>}
        </Link>
        <Link className="profile-name" to="/my" aria-label={`${userName}님 마이페이지로 이동`}>
          <span className="avatar">{userName.slice(0, 1)}</span>
          <span className="profile-identity">{userName}님{loginId && <small>{loginId}</small>}</span>
        </Link>
        <button className="user-logout-button" type="button" onClick={() => void handleLogout()}>로그아웃</button>
      </div>
    </header>
  );
}

export function PlainHeader() {
  const { pathname } = useLocation();
  const [contentZoom, setContentZoom] = useState(() => {
    const saved = Number(localStorage.getItem("content-zoom"));
    return saved === 1 || saved === 2 ? saved : 0;
  });

  useEffect(() => {
    document.body.classList.toggle("content-zoomed", contentZoom > 0);
    document.body.classList.toggle("content-zoomed-more", contentZoom > 1);
    localStorage.setItem("content-zoom", String(contentZoom));
    return () => document.body.classList.remove("content-zoomed", "content-zoomed-more");
  }, [contentZoom]);

  return (
    <header className="site-header">
      <Link className="site-brand" to="/">
        <img src={logo} alt="도봉도서관 로고" className="brand-logo" />
      </Link>
      <nav className="primary-navigation" aria-label="주요 메뉴">
        <Link to="/rules">대회 요강</Link>
        <Link to="/faq">FAQ 게시판</Link>
      </nav>
      <div className="header-actions">
        <Link className="mobile-faq-link" to="/faq">FAQ</Link>
        <button
          className="content-zoom-button"
          type="button"
          aria-label={`화면 글자 크기: ${["기본", "크게", "더 크게"][contentZoom]}. 누르면 다음 크기로 변경`}
          onClick={() => setContentZoom((zoom) => (zoom + 1) % 3)}
        >
          글자 { ["기본", "크게", "더 크게"][contentZoom] }
        </button>
        {pathname !== "/login" && <Link className="user-login-button" to="/login">로그인</Link>}
      </div>
    </header>
  );
}

export function UserFooter({ showAdminLogin = false }: { showAdminLogin?: boolean }) {
  return (
    <footer className="site-footer">
      <span>도봉도서관 독서마라톤 · 문의는 도서관 담당자에게</span>
      <span className="site-footer-links">
        <Link to="/privacy-policy">개인정보 처리방침 전문 보기</Link>
        {showAdminLogin && <Link to="/admin/login" className="footer-admin-login-link">관리자 로그인</Link>}
      </span>
    </footer>
  );
}

export function TabBar({ active }: { active: UserNav }) {
  const tab = (key: UserNav, label: string, to: string, icon: IconName) => (
    <Link key={key} to={to} className={key === active ? "is-active" : ""}>
      <Icon n={icon} s={22} />
      {label}
    </Link>
  );
  return (
    <nav className="mobile-tab-bar" aria-label="하단 메뉴">
      {tab("lib", "내 서재", "/library", "book")}
      {tab("cal", "달력", "/calendar", "cal")}
      <Link className="quick-write-button" to="/records/new" aria-label="기록 쓰기">
        <Icon n="pen" s={24} />
      </Link>
      {tab("search", "검색", "/search", "search")}
      {tab("my", "My", "/my", "user")}
    </nav>
  );
}

type Props = { active?: UserNav; children: ReactNode };

/** 참가자 화면 공통 레이아웃 (헤더 + 본문 + 푸터 + 모바일 하단 탭) */
export default function UserLayout({ active = "", children }: Props) {
  return (
    <>
      <UserHeader active={active} />
      <div className="page-content">{children}</div>
      <UserFooter />
      <TabBar active={active} />
    </>
  );
}

/** 로그인·회원가입처럼 메뉴가 단순한 화면 */
export function PlainLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PlainHeader />
      <div className="page-content">{children}</div>
      <UserFooter showAdminLogin />
      <TabBar active="" />
    </>
  );
}
