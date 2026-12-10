import Head from "next/head";
import AdBanner from "../components/AdBanner";
import Link from "next/link";

export default function CoomeetAlternative() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Is ZoneMeet affiliated with Coomeet?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "No. ZoneMeet is a completely independent live video chat platform. We have no affiliation, sponsorship, or association with Coomeet. We provide a unique, browser-based, and free random video chat alternative for users seeking unlimited connections."
        }
      },
      {
        "@type": "Question",
        "name": "Is ZoneMeet really a free Coomeet alternative?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, 100%! Unlike classic premium services that charge minute-based credits or push aggressive credit card paywalls, ZoneMeet offers completely free random video chat. You can match, swap, and text chat with users without paying anything."
        }
      },
      {
        "@type": "Question",
        "name": "How does ZoneMeet protect my safety during video chats?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "We combine advanced rapid reporting and verification with secure Google login requirements to eliminate automated bots and spam feeds. Additionally, all our audio/video feeds are routed direct peer-to-peer using WebRTC, meaning your calls are fully encrypted and private."
        }
      },
      {
        "@type": "Question",
        "name": "Do I need to download a mobile application?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "No downloads are needed! ZoneMeet is designed as a browser-first web application. It runs smoothly on Safari, Chrome, Firefox, and default mobile browsers without consuming your phone's memory or battery."
        }
      },
      {
        "@type": "Question",
        "name": "Can I choose to match with local users?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes! ZoneMeet offers customizable language and regional filters. If you are specifically interested in meeting people in South Asia or localized timezones, you can use our dedicated regional features like the Omegle alternative India portal."
        }
      }
    ]
  };

  return (
    <div className="landing-wrap">
      <Head>
        <title>Coomeet Alternative: Free Random Video Chat | ZoneMeet</title>
        <meta
          name="description"
          content="Discover the best free Coomeet alternative. Talk to strangers and enjoy secure, bot-free random video chat without limits on ZoneMeet."
        />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://zonemeet.chat/coomeet-alternative" />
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

        {/* DISCLAIMER */}
        <div className="disclaimer-box">
          <p>
            <strong>Trademark Disclaimer:</strong> ZoneMeet is an independent live video chat platform. Coomeet™ is a registered trademark of its respective owner. 
            References to Coomeet on this page are made strictly for informational, educational, and SEO comparison purposes. ZoneMeet has no affiliation, 
            sponsorship, or partnership with Coomeet, its parent company, or its brand.
          </p>
        </div>

        {/* HERO */}
        <section className="hero">
          <div className="badge">🛡️ INDEPENDENT &amp; 100% FREE</div>
          <h1>
            The Premium<br />
            <span>Free Coomeet Alternative.</span>
          </h1>
          <p className="hero-sub">
            Tired of expensive minute-based credits and bot-filled chat rooms? Welcome to ZoneMeet — the premier 
            <strong>free Coomeet alternative</strong> designed to give you an ultra-fast, secure, and modern 
            <strong>random video chat alternative</strong>. Launch a crystal-clear <strong>video chat with strangers</strong> 
            natively in your browser and connect with verified active users globally.
          </p>
          <div className="hero-btns">
            <Link href="/" className="btn-primary">
              Start Free Video Chat Now
            </Link>
          </div>
        </section>

        {/* FEATURES ROW */}
        <section className="features-grid">
          <div className="feat-card">
            <div className="feat-icon">💸</div>
            <h3>100% Free Matching</h3>
            <p>No monthly subscriptions, no hidden micro-transactions, and no minute-based fees. Connect with real people and enjoy unlimited high-definition video matching completely free of charge.</p>
          </div>
          <div className="feat-card">
            <div className="feat-icon">📱</div>
            <h3>Browser-First Web App</h3>
            <p>Skip the app stores. ZoneMeet works beautifully as a browser-native web app, delivering native performance on Safari, Chrome, and Firefox on both mobile and desktop screens.</p>
          </div>
          <div className="feat-card">
            <div className="feat-icon">🛡️</div>
            <h3>Active Active Moderation</h3>
            <p>Our real-time safety guardians monitor reports and flagged streams to keep the network respectful and safe. Connect with peace of mind in a friendly, positive digital environment.</p>
          </div>
        </section>

        <div className="divider" />

        {/* SECTION 1: THE SEARCH FOR A BETTER WAY TO CHAT */}
        <section className="content-section">
          <h2>The Search for a Safe, Free Way to Connect</h2>
          <p>
            Over the past few years, live cam chat networks have exploded in popularity, letting millions of users bridge geographical distances and experience spontaneous connections. Among the many services that emerged, Coomeet gained a large footprint. However, many users have grown increasingly frustrated by paywalls, micro-transactions, and pay-per-minute credit systems that cut off friendly conversations mid-sentence.
          </p>
          <p>
            The burden of credit-based video networks is a major issue for active users. When every minute of conversation is tied to a credit card transaction, meeting people becomes transactional and stressful instead of fun and relaxing. This frustration has driven a global surge in users searching for a reliable <strong>free Coomeet alternative</strong> or a general <strong>random video chat alternative</strong> that offers high-speed connections and authentic matches without pushing aggressive billing systems. 
          </p>
          <p>
            If you want to comfortably enjoy a <strong>video chat with strangers</strong> without pulling out a credit card, you need a service built around the community, not profit. ZoneMeet was designed from the ground up to solve these exact problems. We believe that global connections should be accessible to everyone, which is why we built a premium system that runs entirely without minute-based paywalls.
          </p>
        </section>

        {/* SECTION 2: WHY ZONEMEET IS THE BEST COOMEET ALTERNATIVE */}
        <section className="content-section">
          <h2>Why ZoneMeet is the Best Coomeet Alternative in 2026</h2>
          <p>
            ZoneMeet is an independent live video chat network that puts user experience, privacy, and community safety first. Unlike legacy platforms, we believe that meeting friends globally should be a free, natural, and open experience. Here is why ZoneMeet is the <strong>best Coomeet alternative</strong> for modern web browsers:
          </p>

          <div className="sub-grid">
            <div className="sub-card">
              <h3>1. Truly Free Access without Limits</h3>
              <p>
                Unlike classic premium services, ZoneMeet does not restrict your call durations or charge you per match. You don't have to keep track of disappearing credits or purchase expensive coin bundles. We offer completely free matching, letting you have long, deep, and uninterrupted conversations with friendly conversationalists.
              </p>
            </div>
            <div className="sub-card">
              <h3>2. Safe, Bot-Free verified Network</h3>
              <p>
                A major complaint on standard chat networks is the sheer volume of automated spambots, fake feeds, and pre-recorded video loops. ZoneMeet tackles this by requiring secure authentication (such as Google Sign-In) to verify active accounts. Coupled with rapid reporting and evidence verification and rapid-report flags, we keep our community authentic.
              </p>
            </div>
            <div className="sub-card">
              <h3>3. Advanced WebRTC Browser Architecture</h3>
              <p>
                Downloading and installing bulky files from the App Store or Google Play Store is a hassle. Our systems are built using cutting-edge WebRTC peer-to-peer standards. By working as a fully mobile-responsive web layout, ZoneMeet acts as a highly optimized browser-native video chat app, conserving your device storage.
              </p>
            </div>
            <div className="sub-card">
              <h3>4. Reconnect with the Friend Circle System</h3>
              <p>
                Found a great connection during a random match? On classic platforms, once you hit "Next", that person is gone forever. ZoneMeet introduces a smart Friend Circle. You can easily add compatible matching partners to your buddies list and start unlimited free direct video calls and text chat sessions later.
              </p>
            </div>
          </div>
        </section>

        <div className="divider" />

        {/* SECTION 3: COMPARISON TABLE */}
        <section className="compare-section">
          <div className="section-header">
            <h2>Feature Comparison: ZoneMeet vs. Coomeet</h2>
            <p>See how our independent, free platform compares to standard premium services.</p>
          </div>
          <div className="table-wrapper">
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>ZoneMeet (Independent)</th>
                  <th>Coomeet</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Pricing Model</strong></td>
                  <td className="highlight-yes">100% Free Random Matching</td>
                  <td className="highlight-no">Premium Credits (Pay-per-minute)</td>
                </tr>
                <tr>
                  <td><strong>App Downloads</strong></td>
                  <td className="highlight-yes">No (Runs natively in Mobile Browser)</td>
                  <td className="highlight-no">Requires app downloads or client files</td>
                </tr>
                <tr>
                  <td><strong>Bot Prevention</strong></td>
                  <td className="highlight-yes">moderation filters & Secure Account Auth</td>
                  <td>Basic captcha checks</td>
                </tr>
                <tr>
                  <td><strong>Privacy & Security</strong></td>
                  <td className="highlight-yes">Direct P2P Encrypted WebRTC streams</td>
                  <td>Centralized server routing</td>
                </tr>
                <tr>
                  <td><strong>Friend Circle List</strong></td>
                  <td className="highlight-yes">Yes (Add matches and call back free)</td>
                  <td className="highlight-no">Limited / Locked behind Paywall</td>
                </tr>
                <tr>
                  <td><strong>Local Country Matching</strong></td>
                  <td className="highlight-yes">Yes (Fully optimized localized servers)</td>
                  <td>Basic global matching</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div className="divider" />

        {/* SECTION 4: GLOBAL SCALE & INTEREST MATCHING */}
        <section className="content-section">
          <h2>Localized Matchmaking and the Global Chat Ecosystem</h2>
          <p>
            ZoneMeet is proud to host active users from over 190 countries, letting you cross borders, practice new languages, 
            and expand your social circle with ease. If you want localized matches, our servers are highly optimized for 
            specific regional populations. For instance, Indian chat users looking to connect locally can utilize our 
            dedicated <Link href="/omegle-alternative-india" className="blog-link">Omegle alternative India</Link> portal to match instantly 
            with active streams in their timezone.
          </p>
          <p>
            For a more general random video matching experience, you can also access our main <Link href="/omegle-alternative" className="blog-link">Omegle alternative</Link> 
            portal to instantly pair with global streams. We also provide comparative resources to help you find the absolute best 
            fit for your social preferences. Check out our comprehensive guide on finding the 
            <Link href="/blog/best-omegle-alternatives" className="blog-link">best Omegle alternatives</Link> to learn more about the safety, 
            usability, and design configurations of leading chat sites.
          </p>
          <p>
            By offering dedicated, fast-loading endpoints and dynamic filtering, ZoneMeet acts as a comprehensive, multi-regional 
            directory. This enables seamless, high-speed peer-to-peer matches whether you want to connect locally within 
            your region or start an international discussion with someone thousands of miles away.
          </p>
        </section>

        {/* SECTION 5: HOW TO START */}
        <section className="steps-section">
          <div className="section-header">
            <h2>How to Talk to Strangers on ZoneMeet</h2>
            <p>Connect with active, verified video feeds in three simple steps.</p>
          </div>
          <div className="steps-container">
            <div className="step">
              <span className="num">1</span>
              <h4>Quick Account Setup</h4>
              <p>Verify your profile using secure Google or email sign-in. This takes under 10 seconds and prevents automated spambots.</p>
            </div>
            <div className="step-arrow">→</div>
            <div className="step">
              <span className="num">2</span>
              <h4>Allow Camera Access</h4>
              <p>Grant temporary browser permissions for your camera and microphone so matches can see and hear you clearly.</p>
            </div>
            <div className="step-arrow">→</div>
            <div className="step">
              <span className="num">3</span>
              <h4>Hit "Connect Now"</h4>
              <p>Immediately match with another verified user. Click "Next" to swap partners or "Add Friend" to keep in touch.</p>
            </div>
          </div>
        </section>

        <div className="divider" />

        {/* SECTION 6: SAFETY GUIDELINES */}
        <section className="safety-section">
          <div className="safety-box">
            <div className="safety-title">
              <span>🔞</span>
              <h2>Strictly 18+ Safe and Respectful Community</h2>
            </div>
            <p>
              ZoneMeet is dedicated to fostering a friendly, respectful, and safe community. Our free Coomeet alternative is strictly restricted to users aged 18 and older. We enforce a zero-tolerance policy against nudity, harassment, commercial advertising, and abusive behavior. Any policy violations result in an immediate and permanent IP-level ban. Please use our rapid-flag report button to help us keep our platform safe and positive.
            </p>
          </div>
        </section>

        <div className="divider" />

        {/* SECTION 7: FAQ SECTION */}
        <AdBanner placement="seoBanner" format="horizontal" />

        <section className="faq-section">
          <div className="section-header">
            <h2>Frequently Asked Questions (FAQ)</h2>
            <p>Answers to common questions about using ZoneMeet as your go-to video chat app.</p>
          </div>
          <div className="faq-list">
            <div className="faq-item">
              <h3>Is ZoneMeet affiliated with Coomeet?</h3>
              <p>No. ZoneMeet is a completely independent live video chat platform. We have no affiliation, sponsorship, or association with Coomeet. We provide a unique, browser-based, and free random video chat alternative for users seeking unlimited connections.</p>
            </div>
            <div className="faq-item">
              <h3>Is ZoneMeet really a free Coomeet alternative?</h3>
              <p>Yes, 100%! Unlike classic premium services that charge minute-based credits or push aggressive credit card paywalls, ZoneMeet offers completely free random video chat. You can match, swap, and text chat with users without paying anything.</p>
            </div>
            <div className="faq-item">
              <h3>How does ZoneMeet protect my safety during video chats?</h3>
              <p>We combine advanced rapid reporting and verification with secure Google login requirements to eliminate automated bots and spam feeds. Additionally, all our audio/video feeds are routed direct peer-to-peer using WebRTC, meaning your calls are fully encrypted and private.</p>
            </div>
            <div className="faq-item">
              <h3>Do I need to download a mobile application?</h3>
              <p>No downloads are needed! ZoneMeet is designed as a browser-first web application. It runs smoothly on Safari, Chrome, Firefox, and default mobile browsers without consuming your phone's memory or battery.</p>
            </div>
            <div className="faq-item">
              <h3>Can I choose to match with local users?</h3>
              <p>Yes! ZoneMeet offers customizable language and regional filters. If you are specifically interested in meeting people in South Asia or localized timezones, you can use our dedicated regional features like the Omegle alternative India portal.</p>
            </div>
          </div>
        </section>

        {/* BOTTOM CTA */}
        <section className="cta-bottom">
          <h2>Ready to experience the best Coomeet alternative?</h2>
          <p>Join thousands of active users online right now. Click below to start your safe random video call instantly!</p>
          <Link href="/" className="btn-primary btn-lg">
            Start Live Video Chat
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
        .top-nav { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; }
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

        /* DISCLAIMER BOX */
        .disclaimer-box {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 60px;
          color: #64748b;
          font-size: 0.85rem;
          line-height: 1.6;
        }
        .disclaimer-box strong { color: #94a3b8; }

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

        .divider { height: 1px; background: linear-gradient(to right, transparent, rgba(255,255,255,0.08), transparent); margin: 70px 0; }

        /* CONTENT SECTIONS */
        .content-section { margin-bottom: 60px; font-size: 1.1rem; line-height: 1.8; color: #cbd5e1; }
        .content-section h2 { font-size: 2.2rem; font-weight: 900; color: white; margin-bottom: 24px; letter-spacing: -0.5px; }
        .content-section p { margin-bottom: 20px; }
        .content-section strong { color: white; }
        
        /* SUB GRID */
        .sub-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 30px; }
        .sub-card {
          background: rgba(255,255,255,0.01);
          border: 1px solid rgba(255,255,255,0.04);
          border-radius: 24px;
          padding: 30px;
          transition: 0.3s;
        }
        .sub-card:hover { border-color: rgba(99,102,241,0.25); background: rgba(255,255,255,0.03); }
        .sub-card h3 { font-size: 1.25rem; font-weight: 800; color: white; margin-bottom: 12px; }
        .sub-card p { font-size: 0.92rem; line-height: 1.6; color: #94a3b8; }

        /* COMPARE SECTION */
        .section-header { text-align: center; margin-bottom: 50px; }
        .section-header h2 { font-size: 2.5rem; font-weight: 900; margin-bottom: 12px; }
        .section-header p { color: #64748b; font-size: 1.05rem; }

        /* COMPARISON TABLE */
        .table-wrapper { overflow-x: auto; background: rgba(255,255,255,0.01); border: 1px solid rgba(255,255,255,0.05); border-radius: 24px; padding: 10px; }
        .compare-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.95rem; }
        .compare-table th, .compare-table td { padding: 18px 24px; border-bottom: 1px solid rgba(255,255,255,0.05); }
        .compare-table th { font-weight: 800; color: white; font-size: 1.05rem; text-transform: uppercase; letter-spacing: 0.5px; }
        .compare-table td { color: #94a3b8; }
        .compare-table tr:last-child td { border-bottom: none; }
        .highlight-yes { color: #86efac !important; font-weight: 600; }
        .highlight-no { color: #fca5a5 !important; }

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

        .blog-link {
          color: #818cf8;
          text-decoration: underline;
          font-weight: 600;
          transition: color 0.2s;
        }
        .blog-link:hover {
          color: #a5b4fc;
        }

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
          .sub-grid { grid-template-columns: 1fr; }
          .steps-container { flex-direction: column; }
          .step-arrow { transform: rotate(90deg); margin: 10px 0; }
        }

        @media (max-width: 768px) {
          .landing-inner { padding: 20px 14px 40px !important; }
          .top-nav { flex-direction: column !important; gap: 15px !important; text-align: center !important; margin-bottom: 40px !important; }
          .disclaimer-box { padding: 15px !important; margin-bottom: 40px !important; font-size: 0.8rem !important; }
          .hero h1 { font-size: 2.2rem !important; letter-spacing: -1px !important; }
          .hero-sub { font-size: 1.05rem !important; }
          .hero { margin-bottom: 40px !important; }
          .btn-primary { padding: 14px 28px !important; font-size: 1rem !important; border-radius: 12px !important; width: 100% !important; display: block !important; text-align: center !important; }
          .btn-lg { padding: 16px 32px !important; font-size: 1.1rem !important; }
          .divider { margin: 40px 0 !important; }
          .feat-card { padding: 25px 20px !important; border-radius: 20px !important; }
          .content-section h2 { font-size: 1.7rem !important; }
          .sub-card { padding: 20px !important; border-radius: 20px !important; }
          .section-header h2 { font-size: 1.8rem !important; }
          .compare-table th, .compare-table td { padding: 12px 14px !important; font-size: 0.85rem !important; }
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
