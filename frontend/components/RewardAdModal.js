import { useEffect, useState } from "react";
import axios from "axios";
import AdBanner from "./AdBanner";
import { AD_CONFIG, API_BASE } from "../lib/adConfig";

/**
 * 15-second Rewarded Ad Modal.
 * Enforces server-side limit: max 10 videos/day, +10 coins per video.
 */
export default function RewardAdModal({
  isOpen,
  onClose,
  onRewardClaimed,
}) {
  const duration = AD_CONFIG.rewardAd.durationSeconds || 15;
  const coinsPerVideo = AD_CONFIG.rewardAd.coinsPerVideo || 10;

  const [secondsLeft, setSecondsLeft] = useState(duration);
  const [claiming, setClaiming] = useState(false);
  const [claimedMsg, setClaimedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(duration);
    setClaiming(false);
    setClaimedMsg("");
    setErrorMsg("");

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, duration]);

  if (!isOpen) return null;

  const handleClaim = async () => {
    if (secondsLeft > 0 || claiming || claimedMsg) return;
    setClaiming(true);
    setErrorMsg("");

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        `${API_BASE}/api/user/claim-ad-reward`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      if (res.data?.success) {
        setClaimedMsg(res.data.message || `+${coinsPerVideo} Coins added!`);
        if (onRewardClaimed) onRewardClaimed(res.data);
      } else {
        setErrorMsg(res.data?.message || "Could not claim reward.");
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || "Failed to credit coins. Please try again."
      );
    } finally {
      setClaiming(false);
    }
  };

  const progress = Math.min(
    100,
    Math.round(((duration - secondsLeft) / duration) * 100)
  );

  return (
    <div className="zm-reward-overlay" role="dialog" aria-modal="true">
      <div className="zm-reward-card" onClick={(e) => e.stopPropagation()}>
        <div className="zm-reward-header">
          <div>
            <span className="zm-reward-badge">🎬 REWARD AD • +{coinsPerVideo} COINS</span>
            <h3>
              {claimedMsg
                ? "Reward Credited!"
                : secondsLeft > 0
                ? `Watching Reward Ad (${secondsLeft}s)`
                : "Ad Completed!"}
            </h3>
          </div>
          {secondsLeft === 0 && (
            <button
              type="button"
              className="zm-reward-close"
              onClick={onClose}
              aria-label="Close"
            >
              ×
            </button>
          )}
        </div>

        <div className="zm-reward-progress">
          <div
            className="zm-reward-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="zm-reward-stage">
          <AdBanner placement="rewardModal" format="rectangle" />
        </div>

        {AD_CONFIG.rewardAd.directLinkUrl && (
          <div style={{ textAlign: "center", marginBottom: "10px" }}>
            <a
              href={AD_CONFIG.rewardAd.directLinkUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              style={{
                display: "inline-block",
                fontSize: "0.78rem",
                fontWeight: "700",
                color: "#93c5fd",
                textDecoration: "underline",
              }}
            >
              🔗 Open Sponsor Offer in New Tab
            </a>
          </div>
        )}

        {errorMsg && <div className="zm-reward-error">{errorMsg}</div>}
        {claimedMsg && <div className="zm-reward-success">🪙 {claimedMsg}</div>}

        <div className="zm-reward-actions">
          {!claimedMsg ? (
            <>
              <button
                type="button"
                className="zm-reward-cancel"
                onClick={onClose}
              >
                {secondsLeft > 0 ? "Cancel (No Coins)" : "Close"}
              </button>
              <button
                type="button"
                className="zm-reward-claim"
                disabled={secondsLeft > 0 || claiming}
                onClick={handleClaim}
              >
                {claiming
                  ? "Crediting..."
                  : secondsLeft > 0
                  ? `Wait ${secondsLeft}s...`
                  : `Claim +${coinsPerVideo} Coins`}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="zm-reward-claim"
              style={{ width: "100%" }}
              onClick={onClose}
            >
              Awesome, Collect & Close
            </button>
          )}
        </div>
      </div>

      <style jsx>{`
        .zm-reward-overlay {
          position: fixed;
          inset: 0;
          z-index: 26000;
          background: rgba(3, 7, 18, 0.9);
          backdrop-filter: blur(16px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .zm-reward-card {
          width: 100%;
          max-width: 440px;
          background: #0f172a;
          border: 1px solid rgba(251, 191, 36, 0.35);
          border-radius: 26px;
          padding: 22px;
          color: #f8fafc;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.75);
        }
        .zm-reward-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }
        .zm-reward-badge {
          display: inline-block;
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          color: #fbbf24;
          background: rgba(251, 191, 36, 0.14);
          border: 1px solid rgba(251, 191, 36, 0.3);
          padding: 3px 10px;
          border-radius: 999px;
          margin-bottom: 6px;
        }
        .zm-reward-header h3 {
          margin: 0;
          font-size: 1.15rem;
          font-weight: 800;
        }
        .zm-reward-close {
          background: rgba(255, 255, 255, 0.08);
          border: none;
          color: #cbd5e1;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          font-size: 1.2rem;
          cursor: pointer;
        }
        .zm-reward-progress {
          height: 6px;
          width: 100%;
          background: rgba(255, 255, 255, 0.08);
          border-radius: 999px;
          overflow: hidden;
          margin: 14px 0;
        }
        .zm-reward-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #fbbf24, #f59e0b, #10b981);
          transition: width 0.9s linear;
        }
        .zm-reward-stage {
          display: flex;
          justify-content: center;
          margin: 8px 0;
        }
        .zm-reward-error {
          background: rgba(239, 68, 68, 0.14);
          border: 1px solid rgba(239, 68, 68, 0.35);
          color: #fca5a5;
          padding: 10px 12px;
          border-radius: 12px;
          font-size: 0.85rem;
          margin-bottom: 12px;
        }
        .zm-reward-success {
          background: rgba(16, 185, 129, 0.14);
          border: 1px solid rgba(16, 185, 129, 0.35);
          color: #6ee7b7;
          padding: 10px 12px;
          border-radius: 12px;
          font-size: 0.9rem;
          font-weight: 700;
          margin-bottom: 12px;
          text-align: center;
        }
        .zm-reward-actions {
          display: flex;
          gap: 10px;
          margin-top: 12px;
        }
        .zm-reward-cancel {
          flex: 1;
          padding: 11px 14px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #cbd5e1;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
        }
        .zm-reward-claim {
          flex: 1.3;
          padding: 11px 16px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #fbbf24, #f59e0b);
          color: #030712;
          font-weight: 900;
          font-size: 0.9rem;
          cursor: pointer;
        }
        .zm-reward-claim:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
