import Head from "next/head";
import AdBanner from "../components/AdBanner";
import Link from "next/link";

export default function OmegleAlternativeIndia() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Is ZoneMeet the best Omegle alternative India has to offer?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, absolutely! Unlike classic video chats that are plagued with spam, bots, and security vulnerabilities, ZoneMeet integrates real-time active moderation, reliable end-to-end encryption, and a robust friend system to provide the safest and most modern Omegle alternative in India."
        }
      },
      {
        "@type": "Question",
        "name": "Is it free to talk to strangers online in India here?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, matching and text chatting are free. We also offer daily bonuses and streak multipliers, allowing active community members to unlock advanced filters and personalization for free."
        }
      },
      {
        "@type": "Question",
        "name": "Is my personal data safe on Indian video chat rooms?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Your privacy is our number one priority. All audio and video streams are routed peer-to-peer (P2P) using WebRTC, which is fully encrypted. ZoneMeet does not record, store, or monitor your private communications, keeping you entirely safe."
        }
      },
      {
        "@type": "Question",
        "name": "Do I need to download an Android or iOS application?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "No app store downloads are required! ZoneMeet is a fully mobile-responsive web application that runs directly inside your default mobile or desktop browser (Safari, Chrome, Firefox, etc.) with extreme smoothness."
        }
      }
    ]
  };

  return (
    <div className="landing-wrap">
      <Head>
        <title>Omegle Alternative India: Random Indian Chat | ZoneMeet</title>
        <meta
          name="description"
          content="Looking for a secure Omegle alternative in India? Meet friendly strangers online with ZoneMeet's premium, fully moderated Indian video chat room."
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://zonemeet.chat/omegle-alternative-india" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      </Head>

      {/* DYNAMIC SPHERES */}
      <div className="sphere s1" />
      <div className="sphere s2" />
      <div className="sphere s3" />
      <div className="grid-overlay" />

      <div className="landing-inner">
        {/* NAV */}
        <nav className="top-nav">
          <Link href="/" className="logo">
            Zone<span>Meet</span>
          </Link>
          <Link href="/" className="back-btn">
            ← Live Video Chat
          </Link>
        </nav>

        {/* HERO */}
        <section className="hero">
          <div className="badge">🇮🇳 THE PREMIER INDIAN CONNECTION</div>
          <h1>
            The Leading<br />
            <span>Omegle Alternative in India.</span>
          </h1>
          <p className="hero-sub">
            Say goodbye to unsafe and spammy random video chats. Welcome to ZoneMeet — a secure, fully moderated, 
            and modern web platform designed to help you <strong>talk to strangers online in India</strong> and enjoy 
            premium <strong>random video chat in India</strong>. Meet real people and make lasting global friends 
            in a safe digital environment.
          </p>
          <div className="hero-btns">
            <Link href="/" className="btn-primary">
              Start Indian Video Chat Now
            </Link>
          </div>
        </section>

        {/* FEATURES ROW */}
        <section className="features-grid">
          <div className="feat-card">
            <div className="feat-icon">⚡</div>
            <h3>Seamless WebRTC Calling</h3>
            <p>Experience crystal-clear, high-definition <strong>indian video chat</strong> with our advanced peer-to-peer technology. Low latency, no delays, and crystal-clear sound, optimized even on mobile networks.</p>
          </div>
          <div className="feat-card">
            <div className="feat-icon">🛡️</div>
            <h3>Smart ZoneMeet Guardian Moderation</h3>
            <p>Our rapid report systems analyze reports and monitor streams to block spam, bots, and offensive behavior. Relax in a secure online environment built for respectful users.</p>
          </div>
          <div className="feat-card">
            <div className="feat-icon">🌍</div>
            <h3>Global & Regional Filters</h3>
            <p>Easily customize your matching preferences. Meet someone next door or cross borders to chat with strangers from over 190 countries worldwide.</p>
          </div>
        </section>

        <div className="divider" />

        {/* WHY ZONEMEET IS BETTER THAN OMEGLE */}
        <section className="compare-section">
          <div className="section-header">
            <h2>The Perfect Omegle Alternative India Deserves</h2>
            <p>Omegle has gone, but the thrill of meeting people remains. Here is why ZoneMeet is the superior next-generation platform.</p>
          </div>
          <div className="compare-grid">
            <div className="compare-card">
              <span className="bullet">🇮🇳</span>
              <div>
                <strong>Designed for Indian Users</strong>
                <p>Enjoy local server optimization and seamless matching with peers nearby. It is the best <strong>indian video chat</strong> experience with lightning-fast speeds.</p>
              </div>
            </div>
            <div className="compare-card">
              <span className="bullet">🔒</span>
              <div>
                <strong>Absolute Privacy Protection</strong>
                <p>Your connections are direct and fully encrypted. We do not store log transcripts or stream logs on our backend, preserving your digital confidentiality.</p>
              </div>
            </div>
            <div className="compare-card">
              <span className="bullet">🤖</span>
              <div>
                <strong>Zero Fake Accounts & Spambots</strong>
                <p>We require secure authentication models (such as Google Sign-In) to verify active accounts and actively prevent automated bots from ruining your stream.</p>
              </div>
            </div>
            <div className="compare-card">
              <span className="bullet">💬</span>
              <div>
                <strong>Add Friends & Keep in Touch</strong>
                <p>Liked someone you met during a random match? Add them to your global circle and continue your conversation with free direct video calls later.</p>
              </div>
            </div>
          </div>
        </section>

        <div className="divider" />

        {/* SEO RICH CONTENT SECTIONS */}
        <section className="content-section">
          <h2>The Rising Demand for Safe Online Communication in India</h2>
          <p>
            With the rapid growth of high-speed mobile internet across India, online communication has become a core part of 
            daily life. Millions of young adults from Delhi, Mumbai, Bangalore, Kolkata, and beyond are actively looking 
            to connect with the global community. Spontaneous chat platforms have always been popular, but older sites were 
            often ruined by security flaws, spambots, and offensive behavior. Since Omegle closed down, the search for a 
            dependable, secure, and modern <strong>Omegle alternative India</strong> has grown immensely.
          </p>
          <p>
            Indian internet users want a platform that offers more than just random matchmaking. They require localized servers 
            for fast loading speeds, robust protection against fraud, and a clean environment where women and men can 
            participate in discussions comfortably. ZoneMeet is built specifically to address these requests, ensuring a premium 
            <strong>random video chat in India</strong> experience that prioritizes respect, safety, and modern performance.
          </p>

          <h3>Key Advantages of Localized Matchmaking</h3>
          <p>
            By designing servers and features specifically for the South Asian demographic, ZoneMeet optimizes the video chat 
            experience:
          </p>
          <ul>
            <li><strong>Low Latency WebRTC Streams:</strong> Our localized servers route video calling data efficiently, preventing stuttering and connection drops, even on basic mobile networks.</li>
            <li><strong>Cultural Connections:</strong> Narrow down matches to Indian timezones to talk to strangers who share your languages, cultural interests, or educational backgrounds.</li>
            <li><strong>Secure Socializing:</strong> Verify profiles using secure methods like Google login, keeping the network authentic, bot-free, and respectful.</li>
          </ul>
        </section>

        <section className="content-section">
          <h2>How ZoneMeet Guardian Protects Users on Indian Video Chat Rooms</h2>
          <p>
            A common drawback of traditional video calling platforms was the lack of active moderation. Users frequently 
            encountered offensive content or automated loops with no way to block them. ZoneMeet addresses this with 
            our <strong>ZoneMeet Guardian</strong>. This advanced moderation software scans active video streams in the background 
            to identify nudity, harassment, and policy violations.
          </p>
          <p>
            When a violation is detected, the ZoneMeet Guardian immediately flags the account, warning or banning the user 
            automatically. This proactive moderation makes ZoneMeet the safest place to enjoy <strong>Indian video chat</strong>. 
            Combined with our community-driven report buttons, we maintain a positive space for everyone.
          </p>

          <h3>Essential Guidelines for Safe Indian Stranger Chat</h3>
          <p>
            To get the most out of your matches on ZoneMeet while maintaining absolute privacy, we recommend following these 
            practical guidelines:
          </p>
          <ol>
            <li><strong>Maintain Anonymity:</strong> Do not share personal details, social media handles, or financial info during your chats. Keep conversations on our secure platform.</li>
            <li><strong>Check Your Background:</strong> Ensure that your camera does not display objects that show your exact home or work location.</li>
            <li><strong>Respect the Guidelines:</strong> ZoneMeet enforces a strict 18+ policy. Respect your conversation partners and follow our community guidelines to prevent account suspension.</li>
            <li><strong>Report Instantly:</strong> Help us keep our community clean. Use the report button if you encounter bots, bad behavior, or scams.</li>
          </ol>
        </section>

        <section className="content-section">
          <h2>Linking with the Global and Local Social Network</h2>
          <p>
            ZoneMeet bridges the gap between local and global social matching. While you can match locally in India, you can 
            also clear your filters to talk to strangers in 190+ countries, making it a great tool for cultural exchange 
            and language practice.
          </p>
          <p>
            If you want to discover alternative services, feel free to visit our global <Link href="/omegle-alternative" className="blog-link">Omegle alternative</Link> portal. 
            For credit-free options, check our <Link href="/coomeet-alternative" className="blog-link">Coomeet alternative</Link> comparison, 
            or review our comprehensive guide on finding the <Link href="/blog/best-omegle-alternatives" className="blog-link">best Omegle alternatives</Link>.
          </p>
        </section>

        <div className="divider" />

        {/* HOW TO START */}
        <section className="steps-section">
          <div className="section-header">
            <h2>How to Talk to Strangers Online in India</h2>
            <p>Start your first <strong>random video chat india</strong> experience in three effortless steps.</p>
          </div>
          <div className="steps-container">
            <div className="step">
              <span className="num">1</span>
              <h4>Quick and Secure Register</h4>
              <p>Sign up securely with your Google account or email. It takes less than 10 seconds to create your secure profile.</p>
            </div>
            <div className="step-arrow">→</div>
            <div className="step">
              <span className="num">2</span>
              <h4>Set Match Parameters</h4>
              <p>Filter by language, region, or gender settings to customize your matches and connect with relevant peers.</p>
            </div>
            <div className="step-arrow">→</div>
            <div className="step">
              <span className="num">3</span>
              <h4>Tap "Connect Now"</h4>
              <p>Instantly launch a direct, secure connection. Swap to the next match with a single tap if you wish to skip.</p>
            </div>
          </div>
        </section>

        <div className="divider" />

        {/* 18+ RULES ACCESSIBILITY */}
        <section className="safety-section">
          <div className="safety-box">
            <div className="safety-title">
              <span>🔞</span>
              <h2>Strictly 18+ Safe and Respectful Indian Community</h2>
            </div>
            <p>
              ZoneMeet is dedicated to fostering a friendly, respectful, and adult-friendly environment. Our random video chat in India is strictly limited to users aged 18 and older. We enforce a zero-tolerance policy against nudity, harassment, commercial spam, and hate speech. Violations lead to immediate, permanent hardware and IP-level bans. Please help us maintain a friendly community by using our rapid-report buttons.
            </p>
          </div>
        </section>

        <div className="divider" />

        {/* FAQ SECTION */}
        <AdBanner placement="seoBanner" format="horizontal" />

        <section className="faq-section">
          <div className="section-header">
            <h2>Frequently Asked Questions</h2>
            <p>Everything you need to know about using ZoneMeet as your go-to Indian video chat platform.</p>
          </div>
          <div className="faq-list">
            <div className="faq-item">
              <h3>Is ZoneMeet the best Omegle alternative India has to offer?</h3>
              <p>Yes, absolutely! Unlike classic video chats that are plagued with spam, bots, and security vulnerabilities, ZoneMeet integrates real-time active moderation, reliable end-to-end encryption, and a robust friend system to provide the safest and most modern Omegle alternative in India.</p>
            </div>
            <div className="faq-item">
              <h3>Is it free to talk to strangers online in India here?</h3>
              <p>Yes, matching and text chatting are free. We also offer daily bonuses and streak multipliers, allowing active community members to unlock advanced filters and personalization for free.</p>
            </div>
            <div className="faq-item">
              <h3>Is my personal data safe on Indian video chat rooms?</h3>
              <p>Your privacy is our number one priority. All audio and video streams are routed peer-to-peer (P2P) using WebRTC, which is fully encrypted. ZoneMeet does not record, store, or monitor your private communications, keeping you entirely safe.</p>
            </div>
            <div className="faq-item">
              <h3>Do I need to download an Android or iOS application?</h3>
              <p>No app store downloads are required! ZoneMeet is a fully mobile-responsive web application that runs directly inside your default mobile or desktop browser (Safari, Chrome, Firefox, etc.) with extreme smoothness.</p>
            </div>
          </div>
        </section>

        {/* BOTTOM CTA */}
        <section className="cta-bottom">
          <h2>Ready to experience the ultimate Omegle alternative India?</h2>
          <p>Join thousands of active users online from Delhi, Mumbai, Bangalore, and across the globe. Click below to start chatting now!</p>
          <Link href="/" className="btn-primary btn-lg">
            Start Random Video Chat
          </Link>
        </section>

        {/* FOOTER */}
        <footer className="footer">
          <p>© 2026 ZoneMeet. All rights reserved.</p>
          <div className="footer-links">
            <Link href="/">Home</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/refund">Refunds</Link>
          </div>
        </footer>
      </div>

      <style jsx>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .landing-wrap {
          background: #000;
          min-height: 100vh;
          color: white;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          position: relative;
          overflow-x: hidden;
        }

        /* DYNAMIC BG */
        .sphere {
          position: fixed;
          border-radius: 50%;
          filter: blur(130px);
          z-index: 0;
          pointer-events: none;
        }
        .s1 { width: 700px; height: 700px; top: -15%; right: -10%; background: #6366f1; opacity: 0.12; }
        .s2 { width: 600px; height: 600px; bottom: -10%; left: -10%; background: #ec4899; opacity: 0.1; }
        .s3 { width: 400px; height: 400px; top: 50%; left: 40%; background: #a855f7; opacity: 0.07; }
        .grid-overlay {
          position: fixed; inset: 0;
          background-image: radial-gradient(rgba(255,255,255,0.025) 1px, transparent 1px);
          background-size: 40px 40px;
          z-index: 1;
        }

        .landing-inner {
          max-width: 1100px;
          margin: 0 auto;
          padding: 40px 24px 60px;
          position: relative;
          z-index: 2;
        }

        /* NAV */
        .top-nav { display: flex; justify-content: space-between; align-items: center; margin-bottom: 80px; }
        .logo { font-size: 1.8rem; font-weight: 900; text-decoration: none; color: white; letter-spacing: -1px; }
        .logo span { color: #6366f1; }
        .back-btn {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          padding: 10px 22px;
          border-radius: 50px;
          color: #94a3b8;
          text-decoration: none;
          font-weight: 700;
          font-size: 0.88rem;
          transition: 0.3s;
        }
        .back-btn:hover { background: #6366f1; color: white; transform: translateX(-4px); }

        /* HERO */
        .hero { text-align: center; max-width: 800px; margin: 0 auto 90px; }
        .badge {
          display: inline-block;
          background: rgba(99,102,241,0.12);
          border: 1px solid rgba(99,102,241,0.25);
          color: #a5b4fc;
          padding: 7px 18px;
          border-radius: 50px;
          font-size: 0.75rem;
          font-weight: 800;
          letter-spacing: 1.5px;
          margin-bottom: 24px;
        }
        .hero h1 { font-size: 4rem; font-weight: 900; line-height: 1.1; letter-spacing: -2px; margin-bottom: 22px; }
        .hero h1 span { background: linear-gradient(135deg, #6366f1, #a855f7, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .hero-sub { color: #94a3b8; font-size: 1.25rem; line-height: 1.7; margin-bottom: 35px; }
        .hero-sub strong { color: white; }
        .hero-btns { display: flex; justify-content: center; }
        .btn-primary {
          background: linear-gradient(135deg, #6366f1, #ec4899);
          color: white;
          padding: 18px 36px;
          border-radius: 16px;
          font-weight: 800;
          font-size: 1.1rem;
          text-decoration: none;
          transition: 0.3s;
          box-shadow: 0 10px 30px rgba(99, 102, 241, 0.35);
          border: none;
          cursor: pointer;
        }
        .btn-primary:hover {
          transform: translateY(-3px);
          box-shadow: 0 15px 35px rgba(99, 102, 241, 0.55);
        }
        .btn-lg {
          padding: 20px 42px;
          font-size: 1.2rem;
        }

        /* FEATURES GRID */
        .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-bottom: 50px; }
        .feat-card {
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.06);
          padding: 35px 24px;
          border-radius: 28px;
          transition: 0.3s;
        }
        .feat-card:hover { transform: translateY(-8px); border-color: #6366f1; background: rgba(99,102,241,0.04); }
        .feat-icon { font-size: 2.2rem; margin-bottom: 16px; }
        .feat-card h3 { font-size: 1.25rem; font-weight: 800; margin-bottom: 10px; }
        .feat-card p { color: #94a3b8; font-size: 0.9rem; line-height: 1.6; }
        .feat-card strong { color: white; }

        .divider { height: 1px; background: linear-gradient(to right, transparent, rgba(255,255,255,0.08), transparent); margin: 70px 0; }

        /* COMPARE SECTION */
        .section-header { text-align: center; margin-bottom: 50px; }
        .section-header h2 { font-size: 2.5rem; font-weight: 900; margin-bottom: 12px; }
        .section-header p { color: #64748b; font-size: 1.05rem; }
        .compare-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .compare-card {
          display: flex; gap: 16px; align-items: flex-start;
          background: rgba(255,255,255,0.01);
          border: 1px solid rgba(255,255,255,0.04);
          border-radius: 24px;
          padding: 28px;
          transition: 0.3s;
        }
        .compare-card:hover { border-color: rgba(99,102,241,0.25); background: rgba(99,102,241,0.03); }
        .bullet { font-size: 1.5rem; flex-shrink: 0; }
        .compare-card strong { display: block; color: white; font-size: 1.1rem; margin-bottom: 8px; }
        .compare-card p { color: #94a3b8; font-size: 0.92rem; line-height: 1.6; }

        /* STEPS */
        .steps-container { display: flex; align-items: center; gap: 12px; }
        .step {
          flex: 1;
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 24px;
          padding: 35px 24px;
          text-align: center;
          transition: 0.3s;
        }
        .step:hover { border-color: rgba(99,102,241,0.3); background: rgba(99,102,241,0.04); transform: translateY(-6px); }
        .num {
          display: inline-flex;
          align-items: center; justify-content: center;
          width: 50px; height: 50px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6366f1, #ec4899);
          font-weight: 900; font-size: 1.3rem;
          margin-bottom: 18px;
        }
        .step h4 { font-size: 1.1rem; font-weight: 800; margin-bottom: 10px; }
        .step p { color: #64748b; font-size: 0.85rem; line-height: 1.5; }
        .step-arrow { font-size: 1.5rem; color: #334155; flex-shrink: 0; }

        /* CONTENT SECTIONS */
        .content-section { margin-bottom: 60px; font-size: 1.1rem; line-height: 1.8; color: #cbd5e1; }
        .content-section h2 { font-size: 2.2rem; font-weight: 900; color: white; margin-bottom: 24px; letter-spacing: -0.5px; }
        .content-section h3 { font-size: 1.6rem; font-weight: 800; color: white; margin: 30px 0 15px; letter-spacing: -0.5px; }
        .content-section p { margin-bottom: 20px; }
        .content-section strong { color: white; }
        .content-section ul, .content-section ol { margin: 0 0 24px 24px; }
        .content-section li { margin-bottom: 12px; font-size: 1.02rem; }
        .blog-link { color: #818cf8; text-decoration: underline; font-weight: 600; }
        .blog-link:hover { color: #a5b4fc; }

        /* SAFETY SECTION */
        .safety-box {
          background: linear-gradient(145deg, rgba(239,68,68,0.07), rgba(15,23,42,0.6));
          border: 1px solid rgba(239,68,68,0.25);
          border-radius: 30px;
          padding: 40px;
          position: relative;
          overflow: hidden;
        }
        .safety-box::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 4px;
          background: linear-gradient(to right, #ef4444, #f97316);
        }
        .safety-title { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
        .safety-title span { font-size: 2.2rem; }
        .safety-title h2 { font-size: 1.6rem; font-weight: 900; color: #fca5a5; }
        .safety-box p { color: #94a3b8; font-size: 0.95rem; line-height: 1.7; }

        /* FAQ SECTION */
        .faq-section { margin-top: 20px; }
        .faq-list { display: flex; flex-direction: column; gap: 16px; }
        .faq-item {
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.05);
          border-radius: 20px;
          padding: 28px 32px;
          transition: 0.3s;
        }
        .faq-item:hover { border-color: rgba(99,102,241,0.2); background: rgba(99,102,241,0.03); }
        .faq-item h3 { font-size: 1.05rem; font-weight: 800; margin-bottom: 10px; color: #e2e8f0; }
        .faq-item p { color: #64748b; font-size: 0.9rem; line-height: 1.65; }

        /* CTA BOTTOM */
        .cta-bottom { text-align: center; max-width: 700px; margin: 90px auto; padding: 0 20px; }
        .cta-bottom h2 { font-size: 2.6rem; font-weight: 900; margin-bottom: 15px; }
        .cta-bottom p { color: #94a3b8; font-size: 1.15rem; margin-bottom: 30px; line-height: 1.6; }

        /* FOOTER */
        .footer {
          text-align: center;
          padding: 50px 0 20px;
          border-top: 1px solid rgba(255,255,255,0.05);
          color: #475569;
          font-size: 0.88rem;
        }
        .footer-links { display: flex; justify-content: center; flex-wrap: wrap; gap: 24px; margin-top: 18px; }
        .footer-links a { color: #64748b; text-decoration: none; transition: 0.3s; font-weight: 600; }
        .footer-links a:hover { color: #6366f1; }

        /* RESPONSIVE */
        @media (max-width: 900px) {
          .hero h1 { font-size: 2.8rem; }
          .features-grid { grid-template-columns: 1fr; }
          .compare-grid { grid-template-columns: 1fr; }
          .steps-container { flex-direction: column; }
          .step-arrow { transform: rotate(90deg); margin: 10px 0; }
        }

        @media (max-width: 768px) {
          .landing-inner { padding: 20px 14px 40px !important; }
          .top-nav { flex-direction: column !important; gap: 15px !important; text-align: center !important; margin-bottom: 40px !important; }
          .hero h1 { font-size: 2.2rem !important; letter-spacing: -1px !important; }
          .hero-sub { font-size: 1.05rem !important; }
          .hero { margin-bottom: 40px !important; }
          .btn-primary { padding: 14px 28px !important; font-size: 1rem !important; border-radius: 12px !important; width: 100% !important; display: block !important; text-align: center !important; }
          .btn-lg { padding: 16px 32px !important; font-size: 1.1rem !important; }
          .divider { margin: 40px 0 !important; }
          .feat-card { padding: 25px 20px !important; border-radius: 20px !important; }
          .section-header h2 { font-size: 1.8rem !important; }
          .compare-card { padding: 20px !important; border-radius: 20px !important; }
          .step { padding: 25px 20px !important; border-radius: 20px !important; }
          .safety-box { padding: 25px 15px !important; border-radius: 20px !important; }
          .safety-title h2 { font-size: 1.3rem !important; }
          .faq-item { padding: 20px 18px !important; border-radius: 16px !important; }
          .cta-bottom h2 { font-size: 1.8rem !important; }
          .cta-bottom p { font-size: 1rem !important; }
          .cta-bottom { margin: 60px auto !important; }
        }

        @media (max-width: 480px) {
          .hero h1 { font-size: 1.8rem !important; }
          .section-header h2 { font-size: 1.5rem !important; }
        }
      `}</style>
    </div>
  );
}
