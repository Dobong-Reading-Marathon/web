import { useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";

// 카메라를 켜지 못했을 때 보여 줄 문구
function cameraErrorText(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "카메라 권한이 거부됐어요. 사이트 설정에서 카메라를 허용하거나 번호를 직접 입력해 주세요.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "사용할 수 있는 카메라를 찾지 못했어요. 번호를 직접 입력해 주세요.";
  return "카메라를 시작하지 못했어요. 번호를 직접 입력해 주세요.";
}

type Props = {
  onScan: (value: string) => void;
  onClose: () => void;
};

// 도서관 스티커의 바코드를 비추면 번호를 읽는다. 영상은 저장하거나 서버로 보내지 않는다
export default function RegistrationScanner({ onScan, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  const [error, setError] = useState("");

  useEffect(() => { onScanRef.current = onScan; }, [onScan]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let active = true;
    let controls: IScannerControls | null = null;
    let previous = "";

    async function start(target: HTMLVideoElement) {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("camera-unavailable");
        const { BarcodeFormat, BrowserMultiFormatReader } = await import("@zxing/browser");
        if (!active) return;
        // 기본값(0.5초)보다 자주 읽어서 빨리 인식하게 한다
        const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 120, delayBetweenScanSuccess: 120 });
        // 도서관 스티커에 많이 쓰는 종류만 읽는다. 책 뒤표지의 ISBN은 읽지 않는다
        reader.possibleFormats = [BarcodeFormat.CODE_39, BarcodeFormat.CODE_128, BarcodeFormat.CODABAR];
        const started = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
          target,
          (result) => {
            if (!active || !result) return;
            const value = result.getText().trim();
            if (value.length < 4 || value.length > 30) return;
            // 잘못 읽는 일을 줄이려고 같은 번호가 두 번 나와야 넣는다
            if (value !== previous) { previous = value; return; }
            active = false;
            onScanRef.current(value);
          },
        );
        if (active) controls = started;
        else started.stop();
      } catch (cause) {
        if (active) setError(cameraErrorText(cause));
      }
    }

    void start(video);
    return () => {
      active = false;
      controls?.stop();
    };
  }, []);

  return (
    <div className="registration-scanner">
      {error ? <p className="camera-status" role="alert">{error}</p> : (
        <>
          <div className="barcode-camera">
            <video ref={videoRef} autoPlay muted playsInline aria-label="도서관 바코드 카메라 화면" />
            <span className="camera-guide" aria-hidden="true" />
          </div>
          <p className="camera-status" role="status">도서관 바코드가 사각형을 가득 채우게 비춰 주세요. 흐리면 조금 떼어 보세요.</p>
        </>
      )}
      <button type="button" className="register-button button-outline" onClick={onClose}>닫기</button>
    </div>
  );
}
