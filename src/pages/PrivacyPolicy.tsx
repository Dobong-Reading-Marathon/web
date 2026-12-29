import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { getPrivacyPolicy, getPrivacyPolicyVersions, type PolicyBlock, type PrivacyPolicy, type PrivacyPolicyVersion } from "../api/privacyPolicy";
import { getCurrentUser } from "../api/users";
import { AUTH_STATE_CHANGED_EVENT } from "../api/client";
import Icon from "../components/Icon";
import UserLayout, { PlainLayout } from "../components/UserLayout";
import "./PrivacyPolicy.css";

function formatEffectiveDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric" }).format(date);
}

function PrivacyPolicyLayout({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let active = true;
    const checkLogin = () => {
      const controller = new AbortController();
      getCurrentUser(controller.signal)
        .then(() => { if (active) setIsLoggedIn(true); })
        .catch(() => { if (active) setIsLoggedIn(false); });
      return controller;
    };
    let controller = checkLogin();
    const onAuthChanged = () => {
      controller.abort();
      controller = checkLogin();
    };
    window.addEventListener(AUTH_STATE_CHANGED_EVENT, onAuthChanged);
    return () => {
      active = false;
      controller.abort();
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, onAuthChanged);
    };
  }, []);

  return isLoggedIn ? <UserLayout>{children}</UserLayout> : <PlainLayout>{children}</PlainLayout>;
}

function PolicyIcon({ name }: { name: string }) {
  const sources = [`/privacy-icons/${name}`, `/privacy-icons/${name}.svg`, `/privacy-icons/${name}.png`];
  const [sourceIndex, setSourceIndex] = useState(0);
  useEffect(() => setSourceIndex(0), [name]);
  if (sourceIndex >= sources.length) return null;
  return <img className="privacy-policy-icon" src={sources[sourceIndex]} alt="" aria-hidden="true" onError={() => setSourceIndex((index) => index + 1)} />;
}

function ArticleIconList({ icons }: { icons?: string[] }) {
  if (!icons?.length) return null;
  return <span className="privacy-article-icons" aria-hidden="true">{icons.map((icon) => <PolicyIcon key={icon} name={icon} />)}</span>;
}

function PolicyBlocks({ blocks, versions, onSelectVersion }: {
  blocks: PolicyBlock[];
  versions: PrivacyPolicyVersion[];
  onSelectVersion: (version: number) => void;
}) {
  return <div className="privacy-policy-blocks">
    {blocks.map((block, index) => {
      if (block.type === "paragraph") {
        return <p className="privacy-policy-paragraph" key={index}>{block.marker && <strong>{block.marker} </strong>}{block.text}</p>;
      }
      if (block.type === "item") {
        return <div className="privacy-policy-item" key={index}>{block.marker && <strong>{block.marker}</strong>}<p>{block.text}</p></div>;
      }
      if (block.type === "note") {
        return <aside className="privacy-policy-note" key={index}>{block.text}</aside>;
      }
      if (block.type === "article") {
        return <section className="privacy-policy-article" id={`policy-article-${index}`} key={index}>
          <ArticleIconList icons={block.icons} />
          <h2>{block.title}</h2>
        </section>;
      }
      if (block.type === "table") {
        return <div className="privacy-policy-table-wrap" key={index}><table className="privacy-policy-table">
          {block.columns.length > 0 && <thead><tr>{block.columns.map((column, columnIndex) => <th key={columnIndex}>{column}</th>)}</tr></thead>}
          <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
        </table></div>;
      }
      if (block.type === "labels") {
        return <section className="privacy-policy-labels" key={index}>
          {block.title && <h2>{block.title}</h2>}
          <ul>{block.items.map((item) => <li key={`${item.icon}-${item.text}`}><PolicyIcon name={item.icon} /><span>{item.text}</span></li>)}</ul>
        </section>;
      }
      if (block.type !== "previousVersions") return null;
      return <section className="privacy-policy-versions" key={index}>
        <h2>{block.title || "이전 개인정보 처리방침"}</h2>
        {versions.length === 0
          ? <p>이전 처리방침 목록을 불러오지 못했어요.</p>
          : <ul>{versions.map((version) => <li key={version.version}>
            <button type="button" onClick={() => onSelectVersion(version.version)}>
              버전 {version.version} · 시행일 {formatEffectiveDate(version.effectiveFrom)}{version.current ? " · 현재" : ""}
            </button>
          </li>)}</ul>}
      </section>;
    })}
  </div>;
}

export default function PrivacyPolicyPage() {
  const [policy, setPolicy] = useState<PrivacyPolicy | null>(null);
  const [versions, setVersions] = useState<PrivacyPolicyVersion[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [selectedVersion, setSelectedVersion] = useState<number | undefined>();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    Promise.all([getPrivacyPolicy(selectedVersion, controller.signal), getPrivacyPolicyVersions(controller.signal)])
      .then(([data, listedVersions]) => {
        if (controller.signal.aborted) return;
        setPolicy(data);
        setVersions(listedVersions);
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "개인정보 처리방침을 불러오지 못했습니다."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry, selectedVersion]);

  const articles = policy?.blocks.filter((block) => block.type === "article") ?? [];
  function selectVersion(version: number) {
    setSelectedVersion(version);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return <PrivacyPolicyLayout><main className="privacy-policy-page">
    <Link to="/" className="privacy-back-link"><Icon n="chl" s={16} /> 홈으로</Link>
    <header className="privacy-policy-heading"><span>도봉도서관 독서마라톤</span><h1>개인정보 처리방침</h1><p>수집하는 개인정보와 이용 목적, 보유 기간을 안내합니다.</p></header>
    {loading && <p className="privacy-policy-state" role="status">개인정보 처리방침을 불러오는 중이에요…</p>}
    {!loading && error && <div className="privacy-policy-error" role="alert"><p>{error}</p><button type="button" onClick={() => setRetry((value) => value + 1)}>다시 불러오기</button></div>}
    {!loading && policy && <>
      <div className="privacy-policy-meta"><span>시행일 <b>{formatEffectiveDate(policy.effectiveFrom)}</b></span><span>버전 <b>{policy.version}</b></span>{!policy.inEffect && <span className="privacy-policy-future">시행 예정</span>}</div>
      {articles.length > 0 && <nav className="privacy-policy-toc" aria-label="개인정보 처리방침 목차"><h2>목차</h2><ol>{articles.map((article, index) => article.type === "article" ? <li key={`${article.title}-${index}`}><a href={`#policy-article-${policy.blocks.indexOf(article)}`}>{article.title}</a></li> : null)}</ol></nav>}
      <PolicyBlocks blocks={policy.blocks} versions={versions} onSelectVersion={selectVersion} />
    </>}
  </main></PrivacyPolicyLayout>;
}
