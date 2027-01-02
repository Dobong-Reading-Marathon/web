import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PlainLayout } from "../components/UserLayout";
import { useNavigate } from "react-router-dom";
import { AuthApiError, getConsentForm, signup, type ConsentForm } from "../api/auth";
import { getPrivacyPolicy, type PrivacyPolicy } from "../api/privacyPolicy";
import { storeAuthToken } from "../api/client";
import "./Signup.css";

function normalizePhone(value: string) {
  return value.replace(/[\s.-]/g, "");
}

const SPECIAL_CHARACTERS = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";

function getSignupErrors(values: {
  loginId: string;
  phone: string;
  name: string;
  password: string;
  passwordConfirm: string;
  loanMemberNo: string;
  privacyAgreed: boolean;
  adultConfirmed: boolean;
}) {
  const errors: Record<string, string> = {};
  const normalizedLoginId = values.loginId.trim().toLowerCase();
  const normalizedPhone = normalizePhone(values.phone);
  const trimmedName = values.name.trim();
  const password = values.password;
  const hasSpecialCharacter = [...password].some((character) => SPECIAL_CHARACTERS.includes(character));

  if (!/^[a-z][a-z0-9_]{3,19}$/.test(normalizedLoginId)) {
    errors.loginId = "아이디는 영문으로 시작하는 영문·숫자·밑줄(_) 4~20자로 입력해 주세요.";
  } else if (/^(root|test|guest|staff|support|help|master|operator|webmaster|null|undefined|api)$/.test(normalizedLoginId) || /^(admin|manager|official|system|dobong|library|librarian)/.test(normalizedLoginId)) {
    errors.loginId = "사용할 수 없는 아이디예요.";
  }

  if (!/^01[016789]\d{7,8}$/.test(normalizedPhone)) {
    errors.phone = "휴대폰 번호 형식을 확인해 주세요.";
  }

  if (!trimmedName || trimmedName.length > 50 || /[<>]/.test(trimmedName)) {
    errors.name = "이름을 입력해 주세요. 이름은 50자 이내여야 해요.";
  }

  if (
    password.length < 8 ||
    password.length > 64 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password) ||
    !hasSpecialCharacter ||
    /\s/.test(password) ||
    (normalizedPhone.length >= 8 && password.includes(normalizedPhone.slice(-8)))
  ) {
    errors.password =
      "영문 대문자, 소문자, 숫자, 특수문자를 각각 1개 이상 포함해 8~64자로 입력해 주세요. 공백과 전화번호 뒤 8자리는 사용할 수 없어요.";
  }

  if (values.passwordConfirm !== password) {
    errors.passwordConfirm = "비밀번호가 일치하지 않아요.";
  }

  if (
    !values.loanMemberNo.trim() ||
    values.loanMemberNo.length > 30 ||
    !/^[A-Za-z0-9-]+$/.test(values.loanMemberNo.trim())
  ) {
    errors.loanMemberNo = "대출회원번호를 숫자, 영문, 하이픈으로 30자 이내 입력해 주세요.";
  }

  if (!values.privacyAgreed) {
    errors.privacyAgreed = "개인정보 수집·이용에 동의해 주세요.";
  }

  if (!values.adultConfirmed) {
    errors.adultConfirmed = "만 19세 이상 확인에 동의해 주세요.";
  }

  return errors;
}

export default function Signup() {
  const [loginId, setLoginId] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [loanMemberNo, setLoanMemberNo] = useState("");
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [reminderAgreed, setReminderAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [consentForm, setConsentForm] = useState<ConsentForm | null>(null);
  const [consentFormError, setConsentFormError] = useState("");
  const [privacyPolicy, setPrivacyPolicy] = useState<PrivacyPolicy | null>(null);
  const [privacyPolicyError, setPrivacyPolicyError] = useState("");
  const [privacyPolicyRetry, setPrivacyPolicyRetry] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const loadConsentForm = useCallback(async (signal?: AbortSignal) => {
    setConsentForm(null);
    setConsentFormError("");
    try {
      const form = await getConsentForm(signal);
      setConsentForm(form);
    } catch (error) {
      if (!signal?.aborted) {
        setConsentFormError(error instanceof Error ? error.message : "개인정보 수집·이용 동의문을 불러오지 못했어요.");
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadConsentForm(controller.signal);
    return () => controller.abort();
  }, [loadConsentForm]);

  useEffect(() => {
    const controller = new AbortController();
    setPrivacyPolicy(null);
    setPrivacyPolicyError("");
    getPrivacyPolicy(undefined, controller.signal)
      .then((policy) => {
        if (controller.signal.aborted) return;
        setPrivacyPolicy(policy);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setPrivacyPolicyError(error instanceof Error ? error.message : "개인정보 처리방침을 불러오지 못했어요.");
      });
    return () => controller.abort();
  }, [privacyPolicyRetry]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!consentForm || !privacyPolicy) {
      setMessage(consentFormError || privacyPolicyError || "개인정보 동의문과 처리방침을 불러오는 중이에요. 잠시 후 다시 시도해 주세요.");
      return;
    }

    const nextErrors = getSignupErrors({
      loginId,
      phone,
      name,
      password,
      passwordConfirm,
      loanMemberNo,
      privacyAgreed,
      adultConfirmed,
    });

    setErrors(nextErrors);
    setMessage("");

    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const session = await signup({
        loginId: loginId.trim().toLowerCase(),
        name: name.trim(),
        phone: normalizePhone(phone),
        password,
        loanMemberNo: loanMemberNo.trim(),
        privacyAgreed: true,
        adultConfirmed: true,
        reminderAgreed,
        consentFormVersion: consentForm.version,
        privacyPolicyVersion: privacyPolicy.version,
      });
      storeAuthToken(session.token, true);
      navigate("/join");
    } catch (error) {
      if (error instanceof AuthApiError) {
        if (error.code === "LOGIN_ID_TAKEN") {
          setErrors((current) => ({ ...current, loginId: "이미 사용 중인 아이디예요. 다른 아이디를 입력해 주세요." }));
          return;
        } else if (error.code === "PRIVACY_POLICY_OUTDATED" || error.code === "CONSENT_FORM_OUTDATED") {
          setPrivacyAgreed(false);
          setErrors((current) => ({ ...current, privacyAgreed: "변경된 처리방침을 확인하고 다시 동의해 주세요." }));
          await loadConsentForm();
          setPrivacyPolicyRetry((value) => value + 1);
        } else if (error.fieldErrors.length > 0) {
          setErrors((current) => ({
            ...current,
            ...Object.fromEntries(error.fieldErrors.map(({ field, message: fieldMessage }) => [field, fieldMessage])),
          }));
        }
      }
      setMessage(error instanceof Error ? error.message : "회원가입을 완료하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PlainLayout>
      <main className="auth-page signup-page">
        <section className="signup-hero">
          <div className="signup-hero-copy">
            <h1>회원가입</h1>
            <p>아이디, 이름, 전화번호를 입력하면 바로 시작할 수 있어요.</p>
          </div>
          <div className="signup-hero-art" aria-hidden="true">
            <span className="signup-building signup-building-back" />
            <span className="signup-building signup-building-front" />
            <span className="signup-building signup-building-small" />
          </div>
        </section>

        <div className="signup-content-layout">
          <section className="auth-panel signup-form-panel">
            <div className="auth-panel-heading">
              <h2>회원가입</h2>
              <span className="signup-small-badge">처음 참가</span>
            </div>

            <form className="signup-form" onSubmit={handleSubmit} noValidate>
              <label className="auth-field">
                <span>아이디 <b>필수</b></span>
                <input
                  type="text"
                  autoComplete="username"
                  maxLength={20}
                  value={loginId}
                  onChange={(event) => {
                    setLoginId(event.target.value);
                    setErrors((current) => ({ ...current, loginId: "" }));
                    setMessage("");
                  }}
                  aria-invalid={Boolean(errors.loginId)}
                  aria-describedby={errors.loginId ? "signup-loginid-error" : undefined}
                />
                <small className="signup-hint">영문으로 시작하는 영문, 숫자, 밑줄(_) 4~20자</small>
                {errors.loginId && <small className="signup-error" id="signup-loginid-error">{errors.loginId}</small>}
              </label>

              <label className="auth-field">
                <span>전화번호 <b>필수 · 본인 확인 및 비밀번호 안내용</b></span>
                <input
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setErrors((current) => ({ ...current, phone: "" }));
                    setMessage("");
                  }}
                  placeholder="010-0000-0000"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "signup-phone-error" : undefined}
                />
                {errors.phone && (
                  <small className="signup-error" id="signup-phone-error">
                    {errors.phone}
                  </small>
                )}
              </label>

              <label className="auth-field">
                <span>이름 <b>필수</b></span>
                <input
                  type="text"
                  autoComplete="name"
                  maxLength={50}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setErrors((current) => ({ ...current, name: "" }));
                    setMessage("");
                  }}
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && <small className="signup-error">{errors.name}</small>}
              </label>

              <label className="auth-field">
                <span>비밀번호 <b>필수</b></span>
                <input
                  type="password"
                  autoComplete="new-password"
                  maxLength={64}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setErrors((current) => ({ ...current, password: "" }));
                    setMessage("");
                  }}
                  aria-invalid={Boolean(errors.password)}
                />
                <small className="signup-hint">
                  영문 대문자·소문자, 숫자, 특수문자를 각각 1개 이상 포함해 8~64자. 공백과 전화번호 뒤 8자리는 넣을 수 없어요.
                </small>
                {errors.password && (
                  <small className="signup-error">{errors.password}</small>
                )}
              </label>

              <label className="auth-field">
                <span>비밀번호 확인 <b>필수</b></span>
                <input
                  type="password"
                  autoComplete="new-password"
                  maxLength={64}
                  value={passwordConfirm}
                  onChange={(event) => {
                    setPasswordConfirm(event.target.value);
                    setErrors((current) => ({
                      ...current,
                      passwordConfirm: "",
                    }));
                    setMessage("");
                  }}
                  aria-invalid={Boolean(errors.passwordConfirm)}
                />
                {errors.passwordConfirm && (
                  <small className="signup-error">
                    {errors.passwordConfirm}
                  </small>
                )}
              </label>

              <label className="auth-field">
                <span>대출회원번호 <b>필수</b></span>
                <input
                  type="text"
                  autoComplete="off"
                  maxLength={30}
                  value={loanMemberNo}
                  onChange={(event) => {
                    setLoanMemberNo(event.target.value);
                    setErrors((current) => ({ ...current, loanMemberNo: "" }));
                    setMessage("");
                  }}
                  aria-invalid={Boolean(errors.loanMemberNo)}
                />
                {errors.loanMemberNo && (
                  <small className="signup-error">{errors.loanMemberNo}</small>
                )}
              </label>

              <label className="signup-consent-row">
                <input
                  type="checkbox"
                  checked={adultConfirmed}
                  onChange={(event) => {
                    setAdultConfirmed(event.target.checked);
                    setErrors((current) => ({ ...current, adultConfirmed: "" }));
                    setMessage("");
                  }}
                  aria-invalid={Boolean(errors.adultConfirmed)}
                />
                <span className="signup-custom-checkbox" aria-hidden="true"><span className="signup-checkbox-mark">✓</span></span>
                <span className="signup-consent-copy">
                  <span><strong>만 19세 이상입니다</strong><em>필수</em></span>
                  <small>청소년(중·고등학생)은 청소년실 [청소년 독서 인증제]에 참여할 수 있어요.</small>
                </span>
              </label>
              {errors.adultConfirmed && <small className="signup-error">{errors.adultConfirmed}</small>}

              <label className="signup-consent-row">
                <input
                  type="checkbox"
                  checked={privacyAgreed}
                  onChange={(event) => {
                    setPrivacyAgreed(event.target.checked);
                    setErrors((current) => ({ ...current, privacyAgreed: "" }));
                    setMessage("");
                  }}
                />
                <span className="signup-custom-checkbox" aria-hidden="true"><span className="signup-checkbox-mark">✓</span></span>
                <span className="signup-consent-copy">
                  <span>
                    <strong>개인정보 수집·이용에 동의해요</strong>
                    <em>필수</em>
                  </span>
                  <small>
                    개인정보 수집·이용 동의문을 확인해 주세요.
                  </small>
                </span>
              </label>

              {errors.privacyAgreed && (
                <small className="signup-error">{errors.privacyAgreed}</small>
              )}

              <label className="signup-consent-row">
                <input
                  type="checkbox"
                  checked={reminderAgreed}
                  onChange={(event) => setReminderAgreed(event.target.checked)}
                />
                <span className="signup-custom-checkbox" aria-hidden="true"><span className="signup-checkbox-mark">✓</span></span>
                <span className="signup-consent-copy">
                  <span>
                    <strong>독서 독려 알림을 받을게요</strong>
                    <em className="optional">선택</em>
                  </span>
                  <small>
                    마지막 기록 후 10일이 지나면 참여를 권하는 알림을 보내요.
                  </small>
                </span>
              </label>

              {message && (
                <p className="signup-message" role="status">
                  {message}
                </p>
              )}

              <button className="signup-submit-button" type="submit" disabled={isSubmitting || !consentForm || !privacyPolicy}>
                {isSubmitting ? "가입 중…" : "가입하기"}
              </button>

              <p className="signup-form-note">
                가입이 완료되면 코스 선택·참가 신청으로 이동해요.
              </p>

              <Link className="signup-login-link" to="/login">
                이미 계정이 있나요? 로그인
              </Link>
            </form>
          </section>

          <div className="signup-privacy-stack">
          <aside className="auth-panel privacy-panel">
            <h2>개인정보 수집·이용 동의문</h2>
            <p className="privacy-intro">
              {consentForm
                ? `시행일 ${consentForm.effectiveFrom} · 버전 ${consentForm.version}. 내용을 확인하고 동의해 주세요.`
                : consentFormError || "개인정보 수집·이용 동의문을 불러오는 중이에요."}
            </p>

            {consentForm?.sections.map((section, index) => (
              <section className="privacy-section" key={section.title}>
                <h3>{index + 1}. {section.title}</h3>
                <p>{section.body}</p>
              </section>
            ))}

            {consentFormError && <button className="signup-home-button" type="button" onClick={() => void loadConsentForm()}>다시 불러오기</button>}

            <Link className="signup-home-button" to="/">
              홈으로 돌아가기
            </Link>
          </aside>
          <section className="auth-panel signup-policy-panel" aria-labelledby="signup-policy-heading">
            <h2 id="signup-policy-heading">개인정보 처리방침</h2>
            {privacyPolicy && <p className="privacy-intro">시행일 {privacyPolicy.effectiveFrom} · 버전 {privacyPolicy.version}{!privacyPolicy.inEffect && " · 시행 예정"}</p>}
            {privacyPolicyError && <div className="signup-policy-error" role="alert"><p>{privacyPolicyError}</p><button type="button" onClick={() => setPrivacyPolicyRetry((value) => value + 1)}>다시 불러오기</button></div>}
            {privacyPolicy && <>
              <p className="signup-policy-summary-title">주요 내용 요약</p>
              <ul className="signup-policy-summary">
                <li>회원 관리와 도서관 서비스 제공을 위해 개인정보를 이용해요.</li>
                <li>이름, 연락처, 아이디 등 가입 정보와 참가·도서·독서기록을 수집해요.</li>
                <li>개인정보는 회원 탈퇴 시까지 보유해요.</li>
              </ul>
              <p className="signup-policy-summary-note">수집 항목과 권리, 처리 방법은 전문에서 확인해 주세요.</p>
              <Link className="signup-policy-full-link" to="/privacy-policy">개인정보 처리방침 전문 보기</Link>
            </>}
          </section>
          </div>
        </div>
      </main>
    </PlainLayout>
  );
}
