import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { CrestIcon } from "./CrestIcon";

const STATUS_LINES = [
  "Preparing your events & passes",
  "Syncing your campus",
  "Almost there…"
];

export function LoadingSplash() {
  const { splashVisible } = useAuth();
  const [lineIdx, setLineIdx] = useState(0);
  const [swapping, setSwapping] = useState(false);

  useEffect(() => {
    if (!splashVisible) return;
    let swapTimer;
    const interval = setInterval(() => {
      setSwapping(true);
      swapTimer = setTimeout(() => {
        setLineIdx((prev) => (prev + 1) % STATUS_LINES.length);
        setSwapping(false);
      }, 180);
    }, 700);
    return () => {
      clearInterval(interval);
      clearTimeout(swapTimer);
    };
  }, [splashVisible]);

  return (
    <div className={`loading-screen ${splashVisible ? "" : "is-hidden"}`} aria-hidden={!splashVisible}>
      <div className="loading-card">
        <div className="loading-mark">
          <CrestIcon size={56} />
        </div>
        <p className="eyebrow">CAMPUSLY</p>
        <p className="loading-title">
          Loading your
          <br />
          <em>campus.</em>
        </p>
        <div className="loading-line">
          <span />
        </div>
        <small className={swapping ? "swap" : ""}>{STATUS_LINES[lineIdx]}</small>
      </div>
    </div>
  );
}
