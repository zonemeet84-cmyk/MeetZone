import { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";

const SITE_URL = "https://zonemeet.chat";

const EMBED_SNIPPETS = [
  {
    id: "badge",
    title: "1. Sleek Pill Badge (For Footers, Sidebars & Bio Links)",
    previewType: "badge",
    code: `<a href="https://zonemeet.chat/?utm_source=partner&utm_medium=badge" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;background:linear-gradient(135deg,#4f46e5,#9333ea);color:#ffffff;font-family:system-ui,-apple-system,sans-serif;font-size:13px;font-weight:700;text-decoration:none;box-shadow:0 6px 18px rgba(79,70,229,0.28);">🎥 Live Video Chat on ZoneMeet →</a>`,
  },
  {
    id: "banner",
    title: "2. Responsive Blog Banner Card (For Articles & Resource Pages)",
    previewType: "banner",
    code: `<a href="https://zonemeet.chat/?utm_source=partner&utm_medium=banner" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;justify-content:space-between;gap:14px;max-width:680px;padding:14px 18px;border-radius:14px;background:#0f172a;border:1px solid rgba(129,140,248,0.4);color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;text-decoration:none;"><div><div style="font-size:11px;font-weight:800;color:#a5b4fc;letter-spacing:0.06em;text-transform:uppercase;">FREE OMEGLE ALTERNATIVE</div><div style="font-size:15px;font-weight:800;margin-top:2px;">ZoneMeet — Instant HD Video &amp; Text Chat</div><div style="font-size:12px;color:#94a3b8;margin-top:2px;">Moderated, browser-based &amp; zero downloads required.</div></div><span style="flex-shrink:0;padding:8px 14px;border-radius:10px;background:linear-gradient(135deg,#6366f1,#a855f7);color:#fff;font-size:12px;font-weight:800;">Try Free →</span></a>`,
  },
];

const PRESS_COPY = [
  {
    id: "tagline",
    label: "1-Line Tagline (Product Hunt / Social Bio)",
    text: "ZoneMeet — Safe, moderated Omegle alternative for instant HD video and camera-free text chat in your browser.",
  },
  {
    id: "short",
    label: "Short Directory Bio (AlternativeTo / SaaSHub)",
    text: "ZoneMeet is a modern, browser-based random video and text chat platform built as a safer Omegle alternative. Users connect worldwide with instant WebRTC video or private text chat, smart moderation, country/gender filters, and zero app downloads.",
  },
  {
    id: "outreach",
    label: "Free Banner-Swap / Blog Outreach Email Template",
    text: `Subject: Free Cross-Promotion / Listed Resource: ZoneMeet (Safe Omegle Alternative)\n\nHi [Name],\n\nI loved your article/site at [Their Website].\n\nI run ZoneMeet (${SITE_URL}) — a moderated, browser-based random video & text chat platform built as a clean Omegle alternative (with 18+ safety guardrails and camera-free text mode).\n\nTwo quick ideas that could help both of us for free:\n1. If you ever update your video-chat/social tools list, we'd love to be included as a free browser option.\n2. We also do 1:1 free banner/link swaps with non-competing sites — if you'd like us to feature your site in our sponsor slot in exchange for a mention or badge on yours, let me know!\n\nBest,\nZoneMeet Team\n${SITE_URL}`,
  },
];

const DIRECTORIES = [
  {
    name: "AlternativeTo",
    desc: "List ZoneMeet under Omegle, OmeTV & Chatroulette alternatives (highest organic search intent).",
    url: "https://alternativeto.net/",
  },
  {
    name: "Product Hunt",
    desc: "Launch ZoneMeet for free tech/early-adopter traffic and high-authority backlinks.",
    url: "https://www.producthunt.com/",
  },
  {
    name: "SaaSHub",
    desc: "Free software directory listing with comparison pages against competing chat apps.",
    url: "https://www.saashub.com/",
  },
  {
    name: "BetaList",
    desc: "Submit to the free startup discovery queue for new users and newsletter mentions.",
    url: "https://betalist.com/",
  },
];

export default function PromotePage() {
  const [copiedId, setCopiedId] = useState("");
  const [swapOpen, setSwapOpen] = useState(false);
  const [swapForm, setSwapForm] = useState({
    name: "",
    email: "",
    website: "",
    placement: "Blog / Sidebar Banner",
    message: "",
  });
  const [swapStatus, setSwapStatus] = useState(""); // "" | "sending" | "success" | "error"
  const [swapError, setSwapError] = useState("");

  const handleCopy = async (id, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? "" : prev)), 2000);
    } catch (_) {}
  };

  const handleSwapSubmit = async (e) => {
    e.preventDefault();
    setSwapStatus("sending");
    setSwapError("");
    try {
      const res = await axios.post("https://api.zonemeet.chat/api/contact", {
        name: swapForm.name.trim(),
        email: swapForm.email.trim(),
        subject: `Banner Swap Request: ${swapForm.website.trim()}`,
        message: `Website: ${swapForm.website.trim()}\nPlacement Offered: ${swapForm.placement}\n\nNotes:\n${swapForm.message.trim() || "Interested in 1:1 free banner swap."}`,
      });
      if (res.data?.success) {
        setSwapStatus("success");
        setSwapForm({
          name: "",
          email: "",
          website: "",
          placement: "Blog / Sidebar Banner",
          message: "",
        });
      } else {
        setSwapStatus("error");
        setSwapError("Could not send request. Please use Gmail or Copy Email below.");
      }
    } catch (_) {
      setSwapStatus("error");
      setSwapError("Could not send request right now. Please use Gmail or Copy Email below.");
    }
  };

  const gmailComposeUrl =
    "https://mail.google.com/mail/?view=cm&fs=1&to=zonemeet84@gmail.com&su=" +
    encodeURIComponent("Free Banner Swap / Cross-Promotion with ZoneMeet") +
    "&body=" +
    encodeURIComponent(
      "Hi ZoneMeet Team,\n\nMy website URL: \nMonthly visitors (approx): \nPlacement offered: (Sidebar / Blog / Footer)\n\nLet's do a free 1:1 cross-promotion!"
    );

  const shareText = encodeURIComponent(
    "Try ZoneMeet — instant HD random video & text chat in your browser (safe Omegle alternative)!"
  );
  const shareUrl = encodeURIComponent(`${SITE_URL}/?utm_source=social_share`);

  return (
    <div className="promote-wrap">
      <Head>
        <title>Promote &amp; Partner With ZoneMeet — Free Embed Badges, Banner Swap &amp; Press Kit</title>
        <meta
          name="description"
          content="Embed ZoneMeet badges on your blog or website, request a free 1:1 banner swap, or grab ready-to-use press copy and share links."
        />
        <link rel="canonical" href={`${SITE_URL}/promote`} />
      </Head>

      <div className="promote-inner">
        <nav className="promote-nav">
          <Link href="/" className="promote-logo">
            Zone<span>Meet</span>
          </Link>
          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <Link href="/blog" className="promote-back">
              Blog &amp; Guides
            </Link>
            <Link href="/chat" className="promote-cta">
              Start Chatting →
            </Link>
            <Link href="/" className="promote-back">
              ← Home
            </Link>
          </div>
        </nav>

        <header className="promote-header">
          <span className="promote-pill">🚀 FREE PROMOTION &amp; PARTNER KIT</span>
          <h1>Feature ZoneMeet or Swap Banners for Free</h1>
          <p>
            Embed a sleek ZoneMeet badge on your website, request a 1:1 free cross-promotion
            banner swap, or copy ready-made descriptions for directories and blogs.
          </p>
        </header>

        {/* 1. QUICK SOCIAL SHARE */}
        <section className="promote-card">
          <h2>1. Instant Share Links (WhatsApp, X, Reddit &amp; Telegram)</h2>
          <p className="card-sub">
            Share ZoneMeet in communities, group chats, or social profiles in one click. Logged-in
            users also earn <strong>+100 Coins</strong> per friend via{" "}
            <Link href="/#referral-section" style={{ color: "#34d399", fontWeight: 700 }}>
              Invite &amp; Earn
            </Link>
            .
          </p>
          <div className="share-row">
            <a
              href={`https://wa.me/?text=${shareText}%20${shareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="share-btn wa"
            >
              WhatsApp
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="share-btn x"
            >
              Share on X
            </a>
            <a
              href={`https://www.reddit.com/submit?url=${shareUrl}&title=${shareText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="share-btn reddit"
            >
              Reddit
            </a>
            <a
              href={`https://t.me/share/url?url=${shareUrl}&text=${shareText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="share-btn tg"
            >
              Telegram
            </a>
            <button
              type="button"
              className="share-btn copy"
              onClick={() => handleCopy("shareUrl", `${SITE_URL}/?utm_source=direct_share`)}
            >
              {copiedId === "shareUrl" ? "✅ Link Copied!" : "📋 Copy URL"}
            </button>
          </div>
        </section>

        {/* 2. EMBED BADGES & HTML BANNERS */}
        <section className="promote-card">
          <h2>2. Free Website Embed Badges &amp; HTML Banners</h2>
          <p className="card-sub">
            Website owners, bloggers, and Discord/community sites can copy and paste these
            lightweight HTML snippets into any sidebar, footer, or article.
          </p>

          <div className="embed-list">
            {EMBED_SNIPPETS.map((item) => (
              <div key={item.id} className="embed-item">
                <div className="embed-top">
                  <strong>{item.title}</strong>
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() => handleCopy(item.id, item.code)}
                  >
                    {copiedId === item.id ? "✅ Copied HTML" : "📋 Copy HTML"}
                  </button>
                </div>

                <div className="embed-preview">
                  {item.previewType === "badge" ? (
                    <span className="preview-badge">🎥 Live Video Chat on ZoneMeet →</span>
                  ) : (
                    <div className="preview-banner">
                      <div>
                        <div className="pb-tag">FREE OMEGLE ALTERNATIVE</div>
                        <div className="pb-title">ZoneMeet — Instant HD Video &amp; Text Chat</div>
                        <div className="pb-sub">
                          Moderated, browser-based &amp; zero downloads required.
                        </div>
                      </div>
                      <span className="pb-cta">Try Free →</span>
                    </div>
                  )}
                </div>

                <pre className="code-box">
                  <code>{item.code}</code>
                </pre>
              </div>
            ))}
          </div>
        </section>

        {/* 3. FREE BANNER SWAP */}
        <section className="promote-card swap-card">
          <div style={{ flex: "1 1 420px" }}>
            <span className="swap-tag">🤝 100% FREE EXCHANGE</span>
            <h2>3. Website-to-Website Banner Swap</h2>
            <p className="card-sub" style={{ marginBottom: 0 }}>
              Own a blog, gaming portal, AI tool, or student community? Swap a banner or featured
              link with ZoneMeet at zero cost — we feature your site in our partner slots and you
              feature ZoneMeet on yours.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => {
                setSwapOpen((prev) => !prev);
                setSwapStatus("");
                setSwapError("");
              }}
              className="swap-btn"
            >
              ✉️ Request Banner Swap
            </button>
            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="share-btn"
            >
              Open in Gmail ↗
            </a>
            <button
              type="button"
              className="copy-btn"
              onClick={() => handleCopy("swapEmail", "zonemeet84@gmail.com")}
            >
              {copiedId === "swapEmail" ? "✅ Email Copied!" : "📋 Copy Email"}
            </button>
          </div>

          {swapOpen && (
            <form className="swap-form" onSubmit={handleSwapSubmit}>
              <div className="swap-form-grid">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={swapForm.name}
                  onChange={(e) => setSwapForm({ ...swapForm, name: e.target.value })}
                />
                <input
                  type="email"
                  required
                  placeholder="Your Email"
                  value={swapForm.email}
                  onChange={(e) => setSwapForm({ ...swapForm, email: e.target.value })}
                />
                <input
                  type="url"
                  required
                  placeholder="Your Website URL (https://...)"
                  value={swapForm.website}
                  onChange={(e) => setSwapForm({ ...swapForm, website: e.target.value })}
                />
                <select
                  value={swapForm.placement}
                  onChange={(e) => setSwapForm({ ...swapForm, placement: e.target.value })}
                >
                  <option value="Blog / Sidebar Banner">Blog / Sidebar Banner</option>
                  <option value="Article Mention / Link">Article Mention / Link</option>
                  <option value="Footer Partner Badge">Footer Partner Badge</option>
                  <option value="Community / Newsletter">Community / Newsletter</option>
                </select>
              </div>
              <textarea
                rows={3}
                placeholder="Approx monthly visitors & any details (optional)"
                value={swapForm.message}
                onChange={(e) => setSwapForm({ ...swapForm, message: e.target.value })}
              />
              {swapStatus === "success" && (
                <div className="swap-alert ok">
                  ✅ Banner swap request sent! We will reply to your email shortly.
                </div>
              )}
              {swapStatus === "error" && <div className="swap-alert err">{swapError}</div>}
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="share-btn"
                  onClick={() => setSwapOpen(false)}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="swap-btn"
                  disabled={swapStatus === "sending"}
                >
                  {swapStatus === "sending" ? "Sending..." : "Send Swap Request →"}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 4. PRESS KIT & OUTREACH COPY */}
        <section className="promote-card">
          <h2>4. Ready-to-Use Press Copy &amp; Outreach Templates</h2>
          <p className="card-sub">
            Use these copy-paste descriptions when submitting ZoneMeet to directories or emailing
            bloggers who write &ldquo;Best Omegle Alternatives&rdquo; guides.
          </p>
          <div className="copy-stack">
            {PRESS_COPY.map((entry) => (
              <div key={entry.id} className="press-item">
                <div className="embed-top">
                  <strong>{entry.label}</strong>
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() => handleCopy(entry.id, entry.text)}
                  >
                    {copiedId === entry.id ? "✅ Copied!" : "📋 Copy Text"}
                  </button>
                </div>
                <pre className="text-box">{entry.text}</pre>
              </div>
            ))}
          </div>
        </section>

        {/* 5. FREE DIRECTORIES CHECKLIST */}
        <section className="promote-card">
          <h2>5. Top Free Directories to List ZoneMeet On</h2>
          <div className="dir-grid">
            {DIRECTORIES.map((dir) => (
              <a
                key={dir.name}
                href={dir.url}
                target="_blank"
                rel="noopener noreferrer"
                className="dir-item"
              >
                <strong>{dir.name} ↗</strong>
                <p>{dir.desc}</p>
              </a>
            ))}
          </div>
        </section>

        <footer className="promote-footer">
          <Link href="/">Home</Link>
          <Link href="/blog">Blog &amp; Guides</Link>
          <Link href="/omegle-alternative">Omegle Alternative</Link>
          <Link href="/contact">Contact Us</Link>
          <Link href="/privacy">Privacy Policy</Link>
        </footer>
      </div>

      <style jsx>{`
        .promote-wrap {
          min-height: 100vh;
          background: radial-gradient(circle at 50% 0%, #1e1b4b 0%, #030712 65%);
          color: #f8fafc;
          padding: 2rem 1.25rem 4rem;
          font-family: "Inter", sans-serif;
        }
        .promote-inner {
          max-width: 980px;
          margin: 0 auto;
        }
        .promote-nav {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 2.25rem;
        }
        .promote-logo {
          font-size: 1.5rem;
          font-weight: 900;
          color: #fff;
          text-decoration: none;
        }
        .promote-logo span {
          color: #818cf8;
        }
        .promote-cta {
          background: linear-gradient(135deg, #6366f1, #a855f7);
          color: #fff;
          padding: 9px 16px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 0.88rem;
          text-decoration: none;
        }
        .promote-back {
          color: #94a3b8;
          text-decoration: none;
          font-size: 0.88rem;
          font-weight: 600;
        }
        .promote-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .promote-pill {
          display: inline-block;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          color: #c084fc;
          background: rgba(168, 85, 247, 0.14);
          border: 1px solid rgba(168, 85, 247, 0.35);
          padding: 4px 12px;
          border-radius: 999px;
          margin-bottom: 12px;
        }
        .promote-header h1 {
          margin: 0 0 10px;
          font-size: clamp(1.8rem, 4vw, 2.75rem);
          font-weight: 900;
          line-height: 1.15;
        }
        .promote-header p {
          margin: 0 auto;
          max-width: 660px;
          color: #94a3b8;
          font-size: 1rem;
          line-height: 1.6;
        }
        .promote-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 22px;
          padding: 24px;
          margin-bottom: 1.5rem;
        }
        .promote-card h2 {
          margin: 0 0 8px;
          font-size: 1.25rem;
          font-weight: 800;
        }
        .card-sub {
          margin: 0 0 16px;
          color: #94a3b8;
          font-size: 0.92rem;
          line-height: 1.55;
        }
        .share-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .share-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 10px 16px;
          border-radius: 12px;
          font-size: 0.86rem;
          font-weight: 700;
          text-decoration: none;
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #fff;
          cursor: pointer;
          background: rgba(255, 255, 255, 0.06);
        }
        .share-btn.wa {
          background: rgba(16, 185, 129, 0.18);
          border-color: rgba(16, 185, 129, 0.4);
          color: #6ee7b7;
        }
        .share-btn.x {
          background: rgba(56, 189, 248, 0.15);
          border-color: rgba(56, 189, 248, 0.35);
          color: #7dd3fc;
        }
        .share-btn.reddit {
          background: rgba(249, 115, 22, 0.16);
          border-color: rgba(249, 115, 22, 0.38);
          color: #fdba74;
        }
        .share-btn.tg {
          background: rgba(99, 102, 241, 0.18);
          border-color: rgba(99, 102, 241, 0.4);
          color: #a5b4fc;
        }
        .embed-list,
        .copy-stack {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .embed-item,
        .press-item {
          background: rgba(2, 6, 23, 0.55);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 16px;
          padding: 16px;
        }
        .embed-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 12px;
        }
        .embed-top strong {
          font-size: 0.94rem;
          color: #e2e8f0;
        }
        .copy-btn {
          background: rgba(99, 102, 241, 0.22);
          border: 1px solid rgba(99, 102, 241, 0.45);
          color: #c7d2fe;
          padding: 6px 12px;
          border-radius: 10px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
        }
        .embed-preview {
          padding: 14px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px dashed rgba(255, 255, 255, 0.12);
          margin-bottom: 12px;
          overflow-x: auto;
        }
        .preview-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 16px;
          border-radius: 999px;
          background: linear-gradient(135deg, #4f46e5, #9333ea);
          color: #fff;
          font-size: 13px;
          font-weight: 700;
        }
        .preview-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          max-width: 680px;
          padding: 14px 18px;
          border-radius: 14px;
          background: #0f172a;
          border: 1px solid rgba(129, 140, 248, 0.4);
          flex-wrap: wrap;
        }
        .pb-tag {
          font-size: 11px;
          font-weight: 800;
          color: #a5b4fc;
          letter-spacing: 0.06em;
        }
        .pb-title {
          font-size: 15px;
          font-weight: 800;
          margin-top: 2px;
        }
        .pb-sub {
          font-size: 12px;
          color: #94a3b8;
          margin-top: 2px;
        }
        .pb-cta {
          padding: 8px 14px;
          border-radius: 10px;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          color: #fff;
          font-size: 12px;
          font-weight: 800;
        }
        .code-box,
        .text-box {
          margin: 0;
          padding: 12px;
          border-radius: 10px;
          background: rgba(15, 23, 42, 0.85);
          color: #cbd5e1;
          font-size: 0.78rem;
          line-height: 1.5;
          overflow-x: auto;
          white-space: pre-wrap;
          word-break: break-word;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .swap-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.14), rgba(168, 85, 247, 0.1));
          border-color: rgba(129, 140, 248, 0.35);
        }
        .swap-tag {
          display: inline-block;
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          color: #34d399;
          margin-bottom: 6px;
        }
        .swap-btn {
          flex-shrink: 0;
          padding: 12px 20px;
          border-radius: 14px;
          border: none;
          cursor: pointer;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          color: #fff;
          font-weight: 800;
          font-size: 0.9rem;
          text-decoration: none;
        }
        .swap-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .swap-form {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding-top: 16px;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
        }
        .swap-form-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
          gap: 10px;
        }
        .swap-form input,
        .swap-form select,
        .swap-form textarea {
          width: 100%;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(2, 6, 23, 0.7);
          color: #f8fafc;
          font-size: 0.88rem;
          font-family: inherit;
        }
        .swap-alert {
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 0.86rem;
          font-weight: 600;
        }
        .swap-alert.ok {
          background: rgba(16, 185, 129, 0.16);
          border: 1px solid rgba(16, 185, 129, 0.4);
          color: #6ee7b7;
        }
        .swap-alert.err {
          background: rgba(239, 68, 68, 0.16);
          border: 1px solid rgba(239, 68, 68, 0.4);
          color: #fca5a5;
        }
        .dir-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
          gap: 12px;
        }
        .dir-item {
          display: block;
          padding: 16px;
          border-radius: 14px;
          background: rgba(2, 6, 23, 0.55);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: #f8fafc;
          text-decoration: none;
          transition: border-color 0.2s ease, transform 0.2s ease;
        }
        .dir-item:hover {
          border-color: rgba(129, 140, 248, 0.5);
          transform: translateY(-2px);
        }
        .dir-item strong {
          display: block;
          font-size: 0.98rem;
          color: #a5b4fc;
          margin-bottom: 6px;
        }
        .dir-item p {
          margin: 0;
          font-size: 0.83rem;
          color: #94a3b8;
          line-height: 1.45;
        }
        .promote-footer {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 18px;
          margin-top: 2.5rem;
          padding-top: 1.5rem;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }
        .promote-footer :global(a) {
          color: #94a3b8;
          text-decoration: none;
          font-size: 0.88rem;
        }
        .promote-footer :global(a:hover) {
          color: #c084fc;
        }
      `}</style>
    </div>
  );
}
