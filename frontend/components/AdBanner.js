import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AD_CONFIG } from "../lib/adConfig";

/**
 * Reusable AdBanner component supporting:
 * 1. Google AdSense (for home/blog/SEO pages)
 * 2. Adsterra / Monetag banner scripts via isolated srcDoc iframe (for reliable document.write in React)
 * 3. Sleek Sponsor / Affiliate fallback card (when ad networks are not yet configured)
 */
export default function AdBanner({
  placement = "homeBanner",
  format = "horizontal", // "horizontal" | "rectangle" | "compact"
  hide = false,
  className = "",
  style = {},
}) {
  const adsensePushedRef = useRef(false);
  const instanceId = useId();
  const [adsterraFailed, setAdsterraFailed] = useState(false);

  const adsenseSlot = AD_CONFIG.adsense.slots?.[placement];
  const useAdSense = Boolean(
    !hide &&
      AD_CONFIG.adsense.enabled &&
      AD_CONFIG.adsense.clientId &&
      adsenseSlot
  );

  const adsterraSlot = AD_CONFIG.adsterra.slots?.[placement];
  const useAdsterra = Boolean(
    !hide &&
      !useAdSense &&
      AD_CONFIG.adsterra.enabled &&
      adsterraSlot?.scriptSrc
  );

  useEffect(() => {
    setAdsterraFailed(false);
  }, [placement, useAdsterra]);

  useEffect(() => {
    if (!useAdsterra || adsterraFailed) return;
    const handleAdStatus = (event) => {
      if (
        event?.data?.type === "zm-ad-fallback" &&
        event?.data?.slotId === instanceId
      ) {
        setAdsterraFailed(true);
      }
    };
    window.addEventListener("message", handleAdStatus);
    return () => window.removeEventListener("message", handleAdStatus);
  }, [useAdsterra, adsterraFailed, instanceId]);

  useEffect(() => {
    if (!useAdSense || adsensePushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      adsensePushedRef.current = true;
    } catch (_) {
      // AdSense script might still be loading or blocked by adblocker
    }
  }, [useAdSense, placement]);

  if (hide) return null;

  if (useAdSense) {
    return (
      <div className={`zm-ad-wrap zm-ad-${format} ${className}`} style={style}>
        <span className="zm-ad-label">Advertisement</span>
        <ins
          className="adsbygoogle"
          style={{ display: "block", width: "100%" }}
          data-ad-client={AD_CONFIG.adsense.clientId}
          data-ad-slot={adsenseSlot}
          data-ad-format={format === "rectangle" ? "rectangle" : "auto"}
          data-full-width-responsive="true"
        />
        <style jsx>{`
          .zm-ad-wrap {
            margin: 1.5rem auto;
            text-align: center;
            width: 100%;
            max-width: ${format === "rectangle" ? "336px" : "970px"};
          }
          .zm-ad-label {
            display: block;
            font-size: 0.65rem;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 6px;
          }
        `}</style>
      </div>
    );
  }

  if (useAdsterra && !adsterraFailed) {
    const adWidth = Number(adsterraSlot?.width || 300);
    const adHeight = Number(adsterraSlot?.height || 250);
    const isCompactSlot = format === "compact";
    const serializedSlotId = JSON.stringify(instanceId);
    const srcDocHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <script>
      var __zmReported = false;
      function __zmFallback() {
        if (__zmReported) return;
        __zmReported = true;
        try {
          window.parent.postMessage({ type: 'zm-ad-fallback', slotId: ${serializedSlotId} }, '*');
        } catch (_) {}
      }
      atOptions = {
        'key': '${adsterraSlot.key}',
        'format': 'iframe',
        'height': ${adHeight},
        'width': ${adWidth},
        'params': {}
      };
    </script>
    <script data-cfasync="false" src="${adsterraSlot.scriptSrc}" onerror="__zmFallback()"></script>
    <script>
      setTimeout(function() {
        try {
          var nodes = document.body ? document.body.querySelectorAll('iframe, img, ins, a, svg, canvas, video, object, embed') : [];
          var hasVisibleAd = false;
          for (var i = 0; i < nodes.length; i++) {
            var rect = nodes[i].getBoundingClientRect();
            if (rect.width >= 50 && rect.height >= 25) {
              hasVisibleAd = true;
              break;
            }
          }
          if (!hasVisibleAd) {
            __zmFallback();
          }
        } catch (_) {}
      }, 4500);
    </script>
  </body>
</html>`;

    return (
      <div className={`zm-ad-wrap zm-ad-${format} ${className}`} style={style}>
        <span className="zm-ad-label">Sponsored</span>
        <div className="zm-adsterra-box">
          <iframe
            title={`Sponsored Banner ${placement}`}
            srcDoc={srcDocHtml}
            width={adWidth}
            height={adHeight}
            frameBorder="0"
            scrolling="no"
            style={{
              border: "none",
              overflow: "hidden",
              display: "block",
              maxWidth: "100%",
              borderRadius: "10px",
              background: "rgba(15, 23, 42, 0.45)",
            }}
          />
        </div>
        <style jsx>{`
          .zm-ad-wrap {
            margin: ${isCompactSlot ? "0.35rem auto" : "0.9rem auto"};
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            width: 100%;
          }
          .zm-ad-label {
            font-size: 0.65rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 4px;
          }
          .zm-adsterra-box {
            min-height: ${adHeight}px;
            max-width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        `}</style>
      </div>
    );
  }

  // Sleek Sponsor / Affiliate Fallback Card
  const fallback =
    AD_CONFIG.fallbackBanners[placement] || AD_CONFIG.fallbackBanners.homeBanner;

  const isCompact = format === "compact";
  const isRect = format === "rectangle";

  const cardContent = (
    <div className={`zm-sponsor-card ${format} ${className}`} style={style}>
      {fallback.imageUrl ? (
        <img
          src={fallback.imageUrl}
          alt={fallback.title}
          className="zm-sponsor-img"
        />
      ) : (
        <div className="zm-sponsor-inner">
          <div className="zm-sponsor-copy">
            <span className="zm-sponsor-badge">{fallback.badge}</span>
            <h4 className="zm-sponsor-title">{fallback.title}</h4>
            {!isCompact && (
              <p className="zm-sponsor-sub">{fallback.subtitle}</p>
            )}
          </div>
          {fallback.ctaText && (
            <span className="zm-sponsor-cta">{fallback.ctaText}</span>
          )}
        </div>
      )}

      <style jsx>{`
        .zm-sponsor-card {
          width: 100%;
          max-width: ${isRect ? "340px" : isCompact ? "460px" : "920px"};
          margin: ${isCompact ? "0.65rem auto" : "1.75rem auto"};
          border-radius: ${isCompact ? "14px" : "20px"};
          background: linear-gradient(
            135deg,
            rgba(99, 102, 241, 0.14),
            rgba(168, 85, 247, 0.1)
          );
          border: 1px solid rgba(129, 140, 248, 0.28);
          backdrop-filter: blur(12px);
          overflow: hidden;
          transition: transform 0.2s ease, border-color 0.2s ease,
            box-shadow 0.2s ease;
          cursor: pointer;
          text-align: left;
        }
        .zm-sponsor-card:hover {
          transform: translateY(-2px);
          border-color: rgba(168, 85, 247, 0.55);
          box-shadow: 0 12px 28px rgba(99, 102, 241, 0.18);
        }
        .zm-sponsor-img {
          width: 100%;
          height: auto;
          display: block;
        }
        .zm-sponsor-inner {
          display: flex;
          flex-direction: ${isRect ? "column" : "row"};
          align-items: ${isRect ? "flex-start" : "center"};
          justify-content: space-between;
          gap: ${isCompact ? "10px" : "16px"};
          padding: ${isCompact ? "10px 14px" : isRect ? "20px" : "18px 24px"};
        }
        .zm-sponsor-copy {
          flex: 1;
          min-width: 0;
        }
        .zm-sponsor-badge {
          display: inline-block;
          font-size: 0.62rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #a5b4fc;
          background: rgba(99, 102, 241, 0.18);
          border: 1px solid rgba(99, 102, 241, 0.3);
          padding: 2px 8px;
          border-radius: 999px;
          margin-bottom: ${isCompact ? "4px" : "6px"};
        }
        .zm-sponsor-title {
          margin: 0;
          color: #f8fafc;
          font-size: ${isCompact ? "0.85rem" : isRect ? "1.05rem" : "1.08rem"};
          font-weight: 800;
          line-height: 1.3;
        }
        .zm-sponsor-sub {
          margin: 5px 0 0;
          color: #94a3b8;
          font-size: ${isRect ? "0.82rem" : "0.88rem"};
          line-height: 1.45;
        }
        .zm-sponsor-cta {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: ${isCompact ? "7px 12px" : "10px 18px"};
          border-radius: 12px;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          color: #ffffff;
          font-size: ${isCompact ? "0.75rem" : "0.85rem"};
          font-weight: 800;
          white-space: nowrap;
        }
        @media (max-width: 640px) {
          .zm-sponsor-inner {
            flex-direction: column;
            align-items: flex-start;
          }
          .zm-sponsor-cta {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );

  if (fallback.isExternal) {
    return (
      <a
        href={fallback.href}
        target="_blank"
        rel="noopener noreferrer sponsored"
        style={{ textDecoration: "none", display: "block" }}
      >
        {cardContent}
      </a>
    );
  }

  return (
    <Link
      href={fallback.href || "/#pricing-section"}
      style={{ textDecoration: "none", display: "block" }}
    >
      {cardContent}
    </Link>
  );
}
