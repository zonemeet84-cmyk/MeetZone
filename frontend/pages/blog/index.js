import Head from "next/head";
import Link from "next/link";
import AdBanner from "../../components/AdBanner";

const BLOG_POSTS = [
  {
    slug: "best-omegle-alternatives",
    title: "Best Omegle Alternatives in 2026: Safe & Free Video Chat Sites",
    desc: "Compare the safest modern Omegle replacements with instant WebRTC video, active moderation, and zero bots.",
    readTime: "10 min read",
  },
  {
    slug: "best-free-video-chat-sites",
    title: "5 Best Free Video Chat Sites to Talk to Strangers Online",
    desc: "Discover top-rated live video chat platforms that work right in your browser without hidden paywalls.",
    readTime: "8 min read",
  },
  {
    slug: "sites-like-omegle-in-2026",
    title: "Top Sites Like Omegle in 2026 (Tested & Reviewed)",
    desc: "A complete breakdown of random video and text chat apps replacing Omegle this year.",
    readTime: "9 min read",
  },
  {
    slug: "omegle-vs-chatroulette",
    title: "Omegle vs Chatroulette: Features, Safety & Modern Alternatives",
    desc: "How classic random chat platforms compare today and why moderated WebRTC chat wins.",
    readTime: "11 min read",
  },
  {
    slug: "coomeet-vs-omegle",
    title: "CooMeet vs Omegle: Pricing, Matching & Free Options",
    desc: "Honest comparison of paid vs free random video chat platforms and safety tools.",
    readTime: "15 min read",
  },
  {
    slug: "is-random-video-chat-safe",
    title: "Is Random Video Chat Safe? Privacy Rules & Safety Checklist",
    desc: "Essential tips to protect your identity, avoid scams, and stay safe during stranger video calls.",
    readTime: "7 min read",
  },
  {
    slug: "how-to-talk-to-strangers-online",
    title: "How to Talk to Strangers Online Without Awkwardness",
    desc: "Practical conversation starters and etiquette for meeting new friends around the world.",
    readTime: "6 min read",
  },
  {
    slug: "talk-to-strangers-online",
    title: "Talk to Strangers Online: Cultural Exchange & Language Practice",
    desc: "Make international friends and practice languages naturally with live video and text chat.",
    readTime: "7 min read",
  },
  {
    slug: "live-video-chat-platform",
    title: "What Makes a Great Live Video Chat Platform in 2026?",
    desc: "Inside WebRTC speed, smart matchmaking filters, and 24/7 safety moderation.",
    readTime: "8 min read",
  },
  {
    slug: "video-chat-with-strangers-guide",
    title: "Complete Guide to Video Chat With Strangers on Mobile & Desktop",
    desc: "Step-by-step setup for crisp HD video, camera privacy, and instant text mode.",
    readTime: "9 min read",
  },
];

export default function BlogIndex() {
  return (
    <div className="blog-hub-wrap">
      <Head>
        <title>ZoneMeet Blog &amp; Guides — Random Video Chat Tips &amp; Omegle Alternatives</title>
        <meta
          name="description"
          content="Read ZoneMeet guides on the best Omegle alternatives, random video chat safety, conversation tips, and global stranger chat platforms."
        />
        <link rel="canonical" href="https://zonemeet.chat/blog" />
      </Head>

      <div className="hub-inner">
        <nav className="hub-nav">
          <Link href="/" className="hub-logo">
            Zone<span>Meet</span>
          </Link>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <Link href="/chat" className="hub-cta">
              Start Chatting →
            </Link>
            <Link href="/" className="hub-back">
              ← Home
            </Link>
          </div>
        </nav>

        <header className="hub-header">
          <span className="hub-pill">📚 ZONEMEET GUIDES &amp; BLOG</span>
          <h1>Video Chat Guides, Reviews &amp; Safety Tips</h1>
          <p>
            Explore our complete library of guides on Omegle alternatives, safe
            random video chatting, and meeting friends worldwide.
          </p>
        </header>

        <AdBanner placement="blogInline" format="horizontal" />

        <div className="hub-grid">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="hub-card"
            >
              <span className="hub-time">📖 {post.readTime}</span>
              <h2>{post.title}</h2>
              <p>{post.desc}</p>
              <span className="hub-read">Read Article →</span>
            </Link>
          ))}
        </div>

        <AdBanner placement="blogBottom" format="horizontal" />

        <footer className="hub-footer">
          <Link href="/">Home</Link>
          <Link href="/promote">Promote / Partner</Link>
          <Link href="/omegle-alternative">Omegle Alternative</Link>
          <Link href="/omegle-alternative-india">Omegle Alternative India</Link>
          <Link href="/free-random-video-chat">Free Random Video Chat</Link>
          <Link href="/privacy">Privacy Policy</Link>
        </footer>
      </div>

      <style jsx>{`
        .blog-hub-wrap {
          min-height: 100vh;
          background: radial-gradient(circle at 50% 0%, #1e1b4b 0%, #030712 65%);
          color: #f8fafc;
          padding: 2rem 1.25rem 4rem;
          font-family: "Inter", sans-serif;
        }
        .hub-inner {
          max-width: 1080px;
          margin: 0 auto;
        }
        .hub-nav {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 2.5rem;
          flex-wrap: wrap;
        }
        .hub-logo {
          font-size: 1.5rem;
          font-weight: 900;
          color: #ffffff;
          text-decoration: none;
        }
        .hub-logo span {
          background: linear-gradient(135deg, #a855f7, #ec4899);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .hub-cta {
          padding: 8px 16px;
          border-radius: 999px;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          color: #fff;
          text-decoration: none;
          font-weight: 800;
          font-size: 0.85rem;
        }
        .hub-back {
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #cbd5e1;
          text-decoration: none;
          font-weight: 700;
          font-size: 0.85rem;
        }
        .hub-header {
          text-align: center;
          max-width: 720px;
          margin: 0 auto 2rem;
        }
        .hub-pill {
          display: inline-block;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          color: #a5b4fc;
          background: rgba(99, 102, 241, 0.15);
          border: 1px solid rgba(99, 102, 241, 0.3);
          padding: 4px 12px;
          border-radius: 999px;
          margin-bottom: 12px;
        }
        .hub-header h1 {
          margin: 0 0 12px;
          font-size: clamp(1.8rem, 4vw, 2.8rem);
          font-weight: 900;
          line-height: 1.15;
        }
        .hub-header p {
          margin: 0;
          color: #94a3b8;
          font-size: 1rem;
          line-height: 1.6;
        }
        .hub-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
          gap: 18px;
          margin: 2rem 0;
        }
        .hub-card {
          display: flex;
          flex-direction: column;
          background: rgba(15, 23, 42, 0.75);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          padding: 20px;
          text-decoration: none;
          color: inherit;
          transition: transform 0.2s ease, border-color 0.2s ease;
        }
        .hub-card:hover {
          transform: translateY(-3px);
          border-color: rgba(129, 140, 248, 0.45);
        }
        .hub-time {
          font-size: 0.72rem;
          font-weight: 800;
          color: #a5b4fc;
          margin-bottom: 8px;
        }
        .hub-card h2 {
          margin: 0 0 8px;
          font-size: 1.08rem;
          font-weight: 800;
          line-height: 1.35;
          color: #f8fafc;
        }
        .hub-card p {
          margin: 0 0 14px;
          font-size: 0.88rem;
          color: #94a3b8;
          line-height: 1.5;
          flex: 1;
        }
        .hub-read {
          font-size: 0.84rem;
          font-weight: 800;
          color: #c084fc;
        }
        .hub-footer {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 16px;
          margin-top: 2.5rem;
          padding-top: 1.5rem;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }
        .hub-footer a {
          color: #94a3b8;
          text-decoration: none;
          font-size: 0.86rem;
          font-weight: 600;
        }
      `}</style>
    </div>
  );
}
