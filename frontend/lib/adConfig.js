// Central Ad & Monetization Configuration for ZoneMeet
// Update IDs / scripts here once your AdSense, Adsterra, Monetag, or Affiliate accounts are approved.

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://api.zonemeet.chat";

export const AD_CONFIG = {
  // 1. Google AdSense (SAFE FOR: Home, Blog, and SEO pages ONLY — never enable on /chat)
  adsense: {
    enabled: false, // Set to true after adding your ca-pub ID and slot IDs below
    clientId: process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "", // e.g. "ca-pub-1234567890123456"
    blockedRoutes: ["/chat", "/chat_new", "/login", "/signup", "/admin", "/payment-success", "/privacy", "/terms", "/refund"],
    slots: {
      homeBanner: "",   // e.g. "1111111111"
      blogInline: "",   // e.g. "2222222222"
      blogBottom: "",   // e.g. "3333333333"
      seoBanner: "",    // e.g. "4444444444"
    },
  },

  // 2. Adsterra / Monetag Display Banners (SAFE FOR: /chat searching screen, Next-break, & reward modal)
  adsterra: {
    enabled: false, // Set to true after adding Adsterra/Monetag banner invoke scripts below
    slots: {
      // Example: { key: "your_32_char_key", width: 320, height: 50, scriptSrc: "https://..." }
      chatSearching: null,
      chatNextBreak: null,
      rewardModal: null,
      homeBanner: null,
    },
  },

  // 3. Inter-Match "Next" Ad Break (shown every Nth Next click on /chat for non-VIP users)
  nextBreak: {
    enabled: true,
    everyNthNext: 5,    // Show after every 5 Next clicks
    durationSeconds: 4, // Short 4-second photo/display break
  },

  // 4. Daily Rewarded Ad Coins (10 videos/day, 10 coins/video = max 100 coins/day)
  rewardAd: {
    enabled: true,
    dailyLimit: 10,
    coinsPerVideo: 10,
    durationSeconds: 15, // 15 seconds watch time per video reward
    directLinkUrl: "",   // Optional: Monetag / Adsterra Direct Link URL to open in a new tab when user clicks Watch
  },

  // 5. Fallback Sponsor / Affiliate Banners (shown when external ad networks are not yet configured)
  // Tip: Replace href/imageUrl with high-paying Affiliate banners (Hostinger, NordVPN, Amazon, etc.) for low-traffic earning!
  fallbackBanners: {
    homeBanner: {
      badge: "SPONSORED • AD-FREE UPGRADE",
      title: "Go 100% Ad-Free + Unlock Gender & Country Filters",
      subtitle: "Upgrade to ZoneMeet VIP or feature your brand banner right here.",
      ctaText: "View VIP Plans →",
      href: "/#pricing-section",
      imageUrl: "",
      isExternal: false,
    },
    blogInline: {
      badge: "FEATURED",
      title: "Try ZoneMeet Live Video Chat — Instant, Moderated & Free",
      subtitle: "Connect face-to-face worldwide with zero downloads and smart safety guardians.",
      ctaText: "Start Chatting →",
      href: "/chat",
      imageUrl: "",
      isExternal: false,
    },
    blogBottom: {
      badge: "RECOMMENDED",
      title: "Upgrade to ZoneMeet VIP for Priority Matching & 0-Sec Skip",
      subtitle: "Enjoy an ad-free experience, instant rewind, and monthly bonus coins.",
      ctaText: "Explore Plans →",
      href: "/#pricing-section",
      imageUrl: "",
      isExternal: false,
    },
    seoBanner: {
      badge: "SPONSORED",
      title: "Meet Real People Worldwide on ZoneMeet",
      subtitle: "Free random video & text chat with 24/7 safety moderation.",
      ctaText: "Launch Video Chat →",
      href: "/chat",
      imageUrl: "",
      isExternal: false,
    },
    chatSearching: {
      badge: "TIP • AD-FREE",
      title: "Tired of waiting? Get 5x Faster Priority Matching",
      subtitle: "VIP members skip queues & remove all ads.",
      ctaText: "Unlock VIP",
      href: "/#pricing-section",
      imageUrl: "",
      isExternal: false,
    },
    chatNextBreak: {
      badge: "SPONSORED PARTNER",
      title: "ZoneMeet VIP — Zero Breaks, Instant Next",
      subtitle: "Remove inter-match breaks & unlock gender + country filters.",
      ctaText: "Go Ad-Free →",
      href: "/#pricing-section",
      imageUrl: "",
      isExternal: false,
    },
    rewardModal: {
      badge: "SPONSORED REWARD",
      title: "ZoneMeet Partner Showcase",
      subtitle: "Watch this 15-second spotlight to earn +10 Free ZoneMeet Coins!",
      ctaText: "Explore VIP Perks",
      href: "/#pricing-section",
      imageUrl: "",
      isExternal: false,
    },
  },
};
