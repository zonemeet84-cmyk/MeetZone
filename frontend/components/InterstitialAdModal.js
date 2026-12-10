import { useEffect, useState } from "react";
import AdBanner from "./AdBanner";

/**
 * Short 4-second photo/display ad break shown every Nth "Next" click for non-VIP users.
 */
export default function InterstitialAdModal({
  isOpen,
  durationSeconds = 4,
  onComplete,
  onGoVip,
}) {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(durationSeconds);

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, durationSeconds]);

  useEffect(() => {
    if (isOpen && secondsLeft === 0) {
      const doneTimer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 250);
      return () => clearTimeout(doneTimer);
    }
  }, [isOpen, secondsLeft, onComplete]);

  if (!isOpen) return null;

  const progress = Math.min(
    100,
    Math.round(((durationSeconds - secondsLeft) / durationSeconds) * 100)
  );

  return (
    <div className="zm-next-ad-overlay" role="dialog" aria-modal="true">
      <div className="zm-next-ad-card">
        <div className="zm-next-ad-header">
          <span className="zm-next-ad-pill">⚡ Match Break</span>
          <span className="zm-next-ad-timer">
            {secondsLeft > 0
              ? `Next match in ${secondsLeft}s...`
              : "Connecting..."}
          </span>
        </div>

        <div className="zm-next-ad-progress">
          <div
            className="zm-next-ad-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="zm-next-ad-body">
          <AdBanner placement="chatNextBreak" format="rectangle" />
        </div>

        <div className="zm-next-ad-footer">
          {onGoVip && (
            <button
              type="button"
              className="zm-next-ad-vip-btn"
              onClick={onGoVip}
            >
              👑 Go Ad-Free with VIP
            </button>
          )}
          <button
            type="button"
            className="zm-next-ad-skip-btn"
            disabled={secondsLeft > 0}
            onClick={() => onComplete && onComplete()}
          >
            {secondsLeft > 0 ? `Please wait (${secondsLeft}s)` : "Continue →"}
          </button>
        </div>
      </div>

      <style jsx>{`
        .zm-next-ad-overlay {
          position: fixed;
          inset: 0;
          z-index: 25000;
          background: rgba(3, 7, 18, 0.88);
          backdrop-filter: blur(14px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .zm-next-ad-card {
          width: 100%;
          max-width: 400px;
          background: #0f172a;
          border: 1px solid rgba(129, 140, 248, 0.35);
          border-radius: 24px;
          padding: 20px;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.7);
          color: #f8fafc;
        }
        .zm-next-ad-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 10px;
        }
        .zm-next-ad-pill {
          font-size: 0.72rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #a5b4fc;
          background: rgba(99, 102, 241, 0.16);
          border: 1px solid rgba(99, 102, 241, 0.3);
          padding: 4px 10px;
          border-radius: 999px;
        }
        .zm-next-ad-timer {
          font-size: 0.82rem;
          font-weight: 700;
          color: #cbd5e1;
        }
        .zm-next-ad-progress {
          height: 4px;
          width: 100%;
          background: rgba(255, 255, 255, 0.08);
          border-radius: 999px;
          overflow: hidden;
          margin-bottom: 12px;
        }
        .zm-next-ad-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #6366f1, #ec4899);
          transition: width 0.9s linear;
        }
        .zm-next-ad-body {
          display: flex;
          justify-content: center;
        }
        .zm-next-ad-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 12px;
        }
        .zm-next-ad-vip-btn {
          flex: 1;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid rgba(251, 191, 36, 0.35);
          background: rgba(251, 191, 36, 0.12);
          color: #fbbf24;
          font-weight: 800;
          font-size: 0.78rem;
          cursor: pointer;
        }
        .zm-next-ad-skip-btn {
          padding: 10px 16px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          color: #ffffff;
          font-weight: 800;
          font-size: 0.8rem;
          cursor: pointer;
        }
        .zm-next-ad-skip-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
