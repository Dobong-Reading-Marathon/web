import { useEffect, useState, type FormEvent } from "react";
import { AdminRequestError, enrollExistingMember, getAdminFamilyLeaders, registerOfflineMember, type AdminParticipant, type FamilyRole, type OfflineEnrollmentResult } from "../api/admin";
import type { CurrentRound } from "../api/currentRound";
import { formatPhone } from "../utils/phone";
import Icon from "../components/Icon";

type Mode = "NEW" | "EXISTING";
const dateTime = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" });

/** 오프라인 접수자 등록 (F-0805). 새 회원은 회원 생성과 참가 신청을 한 번에, 기존 회원은 참가 신청만 */
export default function AdminOfflineRegister({ round, onClose, onRegistered }: { round: CurrentRound; onClose: () => void; onRegistered: () => void }) {
  const [mode, setMode] = useState<Mode>("NEW");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [memberNo, setMemberNo] = useState("");
  const [loginId, setLoginId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [familyRole, setFamilyRole] = useState<FamilyRole | "">("");
  const [leaderId, setLeaderId] = useState("");
  const [leaders, setLeaders] = useState<{ courseId: number; items: AdminParticipant[] } | null>(null);
  const [consent, setConsent] = useState(false);
  const [adult, setAdult] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<OfflineEnrollmentResult | null>(null);

  const course = round.courses.find((item) => String(item.id) === courseId) ?? null;
  const needsLeader = Boolean(course?.family) && familyRole === "MEMBER";
  const leaderCourseId = needsLeader && course ? course.id : null;
  const leaderItems = leaders && leaders.courseId === leaderCourseId ? leaders.items : null;

  useEffect(() => {
    if (leaderCourseId === null) return;
    const controller = new AbortController();
    getAdminFamilyLeaders(round.id, leaderCourseId, controller.signal)
      .then((items) => { if (!controller.signal.aborted) setLeaders({ courseId: leaderCourseId, items }); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "가족 대표 목록을 불러오지 못했습니다."); });
    return () => controller.abort();
  }, [round.id, leaderCourseId]);

  function changeMode(next: Mode) { setMode(next); setError(""); }

  function reset() {
    setMode("NEW"); setName(""); setPhone(""); setMemberNo(""); setLoginId(""); setCourseId(""); setFamilyRole(""); setLeaderId("");
    setLeaders(null); setConsent(false); setAdult(false); setError(""); setResult(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!course || saving) return;
    const common = {
      name: name.trim(), phone: phone.trim(), loanMemberNo: memberNo.trim() || undefined, adultConfirmed: adult, courseId: course.id,
      ...(course.family && familyRole ? { familyRole } : {}),
      ...(needsLeader ? { familyLeaderEnrollmentId: Number(leaderId) } : {}),
    };
    setSaving(true); setError("");
    try {
      const saved = mode === "NEW"
        ? await registerOfflineMember(round.id, { ...common, loginId: loginId.trim() || undefined, writtenConsentConfirmed: consent })
        : await enrollExistingMember(round.id, common);
      setResult(saved);
      onRegistered();
    } catch (cause) {
      // 이미 가입한 번호면 입력한 값을 그대로 두고 기존 회원 등록으로 바꿔 준다
      if (cause instanceof AdminRequestError && cause.code === "PHONE_ALREADY_REGISTERED") setMode("EXISTING");
      setError(cause instanceof Error ? cause.message : "등록하지 못했습니다.");
    } finally { setSaving(false); }
  }

  return <section className="admin-participant-card offline-register-card" id="offline-register">
    <header><h2>오프라인 접수자 등록</h2>{!result && <button type="button" className="admin-card-close" disabled={saving} onClick={onClose} aria-label="오프라인 접수자 등록 닫기"><Icon n="x" s={16} /></button>}</header>
    {result ? <div className="offline-result" role="status">
      <h3>{result.name}님 등록 완료</h3>
      <dl>
        <div><dt>코스</dt><dd>{result.courseName}</dd></div>
        <div><dt>아이디</dt><dd><code>{result.loginId}</code></dd></div>
        {result.temporaryPassword && <div><dt>임시 비밀번호</dt><dd><code>{result.temporaryPassword}</code></dd></div>}
        {result.temporaryPasswordExpiresAt && <div><dt>유효 기간</dt><dd>{dateTime.format(new Date(result.temporaryPasswordExpiresAt))}까지</dd></div>}
      </dl>
      {result.temporaryPassword && <p>임시 비밀번호는 다시 볼 수 없습니다.</p>}
      <div className="offline-actions"><button type="button" className="admin-participant-button dark" onClick={onClose}>확인</button><button type="button" className="admin-participant-button outline" onClick={reset}>이어서 등록</button></div>
    </div> : <>
      <div className="offline-mode" role="group" aria-label="회원 구분">{([["NEW", "새 회원"], ["EXISTING", "기존 회원"]] as const).map(([value, label]) => <button type="button" key={value} aria-pressed={mode === value} className={mode === value ? "is-active" : ""} onClick={() => changeMode(value)}>{label}</button>)}</div>
      {error && <p className="admin-inline-error" role="alert">{error}</p>}
      <form onSubmit={(event) => void handleSubmit(event)}>
        <label>이름 <small>필수</small><input required maxLength={50} autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>전화번호 <small>필수</small><input required type="tel" maxLength={20} autoComplete="off" placeholder="010-0000-0000" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
        <label>대출회원번호 <small>{mode === "NEW" ? "필수" : "없는 회원만"}</small><input required={mode === "NEW"} inputMode="numeric" maxLength={20} pattern="[0-9]*" title="숫자만 입력" autoComplete="off" value={memberNo} onChange={(event) => setMemberNo(event.target.value)} /></label>
        {mode === "NEW" && <label>아이디 <small>선택</small><input maxLength={20} autoComplete="off" placeholder="비우면 자동 생성" value={loginId} onChange={(event) => setLoginId(event.target.value)} /></label>}
        <label>코스 <small>필수</small><select required value={courseId} onChange={(event) => { setCourseId(event.target.value); setFamilyRole(""); setLeaderId(""); }}><option value="">코스 선택</option>{round.courses.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        {course?.family && <label>가족 역할 <small>필수</small><select required value={familyRole} onChange={(event) => { setFamilyRole(event.target.value as FamilyRole | ""); setLeaderId(""); }}><option value="">역할 선택</option><option value="LEADER">대표</option><option value="MEMBER">구성원</option></select></label>}
        {needsLeader && <label>가족 대표 <small>필수</small><select required value={leaderId} disabled={!leaderItems} onChange={(event) => setLeaderId(event.target.value)}><option value="">{!leaderItems ? "불러오는 중" : leaderItems.length ? "대표 선택" : "등록된 대표 없음"}</option>{leaderItems?.map((item) => <option value={item.enrollmentId} key={item.enrollmentId}>{item.name} · {formatPhone(item.phone)}</option>)}</select></label>}
        <div className="offline-checks">
          {mode === "NEW" && <label><input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} />개인정보 서면 동의 확인</label>}
          <label><input type="checkbox" required checked={adult} onChange={(event) => setAdult(event.target.checked)} />만 19세 이상 확인</label>
        </div>
        <div className="offline-actions"><button type="submit" className="admin-participant-button dark" disabled={saving}>{saving ? "등록 중" : "등록"}</button></div>
      </form>
    </>}
  </section>;
}
