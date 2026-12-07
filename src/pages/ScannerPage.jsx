import { useCallback, useEffect, useRef, useState } from "react";
import { usePortal } from "../context/PortalContext";
import { timeAgo } from "../utils/dates";
import { createQrDecoder } from "../utils/qr";

export function ScannerPage() {
  const { events, passRegistry, isOwnEvent, eventRegistry, processScan, showToast } = usePortal();

  const [passInput, setPassInput] = useState("");
  const [status, setStatus] = useState("Camera is off.");
  const [cameraLive, setCameraLive] = useState(false);
  const [result, setResult] = useState(null);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const lastScanRef = useRef({ text: "", at: 0 });

  const stopCamera = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraLive(false);
    setStatus("Camera is off.");
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleScanValue = useCallback(
    (raw) => {
      const res = processScan(raw);
      if (res) {
        setResult(res);
        if (res.valid) setPassInput("");
      }
    },
    [processScan]
  );

  const toggleCamera = async () => {
    if (streamRef.current) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Camera access needs https or localhost. You can still upload a QR image or type the pass ID.");
      return;
    }
    try {
      setStatus("Starting camera…");
      const decode = await createQrDecoder();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      setCameraLive(true);
      setStatus("Scanning… hold the QR inside the frame.");
      timerRef.current = setInterval(async () => {
        try {
          if (!videoRef.current) return;
          const text = await decode(videoRef.current, videoRef.current.videoWidth, videoRef.current.videoHeight);
          if (text && (text !== lastScanRef.current.text || Date.now() - lastScanRef.current.at > 3000)) {
            lastScanRef.current = { text, at: Date.now() };
            handleScanValue(text);
          }
        } catch {
          // Ignore single-frame decode errors
        }
      }, 350);
    } catch (err) {
      stopCamera();
      setStatus(
        err?.name === "NotAllowedError"
          ? "Camera permission was denied. Allow it in the browser, or type the pass ID."
          : err?.name === "NotFoundError"
          ? "No camera found on this device. Upload a QR image or type the pass ID."
          : "Couldn't start the scanner. Upload a QR image or type the pass ID."
      );
    }
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const decode = await createQrDecoder();
      const bmp = await createImageBitmap(file);
      const text = await decode(bmp, bmp.width, bmp.height);
      if (text) handleScanValue(text);
      else {
        setStatus("No QR code found in that image. Try a clearer picture or type the pass ID.");
        showToast("No QR code found.");
      }
    } catch {
      setStatus("Couldn't read that image. Type the pass ID instead.");
    }
  };

  const canScan = (ev) => isOwnEvent(ev) || !ev.createdBy;
  const mine = events.filter((e) => isOwnEvent(e) || (canScan(e) && eventRegistry(e.id).length));
  const rows = mine.map((e) => {
    const r = eventRegistry(e.id);
    return { e, total: r.length, done: r.filter((x) => x.attended).length };
  });
  const recent = passRegistry
    .filter((r) => r.attended && mine.some((e) => e.id === r.eventId))
    .sort((a, b) => (b.attendedAt || "").localeCompare(a.attendedAt || ""))
    .slice(0, 5);

  return (
    <section className="page scanner-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">ORGANIZER TOOL</p>
          <h1>
            Scan a
            <br />
            <span>pass.</span>
          </h1>
        </div>
        <p>
          Point the camera at a participant's QR pass, upload a picture of it, or type the pass ID. Passes for events you created and for campus-run events are accepted; a valid scan marks attendance.
        </p>
      </div>

      <div className="scanner-layout">
        <article className="scanner-panel soft-card">
          <div className="scanner-frame">
            <video ref={videoRef} className={cameraLive ? "live" : ""} playsInline muted />
            <div className="scanner-corner top-left" />
            <div className="scanner-corner top-right" />
            <div className="scanner-corner bottom-left" />
            <div className="scanner-corner bottom-right" />
            <div className="scanner-line" />
            {!cameraLive && <div className="scanner-center">QR</div>}
          </div>

          <p className="eyebrow">PASS SCANNER</p>
          <h2>Verify a Campusly pass</h2>

          <div className="scanner-input-row">
            <button type="button" className="btn btn-outline" onClick={toggleCamera}>
              {cameraLive ? "Stop camera" : "Start camera"}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => fileInputRef.current?.click()}>
              Scan QR image
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleImageFile} />
          </div>

          <p className="scanner-status">{status}</p>

          <div className="scanner-input-row">
            <input
              placeholder="Enter pass ID"
              aria-label="Pass ID"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleScanValue(passInput);
              }}
            />
            <button type="button" className="btn btn-dark" onClick={() => handleScanValue(passInput)}>
              Check pass
            </button>
          </div>

          <div className="scanner-result">
            {!result ? (
              <div className="scanner-idle">Waiting for a pass…</div>
            ) : !result.valid ? (
              <div className="scanner-result-card invalid">
                <span>×</span>
                <div>
                  <strong>Pass not accepted</strong>
                  <small>{result.message}</small>
                </div>
              </div>
            ) : (
              <div className="scanner-result-card valid">
                <span>✓</span>
                <div>
                  <strong>{result.event.title}</strong>
                  <small>
                    {result.userName} · {result.passNo} · {result.already ? "Already checked in" : "Attendance marked"}
                  </small>
                </div>
                <b>VALID</b>
              </div>
            )}
          </div>
        </article>

        <aside className="soft-card scanner-info-card">
          <p className="eyebrow">CHECK-INS</p>
          <h3>Your events</h3>
          {rows.length ? (
            rows.map((x) => (
              <div key={x.e.id} className="detail-row">
                <span>{x.e.title}</span>
                <strong>
                  {x.done} / {x.total}
                </strong>
              </div>
            ))
          ) : (
            <p>Create an event to start checking people in.</p>
          )}

          <p className="eyebrow" style={{ marginTop: "22px" }}>
            RECENT
          </p>
          {recent.length ? (
            recent.map((r) => (
              <div key={r.passNo} className="detail-row">
                <span>{r.name}</span>
                <strong>{timeAgo(r.attendedAt)}</strong>
              </div>
            ))
          ) : (
            <p>No check-ins yet.</p>
          )}
        </aside>
      </div>
    </section>
  );
}
