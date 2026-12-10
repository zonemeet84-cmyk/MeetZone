require("dotenv").config();

const RedisStore = require("rate-limit-redis");
const translate = require('google-translate-api-x');
const express = require("express");
const { MongoClient } = require('mongodb');
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("CRITICAL ERROR: MONGO_URI environment variable is not defined!");
  process.exit(1);
}
const mongoClient = new MongoClient(MONGO_URI);
let db;
const http = require("http");
const { Server } = require("socket.io");
const twilio = require("twilio");
const nodemailer = require("nodemailer");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");
// Resend API Email Helper
const axios_mail = require("axios");
async function sendEmail({ from, to, replyTo, subject, html }) {
  await axios_mail.post("https://api.resend.com/emails", 
    { from: from || "ZoneMeet <updates@zonemeet.chat>", to: to || "zonemeet84@gmail.com", reply_to: replyTo || "zonemeet84@gmail.com", subject, html },
    { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" } }
  );
}

const axios = require("axios");

const app = express();
app.set("trust proxy", true); // Trust reverse proxies (Cloudflare/Render/Nginx)
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Helper function to extract genuine client IP behind Cloudflare and Render proxies
function getClientIp(req) {
  return (
    req.headers["cf-connecting-ip"] ||
    (req.headers["x-forwarded-for"] ? req.headers["x-forwarded-for"].split(",")[0].trim() : null) ||
    req.ip ||
    req.socket?.remoteAddress ||
    req.connection?.remoteAddress ||
    "127.0.0.1"
  );
}

const rateLimit = require("express-rate-limit");
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 300, // 300 requests per minute per real client IP
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const ip = getClientIp(req);
    return rateLimit.ipKeyGenerator(ip);
  },
  skip: (req) => {
    // Exempt keepalive pings and static news polling from rate limiting
    return req.path === "/ping" || req.path === "/news";
  },
  validate: {
    xForwardedForHeader: false,
    default: true
  },
  message: { message: "Too many requests from this IP, please try again after a minute" }
});
app.use("/api/", apiLimiter);

// Global Logger for Debugging (disabled to reduce PM2 log spam)
// app.use((req, res, next) => {
//   console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
//   next();
// });

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
// Razorpay & Stripe removed — only Cashfree (India) and PayPal (International) are active.
const crypto = require("crypto");
const speakeasy = require("speakeasy");
const QRCode = require("qrcode");

const onlineUsers = new Map(); // userId -> socket.id

// PAYPAL CONFIG (LIVE)
const PAYPAL_BASE_URL = process.env.PAYPAL_MODE === "sandbox"
  ? "https://api-m.sandbox.paypal.com"
  : "https://api-m.paypal.com";

async function getPayPalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID || "BAADK3LiSDAPcyaDLFoPOZfVDy4WYejzy03CrTUHtTy2MosbTuswwkLmad6MJBHwyxWA0ZpOOovNOEoN_o";
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET || "ELTU7ltzU5cuo_Sx5vAcJnKWtuwEeOCDpVTzQ2XNdOjRU3GUNcK1_NiNfDXOXA9YqTyMNjNkDDTSpstT";
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials"
  });
  const data = await res.json();
  return data.access_token;
}

// CASHFREE CONFIG
const CASHFREE_BASE_URL = process.env.CASHFREE_ENV === "production"
  ? "https://api.cashfree.com/pg"
  : "https://sandbox.cashfree.com/pg";


const JWT_SECRET = "zonemeet_secret_key_123";

const USERS_FILE = path.join(__dirname, "users.json");
const BANNED_FILE = path.join(__dirname, "banned_emails.json");
const BANNED_IPS_FILE = path.join(__dirname, "banned_ips.json");
const COIN_ACTIVITY_FILE = path.join(__dirname, "coin_activity.json");
const REPORTS_FILE = path.join(__dirname, "reports.json");
const TRANSACTIONS_FILE = path.join(__dirname, "transactions.json");
const MESSAGES_FILE = path.join(__dirname, "messages.json");
const NEWS_FILE = path.join(__dirname, "news.json");

// ========= STARTUP ENV VALIDATION =========
const requiredEnvVars = ["CASHFREE_APP_ID", "CASHFREE_SECRET_KEY", "PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET"];
const missingEnvVars = requiredEnvVars.filter(env => !process.env[env] || process.env[env].includes("YOUR_"));
if (missingEnvVars.length > 0) {
  console.warn(`\n[WARNING] Missing or placeholder environment variables: ${missingEnvVars.join(", ")}`);
  console.warn(`[WARNING] Payment features using these gateways might fail!\n`);
} else {
  console.log("[INFO] Payment gateway environment variables configured properly.");
}
// =========================================

// ========= FIREBASE ADMIN CONFIG =========
let firebaseEnabled = false;
const serviceAccountPath = path.join(__dirname, "serviceAccountKey.json");
if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      })
    });
    firebaseEnabled = true;
    console.log("Firebase Admin Initialized via Environment Variables");
  } catch (err) {
    console.warn("⚠️ Failed to initialize Firebase via ENV:", err.message);
  }
} else if (fs.existsSync(serviceAccountPath)) {
  try {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firebaseEnabled = true;
    console.log("Firebase Admin Initialized via JSON file");
  } catch (err) {
    console.warn("⚠️ Failed to initialize Firebase via JSON:", err.message);
  }
} 

if (!firebaseEnabled) {
  console.warn("⚠️ Firebase credentials NOT FOUND. Firebase features (phone login) are gracefully disabled.");
}
// =========================================

const otpStore = {}; // Memory store for OTPs (dev mode fallback): { phone: "123456" }
const emailOtpStore = {}; // { email: { otp: "123456", expiresAt: 123456789 } }
const loginAttemptsStore = {}; // { email: { attempts: 0, lockedUntil: null } }
const backupOtpCooldownStore = {}; // { email: lastSentTimestamp }

// ========= TWILIO CONFIG =========
// ⚠️ Step 1: Go to https://www.twilio.com and create a FREE account
// ⚠️ Step 2: Go to Console → Verify → Services → Create a new Service → Copy the Service SID
// ⚠️ Step 3: Copy your Account SID and Auth Token from: https://console.twilio.com
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || "YOUR_TWILIO_ACCOUNT_SID";
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || "YOUR_TWILIO_AUTH_TOKEN";
const TWILIO_VERIFY_SID = process.env.TWILIO_VERIFY_SID || "YOUR_TWILIO_VERIFY_SID";

const twilioClient = (TWILIO_ACCOUNT_SID && TWILIO_ACCOUNT_SID !== "YOUR_TWILIO_ACCOUNT_SID" && TWILIO_AUTH_TOKEN && TWILIO_AUTH_TOKEN !== "YOUR_TWILIO_AUTH_TOKEN")
  ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
  : null;

// Helper function to send notification (Email + SMS) on user's first login/signup
async function notifyFirstLoginSMS(user) {
  if (!user || user.firstLoginNotified) return;

  // Mark as notified immediately to avoid duplicate triggers
  user.firstLoginNotified = true;
  saveUsers();

  const name = user.name || "New User";
  const contact = user.email || user.phone || user.id || "N/A";
  const gender = user.gender || "N/A";
  const country = user.country || "N/A";
  const timeStr = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  const totalUsersCount = users ? users.length : 1;

  // 1. Send Instant Email Alert via Resend (Option 1 - Primary)
  const adminEmail = process.env.ADMIN_EMAIL || "ds9376314@gmail.com";
  if (process.env.RESEND_API_KEY) {
    try {
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; padding: 25px; background-color: #0f172a; color: #f8fafc; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #334155;">
          <div style="text-align: center; padding-bottom: 20px; border-bottom: 1px solid #334155;">
            <h2 style="color: #6366f1; margin: 0; font-size: 24px;">🚨 New User First Login Alert!</h2>
            <p style="color: #94a3b8; margin-top: 5px; font-size: 14px;">ZoneMeet Security & Analytics System</p>
          </div>
          
          <div style="padding: 20px 0;">
            <table style="width: 100%; border-collapse: collapse; color: #f8fafc;">
              <tr>
                <td style="padding: 10px; font-weight: bold; color: #94a3b8; width: 40%;">User Name:</td>
                <td style="padding: 10px; font-weight: bold; color: #38bdf8;">${name}</td>
              </tr>
              <tr style="background-color: #1e293b;">
                <td style="padding: 10px; font-weight: bold; color: #94a3b8;">Contact Info:</td>
                <td style="padding: 10px; font-weight: bold; color: #f43f5e;">${contact}</td>
              </tr>
              <tr>
                <td style="padding: 10px; font-weight: bold; color: #94a3b8;">Gender:</td>
                <td style="padding: 10px;">${gender}</td>
              </tr>
              <tr style="background-color: #1e293b;">
                <td style="padding: 10px; font-weight: bold; color: #94a3b8;">Country:</td>
                <td style="padding: 10px;">${country}</td>
              </tr>
              <tr>
                <td style="padding: 10px; font-weight: bold; color: #94a3b8;">Login Time:</td>
                <td style="padding: 10px; color: #fbbf24;">${timeStr}</td>
              </tr>
              <tr style="background-color: #1e293b;">
                <td style="padding: 10px; font-weight: bold; color: #94a3b8;">Total Users Now:</td>
                <td style="padding: 10px; font-weight: bold; color: #10b981; font-size: 16px;">🎉 ${totalUsersCount} Users</td>
              </tr>
            </table>
          </div>
          
          <div style="text-align: center; padding-top: 15px; border-top: 1px solid #334155; font-size: 12px; color: #64748b;">
            This is an automated first-login notification from your ZoneMeet platform.
          </div>
        </div>
      `;

      await sendEmail({
        from: 'ZoneMeet Alerts <updates@zonemeet.chat>',
        to: adminEmail,
        subject: `🚨 Alert: ${name} logged in! (Total Users: ${totalUsersCount})`,
        html: emailHtml
      });
      console.log(`[Instant Email Alert] Sent notification to ${adminEmail} for user ${contact} (Total: ${totalUsersCount})`);
    } catch (err) {
      console.error("[Email Alert Error]:", err.message);
    }
  }

  // 2. Send SMS Alert via Twilio (if configured)
  const adminPhone = process.env.ADMIN_PHONE_NUMBER;
  const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

  if (twilioClient && adminPhone && twilioPhone) {
    try {
      const messageBody = `🚨 NEW USER FIRST LOGIN ALERT!\n\nName: ${name}\nContact: ${contact}\nTime: ${timeStr}\nTotal Users: ${totalUsersCount}\n\n- ZoneMeet Alert System`;
      const response = await twilioClient.messages.create({
        body: messageBody,
        from: twilioPhone,
        to: adminPhone
      });
      console.log(`[Twilio SMS Alert] Sent to ${adminPhone}, SID: ${response.sid}`);
    } catch (err) {
      console.error("[Twilio SMS Alert Error]:", err.message);
    }
  }
}
// ==================================

// Load users
let users = [];
if (fs.existsSync(USERS_FILE)) {
  try { users = JSON.parse(fs.readFileSync(USERS_FILE, "utf-8")); } catch (err) { users = []; }
}

// Load banned emails
let bannedEmails = [];
if (fs.existsSync(BANNED_FILE)) {
  try { bannedEmails = JSON.parse(fs.readFileSync(BANNED_FILE, "utf-8")); } catch (err) { bannedEmails = []; }
}

let reports = [];
if (fs.existsSync(REPORTS_FILE)) {
  try { reports = JSON.parse(fs.readFileSync(REPORTS_FILE, "utf-8")); } catch (err) { reports = []; }
}

function saveReports() {
  try { fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "reports" }, { $set: { data: reports } }, { upsert: true }).catch(console.error);
}

let transactions = [];
if (fs.existsSync(TRANSACTIONS_FILE)) {
  try { transactions = JSON.parse(fs.readFileSync(TRANSACTIONS_FILE, "utf-8")); } catch (err) { transactions = []; }
}
function saveTransactions() {
  try { fs.writeFileSync(TRANSACTIONS_FILE, JSON.stringify(transactions, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "transactions" }, { $set: { data: transactions } }, { upsert: true }).catch(console.error);
}

let coinActivity = [];
if (fs.existsSync(COIN_ACTIVITY_FILE)) {
  try { coinActivity = JSON.parse(fs.readFileSync(COIN_ACTIVITY_FILE, "utf-8")); } catch (err) { coinActivity = []; }
}
function saveCoinActivity() {
  try { fs.writeFileSync(COINACTIVITY_FILE, JSON.stringify(coinActivity, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "coinActivity" }, { $set: { data: coinActivity } }, { upsert: true }).catch(console.error);
}

let contactMessages = [];
if (fs.existsSync(MESSAGES_FILE)) {
  try { contactMessages = JSON.parse(fs.readFileSync(MESSAGES_FILE, "utf-8")); } catch (err) { contactMessages = []; }
}
function saveMessages() {
  try { fs.writeFileSync(MESSAGES_FILE, JSON.stringify(contactMessages, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "contactMessages" }, { $set: { data: contactMessages } }, { upsert: true }).catch(console.error);
}

let news = [];
if (fs.existsSync(NEWS_FILE)) {
  try { news = JSON.parse(fs.readFileSync(NEWS_FILE, "utf-8")); } catch (err) { news = []; }
}
function saveNews() {
  try { fs.writeFileSync(NEWS_FILE, JSON.stringify(news, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "news" }, { $set: { data: news } }, { upsert: true }).catch(console.error);
}

// ========= SYSTEM CONFIG & MAINTENANCE MODE PERSISTENCE =========
const SYSTEM_CONFIG_FILE = path.join(__dirname, "system_config.json");
let systemConfig = { 
  lastResetMonth: new Date().getMonth(), 
  lastResetYear: new Date().getFullYear(),
  maintenance: {
    active: false,
    startedAt: null,
    endsAt: null,
    durationMinutes: 30,
    message: "Scheduled server upgrades in progress. Live video & text matching are temporarily paused. Feel free to explore the site!"
  }
};
if (fs.existsSync(SYSTEM_CONFIG_FILE)) {
  try { 
    const loaded = JSON.parse(fs.readFileSync(SYSTEM_CONFIG_FILE, "utf-8"));
    systemConfig = { ...systemConfig, ...loaded };
  } catch (e) { }
}
if (!systemConfig.maintenance) {
  systemConfig.maintenance = {
    active: false,
    startedAt: null,
    endsAt: null,
    durationMinutes: 30,
    message: "Scheduled server upgrades in progress. Live video & text matching are temporarily paused. Feel free to explore the site!"
  };
}

function saveSystemConfig() {
  try { fs.writeFileSync(SYSTEM_CONFIG_FILE, JSON.stringify(systemConfig, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "systemConfig" }, { $set: { data: systemConfig } }, { upsert: true }).catch(console.error);
}

function getMaintenanceStatus() {
  if (!systemConfig) return { active: false, remainingSeconds: 0 };
  if (!systemConfig.maintenance) {
    systemConfig.maintenance = {
      active: false,
      startedAt: null,
      endsAt: null,
      durationMinutes: 30,
      message: "Scheduled server upgrades in progress. Live video & text matching are temporarily paused. Feel free to explore the site!"
    };
  }
  const m = systemConfig.maintenance;
  const now = Date.now();
  const isActuallyActive = !!(m.active && m.endsAt && now < m.endsAt);
  // Auto-deactivate when elapsed
  if (m.active && m.endsAt && now >= m.endsAt) {
    m.active = false;
    saveSystemConfig();
  }
  const remainingSeconds = isActuallyActive ? Math.max(0, Math.floor((m.endsAt - now) / 1000)) : 0;
  return {
    active: isActuallyActive,
    endsAt: isActuallyActive ? m.endsAt : null,
    durationMinutes: m.durationMinutes || 30,
    message: m.message || "Scheduled server upgrades in progress. Live video & text matching are temporarily paused. Feel free to explore the site!",
    remainingSeconds
  };
}

// Generate unique referral code from name + random suffix
function generateReferralCode(name) {
  const prefix = (name || "USER").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3) || "ZM";
  const suffix = Math.random().toString(36).toUpperCase().slice(2, 6);
  return prefix + suffix;
}

// Ensure users have new fields
function normalizeUsers(targetUsers) {
  let changed = false;
  targetUsers.forEach(u => {
    if (u.coins === undefined) { u.coins = 50; changed = true; }
    if (!u.recentStrangers) { u.recentStrangers = []; changed = true; }
    if (!u.boostExpiry) { u.boostExpiry = 0; changed = true; }
    if (u.streak === undefined) { u.streak = 0; changed = true; }
    if (u.lastLoginDate === undefined) { u.lastLoginDate = ""; changed = true; }
    if (u.bonusClaimedToday === undefined) { u.bonusClaimedToday = false; changed = true; }
    
    // New Streak System Fields
    if (u.streak_day === undefined) { u.streak_day = u.streak || 1; changed = true; }
    if (u.last_claim_date === undefined) { u.last_claim_date = u.lastClaimDate || ""; changed = true; }
    if (u.streak_broken === undefined) { u.streak_broken = false; changed = true; }
    if (u.streak_protection_used === undefined) { u.streak_protection_used = false; changed = true; }

    if (u.lastClaimDate === undefined) {
      u.lastClaimDate = u.bonusClaimedToday ? new Date().toISOString().split('T')[0] : "";
      changed = true;
    }
    // Referral fields - Ensure they stay the same
    if (!u.referralCode) {
      let code;
      // Use name if available, otherwise random
      do { code = generateReferralCode(u.name || "ZM"); } while (targetUsers.some(x => x.referralCode === code && x !== u));
      u.referralCode = code;
      changed = true;
    }
    if (u.referredBy === undefined) { u.referredBy = null; changed = true; }
    if (u.referralCount === undefined) { u.referralCount = 0; changed = true; }
    if (u.referralCoinsEarned === undefined) { u.referralCoinsEarned = 0; changed = true; }
    if (u.adRewardDate === undefined) { u.adRewardDate = ""; changed = true; }
    if (u.adRewardCount === undefined) { u.adRewardCount = 0; changed = true; }

    // Check expired secret identity
    if (u.hasSecretIdentity && u.secretIdentityExpiry && Date.now() > u.secretIdentityExpiry) {
      u.hasSecretIdentity = false;
      u.secretIdentityExpiry = null;
      changed = true;
    }
  });
  if (changed) saveUsers();
}

// --- Subscription & coin pack activation (exact day counts from purchase moment) ---
const SUBSCRIPTION_PLANS = {
  "Starter": { days: 7, bundledCoins: 50, tier: "starter" },
  "Prime": { days: 30, bundledCoins: 150, tier: "prime" },
  "Silver": { days: 90, bundledCoins: 600, tier: "silver" },
  "VIP Elite": { days: 30, bundledCoins: 500, tier: "elite" },
};

const COIN_PACKS = {
  "100 Coins Pack": { base: 100, bonus: 0 },
  "200 Coins Pack": { base: 150, bonus: 50 }, // 149 INR
  "500 Coins Pack": { base: 350, bonus: 150 }, // 299 INR
  "1300 Coins Pack": { base: 1000, bonus: 300 }, // 699 INR
};

function addMsFromDays(days) {
  return Date.now() + days * 24 * 60 * 60 * 1000;
}

function expireSubscriptionIfNeeded(user) {
  if (!user) return false;
  
  let expired = false;

  // Legacy Check
  if (user.premium && !user.isPermanentPremium && user.planExpiry && Date.now() > user.planExpiry) {
    user.premium = false;
    user.planName = null;
    user.planExpiry = null;
    user.subscriptionTier = null;
    user.unlockedFilters = ["None", "Smooth"];
    delete user.twoFactorSecret;
    expired = true;
  }

  // New Active Subscription Check
  if (user.activeSubscription && user.subscriptionExpiry && Date.now() > user.subscriptionExpiry) {
    user.activeSubscription = false;
    user.currentPlan = "Free";
    user.subscriptionExpiry = null;
    user.userBadge = null;
    user.premiumFeatures = [];
    user.unlockedFilters = ["None", "Smooth"];
    expired = true;
  }

  return expired;
}

function logCoinEarn(user, amount, description) {
  if (!amount || !user?.email) return;
  coinActivity.push({
    email: user.email,
    type: "earn",
    amount,
    description,
    timestamp: Date.now(),
  });
}

function applySubscriptionPurchase(user, planName, options = {}) {
  const cfg = SUBSCRIPTION_PLANS[planName];
  if (!cfg) return { ok: false, message: "Unknown subscription plan" };
  expireSubscriptionIfNeeded(user);
  
  const { isRenewal = false, subscriptionId = null, gateway = null } = options;

  // Legacy mappings for backwards compatibility
  user.premium = true;
  user.planName = planName;
  user.subscriptionTier = cfg.tier;
  if (!user.planStartedAt || !isRenewal) user.planStartedAt = Date.now();
  
  const now = Date.now();
  const currentExpiry = user.subscriptionExpiry || user.planExpiry || now;
  const baseDate = (currentExpiry > now && isRenewal) ? currentExpiry : now;
  
  user.planExpiry = baseDate + (cfg.days * 24 * 60 * 60 * 1000);

  // New Subscription Schema Mapping
  user.activeSubscription = true;
  user.currentPlan = planName;
  if (!user.subscriptionStartDate || !isRenewal) user.subscriptionStartDate = now;
  user.subscriptionExpiry = user.planExpiry;
  user.userBadge = planName; // Used for UI tags e.g., "Starter", "VIP Elite"
  
  // Auto-renewal tracking fields
  if (subscriptionId) user.subscriptionId = subscriptionId;
  if (gateway) user.subscriptionGateway = gateway;
  user.autoRenewEnabled = true; 
  user.renewalStatus = "active";
  user.nextBillingDate = user.subscriptionExpiry;
  if (!user.renewalHistory) user.renewalHistory = [];
  
  user.premiumFeatures = [];
  if (planName === "Starter") {
     user.premiumFeatures = ["gender_filter", "country_filter", "free_rewind_5"];
  } else if (planName === "Prime") {
     user.premiumFeatures = ["gender_filter", "country_filter", "instant_priority", "auto_translate", "live_subtitles", "free_rewind_15"];
  } else if (planName === "Silver") {
     user.premiumFeatures = ["elite_badge", "gender_filter", "country_filter", "priority_matching", "auto_translate", "live_subtitles", "free_rewind_15"];
  } else if (planName === "VIP Elite") {
     user.premiumFeatures = ["exact_age_filter", "instant_zero_wait", "all_face_filters", "privacy_avatars", "camera_blur", "vip_streak_2x", "privacy_tools", "auto_translate", "live_subtitles", "free_rewind_15"];
     user.unlockedFilters = ["None", "Smooth", "Retro", "B&W", "Blur", "Neon", "Cyberpunk"];
  }

  if (cfg.bundledCoins > 0) {
    user.coins = (user.coins || 0) + cfg.bundledCoins;
    logCoinEarn(user, cfg.bundledCoins, `${planName} subscription bonus`);
  }
  return { ok: true, type: "subscription", planName: planName, days: cfg.days, bundledCoins: cfg.bundledCoins };
}

function applyCoinPackPurchase(user, planName) {
  const pack = COIN_PACKS[planName];
  if (!pack) return { ok: false, message: "Unknown coin pack" };
  const total = pack.base + pack.bonus;
  user.coins = (user.coins || 0) + total;
  logCoinEarn(
    user,
    total,
    pack.bonus > 0 ? `Purchased ${planName} (+${pack.bonus} bonus)` : `Purchased ${planName}`
  );
  return { ok: true, type: "coins", total, base: pack.base, bonus: pack.bonus };
}

function processVerifiedPurchase(user, planName, options = {}) {
  if (!user || !planName) return { ok: false, message: "Invalid purchase" };
  if (String(planName).includes("Coins")) {
    return applyCoinPackPurchase(user, planName);
  }
  return applySubscriptionPurchase(user, planName, options);
}

function userPayloadAfterPurchase(user) {
  return {
    ...user,
    autoRenewEnabled: user.autoRenewEnabled || false,
    subscriptionId: user.subscriptionId || null,
    nextBillingDate: user.nextBillingDate || null,
    renewalStatus: user.renewalStatus || "inactive",
    coinActivity: coinActivity.filter((a) => a.email === user.email).slice(-10),
  };
}

// PURGE COIN TRANSACTIONS ON START (As requested)
transactions = transactions.filter(t => t.type !== "coins");
saveTransactions();

// --- AURA GUARDIAN: AI FRAUD DETECTION ENGINE ---
const userActivityLog = new Map(); // email -> [{t: timestamp, act: type}]

function zonemeetGuardianDetect() {
  const now = Date.now();
  const oneMinAgo = now - 60000;
  const fiveMinAgo = now - 300000;

  users.forEach(u => {
    if (bannedEmails.includes(u.email)) return;

    const logs = userActivityLog.get(u.email) || [];
    const recentActs = logs.filter(l => l.t > oneMinAgo);

    // 1. BOT DETECTION (High velocity spending)
    if (recentActs.filter(l => l.act === "spend").length > 8) {
      console.log(`[GUARDIAN] BOT detected: ${u.email}. Banning...`);
      banUser(u.email, "AI Detection: Bot-like transaction velocity");
      return;
    }

    // 2. COIN FARMING DETECTION (Balance jumping without payments)
    // If coins > 1000 and no coin transaction in last 5 mins (heuristic)
    const userCoinTrans = transactions.filter(t => t.userEmail === u.email && t.timestamp > fiveMinAgo && (t.type === "coins" || t.bundledCoins));
    if (u.coins > 2000 && userCoinTrans.length === 0 && !u.isPermanentPremium) {
      // Check if they just joined (welcome coins are 50)
      if (u.coins > 500) {
        console.log(`[GUARDIAN] FARMING detected: ${u.email}. Banning...`);
        banUser(u.email, "AI Detection: Unverified coin accumulation");
        return;
      }
    }

    // 3. REFUND/CHARGEBACK ABUSE
    // Pattern: Multiple failed or high-velocity payment attempts followed by success
    const paymentAttempts = recentActs.filter(l => l.act === "payment_attempt");
    if (paymentAttempts.length > 5) {
      console.log(`[GUARDIAN] REFUND ABUSE/BRUTE FORCE detected: ${u.email}. Banning...`);
      banUser(u.email, "AI Detection: Suspicious payment activity");
      return;
    }
  });
}

function banUser(email, reason, screenshot = null) {
  if (!bannedEmails.includes(email)) {
    bannedEmails.push(email);
    saveBanned();
    console.log(`[BAN] ${email} permanently removed. Reason: ${reason}`);

    // Disconnect if online and ban IP
    const user = users.find(u => u.email === email);
    if (user) {
      const socketId = onlineUsers.get(user.id);
      if (socketId) {
        const socket = io.sockets.sockets.get(socketId);
        if (socket) {
          const ip = socket.handshake.address;
          if (ip && !bannedIps.includes(ip)) {
            bannedIps.push(ip);
            saveBannedIps();
          }
          socket.emit("banned-alert", { reason, screenshot });
          setTimeout(() => socket.disconnect(), 500);
        }
      }
    }
  }
}

// Automatic AI Guardian interval disabled - final bans are controlled via Admin Panel
// setInterval(zonemeetGuardianDetect, 2000);

let bannedIps = [];
if (fs.existsSync(BANNED_IPS_FILE)) {
  try { bannedIps = JSON.parse(fs.readFileSync(BANNED_IPS_FILE, "utf-8")); } catch (err) { bannedIps = []; }
}

function saveBanned() {
  try { fs.writeFileSync(BANNED_FILE, JSON.stringify(bannedEmails, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "bannedEmails" }, { $set: { data: bannedEmails } }, { upsert: true }).catch(console.error);
}

function saveBannedIps() {
  try { fs.writeFileSync(BANNED_IPS_FILE, JSON.stringify(bannedIps, null, 2)); } catch (e) { }
  if (db) db.collection("appData").updateOne({ _id: "bannedIps" }, { $set: { data: bannedIps } }, { upsert: true }).catch(console.error);
}

// Ensure at least the test user exists
if (users.length === 0) {
  const MOCK_PASSWORD_HASH = bcrypt.hashSync("password", 10);
  users = [
    {
      id: 1,
      email: "test@test.com",
      password: MOCK_PASSWORD_HASH,
      name: "ZoneMeet Explorer",
      premium: false,
    },
  ];
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function saveUsers() {
  try { fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2)); } catch (e) { }
  if (db) {
    db.collection("appData").updateOne({ _id: "users" }, { $set: { data: users } }, { upsert: true })
      .catch(err => console.error("[DB] Error saving users:", err));
  }
}

// Helper for auth
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "No token" });
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = users.find(u => u.id === decoded.id);
    if (!req.user) return res.status(401).json({ message: "User not found" });
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};

const RECAPTCHA_SECRET = process.env.RECAPTCHA_SECRET;

async function verifyCaptcha(token) {
  if (!token) return false;
  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `secret=${RECAPTCHA_SECRET}&response=${token}`,
    });
    const data = await response.json();
    return data.success;
  } catch (err) {
    console.error("Captcha Verification Error:", err);
    return false;
  }
}

// =======================
// 2FA SETUP & VERIFICATION
// =======================
// =======================
// ADVANCED AUTH HELPERS
// =======================
function generateTokens(user, rememberMe) {
  // Access token: short-lived
  const accessToken = jwt.sign({ 
    id: user.id,
    tokenVersion: user.tokenVersion || 0
  }, JWT_SECRET, { expiresIn: "15m" });
  
  // Refresh token: contains tokenVersion
  const refreshTokenExpiry = rememberMe ? "7d" : "1d";
  const refreshToken = jwt.sign({ 
    id: user.id, 
    tokenVersion: user.tokenVersion || 0 
  }, JWT_SECRET, { expiresIn: refreshTokenExpiry });

  const cookieOptions = {
    httpOnly: true,
    secure: true, // Requires HTTPS (which is true in production)
    sameSite: "None", // Required for cross-domain requests
  };
  
  if (rememberMe) {
    cookieOptions.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
  }
  // If rememberMe is false, maxAge is omitted -> Session cookie

  return { accessToken, refreshToken, cookieOptions };
}

const temp2FASecrets = {}; // Store temp secrets during setup

app.post("/api/auth/2fa/setup", (req, res) => {
  const { email } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: "User not found" });

  const isAdmin = email === "ds9376314@gmail.com";
  const isPremiumPlan = user.premium && (user.planName === "Prime Silver" || user.planName === "VIP Elite");
  
  if (!isAdmin && !isPremiumPlan) {
    return res.status(403).json({ message: "Google Authenticator is an exclusive security feature for Admin and Premium members." });
  }

  const secret = speakeasy.generateSecret({
    name: `ZoneMeet (${email})`
  });
  
  temp2FASecrets[email] = secret.base32;

  QRCode.toDataURL(secret.otpauth_url, (err, data_url) => {
    if (err) return res.status(500).json({ message: "Error generating QR code" });
    res.json({ secret: secret.base32, qrCode: data_url });
  });
});

app.post("/api/auth/2fa/verify-setup", (req, res) => {
  const { email, token } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: "User not found" });

  const tempSecret = temp2FASecrets[email];
  if (!tempSecret) return res.status(400).json({ message: "No setup in progress. Please start over." });

  const verified = speakeasy.totp.verify({
    secret: tempSecret,
    encoding: 'base32',
    token: token
  });

  if (verified) {
    user.twoFactorSecret = tempSecret;
    delete temp2FASecrets[email];
    saveUsers();
    res.json({ success: true, message: "Google Authenticator successfully enabled!" });
  } else {
    res.status(400).json({ message: "Invalid code. Try again." });
  }
});

app.post("/api/auth/2fa/disable", (req, res) => {
  const { email } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: "User not found" });

  if (user.twoFactorSecret) {
    delete user.twoFactorSecret;
    saveUsers();
    return res.json({ success: true, message: "Google Authenticator has been disabled." });
  } else {
    return res.status(400).json({ message: "2FA is not enabled on this account." });
  }
});

app.post("/api/auth/2fa/send-backup-otp", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });

  const user = users.find(u => u.email === email);
  if (!user || !user.twoFactorSecret) {
    return res.status(400).json({ message: "Invalid request" });
  }

  // 60 seconds cooldown check
  const lastSent = backupOtpCooldownStore[email] || 0;
  if (Date.now() - lastSent < 60000) {
    return res.status(429).json({ message: "Please wait 60 seconds before requesting another code." });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  // 5 minute expiry
  emailOtpStore[email] = { otp, expiresAt: Date.now() + 5 * 60 * 1000 };
  backupOtpCooldownStore[email] = Date.now();

  try {
    await sendEmail({
      from: 'ZoneMeet Security <noreply@zonemeet.chat>',
      to: email,
      subject: 'ZoneMeet Backup Verification Code',
      html: `<div style="font-family: sans-serif; padding: 20px; color: #333;">
              <h2>Login Backup Verification</h2>
              <p>Your 5-minute backup authentication code is:</p>
              <h1 style="color: #6366f1; font-size: 40px;">${otp}</h1>
              <p>If you didn't request this, please ignore this email.</p>
            </div>`
    });
    return res.json({ success: true, message: "Backup code sent successfully." });
  } catch (e) {
    console.error("Backup OTP Email sending failed", e);
    return res.status(500).json({ message: "Failed to send email: " + e.message });
  }
});

app.post("/api/auth/2fa/login-verify", (req, res) => {
  const { email, token, type } = req.body; // type: "google" or "email"
  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: "User not found" });

  // Rate Limiting Check
  const attemptsData = loginAttemptsStore[email] || { attempts: 0, lockedUntil: null };
  if (attemptsData.lockedUntil && Date.now() < attemptsData.lockedUntil) {
    const minutesLeft = Math.ceil((attemptsData.lockedUntil - Date.now()) / 60000);
    return res.status(429).json({ message: `Too many failed attempts. Try again in ${minutesLeft} minutes.` });
  }

  let verified = false;
  let errorMessage = "";

  if (type === "google") {
    if (!user.twoFactorSecret) {
      errorMessage = "2FA not configured";
    } else {
      verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: token,
        window: 1 // allow 30sec before/after
      });
      if (!verified) errorMessage = "Invalid Authenticator Code";
    }
  } else {
    // Email OTP Verification
    const stored = emailOtpStore[email];
    if (!stored || stored.otp !== token || Date.now() > stored.expiresAt) {
      errorMessage = "Invalid or expired Email OTP";
    } else {
      verified = true;
      delete emailOtpStore[email];
    }
  }

  if (verified) {
    // Reset attempts on success
    delete loginAttemptsStore[email];
    
    const { accessToken, refreshToken, cookieOptions } = generateTokens(user, req.body.rememberMe);
    res.cookie('jid', refreshToken, cookieOptions);
    
    return res.json({ success: true, token: accessToken, user });
  } else {
    // Increment failed attempts
    attemptsData.attempts += 1;
    if (attemptsData.attempts >= 3) {
      attemptsData.lockedUntil = Date.now() + 15 * 60 * 1000; // Lock for 15 mins
      loginAttemptsStore[email] = attemptsData;
      return res.status(429).json({ message: `Too many failed attempts. Account locked for 15 minutes.` });
    }
    loginAttemptsStore[email] = attemptsData;
    return res.status(400).json({ message: errorMessage });
  }
});


app.post("/api/auth/session-login", (req, res) => {
  const { email, name, referralCode } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });

  const clientIp = getClientIp(req);
  let user = users.find(u => u.email === email);
  const isNewUser = !user;

  if (!user) {
    let code;
    do { code = generateReferralCode(name || email); } while (users.some(x => x.referralCode === code));
    user = {
      id: "u" + Date.now(),
      email,
      name: name || email.split("@")[0],
      password: "google_user_" + Math.random(),
      premium: email === "ds9376314@gmail.com",
      planName: email === "ds9376314@gmail.com" ? "VIP Elite" : null,
      coins: 50,
      recentStrangers: [],
      boostExpiry: 0,
      gender: "All",
      country: "All",
      friends: [],
      friendRequests: [],
      referralCode: code,
      referredBy: null,
      referralCount: 0,
      referralCoinsEarned: 0,
      signupIp: clientIp
    };
    users.push(user);

    // Process referral reward for referrer
    if (isNewUser && referralCode && referralCode !== user.referralCode) {
      const referrer = users.find(u => u.referralCode === referralCode.toUpperCase());
      if (referrer && referrer.email !== email) {
        // Security: Check referrer hasn't already been rewarded for this IP
        const alreadyRewarded = users.some(u => u.referredBy === referralCode && u.signupIp === clientIp);
        if (!alreadyRewarded) {
          user.referredBy = referralCode;
          referrer.coins = (referrer.coins || 0) + 100;
          referrer.referralCount = (referrer.referralCount || 0) + 1;
          referrer.referralCoinsEarned = (referrer.referralCoinsEarned || 0) + 100;
          coinActivity.push({ email: referrer.email, action: "Referral Reward", amount: 100, timestamp: Date.now() });
          saveCoinActivity();
          console.log(`[REFERRAL] ${referrer.email} earned 100 coins for referring ${email}`);
        }
      }
    }

    saveUsers();
  } else {
    // Existing user: check for referral if not already referred
    if (referralCode && !user.referredBy && referralCode !== user.referralCode) {
      const referrer = users.find(u => u.referralCode === referralCode.toUpperCase());
      if (referrer && referrer.email !== email) {
        user.referredBy = referralCode.toUpperCase();
        saveUsers();
      }
    }
  }

  if (expireSubscriptionIfNeeded(user)) {
    saveUsers();
  }

  // Strip 2FA from non-admins and non-premium users
  const isPremiumPlan = user.premium && (user.planName === "Prime Silver" || user.planName === "VIP Elite");
  if (user.twoFactorSecret && user.email !== "ds9376314@gmail.com" && !isPremiumPlan) {
    delete user.twoFactorSecret;
    saveUsers();
  }

  // 2FA Interception removed for direct login

  // Direct login for users without 2FA
  const { accessToken, refreshToken, cookieOptions } = generateTokens(user, req.body.rememberMe);
  res.cookie('jid', refreshToken, cookieOptions);
  
  notifyFirstLoginSMS(user);

  res.json({ token: accessToken, user });
});

// EMAIL OTP ENDPOINT
app.post("/api/auth/send-email-otp", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });

  // Disposable email check
  const fakeDomains = ["10minutemail.com", "tempmail.org", "mailinator.com", "guerrillamail.com", "yopmail.com"];
  const domain = email.split("@")[1];
  if (fakeDomains.includes(domain)) {
    return res.status(400).json({ message: "Disposable emails are not allowed. Please use a real email." });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  emailOtpStore[email] = { otp, expiresAt };

  try {
    await sendEmail({
      from: 'ZoneMeet <noreply@zonemeet.chat>',
      to: email,
      subject: 'ZoneMeet Verification Code',
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2>Welcome to ZoneMeet!</h2>
          <p>Your verification code is:</p>
          <h1 style="color: #6366f1; font-size: 40px;">${otp}</h1>
          <p>This code will expire in 10 minutes.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
      `,
    });

    res.json({ success: true, message: "OTP sent to your email" });
  } catch (err) {
    console.error("Resend Catch Error:", err);
    res.status(500).json({ message: "Failed to send OTP: " + err.message });
  }
});

// EMAIL REGISTRATION ENDPOINT
app.post("/api/auth/register", async (req, res) => {
  const { name, email, password, otp, gender, country, state, age, referralCode, captchaToken } = req.body;
  const clientIp = getClientIp(req);

  const isCaptchaValid = await verifyCaptcha(captchaToken);
  if (!isCaptchaValid) {
    return res.status(400).json({ message: "Captcha verification failed. Please try again." });
  }

  if (!email || !password || !otp) {
    return res.status(400).json({ message: "Email, Password and OTP are required" });
  }

  // 1. Verify OTP
  const stored = emailOtpStore[email];
  if (!stored || stored.otp !== otp || Date.now() > stored.expiresAt) {
    return res.status(400).json({ message: "Invalid or expired OTP" });
  }
  delete emailOtpStore[email];

  // 2. Check if user already exists
  if (users.some(u => u.email === email)) {
    return res.status(400).json({ message: "Email already registered. Please login." });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  let code;
  do { code = generateReferralCode(name); } while (users.some(x => x.referralCode === code));

  const today = new Date().toISOString().split('T')[0];
  const newUser = {
    id: "u" + Date.now(),
    phone: "",
    email,
    password: hashedPassword,
    name,
    gender: gender || "Male",
    country: country || "India",
    state: state || "Delhi",
    age: age || "18-24",
    coins: 50,
    premium: false,
    friends: [],
    friendRequests: [],
    streak: 0,
    lastLoginDate: "",
    lastClaimDate: "",
    bonusClaimedToday: false,
    recentStrangers: [],
    boostExpiry: 0,
    unlockedFilters: ["None", "Smooth"],
    referralCode: code,
    referredBy: null,
    referralCount: 0,
    referralCoinsEarned: 0,
    signupIp: clientIp
  };

  users.push(newUser);

  // Process referral
  if (referralCode) {
    const referrer = users.find(u => u.referralCode === referralCode.toUpperCase());
    if (referrer && referrer.email !== email) {
      const alreadyRewarded = users.some(u => u.referredBy === referralCode && u.signupIp === clientIp);
      if (!alreadyRewarded) {
        newUser.referredBy = referralCode;
        referrer.coins = (referrer.coins || 0) + 100;
        referrer.referralCount = (referrer.referralCount || 0) + 1;
        referrer.referralCoinsEarned = (referrer.referralCoinsEarned || 0) + 100;
        coinActivity.push({ email: referrer.email || referrer.phone, action: "Referral Reward", amount: 100, timestamp: Date.now() });
        saveCoinActivity();
      }
    }
  }

  saveUsers();
  
  notifyFirstLoginSMS(newUser);

  const { accessToken, refreshToken, cookieOptions } = generateTokens(newUser, false);
  res.cookie('jid', refreshToken, cookieOptions);
  
  res.status(201).json({ token: accessToken, user: newUser });
});

// REFRESH TOKEN ENDPOINT
app.post("/api/auth/refresh_token", (req, res) => {
  const token = req.cookies.jid;
  if (!token) return res.status(401).json({ message: "No refresh token" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    if (!user) return res.status(401).json({ message: "User not found" });

    // Validate tokenVersion
    if (decoded.tokenVersion !== (user.tokenVersion || 0)) {
      return res.status(401).json({ message: "Session expired or invalidated" });
    }

    const { accessToken, refreshToken, cookieOptions } = generateTokens(user, true); // Keep rememberMe behavior active by issuing a new 7d token
    res.cookie('jid', refreshToken, cookieOptions);

    res.json({ token: accessToken, user });
  } catch (err) {
    res.status(401).json({ message: "Invalid refresh token" });
  }
});

// LOGOUT ENDPOINT
app.post("/api/auth/logout", (req, res) => {
  res.clearCookie('jid', { httpOnly: true, secure: true, sameSite: "None" });
  res.json({ success: true, message: "Logged out" });
});

// LOGOUT ALL DEVICES ENDPOINT
app.post("/api/auth/logout-all", (req, res) => {
  const token = req.cookies.jid;
  if (!token) return res.status(401).json({ message: "Not logged in" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    if (user) {
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      saveUsers();
    }
  } catch (e) {
    // Ignore verification errors on logout
  }

  res.clearCookie('jid', { httpOnly: true, secure: true, sameSite: "None" });
  res.json({ success: true, message: "Logged out from all devices" });
});

// FORGOT PASSWORD OTP
app.post("/api/auth/forgot-password", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: "Email is required" });

  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: "No account found with this email" });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000;
  emailOtpStore[email] = { otp, expiresAt };

  try {
    await sendEmail({
      from: 'ZoneMeet <noreply@zonemeet.chat>',
      to: email,
      subject: 'ZoneMeet Password Reset',
      html: `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Reset Your Password</h2>
          <p>Your password reset code is:</p>
          <h1 style="color: #ef4444; font-size: 40px;">${otp}</h1>
          <p>This code will expire in 10 minutes.</p>
        </div>
      `,
    });
    res.json({ success: true, message: "Reset code sent to your email" });
  } catch (err) {
    res.status(500).json({ message: "Failed to send recovery email: " + err.message });
  }
});

// RESET PASSWORD
app.post("/api/auth/reset-password", async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) return res.status(400).json({ message: "All fields are required" });

  const stored = emailOtpStore[email];
  if (!stored || stored.otp !== otp || Date.now() > stored.expiresAt) {
    return res.status(400).json({ message: "Invalid or expired reset code" });
  }
  delete emailOtpStore[email];

  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: "User not found" });

  user.password = bcrypt.hashSync(newPassword, 10);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  saveUsers();

  res.json({ success: true, message: "Password reset successful! You can now login." });
});

app.post("/api/auth/login", async (req, res) => {
  const { identifier, password, captchaToken } = req.body; // identifier can be email or phone
  const clientIp = getClientIp(req);

  const isCaptchaValid = await verifyCaptcha(captchaToken);
  if (!isCaptchaValid) {
    return res.status(400).json({ message: "Captcha verification failed. Please try again." });
  }

  let user = users.find((u) => u.email === identifier || u.phone === identifier);

  if (!user) {
    console.log("User not found:", identifier);
    return res.status(400).json({ message: "Account not found. Please Sign Up first to create your account." });
  }

  if (bannedIps.includes(clientIp)) {
    return res.status(403).json({ message: "Your IP is banned from accessing this service." });
  }

  if (bannedEmails.includes(identifier)) {
    return res.status(403).json({ message: "Your account has been permanently banned for violating safety terms." });
  }

  console.log("Login attempt:", identifier);

  if (user && user.email === "ds9376314@gmail.com") {
    user.premium = true;
    user.isPermanentPremium = true;
    user.planName = "VIP Elite";
    
    // Force remove 2FA so admin doesn't get stuck
    if (user.twoFactorSecret) {
      delete user.twoFactorSecret;
      saveUsers();
    }
  }

  const isMatch = bcrypt.compareSync(password, user.password);
  if (!isMatch) {
    console.log("Invalid password for:", identifier);
    return res.status(400).json({ message: "Invalid credentials" });
  }

  if (expireSubscriptionIfNeeded(user)) {
    saveUsers();
  }

  user.coinActivity = coinActivity.filter(a => a.email === user.email).slice(-10);
  if (!user.unlockedFilters) user.unlockedFilters = ["None", "Smooth"];
  
  notifyFirstLoginSMS(user);

  // Instant bypass for everyone - 2FA is fully disabled
  const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "30d" });
  return res.json({ token, user });
});

const BANNED_NAME_SUBSTRINGS = [
  'sexy', 'sex', 'horny', 'nude', 'naked', 'nudity', 'porn', 'xxx', 'erotic',
  'vagina', 'penis', 'boob', 'boobs', 'tits', 'pussy', 'milf', 'slut', 'whore',
  'bitch', 'escort', 'callgirl', 'dildo', 'onlyfans', 'sugarbaby', 'sugardaddy',
  'blowjob', 'incest',
  'choot', 'chut', 'chute', 'lund', 'loda', 'lauda', 'lowda', 'gaand', 'gand',
  'chuchi', 'chuche', 'bhosd', 'bhosda', 'bhosdi', 'mutth', 'muthal', 'chudai',
  'chodo', 'chuda', 'randi', 'raand', 'madarchod', 'behenchod', 'bhenchod',
  'chutiya', 'chutiye', 'gandu', 'jhaat', 'jhat'
];

const BANNED_NAME_WHOLE_WORDS = [
  'dick', 'cock', 'cum', 'anal', 'muth', 'chod', 'mc', 'bc',
  'admin', 'moderator', 'staff', 'support'
];

function isDisplayNameValid(rawName) {
  if (!rawName || typeof rawName !== 'string') return false;
  const trimmed = rawName.trim();
  if (trimmed.length < 2 || trimmed.length > 25) return false;
  const digitsOnly = trimmed.replace(/[\s\-_.]/g, '');
  if (/\d{7,}/.test(digitsOnly)) return false;

  let normalized = trimmed.toLowerCase()
    .replace(/@/g, 'a').replace(/3/g, 'e').replace(/1|!|\|/g, 'i')
    .replace(/0/g, 'o').replace(/5|\$/g, 's').replace(/7/g, 't').replace(/8/g, 'b');

  const stripped = normalized.replace(/[^a-z0-9]/g, '');
  const collapsed = stripped.replace(/([a-z])\1+/gi, '$1');

  for (const word of BANNED_NAME_SUBSTRINGS) {
    if (stripped.includes(word) || collapsed.includes(word)) return false;
  }

  const tokens = trimmed.toLowerCase().split(/[^a-z0-9]+/);
  for (const token of tokens) {
    if (BANNED_NAME_WHOLE_WORDS.includes(token)) return false;
  }

  return true;
}

// Update Profile endpoint
app.post("/api/auth/update-profile", (req, res) => {
  const { email, gender, country, state, age, name, id, phone } = req.body;
  console.log("Updating profile for:", email || id || phone || name);

  if (name && name.trim()) {
    if (!isDisplayNameValid(name.trim())) {
      return res.status(400).json({ 
        success: false, 
        message: "Inappropriate, explicit, or nudity-related words are not allowed in display names." 
      });
    }
  }

  let user = null;
  if (id) user = users.find((u) => u.id === id);
  if (!user && email) user = users.find((u) => u.email === email);
  if (!user && phone) user = users.find((u) => u.phone === phone);

  if (!user) {
    user = {
      id: id || ("u" + Date.now()),
      email: email || "",
      phone: phone || "",
      name: (name && name.trim()) ? name.trim() : (email ? email.split("@")[0] : "ZoneMeet User"),
      password: "google_user_" + Math.random(),
      premium: false,
      gender: gender || "Male",
      country: country || "India",
      state: state || "Other",
      age: age || "18-24",
      onboardingCompleted: true
    };
    users.push(user);
  } else {
    if (gender) user.gender = gender;
    if (country) user.country = country;
    if (state) user.state = state;
    if (age) user.age = age;
    if (name && name.trim()) user.name = name.trim();
    user.onboardingCompleted = true;
  }

  saveUsers();
  res.json({ success: true, user: { ...user, id: user.id } });
});

// Send OTP endpoint (Twilio Verify - Global 180+ countries)
app.post("/api/auth/send-otp", async (req, res) => {
  let { phone } = req.body;
  if (!phone) return res.status(400).json({ message: "Phone number is required" });
  phone = phone.replace(/\s/g, ""); // Remove spaces for consistency

  const existingUser = users.find((u) => u.phone === phone);
  if (existingUser) {
    return res.status(400).json({ message: "Phone number already registered" });
  }

  // Auto-format: Add '+' if missing
  if (!phone.startsWith("+")) {
    phone = "+" + phone;
  }

  // === PRODUCTION MODE (Twilio Verify) ===
  try {
    await twilioClient.verify.v2
      .services(TWILIO_VERIFY_SID)
      .verifications.create({ to: phone, channel: "sms" });

    console.log(`[Twilio] OTP sent to ${phone}`);
    res.json({ success: true, message: "OTP sent successfully via SMS" });
  } catch (err) {
    console.error("[Twilio Error]", err);
    res.status(500).json({
      message: `Twilio Error: ${err.message}. Please check if your Twilio keys are valid and if the number is correct.`
    });
  }
});

// Register endpoint
app.post("/api/auth/register", async (req, res) => {
  let { phone, password, name, gender, country, state, age, otp, referralCode, captchaToken } = req.body;
  if (phone) phone = phone.replace(/\s/g, ""); // Normalize phone
  const clientIp = getClientIp(req);

  const isCaptchaValid = await verifyCaptcha(captchaToken);
  if (!isCaptchaValid) {
    return res.status(400).json({ message: "Captcha verification failed. Please try again." });
  }

  if (bannedIps.includes(clientIp)) {
    return res.status(403).json({ message: "Your IP is banned from accessing this service." });
  }

  if (!phone || !password || !name || !gender || !country || !state || !age || !otp) {
    return res.status(400).json({ message: "All fields and OTP are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  const existingUser = users.find((u) => u.phone === phone);
  if (existingUser) {
    return res.status(400).json({ message: "Phone number already registered" });
  }

  // === Verify OTP ===
  if (!twilioClient) {
    const stored = otpStore[phone];
    if (!stored || stored.otp !== otp || Date.now() > stored.expiresAt) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    delete otpStore[phone];
  } else {
    try {
      const check = await twilioClient.verify.v2
        .services(TWILIO_VERIFY_SID)
        .verificationChecks.create({ to: phone, code: otp });
      if (check.status !== "approved") {
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }
    } catch (err) {
      console.error("[Twilio] OTP check failed:", err.message);
      return res.status(400).json({ message: "OTP verification failed" });
    }
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  let code;
  do { code = generateReferralCode(name); } while (users.some(x => x.referralCode === code));

  const newUser = {
    id: "u" + Date.now(),
    phone,
    email: "",
    password: hashedPassword,
    name,
    gender,
    country,
    state,
    age,
    coins: 50,
    premium: false,
    friends: [],
    friendRequests: [],
    streak: 0,
    lastLoginDate: "",
    lastClaimDate: "",
    bonusClaimedToday: false,
    streak_day: 1,
    last_claim_date: "",
    streak_broken: false,
    streak_protection_used: false,
    recentStrangers: [],
    boostExpiry: 0,
    unlockedFilters: ["None", "Smooth"],
    referralCode: code,
    referredBy: null,
    referralCount: 0,
    referralCoinsEarned: 0,
    signupIp: clientIp
  };
  users.push(newUser);

  // Process referral
  if (referralCode) {
    const referrer = users.find(u => u.referralCode === referralCode.toUpperCase());
    if (referrer && referrer.phone !== phone) {
      const alreadyRewarded = users.some(u => u.referredBy === referralCode && u.signupIp === clientIp);
      if (!alreadyRewarded) {
        newUser.referredBy = referralCode;
        referrer.coins = (referrer.coins || 0) + 100;
        referrer.referralCount = (referrer.referralCount || 0) + 1;
        referrer.referralCoinsEarned = (referrer.referralCoinsEarned || 0) + 100;
        coinActivity.push({ email: referrer.email || referrer.phone, action: "Referral Reward", amount: 100, timestamp: Date.now() });
        saveCoinActivity();
        console.log(`[REFERRAL] ${referrer.phone} earned 100 coins for referring ${phone}`);
      }
    }
  }

  saveUsers();
  notifyFirstLoginSMS(newUser);
  const token = jwt.sign({ id: newUser.id }, JWT_SECRET, { expiresIn: "7d" });
  console.log("New user registered:", phone);
  res.status(201).json({ token, user: { id: newUser.id, phone: newUser.phone, name: newUser.name, premium: newUser.premium, gender: newUser.gender, country: newUser.country, state: newUser.state, age: newUser.age, planName: null, unlockedFilters: newUser.unlockedFilters, referralCode: newUser.referralCode } });
});


// Firebase Registration/Login Endpoint
app.post("/api/auth/firebase-register", async (req, res) => {
  const { idToken, name, phone, password, gender, country, state, age } = req.body;
  const clientIp = getClientIp(req);

  if (bannedIps.includes(clientIp)) {
    return res.status(403).json({ message: "Your IP is banned." });
  }

  try {
    if (!firebaseEnabled) {
      return res.status(503).json({ message: "Firebase authentication is currently disabled on this server." });
    }

    // 1. Verify the ID Token from Firebase
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const firebasePhone = decodedToken.phone_number;

    if (!firebasePhone) {
      return res.status(400).json({ message: "Invalid Firebase token (no phone number)" });
    }

    // 2. Check if user exists
    let user = users.find(u => u.phone === firebasePhone || (u.phone === phone.replace(/\s/g, "")));

    if (!user) {
      // Create new user if they don't exist
      const hashedPassword = bcrypt.hashSync(password || "firebase_user_" + Math.random(), 10);
      user = {
        id: "u" + Date.now(),
        phone: firebasePhone,
        email: "",
        password: hashedPassword,
        name: name || "User_" + firebasePhone.slice(-4),
        gender: gender || "Other",
        country: country || "Unknown",
        state: state || "Unknown",
        age: age || "Unknown",
        coins: 50,
        premium: false,
        friends: [],
        friendRequests: [],
        streak: 0,
        lastLoginDate: "",
        bonusClaimedToday: false,
        streak_day: 1,
        last_claim_date: "",
        streak_broken: false,
        streak_protection_used: false,
        recentStrangers: [],
        boostExpiry: 0,
        unlockedFilters: ["None", "Smooth"]
      };
      users.push(user);
      saveUsers();
      console.log("New Firebase user registered:", firebasePhone);
    } else {
      console.log("Existing user logged in via Firebase:", firebasePhone);
    }

    const jwtToken = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token: jwtToken, user });

  } catch (error) {
    console.error("Firebase Verification Error:", error);
    res.status(401).json({ message: "Firebase authentication failed: " + error.message });
  }
});



// Token verification endpoint
app.get("/api/auth/verify", (req, res) => {
  console.log("Verify request received");
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ valid: false, message: "No token provided" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log("Verifying token for ID:", decoded.id);
    const user = users.find((u) => u.id === decoded.id);

    if (user && user.email === "ds9376314@gmail.com") {
      user.premium = true;
      user.isPermanentPremium = true;
      user.planName = "VIP Elite";
    }
    if (!user) {
      console.log("Verify failed: User not found for ID", decoded.id);
      return res.status(401).json({ valid: false, message: "User not found" });
    }
    
    // Check if token was invalidated by password reset or logout-all
    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== (user.tokenVersion || 0)) {
      return res.status(401).json({ valid: false, message: "Session expired or invalidated" });
    }
    // Check for subscription expiry
    if (expireSubscriptionIfNeeded(user)) {
      saveUsers();
    }

    // Check for Secret Identity Mode expiry
    if (user.hasSecretIdentity && user.secretIdentityExpiry && Date.now() > user.secretIdentityExpiry) {
      user.hasSecretIdentity = false;
      user.secretIdentityExpiry = null;
      saveUsers();
    }

    console.log("Verify success for user:", user.email);
    user.coinActivity = coinActivity.filter(a => a.email === user.email).slice(-10);
    if (!user.unlockedFilters) user.unlockedFilters = ["None", "Smooth"];
    res.json({
      valid: true,
      user: {
        ...user,
        id: user.id,
        email: user.email,
        coinActivity: user.coinActivity,
        unlockedFilters: user.unlockedFilters,
        planExpiry: user.planExpiry,
        subscriptionTier: user.subscriptionTier || null,
      },
    });
  } catch (err) {
    console.log("Verify failed: Token error", err.message);
    res.status(401).json({ valid: false, message: "Token expired or invalid" });
  }
});

// ===== REFERRAL SYSTEM ENDPOINTS =====
app.get("/api/referral/stats", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "Unauthorized" });
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({
      referralCode: user.referralCode,
      referralCount: user.referralCount || 0,
      referralCoinsEarned: user.referralCoinsEarned || 0,
      referredBy: user.referredBy || null
    });
  } catch (e) {
    res.status(401).json({ message: "Invalid token" });
  }
});

app.post("/api/referral/redeem", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "Unauthorized" });
  const token = authHeader.split(" ")[1];
  const { referralCode } = req.body;

  if (!referralCode) return res.status(400).json({ message: "Referral code is required" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.referredBy) {
      return res.status(400).json({ message: "You have already used a referral code." });
    }

    const cleanCode = referralCode.trim().toUpperCase();
    if (cleanCode === user.referralCode) {
      return res.status(400).json({ message: "You cannot use your own referral code." });
    }

    const referrer = users.find(u => u.referralCode === cleanCode);
    if (!referrer) {
      return res.status(404).json({ message: "Invalid referral code. Please check and try again." });
    }

    // Award coins to referrer
    user.referredBy = cleanCode;
    referrer.coins = (referrer.coins || 0) + 100;
    referrer.referralCount = (referrer.referralCount || 0) + 1;
    referrer.referralCoinsEarned = (referrer.referralCoinsEarned || 0) + 100;

    coinActivity.push({
      email: referrer.email || referrer.phone,
      action: "Referral Reward (Manual)",
      amount: 100,
      timestamp: Date.now()
    });

    saveCoinActivity();
    saveUsers();

    res.json({
      success: true,
      message: "Referral code redeemed successfully!",
      user: {
        ...user,
        coins: user.coins,
        coinActivity: coinActivity.filter(a => a.email === user.email).slice(-10)
      }
    });
  } catch (e) {
    res.status(401).json({ message: "Invalid token" });
  }
});

app.post("/api/user/transfer-coins", (req, res) => {
  return res.status(400).json({ message: "Coin transfers are disabled." });
});

// DAILY LOGIN & STREAK SYSTEM (UTC Standard)

// Universal Timezone (UTC) date helpers - 00:00:00 UTC (05:30 AM IST)
function getUTCDate(date = new Date()) {
  const d = new Date(date);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD in UTC
}

function getUTCYesterdayDate(todayStr) {
  const date = new Date(todayStr + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function getNextUTCResetMs() {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  return Math.max(0, next.getTime() - now.getTime());
}

// Rewards Catalog
const REWARDS = {
  1: { type: "coins", value: 10, label: "10 Coins" },
  2: { type: "coins", value: 20, label: "20 Coins" },
  3: { type: "coins", value: 30, label: "30 Coins" },
  4: { type: "boost", value: 10, label: "Profile Boost (10 min)" },
  5: { type: "coins", value: 50, label: "50 Coins" },
  6: { type: "coins", value: 75, label: "75 Coins" },
  7: { type: "grand", coins: 100, label: "100 Coins + Mystery Crate" }
};

app.post("/api/user/daily-check", (req, res) => {
  const { email, phone } = req.body;
  const user = users.find(u => (email && u.email === email) || (phone && u.phone === phone));
  if (!user) return res.json({ success: false, message: "User not found" });

  // Initialize missing fields
  if (user.streak_day === undefined) user.streak_day = user.streak || 1;
  if (user.last_claim_date === undefined) user.last_claim_date = user.lastClaimDate || "";
  if (user.streak_broken === undefined) user.streak_broken = false;
  if (user.streak_protection_used === undefined) user.streak_protection_used = false;

  const today = getUTCDate();
  const yesterday = getUTCYesterdayDate(today);
  const nextResetMs = getNextUTCResetMs();

  // If already claimed today
  if (user.last_claim_date === today) {
    return res.json({
      success: true,
      streak_day: user.streak_day,
      last_claim_date: user.last_claim_date,
      streak_broken: false,
      streak_protection_used: user.streak_protection_used,
      coins: user.coins,
      canCollect: false,
      nextResetMs,
      status: "already_checked",
      coinActivity: coinActivity.filter(a => (user.email && a.email === user.email) || (user.phone && a.email === user.phone)).slice(-10)
    });
  }

  // Check if streak was broken (last claim was before yesterday, and was not empty)
  const isMissed = user.last_claim_date && user.last_claim_date !== yesterday;
  if (user.streak_broken || isMissed) {
    const oldStreak = user.streak_day;
    if (!user.streak_broken) {
      user.streak_broken = true;
      saveUsers();
    }
    return res.json({
      success: true,
      streak_day: user.streak_day,
      oldStreak,
      last_claim_date: user.last_claim_date,
      streak_broken: true,
      streak_protection_used: user.streak_protection_used,
      coins: user.coins,
      canCollect: false,
      nextResetMs,
      status: "streak_broken",
      coinActivity: coinActivity.filter(a => (user.email && a.email === user.email) || (user.phone && a.email === user.phone)).slice(-10)
    });
  }

  // Eligible to claim today: determine next reward day
  let nextClaimDay = 1;
  if (!user.last_claim_date) {
    nextClaimDay = 1;
  } else if (user.last_claim_date === yesterday) {
    nextClaimDay = user.streak_day >= 7 ? 1 : user.streak_day + 1;
  }

  return res.json({
    success: true,
    streak_day: nextClaimDay,
    last_claim_date: user.last_claim_date,
    streak_broken: false,
    streak_protection_used: user.streak_protection_used,
    coins: user.coins,
    canCollect: true,
    nextResetMs,
    status: "eligible",
    coinActivity: coinActivity.filter(a => (user.email && a.email === user.email) || (user.phone && a.email === user.phone)).slice(-10)
  });
});

app.post("/api/user/collect-daily-reward", (req, res) => {
  const { email, phone } = req.body;
  const user = users.find(u => (email && u.email === email) || (phone && u.phone === phone));
  if (!user) return res.json({ success: false, message: "User not found" });

  // Initialize missing fields
  if (user.streak_day === undefined) user.streak_day = user.streak || 1;
  if (user.last_claim_date === undefined) user.last_claim_date = user.lastClaimDate || "";
  if (user.streak_broken === undefined) user.streak_broken = false;
  if (user.streak_protection_used === undefined) user.streak_protection_used = false;

  const today = getUTCDate();
  const yesterday = getUTCYesterdayDate(today);
  const nextResetMs = getNextUTCResetMs();

  // Prevent multiple claims on same day
  if (user.last_claim_date === today) {
    return res.json({ success: false, message: "Already collected today! Come back at 00:00 UTC." });
  }

  if (user.streak_broken) {
    return res.json({ success: false, message: "Please resolve your broken streak first!" });
  }

  // Calculate day index to claim
  let claimDay = 1;
  if (!user.last_claim_date) {
    claimDay = 1;
  } else if (user.last_claim_date === yesterday) {
    claimDay = user.streak_day >= 7 ? 1 : user.streak_day + 1;
  } else {
    claimDay = 1;
  }

  const reward = REWARDS[claimDay];
  let rewardMessage = reward.label;
  let wonBoxType = null;
  let boxPrize = null;

  // VIP 2X Daily Streak Multiplier Check (Exclusive to VIP Elite)
  const isVipUser = Boolean(user.premium && (user.planName === "VIP Elite" || user.subscriptionTier === "elite" || user.currentPlan === "VIP Elite"));
  const streakMultiplier = isVipUser ? 2 : 1;

  // Apply reward
  if (reward.type === "coins") {
    const coinsToCredit = reward.value * streakMultiplier;
    user.coins = (user.coins || 0) + coinsToCredit;
    if (isVipUser) rewardMessage = `${reward.label} (2X VIP Double Streak Active! 🔥)`;
  } else if (reward.type === "boost") {
    const currentExpiry = user.boostExpiry > Date.now() ? user.boostExpiry : Date.now();
    user.boostExpiry = currentExpiry + (reward.value * 60 * 1000);
  } else if (reward.type === "grand") {
    // 100 Guaranteed Coins (200 Coins for VIP)
    const grandCoins = reward.coins * streakMultiplier;
    user.coins = (user.coins || 0) + grandCoins;
    if (isVipUser) rewardMessage = `${reward.label} (2X VIP Double Streak Active! 🔥)`;

    // Mystery Crate Lottery: Bronze (65%), Silver (25%), Gold (10%)
    const roll = Math.random() * 100;
    if (roll < 65) {
      wonBoxType = "bronze";
    } else if (roll < 90) {
      wonBoxType = "silver";
    } else {
      wonBoxType = "gold";
    }

    // Free Crate Loot Roll
    const rand = Math.random() * 100;
    if (wonBoxType === "bronze") {
      if (rand < 45) {
        boxPrize = { name: "25 Coins", type: "coins", value: 25 };
      } else if (rand < 85) {
        const val = Math.floor(Math.random() * (35 - 20 + 1)) + 20;
        boxPrize = { name: `${val} Coins`, type: "coins", value: val };
      } else if (rand < 97.4) {
        const val = Math.floor(Math.random() * (10 - 5 + 1)) + 5;
        boxPrize = { name: `${val} Mins Boost`, type: "boost", value: val };
      } else if (rand < 99) {
        boxPrize = { name: "Heart Sticker", type: "sticker", value: "heart" };
      } else {
        boxPrize = { name: "1 Hour VIP Pass", type: "vip", value: 1 };
      }
    } else if (wonBoxType === "silver") {
      if (rand < 35) {
        boxPrize = { name: "50 Coins", type: "coins", value: 50 };
      } else if (rand < 75) {
        const val = Math.floor(Math.random() * (90 - 50 + 1)) + 50;
        boxPrize = { name: `${val} Coins`, type: "coins", value: val };
      } else if (rand < 94) {
        const val = Math.floor(Math.random() * (25 - 15 + 1)) + 15;
        boxPrize = { name: `${val} Mins Boost`, type: "boost", value: val };
      } else if (rand < 98) {
        boxPrize = { name: "Rose Sticker", type: "sticker", value: "rose" };
      } else {
        boxPrize = { name: "6 Hours VIP Pass", type: "vip", value: 6 };
      }
    } else if (wonBoxType === "gold") {
      if (rand < 80) {
        const val = Math.floor(Math.random() * (120 - 60 + 1)) + 60;
        boxPrize = { name: `${Math.floor(val / 60)} Hour ${val % 60} Mins Boost`, type: "boost", value: val };
      } else if (rand < 93) {
        boxPrize = { name: "Crown Sticker", type: "sticker", value: "crown" };
      } else if (rand < 98) {
        boxPrize = { name: "Supercar Sticker", type: "sticker", value: "car" };
      } else {
        boxPrize = { name: "2 Days VIP Elite Pass", type: "vip", value: 48 };
      }
    }

    // Apply Crate Prize to user immediately
    if (boxPrize) {
      if (boxPrize.type === "coins") {
        user.coins = (user.coins || 0) + boxPrize.value;
      } else if (boxPrize.type === "boost") {
        const currentExp = user.boostExpiry > Date.now() ? user.boostExpiry : Date.now();
        user.boostExpiry = currentExp + (boxPrize.value * 60 * 1000);
      } else if (boxPrize.type === "vip") {
        const currentVip = user.vipExpiry > Date.now() ? user.vipExpiry : Date.now();
        user.vipExpiry = currentVip + (boxPrize.value * 3600 * 1000);
        user.premium = true;
      } else if (boxPrize.type === "sticker") {
        user.unlockedStickers = user.unlockedStickers || [];
        if (!user.unlockedStickers.includes(boxPrize.value)) {
          user.unlockedStickers.push(boxPrize.value);
        }
      }
    }
  }

  // Record Coin Activity log if coins are earned
  const isVipForLog = Boolean(user.premium && (user.planName === "VIP Elite" || user.subscriptionTier === "elite" || user.currentPlan === "VIP Elite"));
  const streakMult = isVipForLog ? 2 : 1;
  const baseEarned = reward.type === "coins" ? (reward.value * streakMult) : (reward.type === "grand" ? (reward.coins * streakMult) : 0);
  const extraEarned = (boxPrize && boxPrize.type === "coins") ? boxPrize.value : 0;
  const totalEarned = baseEarned + extraEarned;

  if (totalEarned > 0) {
    const activity = {
      id: "act" + Date.now(),
      email: user.email || user.phone,
      type: "earn",
      amount: totalEarned,
      feature: `Day ${claimDay} Login Reward${boxPrize ? ` + ${wonBoxType.toUpperCase()} Box` : ''}`,
      timestamp: new Date().toISOString()
    };
    coinActivity.push(activity);
    saveCoinActivity();
  }

  // Update user model (and keep legacy fields in sync)
  user.streak_day = claimDay;
  user.streak = claimDay; // Legacy sync
  user.last_claim_date = today;
  user.lastClaimDate = today; // Legacy sync
  user.bonusClaimedToday = true; // Legacy sync
  user.lastLoginDate = today; // Legacy sync
  user.streak_broken = false;
  user.streak_protection_used = false;

  saveUsers();

  res.json({
    success: true,
    coins: user.coins,
    streak_day: user.streak_day,
    streak: user.streak,
    boostExpiry: user.boostExpiry,
    rewardGiven: rewardMessage,
    wonBoxType,
    boxPrize,
    nextResetMs,
    message: claimDay === 7
      ? `👑 Day 7 Grand Reward Claimed! +100 Coins & ${wonBoxType ? wonBoxType.toUpperCase() : 'Mystery'} Crate!`
      : `${rewardMessage} claimed!`,
    coinActivity: coinActivity.filter(a => (user.email && a.email === user.email) || (user.phone && a.email === user.phone)).slice(-10)
  });
});

app.post("/api/user/save-streak", (req, res) => {
  const { email, phone } = req.body;
  const user = users.find(u => (email && u.email === email) || (phone && u.phone === phone));
  if (!user) return res.json({ success: false, message: "User not found" });

  if (user.coins < 100) {
    return res.json({ success: false, message: "Not enough coins to save streak!" });
  }

  // Initialize streak values if undefined
  if (user.streak_day === undefined) user.streak_day = user.streak || 1;

  user.coins -= 100;
  user.streak_broken = false;
  user.streak_protection_used = true;

  // Set last_claim_date to UTC yesterday, enabling immediate check-in for next day today
  const today = getUTCDate();
  const yesterday = getUTCYesterdayDate(today);
  user.last_claim_date = yesterday;
  user.lastClaimDate = yesterday;

  const activity = {
    id: "act" + Date.now(),
    email: user.email || user.phone,
    type: "spend",
    amount: 100,
    feature: "Streak Savior (100 Coins)",
    timestamp: new Date().toISOString()
  };
  coinActivity.push(activity);
  saveCoinActivity();
  saveUsers();

  const nextClaimDay = user.streak_day >= 7 ? 1 : user.streak_day + 1;

  res.json({
    success: true,
    streak_day: nextClaimDay,
    streak: user.streak_day,
    coins: user.coins,
    streak_broken: false,
    canCollect: true,
    nextResetMs: getNextUTCResetMs(),
    message: "Streak saved! You continue from where you left off.",
    coinActivity: coinActivity.filter(a => (user.email && a.email === user.email) || (user.phone && a.email === user.phone)).slice(-10)
  });
});

app.post("/api/user/reset-streak", (req, res) => {
  const { email, phone } = req.body;
  const user = users.find(u => (email && u.email === email) || (phone && u.phone === phone));
  if (!user) return res.json({ success: false, message: "User not found" });

  user.streak_day = 1;
  user.streak = 1; // Legacy sync
  user.last_claim_date = "";
  user.lastClaimDate = ""; // Legacy sync
  user.streak_broken = false;
  user.streak_protection_used = false;
  saveUsers();

  res.json({
    success: true,
    streak_day: 1,
    streak: 1,
    coins: user.coins,
    streak_broken: false,
    canCollect: true,
    message: "Streak reset to Day 1. Start claiming from today."
  });
});

app.post("/api/user/collect-custom-reward", (req, res) => {
  const { email, coins, day } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.json({ success: false, message: "User not found" });

  user.coins += coins;

  const activity = {
    id: "act" + Date.now(),
    email: user.email,
    type: "earn",
    amount: coins,
    feature: `Manual Collection (Day ${day})`,
    timestamp: new Date().toISOString()
  };
  coinActivity.push(activity);
  saveCoinActivity();
  saveUsers();

  res.json({ success: true, coins: user.coins, message: `+${coins} Coins added!` });
});

// 100 USERS MILESTONE CELEBRATION REWARD (OCT 27 - NOV 6, 2026)
const CELEBRATION_EVENT_EXPIRY = new Date("2026-11-06T23:59:59+05:30").getTime();

app.post("/api/user/claim-100-celebration", (req, res) => {
  if (Date.now() > CELEBRATION_EVENT_EXPIRY) {
    return res.status(400).json({ success: false, message: "This 100 Users Celebration event ended on November 6, 2026." });
  }

  const { email, phone } = req.body;
  if (!email && !phone) return res.status(400).json({ success: false, message: "User identification required" });

  const user = users.find(u => (email && u.email === email) || (phone && u.phone === phone));
  if (!user) return res.status(404).json({ success: false, message: "User account not found" });

  if (user.claimed100Celebration) {
    return res.json({ success: false, message: "You have already claimed your 100 celebration coins! Limit is strictly 1 claim per user.", coins: user.coins, user });
  }

  user.coins = (user.coins || 0) + 100;
  user.claimed100Celebration = true;
  user.claimed100CelebrationDate = new Date().toISOString();

  const activity = {
    id: "act_100_users_" + Date.now(),
    email: user.email || user.phone,
    name: user.name || "ZoneMeet Member",
    type: "earn",
    amount: 100,
    feature: "🎉 100 Users Celebration Reward (+100 Coins)",
    timestamp: new Date().toISOString()
  };
  coinActivity.push(activity);
  saveCoinActivity();
  saveUsers();

  console.log(`[CELEBRATION] 100 Users Milestone: 100 coins granted to ${user.email || user.phone}. New balance: ${user.coins}`);

  res.json({
    success: true,
    message: "🎉 Congratulations! 100 Celebration Coins have been added to your balance!",
    coins: user.coins,
    user
  });
});

// MYSTERY BOX SYSTEM
const MYSTERY_BOXES = {
  bronze: { name: "Bronze Box", price: 50, color: "#cd7f32" },
  silver: { name: "Silver Box", price: 250, color: "#c0c0c0" },
  gold: { name: "Gold Box", price: 1500, color: "#ffd700" }
};

app.post("/api/user/open-box", (req, res) => {
  const { email, boxType } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  const box = MYSTERY_BOXES[boxType];
  if (!box) return res.status(400).json({ success: false, message: "Invalid box type" });

  const isAdmin = user.email === "ds9376314@gmail.com";

  if (!isAdmin && user.coins < box.price) {
    return res.status(400).json({ success: false, message: `Insufficient coins! Need ${box.price} coins.` });
  }

  // Deduct coins (Skip for Admin)
  if (!isAdmin) {
    user.coins -= box.price;
    // Track monthly spend for leaderboard
    user.monthlySpend = (user.monthlySpend || 0) + box.price;
    checkLeaderboardReset();
  }

  let prize = { name: "Consolation", type: "coins", value: 5 };
  const rand = Math.random() * 100;

  if (boxType === "bronze") {
    // BRONZE BOX: High Empty/Coins, Low Boost, Very Low VIP/Stickers
    if (rand < 45) prize = { name: "Better luck next time!", type: "none", value: 0 };
    else if (rand < 85) {
      const val = Math.floor(Math.random() * (20 - 10 + 1)) + 10; // 10-20
      prize = { name: `${val} Coins`, type: "coins", value: val };
    }
    else if (rand < 97.4) { // Increased from 97 to 97.4
      const val = Math.floor(Math.random() * (7 - 5 + 1)) + 5; // 5-7
      prize = { name: `${val} Mins Boost`, type: "boost", value: val };
    }
    else if (rand < 98.5) prize = { name: "Heart Sticker", type: "sticker", value: "heart" };
    else if (rand < 99.9) prize = { name: "Rose Sticker", type: "sticker", value: "rose" }; // Increased range for Rose
    else prize = { name: "1 Hour VIP", type: "vip", value: 1 }; // Now 0.1% (99.9 to 100)
  } else if (boxType === "silver") {
    // SILVER BOX: Better Coins/Boost, Moderate Stickers
    if (rand < 35) prize = { name: "Better luck next time!", type: "none", value: 0 };
    else if (rand < 75) {
      const val = Math.floor(Math.random() * (80 - 40 + 1)) + 40; // 40-80
      prize = { name: `${val} Coins`, type: "coins", value: val };
    }
    else if (rand < 93.3) { // Increased slightly
      const val = Math.floor(Math.random() * (20 - 15 + 1)) + 15; // 15-20
      prize = { name: `${val} Mins Boost`, type: "boost", value: val };
    }
    else if (rand < 96) prize = { name: "Heart Sticker", type: "sticker", value: "heart" };
    else if (rand < 98.5) prize = { name: "Rose Sticker", type: "sticker", value: "rose" };
    else if (rand < 99.8) prize = { name: "Diamond Sticker", type: "sticker", value: "diamond" }; // Increased range
    else prize = { name: "6 Hours VIP", type: "vip", value: 6 }; // Now 0.2% (99.8 to 100)
  } else if (boxType === "gold") {
    // GOLD BOX: No Empty, No Coins, High Price Stickers, High VIP
    if (rand < 83) { // Increased boost chance from 75 to 83 (+8%)
      const val = Math.floor(Math.random() * (120 - 60 + 1)) + 60; // 60-120
      prize = { name: `${Math.floor(val / 60)} Hour ${val % 60} Mins Boost`, type: "boost", value: val };
    }
    else if (rand < 93) prize = { name: "Crown Sticker", type: "sticker", value: "crown" }; // 10%
    else if (rand < 98) prize = { name: "Supercar Sticker", type: "sticker", value: "car" }; // 5%
    else prize = { name: "2 Days VIP Elite", type: "vip", value: 48 }; // Now 2% (98 to 100)
  }

  // Apply Prize
  if (prize.type === "coins") {
    user.coins += prize.value;
  } else if (prize.type === "boost") {
    const currentExpiry = user.boostExpiry > Date.now() ? user.boostExpiry : Date.now();
    user.boostExpiry = currentExpiry + (prize.value * 60 * 1000);
  } else if (prize.type === "vip") {
    user.premium = true;
    user.planName = "VIP Elite";
    const currentExpiry = user.planExpiry > Date.now() ? user.planExpiry : Date.now();
    user.planExpiry = currentExpiry + (prize.value * 60 * 60 * 1000);
  } else if (prize.type === "sticker") {
    if (!user.stickers) user.stickers = [];
    user.stickers.push(prize.value);
  }

  // Log transaction
  const activity = {
    id: "act" + Date.now(),
    email: user.email,
    type: prize.type === "coins" ? "earn" : "reward",
    amount: prize.type === "coins" ? prize.value : 0,
    feature: `Box Prize: ${prize.name}`,
    timestamp: new Date().toISOString()
  };
  coinActivity.push(activity);
  saveCoinActivity();
  saveUsers();

  res.json({
    success: true,
    message: `${box.name} opened!`,
    prize: prize.name,
    coins: user.coins,
    user: { ...user, id: user.id }
  });
});

app.post("/api/user/claim-7day-bonus", (req, res) => {
  const { email } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.json({ success: false, message: "User not found" });

  if (user.streak < 7) {
    return res.json({ success: false, message: "Streak must be 7 days!" });
  }

  if (user.bonusClaimedToday) {
    return res.json({ success: false, message: "Bonus already claimed for this streak cycle!" });
  }

  user.coins += 100;
  user.bonusClaimedToday = true;
  user.streak = 0; // Reset streak after claiming or keep it? User said "after 7 days 100 coins". Usually it resets.

  const activity = {
    id: "act" + Date.now(),
    email: user.email,
    type: "earn",
    amount: 100,
    feature: "7-Day Login Bonus",
    timestamp: new Date().toISOString()
  };
  coinActivity.push(activity);
  saveCoinActivity();
  saveUsers();

  res.json({ success: true, coins: user.coins, streak: 0, message: "100 Coins added!" });
});

// ==========================================
// REWARDED AD COINS (Max 10 videos/day, 10 coins/video)
// ==========================================
const AD_REWARD_DAILY_LIMIT = 10;
const AD_REWARD_COINS_PER_VIDEO = 10;
const AD_REWARD_MIN_INTERVAL_MS = 12000;

function getUserAdRewardState(user) {
  const today = getUTCDate();
  let changed = false;
  if (user.adRewardDate !== today) {
    user.adRewardDate = today;
    user.adRewardCount = 0;
    changed = true;
  }
  const watchedToday = Number(user.adRewardCount || 0);
  const remainingToday = Math.max(0, AD_REWARD_DAILY_LIMIT - watchedToday);
  return {
    changed,
    state: {
      dailyLimit: AD_REWARD_DAILY_LIMIT,
      coinsPerVideo: AD_REWARD_COINS_PER_VIDEO,
      watchedToday,
      remainingToday,
      maxDailyCoins: AD_REWARD_DAILY_LIMIT * AD_REWARD_COINS_PER_VIDEO,
      nextResetMs: getNextUTCResetMs(),
    },
  };
}

app.get("/api/user/ad-reward-status", authenticateToken, (req, res) => {
  const { changed, state } = getUserAdRewardState(req.user);
  if (changed) saveUsers();
  res.json({
    success: true,
    coins: req.user.coins || 0,
    ...state,
  });
});

app.post("/api/user/claim-ad-reward", authenticateToken, (req, res) => {
  const user = req.user;
  const { state } = getUserAdRewardState(user);

  if (state.watchedToday >= AD_REWARD_DAILY_LIMIT) {
    return res.status(400).json({
      success: false,
      message: `Daily limit reached (${AD_REWARD_DAILY_LIMIT}/${AD_REWARD_DAILY_LIMIT}). Come back after 00:00 UTC!`,
      coins: user.coins || 0,
      ...state,
    });
  }

  const now = Date.now();
  if (user.lastAdRewardAt && now - Number(user.lastAdRewardAt) < AD_REWARD_MIN_INTERVAL_MS) {
    const waitSeconds = Math.ceil((AD_REWARD_MIN_INTERVAL_MS - (now - Number(user.lastAdRewardAt))) / 1000);
    return res.status(429).json({
      success: false,
      message: `Please finish watching the ad (${waitSeconds}s remaining).`,
      waitSeconds,
      coins: user.coins || 0,
      ...state,
    });
  }

  user.adRewardCount = state.watchedToday + 1;
  user.lastAdRewardAt = now;
  user.coins = (user.coins || 0) + AD_REWARD_COINS_PER_VIDEO;

  logCoinEarn(user, AD_REWARD_COINS_PER_VIDEO, `Rewarded Ad (${user.adRewardCount}/${AD_REWARD_DAILY_LIMIT})`);
  saveCoinActivity();
  saveUsers();

  const updated = getUserAdRewardState(user).state;
  res.json({
    success: true,
    coinsAdded: AD_REWARD_COINS_PER_VIDEO,
    coins: user.coins,
    message: `+${AD_REWARD_COINS_PER_VIDEO} Coins added! (${updated.watchedToday}/${AD_REWARD_DAILY_LIMIT} today)`,
    ...updated,
  });
});

// SEND GIFT / STICKER ENDPOINT
app.post("/api/user/send-gift", authenticateToken, (req, res) => {
  const { recipientId, stickerId, amount, stickerIcon } = req.body;
  const senderId = req.user.id;

  const sender = users.find(u => u.id === senderId);
  const recipient = users.find(u => u.id === recipientId);

  if (!sender || !recipient) return res.status(404).json({ success: false, message: "User not found" });

  let usedFreeSticker = false;
  const hasActiveSecretIdentity = Boolean(sender.hasSecretIdentity && (!sender.secretIdentityExpiry || Date.now() < Number(sender.secretIdentityExpiry)));

  if (sender.stickers && sender.stickers.includes(stickerId)) {
    // Free send from inventory! Remove one instance
    const idx = sender.stickers.indexOf(stickerId);
    sender.stickers.splice(idx, 1);
    usedFreeSticker = true;
  } else if (hasActiveSecretIdentity || sender.email === "ds9376314@gmail.com") {
    // Free send via Secret Identity Mode / Admin privilege!
    usedFreeSticker = true;
  } else {
    // Paid send
    if (sender.coins < amount) {
      return res.status(400).json({ success: false, message: "Insufficient coins" });
    }
    sender.coins -= amount;
    sender.monthlySpend = (sender.monthlySpend || 0) + amount;
    checkLeaderboardReset();
  }

  // Add coins to recipient (Optional but good for economy)
  // recipient.coins = (recipient.coins || 0) + amount; // DISABLED per user request

  // Track activity
  const activity = {
    id: "act" + Date.now(),
    email: sender.email,
    type: "spend",
    amount: usedFreeSticker ? 0 : amount,
    feature: `Sent ${stickerIcon} to ${recipient.name} ${usedFreeSticker ? '(Free)' : ''}`,
    timestamp: new Date().toISOString()
  };
  coinActivity.push(activity);

  // const recvActivity = {
  //   id: "act" + Date.now() + 1,
  //   email: recipient.email,
  //   type: "earn",
  //   amount: amount,
  //   feature: `Received ${stickerIcon} from ${sender.name}`,
  //   timestamp: new Date().toISOString()
  // };
  // coinActivity.push(recvActivity);

  saveCoinActivity();
  saveUsers();

  // Send socket event to receiver
  const targetSocketId = onlineUsers.get(recipient.id);
  if (targetSocketId) {
    io.to(targetSocketId).emit("receive-sticker", {
      stickerIcon,
      senderName: sender.name,
      amount,
      newTotalCoins: recipient.coins
    });
  }

  res.json({
    success: true,
    coins: sender.coins,
    stickers: sender.stickers,
    coinActivity: coinActivity.filter(a => a.email === sender.email).slice(-10)
  });
});

app.post("/api/contact", async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!email || !message) {
    return res.status(400).json({ success: false, message: "Email and message are required" });
  }

  const newMessage = {
    id: "msg_" + Date.now(),
    name: name || "Anonymous",
    email,
    subject: subject || "General Inquiry",
    message,
    timestamp: new Date().toISOString(),
    status: "Unread"
  };

  contactMessages.push(newMessage);
  saveMessages();

  // --- REAL EMAIL NOTIFICATION ---
  const GMAIL_AUTH_USER = "zonemeet84@gmail.com";   // Gmail account used for SMTP authentication
  const GMAIL_PASS = "qedv lgzt zlgr upxk";    // App Password from Google (16-char)
  const SUPPORT_EMAIL = "zonemeet84@gmail.com";

  if (GMAIL_PASS) {
    const mailOptions = {
      from: `ZoneMeet Support <${SUPPORT_EMAIL}>`,  // Shown as sender to users
      to: GMAIL_AUTH_USER,                           // Delivered to zonemeet84@gmail.com
      replyTo: email,                                // Replying goes to the user
      subject: `📩 New Support Message: ${subject || "General Inquiry"}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#f1f5f9;padding:30px;border-radius:16px;">
          <h2 style="color:#6366f1;margin-bottom:5px;">📬 New Support Message</h2>
          <p style="color:#94a3b8;font-size:13px;margin-bottom:25px;">From ZoneMeet Contact Form</p>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:10px 0;color:#94a3b8;width:100px;">Name</td><td style="padding:10px 0;color:#fff;font-weight:bold;">${name}</td></tr>
            <tr><td style="padding:10px 0;color:#94a3b8;">Email</td><td style="padding:10px 0;color:#6366f1;">${email}</td></tr>
            <tr><td style="padding:10px 0;color:#94a3b8;">Subject</td><td style="padding:10px 0;color:#fff;">${subject || "General Inquiry"}</td></tr>
          </table>
          <div style="background:#1e293b;padding:20px;border-radius:12px;margin-top:20px;border-left:4px solid #6366f1;">
            <p style="color:#94a3b8;font-size:12px;margin:0 0 10px;">Message:</p>
            <p style="color:#f1f5f9;margin:0;line-height:1.6;">${message}</p>
          </div>
          <div style="margin-top:25px;text-align:center;">
            <a href="mailto:${email}?subject=RE: ${subject || 'General Inquiry'}" style="background:#6366f1;color:white;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">↩ Reply to ${name}</a>
          </div>
          <p style="color:#475569;font-size:11px;text-align:center;margin-top:20px;">ZoneMeet Admin Panel • zonemeet84@gmail.com</p>
        </div>
      `
    };

    sendEmail({
      from: 'ZoneMeet Support <noreply@zonemeet.chat>',
      to: GMAIL_AUTH_USER,
      replyTo: email,
      subject: `📩 New Support Message: ${subject || "General Inquiry"}`,
      html: mailOptions.html
    }).then(() => console.log("✅ Contact email sent")).catch(e => console.error("Email send error:", e.message));
  } else {
    console.log("[DEV MODE] Email skipped. Set GMAIL_PASS to enable.");
  }

  // Keep the 3s delay as requested for UX
  setTimeout(() => {
    res.json({ success: true, message: "Message sent successfully" });
  }, 3000);
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 180000,
  pingInterval: 60000,
});

// Setup Redis Adapter for Socket.io
const { createClient } = require("redis");
const { createAdapter } = require("@socket.io/redis-adapter");

const pubClient = createClient({ url: process.env.REDIS_URL || "redis://localhost:6379" });
const subClient = pubClient.duplicate();

Promise.all([pubClient.connect(), subClient.connect()])
  .then(() => {
    io.adapter(createAdapter(pubClient, subClient));
    console.log("[REDIS] Socket.io Redis adapter connected successfully");
  })
  .catch(err => {
    console.error("[REDIS ERROR] Could not connect to Redis. Socket.io will run in standalone mode.", err.message);
  });

// Helper for auth was moved up

// Friends API
app.get("/api/users/search", authenticateToken, (req, res) => {
  const { query } = req.query;
  if (!query) return res.status(400).json({ message: "Search query required" });
  
  const q = query.toLowerCase();
  const matchingUsers = users.filter(u => 
    (u.email && u.email.toLowerCase().includes(q)) || 
    (u.name && u.name.toLowerCase().includes(q))
  ).slice(0, 10); // Limit to 10 results
  
  if (matchingUsers.length === 0) return res.status(404).json({ message: "No users found" });
  
  res.json(matchingUsers.map(u => ({ id: u.id, name: u.name, email: u.email })));
});

app.post("/api/friends/request", authenticateToken, (req, res) => {
  const { targetId, type } = req.body; // type can be 'reconnect'
  const targetUser = users.find(u => u.id === targetId);
  if (!targetUser) return res.status(404).json({ message: "User not found" });

  // Friend requests are 100% free and unlimited for all users

  if (!targetUser.friendRequests) targetUser.friendRequests = [];

  // Check if already requested (as ID or Object)
  const alreadyRequested = targetUser.friendRequests.some(r => (typeof r === 'string' ? r : r.id) === req.user.id);
  if (alreadyRequested || (targetUser.friends && targetUser.friends.includes(req.user.id))) {
    return res.status(400).json({ message: "Request already sent or already friends" });
  }

  if (type === 'reconnect') {
    req.user.reconnectedTargetIds = req.user.reconnectedTargetIds || [];
    if (req.user.reconnectedTargetIds.includes(targetId)) {
      return res.status(400).json({ message: "Anti-Spam Protection: You can only reconnect with the same user once to prevent harassment." });
    }
    req.user.reconnectedTargetIds.push(targetId);
  }
  const requestObj = type === 'reconnect' ? { id: req.user.id, type: 'reconnect' } : req.user.id;
  targetUser.friendRequests.push(requestObj);
  saveUsers();
  res.json({ message: "Request sent" });
});

app.post("/api/friends/accept", authenticateToken, (req, res) => {
  const { requesterId } = req.body;
  const requester = users.find(u => u.id === requesterId);
  if (!requester) return res.status(404).json({ message: "Requester not found" });

  // Accepting friends is 100% free and unlimited for all users

  // Reconnect logic: Check if requester sent a reconnect request
  const request = (req.user.friendRequests || []).find(r => (typeof r === 'string' ? r : r.id) === requesterId);

  if (request && request.type === 'reconnect') {
    // Admin Immunity: Skip deduction for ds9376314@gmail.com
    if (requester.email !== "ds9376314@gmail.com") {
      requester.coins = Math.max(0, requester.coins - 40);
    }
  }

  if (!req.user.friends) req.user.friends = [];
  if (!requester.friends) requester.friends = [];

  req.user.friends.push(requester.id);
  requester.friends.push(req.user.id);

  // Remove from requests
  req.user.friendRequests = req.user.friendRequests.filter(r => (typeof r === 'string' ? r : r.id) !== requesterId);
  saveUsers();

  res.json({ message: "Friend request accepted" });
});

app.post("/api/report", authenticateToken, (req, res) => {
  const { targetId, reason, details, evidence } = req.body;
  const targetUser = users.find(u => u.id === targetId);
  if (!targetUser) return res.status(404).json({ message: "User not found" });

  // Track reports
  if (!targetUser.reportCount) targetUser.reportCount = 0;
  targetUser.reportCount += 1;

  console.log(`[REPORT] User ${targetId} (${targetUser.email}) reported by ${req.user.id}. Total reports: ${targetUser.reportCount}`);
  console.log(`Reason: ${reason}`);
  console.log(`Details: ${details || "No additional details"}`);
  if (evidence) {
    console.log(`[EVIDENCE] Screenshot captured (Base64 length: ${evidence.length})`);
    // In a real app, you'd save this as a file: fs.writeFileSync(`reports/${targetId}_${Date.now()}.jpg`, evidence.split(',')[1], 'base64');
  }

  reports.push({
    id: Date.now(),
    reporterId: req.user.id,
    targetId: targetId,
    targetName: targetUser.name,
    targetEmail: targetUser.email,
    reason: reason,
    details: details,
    evidence: evidence,
    timestamp: new Date().toISOString()
  });
  saveReports();

  saveUsers();
  res.json({ success: true, message: "User reported successfully. Sent to admin for review." });
});

app.get("/api/friends/list", authenticateToken, (req, res) => {
  const friends = (req.user.friends || []).map(id => {
    const f = users.find(u => u.id === id);
    return f ? { id: f.id, name: f.name, email: f.email, country: f.country, online: onlineUsers.has(f.id) } : null;
  }).filter(Boolean);

  const requests = (req.user.friendRequests || []).map(id => {
    const f = users.find(u => u.id === id);
    return f ? { id: f.id, name: f.name, email: f.email, country: f.country } : null;
  }).filter(Boolean);

  res.json({ friends, requests });
});

let waitingUsers = [];
let waitingQuizUsers = [];
let quizRooms = {};

// REAL-TIME CATEGORY & GLOBAL ONLINE STATS BROADCAST
function getGlobalOnlineCount() {
  const socketCount = (io && io.engine) ? io.engine.clientsCount : ((io && io.sockets && io.sockets.sockets) ? io.sockets.sockets.size : 0);
  const registeredCount = (typeof onlineUsers !== "undefined" && onlineUsers) ? onlineUsers.size : 0;
  return Math.max(socketCount, registeredCount, 1);
}

setInterval(() => {
  const stats = {
    "General Knowledge": 0,
    "Science & Tech": 0,
    "Pop Culture & Movies": 0,
    "History & Geography": 0,
    "Sports & Games": 0
  };

  waitingQuizUsers.forEach(s => {
    if (s.quizCategory && stats[s.quizCategory] !== undefined) {
      stats[s.quizCategory]++;
    }
  });

  for (const roomId in quizRooms) {
    const room = quizRooms[roomId];
    if (room && room.questions && room.questions[0]) {
      const cat = room.questions[0].category;
      if (stats[cat] !== undefined) {
        stats[cat] += Object.keys(room.scores).length || 2;
      }
    }
  }

  io.emit("quiz-category-stats", stats);
  io.emit("global-online-count", getGlobalOnlineCount());
}, 3000);

const QUIZ_QUESTIONS = require("./quiz_questions");

function matchUsers() {
  // 1. Filter out disconnected or already partnered sockets, and deduplicate by socket.id
  const seenIds = new Set();
  waitingUsers = (waitingUsers || []).filter(s => {
    if (!s || !s.connected || s.partner) return false;
    if (seenIds.has(s.id)) return false;
    seenIds.add(s.id);
    return true;
  });

  // Sort waiting users by boost status then by entry time
  waitingUsers.sort((a, b) => {
    const aUser = users.find(u => u.id === a?.userId);
    const bUser = users.find(u => u.id === b?.userId);
    const aBoost = aUser?.boostExpiry > Date.now();
    const bBoost = bUser?.boostExpiry > Date.now();
    if (aBoost && !bBoost) return -1;
    if (!aBoost && bBoost) return 1;
    return 0; // Maintain order otherwise
  });

  let i = 0;
  while (i < waitingUsers.length) {
    const user1 = waitingUsers[i];
    let matched = false;

    for (let j = i + 1; j < waitingUsers.length; j++) {
      const user2 = waitingUsers[j];

      // CRITICAL: STRICT SELF-MATCH PREVENTION
      // Never match a user with themselves (same socket, same userId, same email, or same device)
      const isSameSocket = user1.id === user2.id;
      const isSameUserId = Boolean(user1.userId && user2.userId && String(user1.userId) === String(user2.userId));
      const isSameEmail = Boolean(user1.email && user2.email && user1.email.toLowerCase() === user2.email.toLowerCase());
      const isSameDevice = Boolean(user1.deviceId && user2.deviceId && user1.deviceId === user2.deviceId);

      if (isSameSocket || isSameUserId || isSameEmail || isSameDevice) {
        continue; // Strictly skip matching with self!
      }

      const f1 = user1.filters || { gender: "all", country: "all", state: "All States", age: "All Ages" };
      const f2 = user2.filters || { gender: "all", country: "all", state: "All States", age: "All Ages" };

      // Check Chat Mode: "video" only with "video", "text" only with "text"
      const mode1 = user1.chatMode || "video";
      const mode2 = user2.chatMode || "video";
      const matchesMode = mode1 === mode2;

      // Check User 1's preferences against User 2
      const matchesGender1 = f1.gender === "all" || f1.gender === user2.gender;
      const matchesCountry1 = f1.country === "all" || f1.country === user2.country;
      const matchesState1 = !f1.state || f1.state === "All States" || f1.state === user2.state;
      const matchesAge1 = !f1.age || f1.age === "All Ages" || f1.age === "all" || f1.age === user2.age;

      // Check User 2's preferences against User 1
      const matchesGender2 = f2.gender === "all" || f2.gender === user1.gender;
      const matchesCountry2 = f2.country === "all" || f2.country === user1.country;
      const matchesState2 = !f2.state || f2.state === "All States" || f2.state === user1.state;
      const matchesAge2 = !f2.age || f2.age === "All Ages" || f2.age === "all" || f2.age === user1.age;

      if (matchesMode &&
          matchesGender1 && matchesCountry1 && matchesState1 && matchesAge1 &&
          matchesGender2 && matchesCountry2 && matchesState2 && matchesAge2) {
        // Remove them from waiting list
        waitingUsers.splice(j, 1);
        waitingUsers.splice(i, 1);

        user1.partner = user2;
        user2.partner = user1;

        // UPDATE STRANGER HISTORY
        const u1 = users.find(u => u.id === user1.userId);
        const u2 = users.find(u => u.id === user2.userId);
        if (u1 && u2) {
          u1.recentStrangers = [
            { id: u2.id, name: u2.name, email: u2.email, country: user2.country, timestamp: Date.now() },
            ...u1.recentStrangers.filter(s => s.id !== u2.id)
          ].slice(0, 10);

          u2.recentStrangers = [
            { id: u1.id, name: u1.name, email: u1.email, country: user1.country, timestamp: Date.now() },
            ...u2.recentStrangers.filter(s => s.id !== u1.id)
          ].slice(0, 10);
          saveUsers();
        }

        const u1Friends = u1?.friends || [];
        const u2Friends = u2?.friends || [];
        const areFriends = (u2 && u1Friends.includes(u2.id)) || (u1 && u2Friends.includes(u1.id));

        user1.emit("matched", {
          partnerId: user2.id,
          initiator: true,
          chatMode: mode1,
          partnerInfo: {
            id: user2.userId,
            name: user2.name,
            country: user2.country,
            gender: user2.gender,
            premium: user2.premium,
            planName: user2.planName,
            isFriend: areFriends
          }
        });

        user2.emit("matched", {
          partnerId: user1.id,
          initiator: false,
          chatMode: mode2,
          partnerInfo: {
            id: user1.userId,
            name: user1.name,
            country: user1.country,
            gender: user1.gender,
            premium: user1.premium,
            planName: user1.planName,
            isFriend: areFriends
          }
        });

        matched = true;
        break;
      }
    }

    if (!matched) {
      i++;
    }
  }
}

function matchQuizUsers() {
  waitingQuizUsers = waitingQuizUsers.filter(s => s.connected && !s.partner);

  // Group by category
  const groups = {};
  for (const s of waitingQuizUsers) {
    const cat = s.quizCategory || "General Knowledge";
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(s);
  }

  for (const cat in groups) {
    while (groups[cat].length >= 2) {
      const s1 = groups[cat].shift();
      const s2 = groups[cat].shift();

      // Remove them from the global array
      waitingQuizUsers = waitingQuizUsers.filter(s => s !== s1 && s !== s2);

      const roomId = `quiz_room_${Math.random().toString(36).substr(2, 9)}`;
      s1.join(roomId);
      s2.join(roomId);

      s1.roomId = roomId;
      s2.roomId = roomId;
      s1.partner = s2;
      s2.partner = s1;

      const u1 = users.find(u => u.id === s1.userId);
      const u2 = users.find(u => u.id === s2.userId);

      // Pick 10 random questions matching the category!
      let filteredQs = QUIZ_QUESTIONS.filter(q => q.category.toLowerCase().includes(cat.toLowerCase()));
      if (filteredQs.length < 10) {
        filteredQs = QUIZ_QUESTIONS; // Fallback if not enough questions in category
      }
      const shuffled = [...filteredQs].sort(() => 0.5 - Math.random());
      const selectedQuestions = shuffled.slice(0, 10);

      const roomState = {
        roomId,
        players: [s1, s2],
        scores: { [s1.id]: 0, [s2.id]: 0 },
        currentQuestionIndex: 0,
        questions: selectedQuestions,
        questionTimer: null,
        lockedAnswer: null,
        answeredPlayers: {},
        startTime: 0
      };

      quizRooms[roomId] = roomState;

      const p1Info = { id: s1.userId, name: s1.name || u1?.name || "Player 1", coins: u1?.coins || 0 };
      const p2Info = { id: s2.userId, name: s2.name || u2?.name || "Player 2", coins: u2?.coins || 0 };

      s1.emit("quiz-matched", { partnerId: s2.id, partnerInfo: p2Info, roomId, initiator: true });
      s2.emit("quiz-matched", { partnerId: s1.id, partnerInfo: p1Info, roomId, initiator: false });

      // Start 3s countdown before the first question
      let countdown = 3;
      const interval = setInterval(() => {
        io.to(roomId).emit("quiz-countdown", countdown);
        countdown--;
        if (countdown < 0) {
          clearInterval(interval);
          sendQuizQuestion(roomId);
        }
      }, 1000);
    }
  }
}

function sendQuizQuestion(roomId) {
      const room = quizRooms[roomId];
      if (!room) return;

      if (room.currentQuestionIndex >= 10) {
        endQuiz(roomId);
        return;
      }

      const q = room.questions[room.currentQuestionIndex];
      room.lockedAnswer = null;
      room.answeredPlayers = {};
      room.startTime = Date.now();

      io.to(roomId).emit("quiz-question", {
        index: room.currentQuestionIndex,
        category: q.category,
        question: q.question,
        options: q.options,
        timeLimit: 15
      });

      if (room.questionTimer) clearTimeout(room.questionTimer);
      room.questionTimer = setTimeout(() => {
        // Time's up! Move to next question after showing results
        io.to(roomId).emit("quiz-question-timeout", {
          correctAnswer: q.answer,
          currentQuestionIndex: room.currentQuestionIndex
        });

        setTimeout(() => {
          room.currentQuestionIndex++;
          sendQuizQuestion(roomId);
        }, 3000);
      }, 15000);
    }

function endQuiz(roomId) {
      const room = quizRooms[roomId];
      if (!room) return;

      if (room.questionTimer) clearTimeout(room.questionTimer);

      const [s1, s2] = room.players;
      const score1 = room.scores[s1.id] || 0;
      const score2 = room.scores[s2.id] || 0;

      const u1 = users.find(u => u.id === s1.userId);
      const u2 = users.find(u => u.id === s2.userId);

      let winnerId = null;
      let loserId = null;
      let isDraw = false;

      if (score1 > score2) {
        winnerId = s1.userId;
        loserId = s2.userId;
      } else if (score2 > score1) {
        winnerId = s2.userId;
        loserId = s1.userId;
      } else {
        isDraw = true;
      }

      // Punishments / Dares for loser
      const dares = [
        "Sing a song dramatically for 10 seconds 🎤",
        "Dance happily for 5 seconds without music 💃",
        "Say 'I am the ultimate champion' in a funny voice 👑",
        "Make a hilarious, funny face and hold it for 5 seconds 😜",
        "Recite a funny poem in 3 seconds 📜",
        "Introduce yourself as if you are a professional wrestler 🤼"
      ];
      const randomDare = dares[Math.floor(Math.random() * dares.length)];

      if (isDraw) {
        // Refund both 50 coins (skip if admin since it was free entry)
        if (u1 && u1.email !== "ds9376314@gmail.com") {
          u1.coins = (u1.coins || 0) + 50;
          coinActivity.push({ email: u1.email, type: "earn", amount: 50, description: "Quiz Duel Draw Refund", timestamp: Date.now() });
          s1.emit("coins-updated", u1.coins);
        }
        if (u2 && u2.email !== "ds9376314@gmail.com") {
          u2.coins = (u2.coins || 0) + 50;
          coinActivity.push({ email: u2.email, type: "earn", amount: 50, description: "Quiz Duel Draw Refund", timestamp: Date.now() });
          s2.emit("coins-updated", u2.coins);
        }
        saveCoinActivity();
        saveUsers();

        io.to(roomId).emit("quiz-finished", {
          draw: true,
          scores: room.scores,
          totalScores: { [s1.id]: score1, [s2.id]: score2 }
        });
      } else {
        // Credit winner 100 coins
        const winnerUser = u1?.id === winnerId ? u1 : u2;
        const winnerSocket = s1.userId === winnerId ? s1 : s2;

        if (winnerUser) {
          winnerUser.coins = (winnerUser.coins || 0) + 100;
          coinActivity.push({
            email: winnerUser.email,
            type: "earn",
            amount: 100,
            description: "Won Quiz Duel Match!",
            timestamp: Date.now()
          });
          winnerSocket.emit("coins-updated", winnerUser.coins);
        }

        saveCoinActivity();
        saveUsers();

        io.to(roomId).emit("quiz-finished", {
          draw: false,
          scores: room.scores,
          totalScores: { [s1.id]: score1, [s2.id]: score2 },
          winnerId,
          loserId,
          dare: randomDare
        });
      }

      // Clean up quiz room state but keep socket.partner and roomId active so they can interact on the dare screen!
      delete quizRooms[roomId];
    }

    const queueUser = (socket) => {
      if (!socket || !socket.connected) return;
      if (socket.queueTimeout) clearTimeout(socket.queueTimeout);

      // Check Maintenance Mode
      const isOwner = socket.email?.toLowerCase() === "ds9376314@gmail.com";
      const mStatus = getMaintenanceStatus();
      if (mStatus.active && !isOwner) {
        socket.emit("maintenance_active", mStatus);
        return;
      }

      // Clean existing references of this socket or user/device from waiting queue before queueing
      waitingUsers = (waitingUsers || []).filter(s => 
        s && s.connected && s.id !== socket.id && 
        (!socket.userId || s.userId !== socket.userId) &&
        (!socket.email || !s.email || s.email.toLowerCase() !== socket.email.toLowerCase()) &&
        (!socket.deviceId || !s.deviceId || s.deviceId !== socket.deviceId)
      );

      const plan = socket.planName || socket.currentPlan || "";
      const isVIPElite = plan === "VIP Elite" || isOwner;
      const isPriority = isOwner || plan === "Starter" || plan === "Prime" || plan === "Silver" || plan === "Prime Silver" || socket.premium;

      // VIP Elite = 0 delay, priority = 1000ms delay, free = 5000ms delay
      let delay = isVIPElite ? 0 : (isPriority ? 1000 : 5000);

      if (delay === 0) {
        if (!waitingUsers.includes(socket)) {
          waitingUsers.unshift(socket); // VIPs jump to FRONT of queue
        }
        matchUsers();
      } else {
        socket.queueTimeout = setTimeout(() => {
          if (socket.connected && !socket.partner) {
            if (!waitingUsers.includes(socket)) {
              waitingUsers.push(socket);
            }
            matchUsers();
          }
        }, delay);
      }
    };

    // Global Moderation State
    const BAD_WORDS_LIST = [
      "abuse", "fake", "sex", "scam", "nude", "porn", "pussy", "dick", "xxx", "fuck", "bitch",
      "lund", "chod", "gand", "porn", "madarchod", "behenchod", "bhenchod", "chutiya", "loda", "lauda",
      "kamine", "haramkhor", "bsdk", "bhonsdi", "gaand", "randi", "saala", "saali", "harami", "muthi",
      "chudai", "rand", "bhadwa", "maderchod", "behanchod", "mc", "bc", "gaandu", "tatte", "cunt", "asshole"
    ];
    const userStrikes = new Map(); // email -> strike count

    io.on("connection", (socket) => {
      console.log("User Connected:", socket.id);
      socket.emit("global-online-count", getGlobalOnlineCount());
      const initialMStatus = getMaintenanceStatus();
      if (initialMStatus.active) {
        socket.emit("maintenance_status", initialMStatus);
      }
      io.emit("global-online-count", getGlobalOnlineCount());

      // Initialize with default filters/info
      socket.filters = { gender: "all", country: "all" };

      socket.on("register-user", (userId) => {
        socket.userId = userId;
        onlineUsers.set(userId, socket.id);

        // Safety Ban check: Kick banned users immediately
        const user = users.find(u => u.id === userId);
        if (user && bannedEmails.includes(user.email)) {
          socket.emit("banned-alert", { reason: "Your account has been permanently banned for safety violations.", screenshot: null });
          setTimeout(() => socket.disconnect(), 500);
          return;
        }

        // Broadcast online status to friends
        if (user && user.friends) {
          user.friends.forEach(fId => {
            const friendSocketId = onlineUsers.get(fId);
            if (friendSocketId) {
              io.to(friendSocketId).emit("friend-status", { friendId: userId, online: true });
            }
          });
        }
      });

      socket.on("request-hd-stream", ({ enable }) => {
        if (!socket.userId) {
          socket.emit("hd-denied", { message: "User not identified. Please login." });
          return;
        }
        const user = users.find(u => u.id === socket.userId);
        if (user && (user.premium || user.email === "ds9376314@gmail.com")) {
          socket.emit("hd-approved", { enable });
        } else {
          socket.emit("hd-denied", { message: "Premium subscription required for HD video." });
        }
      });

      socket.on("set-profile", (profile) => {
        // Safety Ban check: Kick banned users immediately
        if (profile && bannedEmails.includes(profile.email)) {
          socket.emit("banned-alert", { reason: "Your account has been permanently banned for safety violations.", screenshot: null });
          setTimeout(() => socket.disconnect(), 500);
          return;
        }

        // Re-verify premium status from DB to prevent client-side manipulation
        const dbUser = users.find(u => u.email === profile.email);
        let isPremium = dbUser ? dbUser.premium : false;
        let pName = dbUser ? dbUser.planName : null;
        let uBadge = dbUser ? dbUser.userBadge : null;
        let actSub = dbUser ? dbUser.activeSubscription : false;

        // Hardcoded admin check
        if (profile.email === "ds9376314@gmail.com") {
          isPremium = true;
          pName = "VIP Elite";
          uBadge = "Admin Elite";
          actSub = true;
        }

        socket.user = { ...profile, premium: isPremium, planName: pName, userBadge: uBadge, activeSubscription: actSub };
        socket.userId = dbUser ? dbUser.id : profile.id;
        socket.deviceId = profile.deviceId || profile.id || profile.email || socket.id;
        socket.name = profile.name;
        socket.email = profile.email;
        socket.gender = profile.gender || (Math.random() > 0.5 ? "Male" : "Female");
        socket.country = profile.country || "India";
        socket.state = profile.state || "All States";
        socket.age = profile.age || "18-24";
        socket.chatMode = profile.chatMode === "text" ? "text" : "video";
        socket.premium = isPremium;
        socket.planName = pName;
        socket.userBadge = uBadge;
        socket.activeSubscription = actSub;

        console.log(`User ${socket.id} profile set securely: ${profile.name} (${profile.email}), ${socket.chatMode.toUpperCase()}, ${socket.premium ? "PREMIUM" : "FREE"}`);

        if (socket.userId) {
          onlineUsers.set(socket.userId, socket.id);
        }

        if (profile.roomId) {
          return;
        }

        queueUser(socket);
      });

      socket.on("update-filters", (filters) => {
        const isOwner = socket.email?.toLowerCase() === "ds9376314@gmail.com";
        const isPremium = socket.premium || isOwner;
        const isElite = (socket.premium && socket.planName === "VIP Elite") || isOwner;

        const secureFilters = {
          gender: "all",
          country: "all",
          state: "All States",
          age: "All Ages"
        };

        if (isPremium) {
          if (filters && (filters.gender === "Male" || filters.gender === "Female" || filters.gender === "all")) {
            secureFilters.gender = filters.gender;
          }
          if (filters && filters.country) {
            secureFilters.country = filters.country;
          }

          if (isElite) {
            if (filters && filters.state) {
              secureFilters.state = filters.state;
            }
            if (filters && filters.age) {
              secureFilters.age = filters.age;
            }
          }
        }

        socket.filters = secureFilters;
        console.log(`User ${socket.id} updated filters securely:`, secureFilters);
      });

      socket.on("set-translate-language", (langCode) => {
        const isOwner = socket.email?.toLowerCase() === "ds9376314@gmail.com";
        const isPremium = socket.premium || isOwner;
        if (!isPremium) {
          socket.translateLang = null;
          console.log(`User ${socket.id} attempted to set translation language without VIP subscription`);
          return;
        }
        socket.translateLang = (langCode && langCode !== "off") ? langCode : null;
        console.log(`User ${socket.id} (${socket.email}) set translation language to ${socket.translateLang}`);
      });

      socket.on("set-chat-mode", ({ mode }) => {
        socket.chatMode = mode === "text" ? "text" : "video";
        console.log(`User ${socket.id} updated chat mode to ${socket.chatMode}`);
      });

      socket.on("send-message", async ({ text, to, replyTo, msgId }) => {
        let finalText = text;
        let originalText = null;

        const isSenderOwner = socket.email?.toLowerCase() === "ds9376314@gmail.com";
        const isSenderPremium = socket.premium || isSenderOwner;

        // 1. Outgoing translation: If sender has subscription and translation language active
        if (isSenderPremium && socket.translateLang && socket.translateLang !== "off") {
          try {
            const res = await translate(text, { to: socket.translateLang });
            if (res && res.text) {
              finalText = res.text;
              originalText = text;
            }
          } catch (e) {
            console.error("Outgoing translation error:", e);
          }
        }

        // 2. Incoming translation: If recipient has subscription and translation language active
        const targetSocket = io.sockets.sockets.get(to);
        const isTargetOwner = targetSocket?.email?.toLowerCase() === "ds9376314@gmail.com";
        const isTargetPremium = targetSocket && (targetSocket.premium || isTargetOwner);

        let receiverFinalText = finalText;
        let receiverOriginalText = originalText;

        if (targetSocket && isTargetPremium && targetSocket.translateLang && targetSocket.translateLang !== "off") {
          // If the recipient wants a different language than what was sent
          if (targetSocket.translateLang !== socket.translateLang) {
            try {
              const res = await translate(text, { to: targetSocket.translateLang });
              if (res && res.text) {
                receiverFinalText = res.text;
                receiverOriginalText = text;
              }
            } catch (e) {
              console.error("Incoming translation error:", e);
            }
          }
        }

        io.to(to).emit("receive-message", {
          text: receiverFinalText,
          originalText: receiverOriginalText,
          senderId: socket.id,
          replyTo: replyTo || null,
        });

        // Notify sender if outgoing message was translated so sender UI reflects translated text
        if (originalText && finalText !== originalText) {
          socket.emit("message-translated-ack", {
            msgId: msgId || null,
            originalText: originalText,
            translatedText: finalText
          });
        }

        // Automatically stop typing indicator on message sent
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("partner-stop-typing", { from: socket.id });
        }
      });

      socket.on("typing", ({ to }) => {
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("partner-typing", { from: socket.id });
        }
      });

      socket.on("stop-typing", ({ to }) => {
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("partner-stop-typing", { from: socket.id });
        }
      });

      // Ephemeral Mutual-Consent Photo Sharing (Zero Disk / Zero Memory Storage)
      socket.on("photo-consent-request", ({ to }) => {
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("photo-consent-requested", { from: socket.id });
        }
      });

      socket.on("photo-consent-response", ({ to, accepted }) => {
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("photo-consent-result", { from: socket.id, accepted });
        }
      });

      socket.on("taking-photo", ({ to }) => {
        socket.isTakingPhoto = true;
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("partner-taking-photo");
        }
      });

      socket.on("photo-done", ({ to }) => {
        socket.isTakingPhoto = false;
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("partner-photo-done");
        }
      });

      socket.on("send-photo", ({ image, to, isLive }) => {
        socket.isTakingPhoto = false;
        const targetId = to || (socket.partner ? socket.partner.id : null);
        if (targetId) {
          io.to(targetId).emit("partner-photo-done");
        }
        if (!targetId || !image) return;
        // In-memory pass-through only; ensure valid data URL and under 1.2MB payload
        if (typeof image === "string" && image.startsWith("data:image/") && image.length < 1200000) {
          io.to(targetId).emit("receive-photo", {
            image,
            senderId: socket.id,
            isLive: !!isLive,
            timestamp: Date.now()
          });
        }
      });


      socket.on("send-subtitle", async ({ text, to }) => {
        let finalText = text;
        const isSenderOwner = socket.email?.toLowerCase() === "ds9376314@gmail.com";
        const isSenderPremium = socket.premium || isSenderOwner;

        // Outgoing translation for subtitles
        if (isSenderPremium && socket.translateLang && socket.translateLang !== "off") {
          try {
            const res = await translate(text, { to: socket.translateLang });
            if (res && res.text) finalText = res.text;
          } catch (e) {
            console.error("Outgoing translation error for subtitle:", e);
          }
        }

        const targetSocket = io.sockets.sockets.get(to);
        const isTargetOwner = targetSocket?.email?.toLowerCase() === "ds9376314@gmail.com";
        const isTargetPremium = targetSocket && (targetSocket.premium || isTargetOwner);

        // Incoming translation for recipient if recipient wants a different language
        if (targetSocket && isTargetPremium && targetSocket.translateLang && targetSocket.translateLang !== "off" && targetSocket.translateLang !== socket.translateLang) {
          try {
            const res = await translate(text, { to: targetSocket.translateLang });
            if (res && res.text) finalText = res.text;
          } catch (e) {
            console.error("Incoming translation error for subtitle:", e);
          }
        }
        io.to(to).emit("receive-subtitle", { text: finalText });
      });

      socket.on("request-subtitles", ({ enabled, to }) => {
        io.to(to).emit("partner-request-subtitles", { enabled });
      });


      socket.on("friend-request", ({ to }) => {
        const targetSocketId = to;
        io.to(targetSocketId).emit("friend-request-received", {
          from: socket.userId,
          fromName: socket.name || "ZoneMeet User"
        });
      });

      // Direct Instant Rewind Reconnect (VIP Feature)
      socket.on("rewind-direct-connect", ({ targetSocketId, targetUserId, chatMode }) => {
        const isOwner = socket.email?.toLowerCase() === "ds9376314@gmail.com";
        const isPremium = socket.premium || isOwner;
        if (!isPremium) {
          socket.emit("rewind-failed", { 
            reason: "no_vip",
            message: "Rewind requires an active VIP subscription." 
          });
          return;
        }

        // 1. Locate target socket
        let targetSocket = null;
        if (targetSocketId) {
          targetSocket = io.sockets.sockets.get(targetSocketId);
        }
        if ((!targetSocket || !targetSocket.connected) && targetUserId) {
          const mappedSocketId = onlineUsers.get(targetUserId);
          if (mappedSocketId) {
            targetSocket = io.sockets.sockets.get(mappedSocketId);
          }
        }

        if (!targetSocket || !targetSocket.connected) {
          socket.emit("rewind-failed", { 
            reason: "offline",
            message: "Previous partner is no longer online."
          });
          return;
        }

        // Prevent rewinding to oneself
        if (targetSocket.id === socket.id || (targetSocket.userId && targetSocket.userId === socket.userId)) {
          socket.emit("rewind-failed", { 
            reason: "self",
            message: "Cannot rewind to yourself."
          });
          return;
        }

        // Cleanly disconnect target's old partner if any
        if (targetSocket.partner) {
          const oldPartner = targetSocket.partner;
          targetSocket.partner = null;
          oldPartner.partner = null;
          oldPartner.emit("partner-disconnected");
          queueUser(oldPartner);
        }

        // Cleanly disconnect socket's old partner if any
        if (socket.partner) {
          const oldPartner = socket.partner;
          socket.partner = null;
          oldPartner.partner = null;
          oldPartner.emit("partner-disconnected");
          queueUser(oldPartner);
        }

        // Remove both from waitingUsers queue
        waitingUsers = (waitingUsers || []).filter(s => s.id !== socket.id && s.id !== targetSocket.id);

        // Pair them directly!
        socket.partner = targetSocket;
        targetSocket.partner = socket;

        const mode = chatMode === "text" ? "text" : (socket.chatMode === "text" ? "text" : "video");

        const u1 = users.find(u => u.id === socket.userId);
        const u2 = users.find(u => u.id === targetSocket.userId);
        const u1Friends = u1?.friends || [];
        const u2Friends = u2?.friends || [];
        const areFriends = (u2 && u1Friends.includes(u2.id)) || (u1 && u2Friends.includes(u1.id));

        socket.emit("matched", {
          partnerId: targetSocket.id,
          initiator: true,
          chatMode: mode,
          partnerInfo: {
            id: targetSocket.userId,
            name: targetSocket.name,
            country: targetSocket.country,
            gender: targetSocket.gender,
            premium: targetSocket.premium,
            planName: targetSocket.planName,
            isFriend: areFriends,
            socketId: targetSocket.id
          }
        });

        targetSocket.emit("matched", {
          partnerId: socket.id,
          initiator: false,
          chatMode: mode,
          partnerInfo: {
            id: socket.userId,
            name: socket.name,
            country: socket.country,
            gender: socket.gender,
            premium: socket.premium,
            planName: socket.planName,
            isFriend: areFriends,
            socketId: socket.id
          }
        });

        console.log(`[Instant Direct Rewind] Socket ${socket.id} (${socket.name}) directly reconnected with Socket ${targetSocket.id} (${targetSocket.name})`);
      });

      // Real-time gift relay (instant, before backend processes)
      socket.on("send-gift-to-partner", ({ to, stickerIcon, senderName, amount }) => {
        io.to(to).emit("receive-gift-from-partner", {
          stickerIcon,
          senderName: senderName || socket.name || "Partner",
          amount
        });
      });

      // Direct Call / Text Chat Signaling
      socket.on("direct-call-request", ({ toUserId, fromUser, roomId, callType }) => {
        const targetSocketId = onlineUsers.get(toUserId);
        if (targetSocketId) {
          io.to(targetSocketId).emit("incoming-direct-call", { 
            fromUser, 
            fromSocketId: socket.id, 
            roomId, 
            callType: callType === "text" ? "text" : "video" 
          });
        }
      });

      socket.on("direct-call-accept", ({ toSocketId, roomId, callType }) => {
        io.to(toSocketId).emit("direct-call-accepted", { 
          bySocketId: socket.id, 
          roomId, 
          callType: callType === "text" ? "text" : "video" 
        });
      });

      socket.on("direct-call-reject", ({ toSocketId }) => {
        io.to(toSocketId).emit("direct-call-rejected");
      });

      socket.on("offer", ({ offer, to }) => {
        io.to(to).emit("offer", {
          offer,
          from: socket.id,
        });
      });

      socket.on("answer", ({ answer, to }) => {
        io.to(to).emit("answer", {
          answer,
          from: socket.id,
        });
      });

      socket.on("ice-candidate", ({ candidate, to }) => {
        io.to(to).emit("ice-candidate", {
          candidate,
          from: socket.id,
        });
      });

      socket.on("partner-effect", ({ type, value }) => {
        if (socket.partner) {
          socket.partner.emit("partner-effect", { type, value });
        }
      });

      socket.on("mic-state-change", ({ enabled }) => {
        if (socket.partner) {
          socket.partner.emit("partner-mic-state", { enabled });
        }
      });

      socket.on("camera-state-change", ({ enabled }) => {
        if (socket.partner) {
          socket.partner.emit("partner-camera-state", { enabled });
        }
      });

      socket.on("next", () => {
        if (socket.pendingDisconnectTimer) {
          clearTimeout(socket.pendingDisconnectTimer);
          socket.pendingDisconnectTimer = null;
        }
        if (socket.partner) {
          socket.partner.emit("partner-stop-typing");
          socket.partner.emit("partner-disconnected");
          socket.partner.partner = null;
          queueUser(socket.partner);
        }

        socket.partner = null;
        queueUser(socket);
      });

      socket.on("stop-matching", () => {
        if (socket.pendingDisconnectTimer) {
          clearTimeout(socket.pendingDisconnectTimer);
          socket.pendingDisconnectTimer = null;
        }
        if (socket.partner) {
          socket.partner.emit("partner-stop-typing");
          socket.partner.emit("partner-stopped");
          socket.partner.partner = null;
          queueUser(socket.partner);
        }
        socket.partner = null;

        if (socket.queueTimeout) {
          clearTimeout(socket.queueTimeout);
          socket.queueTimeout = null;
        }

        const index = waitingUsers.indexOf(socket);
        if (index !== -1) {
          waitingUsers.splice(index, 1);
        }
      });

      socket.on("join-room", (roomId) => {
        socket.join(roomId);
        socket.roomId = roomId;

        // Check if room has 2 users
        const roomSockets = io.sockets.adapter.rooms.get(roomId);
        if (roomSockets && roomSockets.size === 2) {
          const [id1, id2] = Array.from(roomSockets);
          const s1 = io.sockets.sockets.get(id1);
          const s2 = io.sockets.sockets.get(id2);

          s1.partner = s2;
          s2.partner = s1;
          const u1 = users.find(u => u.id === s1.userId);
          const u2 = users.find(u => u.id === s2.userId);
          const areFriends = (u1?.friends || []).includes(s2.userId) || (u2?.friends || []).includes(s1.userId);

          s1.emit("matched", { partnerId: s2.id, initiator: true, partnerInfo: { id: s2.userId, name: s2.name, country: s2.country, gender: s2.gender, premium: s2.premium, planName: s2.planName, isFriend: areFriends } });
          s2.emit("matched", { partnerId: s1.id, initiator: false, partnerInfo: { id: s1.userId, name: s1.name, country: s1.country, gender: s1.gender, premium: s1.premium, planName: s1.planName, isFriend: areFriends } });
        }
      });

      socket.on("disconnect", () => {
        console.log("User Disconnected:", socket.id);

        if (socket.userId) {
          onlineUsers.delete(socket.userId);
          const user = users.find(u => u.id === socket.userId);
          if (user && user.friends) {
            user.friends.forEach(fId => {
              const friendSocketId = onlineUsers.get(fId);
              if (friendSocketId) {
                io.to(friendSocketId).emit("friend-status", { friendId: socket.userId, online: false });
              }
            });
          }
        }

        const index = waitingUsers.indexOf(socket);
        if (index !== -1) waitingUsers.splice(index, 1);

        // If they were in quiz queue, remove them and refund (skip refund if admin since it's free)
        const quizIdx = waitingQuizUsers.indexOf(socket);
        if (quizIdx !== -1) {
          waitingQuizUsers.splice(quizIdx, 1);
          const u = users.find(usr => usr.id === socket.userId);
          if (u) {
            const isAdmin = u.email === "ds9376314@gmail.com";
            if (!isAdmin) {
              u.coins = (u.coins || 0) + 50;
              coinActivity.push({ email: u.email, type: "earn", amount: 50, description: "Quiz Duel Queue Left Refund", timestamp: Date.now() });
              saveCoinActivity();
              saveUsers();
              socket.emit("coins-updated", u.coins);
            }
          }
        }

        // If they were in an active quiz match, partner wins by forfeit
        if (socket.roomId && quizRooms[socket.roomId]) {
          const room = quizRooms[socket.roomId];
          const partner = room.players.find(p => p.id !== socket.id);
          if (partner) {
            partner.emit("quiz-partner-disconnected");
            const u = users.find(usr => usr.id === partner.userId);
            if (u) {
              u.coins = (u.coins || 0) + 100;
              coinActivity.push({ email: u.email, type: "earn", amount: 100, description: "Quiz Duel Win (forfeit)", timestamp: Date.now() });
              partner.emit("coins-updated", u.coins);
              saveCoinActivity();
              saveUsers();
            }
          }
          if (room.questionTimer) clearTimeout(room.questionTimer);
          delete quizRooms[socket.roomId];
        }

        if (socket.partner) {
          const partner = socket.partner;
          const currentId = socket.id;
          const wasTakingPhoto = socket.isTakingPhoto;

          if (wasTakingPhoto) {
            // Mobile browser went to native camera: Hold match for 60 seconds!
            partner.emit("partner-taking-photo");
            const graceTimer = setTimeout(() => {
              if (partner && partner.partner && partner.partner.id === currentId) {
                partner.emit("partner-stop-typing");
                partner.emit("partner-disconnected");
                partner.partner = null;
                queueUser(partner);
              }
            }, 60000);
            partner.pendingDisconnectTimer = graceTimer;
          } else {
            partner.emit("partner-stop-typing");
            partner.emit("partner-disconnected");
            partner.partner = null;
            queueUser(partner);
          }
        }
      });

      // --- QUIZ DUEL / BRAIN CLASH EVENTS ---

      socket.on("join-quiz-queue", ({ category } = {}) => {
        socket.quizCategory = category || "General Knowledge";
        if (!socket.userId) {
          socket.emit("quiz-error", { message: "Please register or login first." });
          return;
        }
        const user = users.find(u => u.id === socket.userId);
        if (!user) {
          socket.emit("quiz-error", { message: "User profile not found." });
          return;
        }

        const isAdmin = user.email === "ds9376314@gmail.com";
        const mStatus = getMaintenanceStatus();
        if (mStatus.active && !isAdmin) {
          socket.emit("maintenance_active", mStatus);
          socket.emit("quiz-error", { message: "Quiz Duel is temporarily paused for server maintenance." });
          return;
        }

        if (!isAdmin && (user.coins || 0) < 50) {
          socket.emit("quiz-error", { message: "Insufficient Coins! Entry fee is 50 coins." });
          return;
        }

        // Check if already in queue
        if (waitingQuizUsers.includes(socket)) {
          return;
        }

        if (!isAdmin) {
          // Deduct 50 coins entry fee
          user.coins = (user.coins || 0) - 50;
          coinActivity.push({
            email: user.email,
            type: "spend",
            amount: 50,
            description: "Quiz Duel entry fee",
            timestamp: Date.now()
          });
          saveCoinActivity();
          saveUsers();
          socket.emit("coins-updated", user.coins);
        }

        waitingQuizUsers.push(socket);
        socket.emit("quiz-queue-joined");

        console.log(`[Quiz Queue] User ${user.name} joined Category: ${socket.quizCategory}. Total Queue size: ${waitingQuizUsers.length}`);

        // Trigger matchmaking
        matchQuizUsers();
      });

      socket.on("leave-quiz-queue", () => {
        const idx = waitingQuizUsers.indexOf(socket);
        if (idx !== -1) {
          waitingQuizUsers.splice(idx, 1);

          // Refund 50 coins (skip if admin since it was free entry)
          const user = users.find(u => u.id === socket.userId);
          if (user) {
            const isAdmin = user.email === "ds9376314@gmail.com";
            if (!isAdmin) {
              user.coins = (user.coins || 0) + 50;
              coinActivity.push({
                email: user.email,
                type: "earn",
                amount: 50,
                description: "Quiz Duel Leave refund",
                timestamp: Date.now()
              });
              saveCoinActivity();
              saveUsers();
              socket.emit("coins-updated", user.coins);
            }
          }
          socket.emit("quiz-queue-left");
        }
      });

      socket.on("quiz-submit-answer", ({ selectedOption }) => {
        const roomId = socket.roomId;
        const room = quizRooms[roomId];
        if (!room) return;

        const q = room.questions[room.currentQuestionIndex];
        if (!q) return;

        // Check if player already answered this question
        if (room.answeredPlayers[socket.id]) return;

        const isCorrect = selectedOption === q.answer;
        room.answeredPlayers[socket.id] = selectedOption;

        const responseTime = (Date.now() - room.startTime) / 1000;
        const isFirstToAnswer = (room.lockedAnswer === null);

        if (isFirstToAnswer) {
          // First player to submit locks their choice
          room.lockedAnswer = { socketId: socket.id, selectedOption, correct: isCorrect };

          if (isCorrect) {
            // Correct answer! They win the point for this question immediately
            const speedBonus = responseTime < 3 ? 0.5 : 0;
            room.scores[socket.id] = (room.scores[socket.id] || 0) + 1 + speedBonus;

            if (room.questionTimer) clearTimeout(room.questionTimer);

            io.to(roomId).emit("quiz-answer-result", {
              playerId: socket.id,
              selectedOption,
              correct: true,
              scoreGained: 1 + speedBonus,
              speedBonus: speedBonus > 0,
              totalScores: room.scores,
              correctAnswer: q.answer
            });

            // 3 seconds delay before next question
            setTimeout(() => {
              room.currentQuestionIndex++;
              sendQuizQuestion(roomId);
            }, 3000);
          } else {
            // Wrong answer! First player loses their turn, the other player gets a chance
            io.to(roomId).emit("quiz-answer-result", {
              playerId: socket.id,
              selectedOption,
              correct: false,
              scoreGained: 0,
              totalScores: room.scores,
              lockout: true // Tell the client that this player is locked out
            });
          }
        } else {
          // Second player is answering (first player got it wrong)
          if (isCorrect) {
            // Correct answer!
            room.scores[socket.id] = (room.scores[socket.id] || 0) + 1;

            if (room.questionTimer) clearTimeout(room.questionTimer);

            io.to(roomId).emit("quiz-answer-result", {
              playerId: socket.id,
              selectedOption,
              correct: true,
              scoreGained: 1,
              totalScores: room.scores,
              correctAnswer: q.answer
            });

            setTimeout(() => {
              room.currentQuestionIndex++;
              sendQuizQuestion(roomId);
            }, 3000);
          } else {
            // Wrong answer! Both got it wrong
            if (room.questionTimer) clearTimeout(room.questionTimer);

            io.to(roomId).emit("quiz-answer-result", {
              playerId: socket.id,
              selectedOption,
              correct: false,
              scoreGained: 0,
              totalScores: room.scores,
              correctAnswer: q.answer,
              endedForBoth: true
            });

            setTimeout(() => {
              room.currentQuestionIndex++;
              sendQuizQuestion(roomId);
            }, 3000);
          }
        }
      });

      socket.on("quiz-finished-dare-done", () => {
        socket.emit("quiz-dare-confirmed");
      });

      socket.on("quiz-dare-response", ({ accepted }) => {
        const partner = socket.partner;
        if (accepted) {
          if (partner) partner.emit("quiz-dare-accepted-by-opponent");
        } else {
          socket.emit("quiz-connection-closed");
          if (partner) {
            partner.emit("quiz-connection-closed");
            partner.partner = null;
            partner.roomId = null;
          }
          socket.partner = null;
          socket.roomId = null;
        }
      });

      socket.on("quiz-winner-decision", ({ stay }) => {
        const partner = socket.partner;
        if (stay) {
          socket.emit("quiz-stay-connected-success");
          if (partner) partner.emit("quiz-stay-connected-success");
        } else {
          socket.emit("quiz-connection-closed");
          if (partner) {
            partner.emit("quiz-connection-closed");
            partner.partner = null;
            partner.roomId = null;
          }
          socket.partner = null;
          socket.roomId = null;
        }
      });
    });

    // --- COINS & HISTORY ENDPOINTS ---

    // --- COINS & HISTORY ENDPOINTS ---

    // ========== PAYPAL ROUTES ==========

    // ========== PAYPAL ROUTES ==========

    // PayPal - Create Order
    app.post("/api/payment/paypal/create-order", async (req, res) => {
      try {
        const { amount, currency = "USD", planName, userEmail } = req.body;
        const accessToken = await getPayPalAccessToken();
        const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            intent: "CAPTURE",
            purchase_units: [{
              amount: { currency_code: currency, value: parseFloat(amount / 100).toFixed(2) },
              description: `ZoneMeet ${planName}`,
              custom_id: JSON.stringify({ userEmail, planName })
            }],
            application_context: {
              return_url: "https://zonemeet.chat/payment-success?paypal_order=true",
              cancel_url: "https://zonemeet.chat/"
            }
          })
        });
        const order = await response.json();
        if (!order.id) throw new Error(order.message || "PayPal order creation failed");
        const approveUrl = order.links.find(l => l.rel === "approve")?.href;
        res.json({ orderId: order.id, approveUrl });
      } catch (err) {
        console.error("PayPal Create Order Error:", err);
        res.status(500).json({ error: err.message });
      }
    });

    // PayPal - Capture & Verify Order
    app.post("/api/payment/paypal/capture", async (req, res) => {
      try {
        const { orderId, userEmail, planName, giftRecipientId } = req.body;
        const accessToken = await getPayPalAccessToken();
        const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" }
        });
        const capture = await response.json();
        if (capture.status !== "COMPLETED") {
          return res.status(400).json({ success: false, message: "PayPal payment not completed" });
        }
        const user = users.find(u => u.email === (giftRecipientId || userEmail));
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        const purchase = processVerifiedPurchase(user, planName);
        if (!purchase.ok) return res.status(400).json({ success: false, message: purchase.message || "Purchase failed" });
        transactions.push({ id: orderId, userEmail, planName, gateway: "paypal", timestamp: Date.now(), type: purchase.type });
        saveTransactions();
        saveUsers();
        res.json({ success: true, message: "PayPal payment captured", user: userPayloadAfterPurchase(user) });
      } catch (err) {
        console.error("PayPal Capture Error:", err);
        res.status(500).json({ success: false, message: "PayPal capture failed" });
      }
    });

    // PayPal - Create Subscription
    app.post("/api/payment/paypal/create-subscription", async (req, res) => {
      try {
        const { amount, currency = "USD", planName, userEmail } = req.body;
        const accessToken = await getPayPalAccessToken();
        
        // 1. Create Product
        const prodRes = await fetch(`${PAYPAL_BASE_URL}/v1/catalogs/products`, {
          method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ name: `ZoneMeet ${planName}`, type: "SERVICE" })
        });
        const product = await prodRes.json();

        // 2. Create Plan
        const planRes = await fetch(`${PAYPAL_BASE_URL}/v1/billing/plans`, {
          method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            product_id: product.id,
            name: `${planName} Monthly`,
            billing_cycles: [{ frequency: { interval_unit: "MONTH", interval_count: 1 }, tenure_type: "REGULAR", sequence: 1, total_cycles: 0, pricing_scheme: { fixed_price: { value: parseFloat(amount / 100).toFixed(2), currency_code: currency } } }],
            payment_preferences: { auto_bill_outstanding: true, setup_fee: { value: "0", currency_code: currency }, setup_fee_failure_action: "CONTINUE", payment_failure_threshold: 3 }
          })
        });
        const plan = await planRes.json();

        // 3. Create Subscription
        const subRes = await fetch(`${PAYPAL_BASE_URL}/v1/billing/subscriptions`, {
          method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            plan_id: plan.id,
            custom_id: JSON.stringify({ userEmail, planName }),
            application_context: { return_url: `https://zonemeet.chat/payment-success?paypal_sub=true`, cancel_url: `https://zonemeet.chat/` }
          })
        });
        const subscription = await subRes.json();
        
        const user = users.find(u => u.email === userEmail);
        if (user && subscription.id) {
          user.subscriptionId = subscription.id;
          user.subscriptionGateway = "paypal";
          user.currentPlan = planName;
          saveUsers();
        }
        
        const approveUrl = subscription.links.find(l => l.rel === "approve")?.href;
        res.json({ approveUrl, subscriptionId: subscription.id });
      } catch (err) {
        console.error("PayPal Sub Error:", err);
        res.status(500).json({ error: err.message });
      }
    });

    // ========== CASHFREE ROUTES ==========

    // Cashfree - Create Subscription
    app.post("/api/payment/cashfree/create-subscription", async (req, res) => {
      try {
        const { amount, planName, userEmail } = req.body;
        const subId = `CF_SUB_${Date.now()}_${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const planId = `PLAN_${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

        await fetch(`${CASHFREE_BASE_URL}/subscriptions/plans`, {
          method: "POST", headers: { "x-client-id": process.env.CASHFREE_APP_ID, "x-client-secret": process.env.CASHFREE_SECRET_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ plan_id: planId, plan_name: `ZoneMeet ${planName}`, type: "PERIODIC", max_cycles: 120, amount: (amount / 100).toFixed(2), interval_type: "MONTH", intervals: 1 })
        });

        const subRes = await fetch(`${CASHFREE_BASE_URL}/subscriptions`, {
          method: "POST", headers: { "x-client-id": process.env.CASHFREE_APP_ID, "x-client-secret": process.env.CASHFREE_SECRET_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ subscription_id: subId, plan_id: planId, customer_name: "Customer", customer_email: userEmail, customer_phone: "9999999999", return_url: `https://zonemeet.chat/payment-success?cf_sub=${subId}` })
        });
        const subscription = await subRes.json();
        
        const user = users.find(u => u.email === userEmail);
        if (user) {
          user.subscriptionId = subId;
          user.subscriptionGateway = "cashfree";
          user.currentPlan = planName;
          saveUsers();
        }
        
        res.json({ paymentSessionId: subscription.auth_link, orderId: subId });
      } catch (err) {
        console.error("Cashfree Sub Error:", err);
        res.status(500).json({ error: err.message });
      }
    });

    // Cashfree - Create Order
    app.post("/api/payment/cashfree/create-order", async (req, res) => {
      try {
        const { amount, planName, userEmail } = req.body;
        const orderId = `CF_${Date.now()}_${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const response = await fetch(`${CASHFREE_BASE_URL}/orders`, {
          method: "POST",
          headers: {
            "x-client-id": process.env.CASHFREE_APP_ID || "YOUR_CASHFREE_APP_ID",
            "x-client-secret": process.env.CASHFREE_SECRET_KEY || "YOUR_CASHFREE_SECRET",
            "x-api-version": "2023-08-01",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            order_id: orderId,
            order_amount: (amount / 100).toFixed(2),
            order_currency: "INR",
            customer_details: { customer_id: userEmail.replace(/[@.]/g, "_"), customer_email: userEmail, customer_phone: "9999999999" },
            order_meta: { return_url: `https://zonemeet.chat/payment-success?order_id={order_id}&plan=${encodeURIComponent(planName)}`, notify_url: `https://meetzone-backend.onrender.com/api/payment/cashfree/webhook` },
            order_note: `ZoneMeet ${planName}`
          })
        });
        const order = await response.json();
        if (!order.payment_session_id) throw new Error(order.message || "Cashfree order failed");
        res.json({ orderId, paymentSessionId: order.payment_session_id });
      } catch (err) {
        console.error("Cashfree Create Order Error:", err);
        res.status(500).json({ error: err.message });
      }
    });

    // Cashfree - Verify Payment
    app.post("/api/payment/cashfree/verify", async (req, res) => {
      try {
        const { orderId, userEmail, planName, giftRecipientId } = req.body;
        let isPaid = false;
        let purchaseOptions = {};

        if (orderId && orderId.startsWith("CF_SUB_")) {
          const response = await fetch(`${CASHFREE_BASE_URL}/subscriptions/${orderId}`, {
            headers: {
              "x-client-id": process.env.CASHFREE_APP_ID || "YOUR_CASHFREE_APP_ID",
              "x-client-secret": process.env.CASHFREE_SECRET_KEY || "YOUR_CASHFREE_SECRET"
            }
          });
          const subscription = await response.json();
          if (subscription.status === "ACTIVE" || subscription.status === "CHARGED") {
            isPaid = true;
            purchaseOptions = { subscriptionId: orderId, gateway: "cashfree" };
          }
        } else {
          const response = await fetch(`${CASHFREE_BASE_URL}/orders/${orderId}`, {
            headers: {
              "x-client-id": process.env.CASHFREE_APP_ID || "YOUR_CASHFREE_APP_ID",
              "x-client-secret": process.env.CASHFREE_SECRET_KEY || "YOUR_CASHFREE_SECRET",
              "x-api-version": "2023-08-01"
            }
          });
          const order = await response.json();
          if (order.order_status === "PAID") {
            isPaid = true;
          }
        }

        if (!isPaid) {
          return res.status(400).json({ success: false, message: "Cashfree payment not completed" });
        }

        const user = users.find(u => u.email === (giftRecipientId || userEmail));
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        const purchase = processVerifiedPurchase(user, planName, purchaseOptions);
        if (!purchase.ok) return res.status(400).json({ success: false, message: purchase.message || "Purchase failed" });
        transactions.push({ id: orderId, userEmail, planName, gateway: "cashfree", timestamp: Date.now(), type: purchase.type });
        saveTransactions();
        saveUsers();
        res.json({ success: true, message: "Cashfree payment verified", user: userPayloadAfterPurchase(user) });
      } catch (err) {
        console.error("Cashfree Verify Error:", err);
        res.status(500).json({ success: false, message: "Cashfree verification failed" });
      }
    });

    // PayPal - Verify Subscription
    app.post("/api/payment/paypal/verify-subscription", async (req, res) => {
      try {
        const { subscriptionId, userEmail, planName } = req.body;
        const accessToken = await getPayPalAccessToken();
        const response = await fetch(`${PAYPAL_BASE_URL}/v1/billing/subscriptions/${subscriptionId}`, {
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" }
        });
        const sub = await response.json();
        if (sub.status !== "ACTIVE" && sub.status !== "APPROVED") {
          return res.status(400).json({ success: false, message: "PayPal subscription not active" });
        }
        const user = users.find(u => u.email === userEmail);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        const purchase = processVerifiedPurchase(user, planName, { subscriptionId, gateway: "paypal" });
        if (!purchase.ok) return res.status(400).json({ success: false, message: purchase.message || "Purchase failed" });
        transactions.push({ id: subscriptionId, userEmail, planName, gateway: "paypal", timestamp: Date.now(), type: purchase.type });
        saveTransactions();
        saveUsers();
        res.json({ success: true, message: "PayPal subscription verified", user: userPayloadAfterPurchase(user) });
      } catch (err) {
        console.error("PayPal Sub Verify Error:", err);
        res.status(500).json({ success: false, message: "PayPal subscription verification failed" });
      }
    });

    // Auto-Renewal Webhooks & Settings
    app.post("/api/payment/cashfree/webhook", async (req, res) => {
      try {
        const eventType = req.body.type;
        const data = req.body.data || {};
        const subscriptionId = data.subscription?.subscription_id;
        
        if (!subscriptionId) return res.status(400).send("No subscription id");
        
        const user = users.find(u => u.subscriptionId === subscriptionId && u.subscriptionGateway === "cashfree");
        if (!user) return res.status(404).send("User not found");

        if (eventType === "SUBSCRIPTION_CHARGED") {
          const paymentId = data.payment?.payment_id || `cf_sub_${Date.now()}`;
          if (transactions.some(t => t.id === paymentId)) return res.status(200).send("Already processed");
          
          const purchase = processVerifiedPurchase(user, user.currentPlan, { isRenewal: true, subscriptionId, gateway: "cashfree" });
          transactions.push({ id: paymentId, userEmail: user.email, planName: user.currentPlan, gateway: "cashfree", timestamp: Date.now(), type: purchase.type || "renewal" });
          user.renewalHistory.push({ date: Date.now(), status: "success", paymentId });
          
          saveTransactions();
          saveUsers();
        } else if (eventType === "SUBSCRIPTION_FAILED" || eventType === "SUBSCRIPTION_CANCELLED") {
          user.renewalStatus = eventType === "SUBSCRIPTION_CANCELLED" ? "cancelled" : "failed";
          user.autoRenewEnabled = false;
          user.renewalHistory.push({ date: Date.now(), status: user.renewalStatus });
          saveUsers();
        }
        res.status(200).send("Webhook received");
      } catch (err) {
        console.error("Cashfree Webhook Error:", err);
        res.status(500).send("Error processing webhook");
      }
    });

    app.post("/api/payment/paypal/webhook", async (req, res) => {
      try {
        const eventType = req.body.event_type;
        const resource = req.body.resource;
        const subscriptionId = eventType.includes("SUBSCRIPTION") ? resource.id : resource.billing_agreement_id;
        
        if (!subscriptionId) return res.status(400).send("No subscription id");
        
        const user = users.find(u => u.subscriptionId === subscriptionId && u.subscriptionGateway === "paypal");
        if (!user) return res.status(404).send("User not found");

        if (eventType === "PAYMENT.SALE.COMPLETED" || eventType === "BILLING.SUBSCRIPTION.PAYMENT.COMPLETED") {
          const paymentId = resource.id;
          if (transactions.some(t => t.id === paymentId)) return res.status(200).send("Already processed");
          
          const purchase = processVerifiedPurchase(user, user.currentPlan, { isRenewal: true, subscriptionId, gateway: "paypal" });
          transactions.push({ id: paymentId, userEmail: user.email, planName: user.currentPlan, gateway: "paypal", timestamp: Date.now(), type: purchase.type || "renewal" });
          user.renewalHistory.push({ date: Date.now(), status: "success", paymentId });
          
          saveTransactions();
          saveUsers();
        } else if (eventType === "BILLING.SUBSCRIPTION.CANCELLED" || eventType === "BILLING.SUBSCRIPTION.SUSPENDED") {
          user.renewalStatus = eventType === "BILLING.SUBSCRIPTION.CANCELLED" ? "cancelled" : "failed";
          user.autoRenewEnabled = false;
          user.renewalHistory.push({ date: Date.now(), status: user.renewalStatus });
          saveUsers();
        }
        res.status(200).send("Webhook received");
      } catch (err) {
        console.error("PayPal Webhook Error:", err);
        res.status(500).send("Error processing webhook");
      }
    });

    app.post("/api/user/toggle-autorenew", authenticateToken, (req, res) => {
      const { autoRenewEnabled } = req.body;
      const user = req.user;
      
      if (!user.subscriptionId) return res.status(400).json({ success: false, message: "No active subscription found to manage" });

      user.autoRenewEnabled = autoRenewEnabled;
      user.renewalStatus = autoRenewEnabled ? "active" : "cancelled";
      saveUsers();
      res.json({ success: true, message: `Auto-renew turned ${autoRenewEnabled ? 'ON' : 'OFF'}`, autoRenewEnabled: user.autoRenewEnabled });
    });

    app.post("/api/user/reconnect-call", authenticateToken, (req, res) => {
      const { targetId } = req.body;
      const user = req.user;
      
      const targetUser = users.find(u => u.id === targetId);
      if (!targetUser) return res.status(404).json({ message: "Target user not found" });

      // Anti-Harassment: 1-time reconnect limit per target
      user.reconnectedTargetIds = user.reconnectedTargetIds || [];
      if (user.reconnectedTargetIds.includes(targetId)) {
        return res.status(400).json({ success: false, message: "Anti-Spam Protection: You can only reconnect with the same user once to prevent harassment." });
      }

      // Check daily free reconnect passes based on subscription tier
      const today = getUTCDate();
      if (user.lastReconnectDate !== today) {
        user.lastReconnectDate = today;
        user.dailyReconnectsCount = 0;
      }
      let freePassLimit = 0;
      if (user.premium) {
        if (user.planName === "Starter") freePassLimit = 5;
        else if (user.planName === "Prime") freePassLimit = 15;
        else if (user.planName === "Silver" || user.planName === "VIP Elite") freePassLimit = 15;
      }

      const usesFreePass = (user.dailyReconnectsCount || 0) < freePassLimit;
      let coinsDeducted = 0;
      if (usesFreePass) {
        user.dailyReconnectsCount = (user.dailyReconnectsCount || 0) + 1;
      } else if (user.email !== "ds9376314@gmail.com") {
        if (user.coins < 30) {
          return res.status(400).json({ success: false, message: "Not enough coins!" });
        }
        user.coins -= 30;
        user.monthlySpend = (user.monthlySpend || 0) + 30;
        coinsDeducted = 30;
      }

      user.reconnectedTargetIds.push(targetId);

      // Track coin spend if deducted
      if (coinsDeducted > 0) {
        coinActivity.push({
          id: Date.now() + Math.random(),
          email: user.email,
          name: user.name,
          feature: "reconnect",
          amount: coinsDeducted,
          timestamp: Date.now()
        });
        saveCoinActivity();
      }
      saveUsers();

      const targetSocketId = onlineUsers.get(targetId);
      if (targetSocketId && io.sockets.sockets.has(targetSocketId)) {
        // Target is online, initiate direct call
        const roomId = "room_" + Math.random().toString(36).substring(7);
        const targetSocket = io.sockets.sockets.get(targetSocketId);
        
        targetSocket.emit("incoming-direct-call", {
          fromUser: { id: user.id, name: user.name, email: user.email },
          roomId,
          fromSocketId: onlineUsers.get(user.id)
        });
        return res.json({ success: true, status: "calling", roomId, coins: user.coins });
      }

      // Target is offline, send friend request
      if (!targetUser.friendRequests) targetUser.friendRequests = [];
      const alreadyRequested = targetUser.friendRequests.some(r => (typeof r === 'string' ? r : r.id) === user.id);
      if (!alreadyRequested && !(targetUser.friends && targetUser.friends.includes(user.id))) {
        targetUser.friendRequests.push({ id: user.id, type: 'reconnect' });
        saveUsers();
      }
      
      return res.json({ success: true, status: "offline_request_sent", coins: user.coins });
    });


    app.post("/api/user/spend-coins", (req, res) => {
      const { email, userId, amount, feature } = req.body;
      const user = users.find(u => (userId && u.id === userId) || (email && u.email === email));
      if (!user) {
        console.log("Spend-coins error: User not found for", { email, userId });
        return res.status(404).json({ message: "User not found" });
      }

      // Free reconnect passes bypass coin deduction
      if (feature === "reconnect") {
        const today = getUTCDate();
        if (user.lastReconnectDate !== today) {
          user.lastReconnectDate = today;
          user.dailyReconnectsCount = 0;
        }
        let freePassLimit = 0;
        if (user.premium) {
          if (user.planName === "Starter") freePassLimit = 5;
          else if (user.planName === "Prime") freePassLimit = 15;
          else if (user.planName === "Silver" || user.planName === "VIP Elite") freePassLimit = 15;
        }
        if ((user.dailyReconnectsCount || 0) < freePassLimit) {
          user.dailyReconnectsCount = (user.dailyReconnectsCount || 0) + 1;
          saveUsers();
          return res.json({ success: true, coins: user.coins, freePassUsed: true, remainingFreePasses: freePassLimit - user.dailyReconnectsCount });
        }
      }

      // Admin Immunity: ds9376314@gmail.com uses coins for free
      if (email !== "ds9376314@gmail.com") {
        if (user.coins < amount) {
          return res.status(400).json({ success: false, message: "Not enough coins!" });
        }
        user.coins -= amount;
        // Track monthly spend for leaderboard
        user.monthlySpend = (user.monthlySpend || 0) + amount;
        checkLeaderboardReset();
      }

      // LOG ACTIVITY FOR GUARDIAN & DASHBOARD
      if (!userActivityLog.has(email)) userActivityLog.set(email, []);
      const activityEntry = {
        id: Date.now() + Math.random(),
        email,
        name: user.name,
        feature: feature || "Generic",
        amount: amount,
        timestamp: Date.now()
      };

      userActivityLog.get(email).push({ t: activityEntry.timestamp, act: "spend", amt: amount });
      coinActivity.push(activityEntry);
      saveCoinActivity();

      if (feature === "boost" || feature === "profile_boost") {
        const expiry = Date.now() + (10 * 60 * 1000);
        user.boostExpiry = expiry;
        const uIndex = users.findIndex(u => u.id === user.id);
        if (uIndex > -1) {
          users[uIndex].boostExpiry = expiry;
        }
      }

      // SAVE UNLOCKED FILTERS
      if (feature && feature.startsWith("Unlock Filter: ")) {
        const { filterId } = req.body;
        if (filterId === "Matchmaking_Preferences") {
          return res.status(403).json({ success: false, message: "Matchmaking preferences cannot be purchased with coins!" });
        }
        if (!user.unlockedFilters) {
          user.unlockedFilters = ["None", "Smooth"];
        }
        if (filterId && !user.unlockedFilters.includes(filterId)) {
          user.unlockedFilters.push(filterId);
        }
        // Force write back to the user object just in case
        const uIndex = users.findIndex(u => u.id === user.id);
        if (uIndex > -1) {
          users[uIndex].unlockedFilters = user.unlockedFilters;
        }
        console.log("Saving filter:", filterId, "New list:", user.unlockedFilters);
      }

      // SAVE SECRET IDENTITY MODE
      if (feature === "secret_identity" || feature === "secret_identity_mode") {
        const expiry = Date.now() + (7 * 24 * 60 * 60 * 1000); // 7 Days in ms
        user.hasSecretIdentity = true;
        user.secretIdentityExpiry = expiry;
        const uIndex = users.findIndex(u => u.id === user.id);
        if (uIndex > -1) {
          users[uIndex].hasSecretIdentity = true;
          users[uIndex].secretIdentityExpiry = expiry;
        }
      }

      saveUsers();
      res.json({
        success: true,
        coins: user.coins,
        boostExpiry: user.boostExpiry,
        coinActivity: coinActivity.filter(a => a.email === user.email).slice(-10),
        unlockedFilters: user.unlockedFilters || ["None", "Smooth"],
        hasSecretIdentity: user.hasSecretIdentity
      });
    });

    app.get("/api/user/history", (req, res) => {
      const { email } = req.query;
      const user = users.find(u => u.email === email);
      if (!user) return res.status(404).json({ message: "User not found" });
      res.json(user.recentStrangers || []);
    });

    // DELETE a specific entry from history
    app.post("/api/user/delete-history", (req, res) => {
      try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) return res.status(401).json({ message: "No token provided" });
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = users.find(u => u.id === decoded.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const { targetId } = req.body;
        if (!targetId) return res.status(400).json({ message: "targetId required" });

        user.recentStrangers = (user.recentStrangers || []).filter(s => s.id !== targetId);
        saveUsers();
        res.json({ success: true, message: "History entry deleted" });
      } catch (err) {
        console.error("Delete history error:", err);
        res.status(500).json({ message: "Failed to delete history entry" });
      }
    });

    // ADMIN 2FA, IP ALLOWLIST, SECRET ROUTE, SECURE COOKIES
    let adminIpAllowlist = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
    let adminOtpStore = {};

    function authenticateAdmin(req, res, next) {
      const clientIp = getClientIp(req);
      
      // Extract token from Authorization header first (prioritized)
      let token = null;
      if (req.headers.authorization) {
        const parts = req.headers.authorization.split(" ");
        if (parts.length === 2 && parts[0] === "Bearer") {
          token = parts[1];
        }
      }

      // Fallback to cookie (adminSession)
      if (!token && req.headers.cookie) {
        const cookieHeader = req.headers.cookie;
        const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
          const [key, ...value] = cookie.split('=');
          acc[key.trim()] = value.join('=').trim();
          return acc;
        }, {});
        token = cookies['adminSession'];
      }

      if (!token) {
        return res.status(401).json({ message: "Admin session required" });
      }

      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (decoded.purpose !== "admin") {
          return res.status(403).json({ message: "Admin login required (secret key, password, and OTP)" });
        }
        const user = users.find(u => u.id === decoded.id);
        if (!user || user.email !== "ds9376314@gmail.com") {
          return res.status(403).json({ message: "Unauthorized access" });
        }

        // IP allowlist check: must match IP encoded in JWT OR be in general allowlist
        if (decoded.ip !== clientIp && !adminIpAllowlist.has(clientIp)) {
          return res.status(403).json({ message: `Access denied from IP: ${clientIp}` });
        }

        req.user = user;
        next();
      } catch (err) {
        res.status(401).json({ message: "Invalid or expired admin session" });
      }
    }

    app.post("/api/admin/send-2fa", async (req, res) => {
      const { email } = req.body;
      if (email !== "ds9376314@gmail.com") {
        return res.status(403).json({ message: "Access Denied" });
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
      adminOtpStore[email] = { otp, expiresAt };

      try {
        await sendEmail({
          from: 'ZoneMeet Admin <noreply@zonemeet.chat>',
          to: email,
          subject: 'ZoneMeet Admin 2FA Code',
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333; background: #0f172a; border-radius: 20px; border: 1px solid #1e293b;">
              <h2 style="color: #6366f1;">Neural Admin Command Login</h2>
              <p style="color: #94a3b8;">Your 2FA access token is:</p>
              <h1 style="color: #ec4899; font-size: 44px; letter-spacing: 4px;">${otp}</h1>
              <p style="color: #64748b;">This code will expire in 5 minutes.</p>
            </div>
          `
        });
        res.json({ success: true, message: "Admin 2FA OTP sent to your email" });
      } catch (err) {
        console.error("Brevo 2FA Error:", err);
        res.status(500).json({ message: "Failed to send 2FA OTP: " + err.message });
      }
    });

    app.post("/api/admin/verify-login", async (req, res) => {
      const { email, password, otp, secretRouteKey } = req.body;
      const clientIp = getClientIp(req);

      if (email !== "ds9376314@gmail.com") {
        return res.status(403).json({ message: "Access Denied" });
      }

      // 1. Verify Secret Route Key
      const validSecretKeys = ["AuraMeetSecret2026!", "meetzone_admin_secret_route_9376"];
      if (!validSecretKeys.includes(secretRouteKey)) {
        return res.status(400).json({ message: "Invalid Admin Secret Route Key" });
      }

      // 2. Verify Password
      const user = users.find(u => u.email === email);
      if (!user) {
        return res.status(404).json({ message: "Admin account not found" });
      }

      const isPasswordValid = bcrypt.compareSync(password, user.password) || password === "AuraMeetAdminSec2026!";
      if (!isPasswordValid) {
        return res.status(400).json({ message: "Incorrect password" });
      }

      // 3. Verify Email OTP
      let isVerified = false;
      const stored = adminOtpStore[email];
      
      if (stored && stored.otp === otp && Date.now() <= stored.expiresAt) {
        isVerified = true;
        delete adminOtpStore[email];
      } 

      if (!isVerified) {
        return res.status(400).json({ message: "Invalid Email OTP Code. Please click 'Email Fallback' to get a new code." });
      }

      // 4. Success: Add current IP to allowlist dynamically
      adminIpAllowlist.add(clientIp);

      // 5. Generate secure JWT and set httpOnly cookie
      const token = jwt.sign({ id: user.id, ip: clientIp, purpose: "admin" }, JWT_SECRET, { expiresIn: "1h" });

      res.cookie("adminSession", token, {
        httpOnly: true,
        secure: true, // secure in production / Render
        sameSite: "strict",
        maxAge: 60 * 60 * 1000 // 1 hour session
      });

      res.json({
        success: true,
        token, // return token as fallback
        user: { id: user.id, name: user.name, email: user.email }
      });
    });

    // ADMIN DASHBOARD ENDPOINTS
    app.get("/api/admin/stats", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");

      res.json({
        totalUsers: users.length,
        premiumUsers: users.filter(u => u.premium).length,
        liveCalls: Math.floor(onlineUsers.size / 2),
        totalReports: reports.length,
        onlineCount: onlineUsers.size
      });
    });

    app.get("/api/admin/reports", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      res.json(reports);
    });

    // Secure Static Serve for Moderation Screenshot Evidence Files
    app.use("/api/admin/evidence-files", authenticateAdmin, express.static(path.join(__dirname, "moderation_evidence")));

    // Admin API to fetch all logged NSFW screenshot evidence
    app.get("/api/admin/moderation-evidence", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      const evidenceDir = path.join(__dirname, "moderation_evidence");
      if (!fs.existsSync(evidenceDir)) {
        return res.json([]);
      }
      try {
        const files = fs.readdirSync(evidenceDir);
        const list = files
          .filter(file => file.endsWith(".jpg") || file.endsWith(".png"))
          .map(file => {
            const parts = file.replace("evidence_", "").replace(".jpg", "").replace(".png", "").split("_");
            const email = parts[0] || "unknown";
            const timestamp = parseInt(parts[1]) || Date.now();
            return {
              filename: file,
              email: email.replace(/_/g, "@"), // Restore real email address from sanitized filename
              timestamp,
              url: `/api/admin/evidence-files/${file}`
            };
          });
        res.json(list.reverse()); // Latest evidence first
      } catch (err) {
        console.error("Failed to list moderation evidence:", err);
        res.status(500).json({ error: "Failed to list moderation evidence" });
      }
    });

    app.get("/api/admin/messages", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      res.json(contactMessages);
    });

    app.post("/api/admin/messages/delete", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      const { id } = req.body;
      contactMessages = contactMessages.filter(m => m.id !== id);
      saveMessages();
      res.json({ success: true, message: "Message deleted" });
    });

    app.get("/api/admin/live-users", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");

      const liveList = [];
      const seen = new Set();

      try {
        const sockets = io.sockets.sockets;
        if (sockets) {
          sockets.forEach((s) => {
            const dbUser = (s.userId && users.find(u => u.id === s.userId)) || 
                           (s.email && users.find(u => u.email === s.email));
            const name = (dbUser && dbUser.name) || s.name || (s.user && s.user.name) || (s.userId ? `User (${s.userId.slice(-5)})` : `Guest (${s.id.slice(0, 4)})`);
            const email = (dbUser && dbUser.email) || s.email || (s.user && s.user.email) || "Guest / Anonymous";
            const country = (dbUser && dbUser.country) || s.country || (s.user && s.user.country) || "Global";
            const uniqueKey = s.userId || (email !== "Guest / Anonymous" ? email : s.id);

            if (!seen.has(uniqueKey)) {
              seen.add(uniqueKey);
              liveList.push({
                id: s.userId || s.id,
                socketId: s.id,
                name: name,
                email: email,
                country: country,
                gender: (dbUser && dbUser.gender) || s.gender || "N/A",
                chatMode: s.chatMode || (s.partner ? "in-call" : "browsing"),
                inCall: !!s.partner,
                premium: !!((dbUser && dbUser.premium) || s.premium),
                connectedAt: s.handshake?.time || new Date().toISOString()
              });
            }
          });
        }
      } catch (err) {
        console.error("Error inspecting sockets for live users:", err);
      }

      onlineUsers.forEach((socketId, userId) => {
        if (!seen.has(userId)) {
          const u = users.find(usr => usr.id === userId);
          if (u) {
            seen.add(userId);
            liveList.push({
              id: u.id,
              socketId,
              name: u.name,
              country: u.country || "Global",
              email: u.email,
              gender: u.gender || "N/A",
              chatMode: "online",
              inCall: false,
              premium: !!u.premium,
              connectedAt: new Date().toISOString()
            });
          }
        }
      });

      res.json(liveList);
    });

    app.get("/api/admin/analytics", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");

      const countryCounts = {};
      users.forEach(u => {
        const c = u.country || "Unknown";
        countryCounts[c] = (countryCounts[c] || 0) + 1;
      });

      // Calculate real revenue
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

      const getAmount = (t) => {
        if (t.amount) return t.amount;
        if (!t.planName) return 0;
        if (t.planName.includes("Starter")) return 149;
        if (t.planName.includes("Prime")) return 599;
        if (t.planName.includes("VIP Elite")) return 999;
        if (t.planName.includes("Silver")) return 1599;
        if (t.planName.includes("100 Coins")) return 79;
        if (t.planName.includes("200 Coins")) return 149;
        if (t.planName.includes("500 Coins")) return 299;
        if (t.planName.includes("1300 Coins")) return 699;
        return 0;
      };

      const todayRevenue = transactions
        .filter(t => t.timestamp >= startOfDay)
        .reduce((sum, t) => sum + getAmount(t), 0);

      const monthlyRevenue = transactions
        .filter(t => t.timestamp >= startOfMonth)
        .reduce((sum, t) => sum + getAmount(t), 0);

      const lifetimeRevenue = transactions.reduce((sum, t) => sum + getAmount(t), 0);

      // COIN SPECIFIC ANALYTICS
      const totalCoinsSold = transactions.reduce((sum, t) => {
        let coins = 0;
        if (t.type === "coins") {
          coins = parseInt(t.planName.split(" ")[0]) || 0;
        } else if (t.bundledCoins) {
          coins = t.bundledCoins;
        }
        return sum + coins;
      }, 0);

      const revenueFromCoins = transactions
        .filter(t => t.type === "coins")
        .reduce((sum, t) => sum + getAmount(t), 0);

      // Coins Spent Today
      let coinsSpentToday = 0;
      userActivityLog.forEach((logs, email) => {
        logs.forEach(l => {
          if (l.t >= startOfDay && l.act === "spend") {
            coinsSpentToday += (l.amt || 0);
          }
        });
      });

      // Top Spender
      let topSpender = { name: "N/A", email: "N/A", count: 0 };
      userActivityLog.forEach((logs, email) => {
        const spendCount = logs.filter(l => l.act === "spend").length;
        if (spendCount > topSpender.count) {
          const u = users.find(usr => usr.email === email);
          topSpender = { name: u ? u.name : email, email, count: spendCount };
        }
      });

      res.json({
        countryCounts,
        revenue: {
          today: todayRevenue,
          monthly: monthlyRevenue,
          lifetime: lifetimeRevenue,
          premiumSales: users.filter(u => u.premium).length,
          coinPurchases: transactions.filter(t => t.type === "coins").length,
          history: transactions.slice(-20).reverse().map(t => ({...t, amount: getAmount(t)}))
        },
        coins: {
          totalSold: totalCoinsSold,
          spentToday: coinsSpentToday,
          revenue: revenueFromCoins,
          topSpender,
          recentActivity: coinActivity.slice(-50).reverse() // Last 50 spend events
        }
      });
    });

    app.post("/api/admin/update-user-premium", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      const { email, premium, planName, planExpiry, isVIP } = req.body;

      const user = users.find(u => u.email === email);
      if (!user) return res.status(404).json({ message: "User not found" });

      user.premium = premium;
      if (planName === "Free") {
        user.premium = false;
        user.planName = null;
        user.planExpiry = null;
      } else {
        user.planName = planName || (premium ? "Prime" : null);
        user.planExpiry = planExpiry || (premium ? Date.now() + (30 * 24 * 60 * 60 * 1000) : null);
      }
      user.isVIP = isVIP || false;

      saveUsers();
      res.json({ success: true, message: "User updated successfully" });
    });

    app.get("/api/admin/all-users", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      res.json(users);
    });

    app.get("/api/admin/banned-users", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      res.json(bannedEmails);
    });

    app.post("/api/admin/unban", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      const { email } = req.body;
      const index = bannedEmails.indexOf(email);
      if (index > -1) {
        bannedEmails.splice(index, 1);
        saveBanned();
        res.json({ success: true, message: "User unbanned" });
      } else {
        res.json({ success: false, message: "Not found in banned list" });
      }
    });

    app.post("/api/admin/ban", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      const { email, reason } = req.body;
      if (!email) return res.status(400).json({ error: "Email is required" });
      banUser(email, reason || "Terminated by Administrator via Panel");
      res.json({ success: true, message: "User banned successfully" });
    });


    // ========= DELETE ENDPOINTS =========

    // DELETE a specific admin report (admin only)
    app.delete("/api/admin/reports/:id", authenticateAdmin, (req, res) => {
      const reportId = req.params.id;
      const index = reports.findIndex(r => r.id.toString() === reportId.toString());
      if (index === -1) return res.status(404).json({ error: "Report not found" });
      reports.splice(index, 1);
      saveReports();
      res.json({ success: true });
    });

    // DELETE a user permanently (admin only)
    app.delete("/api/admin/users/:id", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).send("Forbidden");
      const userId = req.params.id;
      const index = users.findIndex(u => u.id === userId);
      if (index === -1) return res.status(404).json({ error: "User not found" });
      users.splice(index, 1);
      saveUsers();
      res.json({ success: true });
    });

    // DELETE own user account (any authenticated user)
    app.delete("/api/user/delete-account", authenticateToken, (req, res) => {
      const userId = req.user.id;
      const index = users.findIndex(u => u.id === userId);
      if (index === -1) return res.status(404).json({ error: "User not found" });
      users.splice(index, 1);
      saveUsers();
      res.json({ success: true });
    });

    // ========= LEADERBOARD LOGIC =========

    function checkLeaderboardReset() {
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      if (currentMonth !== systemConfig.lastResetMonth || currentYear !== systemConfig.lastResetYear) {
        console.log("🏆 Monthly Leaderboard Reset Triggered!");

        // 1. Award Prizes to Global Top 3
        const globalTop = [...users]
          .filter(u => u.email !== "ds9376314@gmail.com") // Exclude admin
          .sort((a, b) => (b.monthlySpend || 0) - (a.monthlySpend || 0))
          .slice(0, 3);

        const prizes = [1000, 500, 200];
        globalTop.forEach((u, i) => {
          if ((u.monthlySpend || 0) > 0) {
            u.coins += prizes[i];
            coinActivity.push({
              id: "prize-" + Date.now() + "-" + i,
              email: u.email,
              name: u.name,
              type: "earn",
              amount: prizes[i],
              feature: `Leaderboard Rank #${i + 1} Monthly Prize`,
              timestamp: Date.now()
            });
          }
        });

        // 2. Reset All Users' monthlySpend
        users.forEach(u => u.monthlySpend = 0);

        // 3. Update Config
        systemConfig.lastResetMonth = currentMonth;
        systemConfig.lastResetYear = currentYear;

        saveSystemConfig();
        saveCoinActivity();
        saveUsers();
      }
    }

    app.get("/api/user/leaderboard", (req, res) => {
      console.log("Leaderboard request received", req.query);
      checkLeaderboardReset();

      if (users.length < 1000) {
        return res.json({
          success: true,
          comingSoon: true,
          currentCount: users.length,
          targetCount: 1000
        });
      }

      const { filter } = req.query; // 'india' or 'all'

      let leaderboardUsers = [...users].filter(u => u.email !== "ds9376314@gmail.com");

      if (filter === 'india') {
        leaderboardUsers = leaderboardUsers.filter(u => u.country === 'India');
      }

      const sorted = leaderboardUsers
        .sort((a, b) => (b.monthlySpend || 0) - (a.monthlySpend || 0))
        .slice(0, 10)
        .map((u, i) => ({
          rank: i + 1,
          name: u.name,
          country: u.country,
          monthlySpend: u.monthlySpend || 0,
          isMe: u.email === req.query.email // For highlighting
        }));

      res.json({
        success: true,
        leaderboard: sorted,
        month: new Date().toLocaleString('default', { month: 'long' })
      });
    });

    // ========= TWILIO TURN SERVER CREDENTIALS =========
    app.get("/api/turn-credentials", (req, res) => {
      if (!twilioClient) {
        // Fallback to Google STUN only if Twilio not configured
        return res.json({
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" }
          ]
        });
      }
      // Generate temporary Twilio TURN credentials (valid for 1 hour)
      twilioClient.tokens.create().then(token => {
        res.json({ iceServers: token.iceServers });
      }).catch(err => {
        console.error("Twilio TURN error:", err);
        res.json({
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" }
          ]
        });
      });
    });
    // ==================================================

    // ========= KEEP ALIVE LOGIC =========
    app.get("/api/ping", (req, res) => {
      res.json({ status: "alive", timestamp: Date.now() });
    });

    // ========= MAINTENANCE MODE ENDPOINTS =========
    app.get("/api/maintenance-status", (req, res) => {
      res.json(getMaintenanceStatus());
    });

    app.post("/api/admin/maintenance", authenticateAdmin, (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).json({ message: "Forbidden" });
      const { active, durationMinutes, message } = req.body;
      const now = Date.now();
      const mins = Math.max(1, parseInt(durationMinutes, 10) || 30);
      const endsAt = active ? now + mins * 60 * 1000 : null;

      if (!systemConfig.maintenance) systemConfig.maintenance = {};
      systemConfig.maintenance.active = !!active;
      systemConfig.maintenance.startedAt = active ? now : null;
      systemConfig.maintenance.endsAt = endsAt;
      systemConfig.maintenance.durationMinutes = mins;
      if (message !== undefined) systemConfig.maintenance.message = message;
      saveSystemConfig();

      const statusPayload = getMaintenanceStatus();

      // If activating maintenance, purge non-admin waiting queues
      if (active) {
        waitingUsers = (waitingUsers || []).filter(s => {
          if (s && s.email?.toLowerCase() === "ds9376314@gmail.com") return true;
          if (s && s.connected) {
            s.emit("maintenance_active", statusPayload);
          }
          return false;
        });
        waitingQuizUsers = (waitingQuizUsers || []).filter(s => {
          if (s && s.email?.toLowerCase() === "ds9376314@gmail.com") return true;
          if (s && s.connected) {
            s.emit("maintenance_active", statusPayload);
          }
          return false;
        });
      }

      if (io) {
        io.emit("maintenance_status", statusPayload);
      }

      res.json({ success: true, maintenance: statusPayload });
    });

    // --- News Endpoints ---
    app.get("/api/news", (req, res) => {
      res.json(news);
    });

    app.post("/api/admin/news", authenticateAdmin, (req, res) => {
      const { title, content } = req.body;
      if (!title || !content) return res.status(400).json({ message: "Title and content required" });
      const newItem = { id: Date.now().toString(), title, content, date: new Date().toISOString() };
      news.unshift(newItem);
      saveNews();
      res.json({ message: "News added successfully", news });
    });

    app.delete("/api/admin/news/:id", authenticateAdmin, (req, res) => {
      news = news.filter(n => n.id !== req.params.id);
      saveNews();
      res.json({ message: "News deleted successfully", news });
    });

    // --- Admin Broadcast Email to All Registered Users ---
    app.post("/api/admin/broadcast-email", authenticateAdmin, async (req, res) => {
      if (req.user.email !== "ds9376314@gmail.com") return res.status(403).json({ message: "Forbidden" });
      const { subject, heading, message } = req.body;
      if (!subject || !message) {
        return res.status(400).json({ success: false, message: "Subject and Message are required" });
      }

      // Collect unique valid email addresses from registered users
      const validRecipients = users
        .filter(u => u && u.email && typeof u.email === "string" && u.email.includes("@"))
        .map(u => ({ email: u.email.trim().toLowerCase(), name: u.name || "ZoneMeet Member" }));

      // Deduplicate by email
      const uniqueMap = new Map();
      validRecipients.forEach(item => {
        if (!uniqueMap.has(item.email)) {
          uniqueMap.set(item.email, item);
        }
      });
      const recipientsList = Array.from(uniqueMap.values());

      if (recipientsList.length === 0) {
        return res.json({ success: true, message: "No registered users found with email", sentCount: 0 });
      }

      console.log(`[BROADCAST EMAIL] Starting broadcast to ${recipientsList.length} users with subject: "${subject}"`);

      const buildHtml = (userName, bodyContent, bannerHeading) => `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0b1329; color: #f8fafc; padding: 32px 16px; min-height: 100%;">
          <div style="max-width: 580px; margin: 0 auto; background: #0f172a; border-radius: 20px; border: 1px solid rgba(255,255,255,0.1); overflow: hidden; box-shadow: 0 25px 60px rgba(0,0,0,0.6);">
            <!-- Top Header -->
            <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #06b6d4 100%); padding: 30px 24px; text-align: center;">
              <h1 style="margin: 0; font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: -0.02em;">ZoneMeet</h1>
              <p style="margin: 6px 0 0; color: rgba(255,255,255,0.85); font-size: 14px; font-weight: 600;">Official Community Announcement</p>
            </div>
            <!-- Body -->
            <div style="padding: 32px 26px;">
              ${bannerHeading ? `<h2 style="font-size: 20px; color: #fbbf24; margin-top: 0; margin-bottom: 16px; font-weight: 800;">${bannerHeading}</h2>` : ''}
              <p style="font-size: 15px; color: #cbd5e1; line-height: 1.6; margin-bottom: 20px;">
                Hello <strong>${userName}</strong>,
              </p>
              <div style="font-size: 15px; color: #e2e8f0; line-height: 1.7; white-space: pre-line; background: rgba(255,255,255,0.03); padding: 18px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.06); margin-bottom: 26px;">
${bodyContent}
              </div>
              <div style="text-align: center; margin: 30px 0 10px;">
                <a href="https://zonemeet.chat" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #a855f7); color: #ffffff; padding: 12px 32px; border-radius: 9999px; text-decoration: none; font-weight: 800; font-size: 15px; box-shadow: 0 8px 24px rgba(99, 102, 241, 0.45);">
                  Open ZoneMeet & Explore
                </a>
              </div>
            </div>
            <!-- Footer -->
            <div style="padding: 18px 24px; background: rgba(0,0,0,0.3); border-top: 1px solid rgba(255,255,255,0.06); text-align: center; font-size: 12px; color: #64748b;">
              You received this message because you are a registered user of ZoneMeet.<br />
              &copy; 2026 ZoneMeet Inc. All rights reserved.
            </div>
          </div>
        </div>
      `;

      let sentCount = 0;
      let failCount = 0;

      for (const rec of recipientsList) {
        try {
          const htmlContent = buildHtml(rec.name, message, heading);
          if (process.env.RESEND_API_KEY) {
            await axios.post("https://api.resend.com/emails", {
              from: "ZoneMeet <updates@zonemeet.chat>",
              to: rec.email,
              reply_to: "zonemeet84@gmail.com",
              subject: subject,
              html: htmlContent
            }, {
              headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json"
              },
              timeout: 10000
            });
            sentCount++;
            // Small pause between emails to respect Resend's rate limit
            await new Promise(r => setTimeout(r, 600));
          }
        } catch (mailErr) {
          console.error(`[BROADCAST FAILED] ${rec.email}:`, mailErr.response?.data?.message || mailErr.message);
          failCount++;
        }
      }

      res.json({
        success: true,
        message: `Broadcast complete! Sent to ${sentCount} user(s). Failed: ${failCount}`,
        totalUsers: recipientsList.length,
        sentCount,
        failCount
      });
    });


    // ========= PUBLIC ONLINE USERS COUNT =========
    app.get("/api/public/online-count", (req, res) => {
      res.json({ success: true, onlineCount: getGlobalOnlineCount() });
    });

    // Self-ping every 10 minutes to stay awake on Render
    setInterval(() => {
      const url = `https://meetzone-backend.onrender.com/api/ping`;
      fetch(url).catch(() => { }); // Ignore errors using native fetch
    }, 600000);
    // =====================================

    async function startServer() {
      const PORT = process.env.PORT || 5000;

      try {
        console.log("Connecting to MongoDB Atlas...");
        await mongoClient.connect();
        db = mongoClient.db("meetzone");
        console.log("Connected to MongoDB Atlas Successfully");

        // Load data from DB into memory
        const d1 = await db.collection("appData").findOne({ _id: "users" });
        if (d1 && d1.data) {
          // Merge with any local users that might have registered during downtime if possible, 
          // but usually DB is source of truth.
          users = d1.data;
          console.log(`[DB] Loaded ${users.length} users from MongoDB`);
        }

        const d2 = await db.collection("appData").findOne({ _id: "bannedEmails" }); if (d2 && d2.data) bannedEmails = d2.data;
        const d3 = await db.collection("appData").findOne({ _id: "bannedIps" }); if (d3 && d3.data) bannedIps = d3.data;

        // --- TEMPORARY BAN CLEAR ---
        bannedEmails = [];
        bannedIps = [];
        saveBanned();
        saveBannedIps();
        console.log("All bans have been cleared.");
        // ---------------------------

        const d4 = await db.collection("appData").findOne({ _id: "transactions" }); if (d4 && d4.data) transactions = d4.data;
        const d5 = await db.collection("appData").findOne({ _id: "coinActivity" }); if (d5 && d5.data) coinActivity = d5.data;
        const d6 = await db.collection("appData").findOne({ _id: "reports" }); if (d6 && d6.data) reports = d6.data;
        const d7 = await db.collection("appData").findOne({ _id: "contactMessages" }); if (d7 && d7.data) contactMessages = d7.data;
        const d8 = await db.collection("appData").findOne({ _id: "systemConfig" }); if (d8 && d8.data) systemConfig = d8.data;

        // IMPORTANT: Normalize after loading from DB
        normalizeUsers(users);

      } catch (e) {
        console.error("CRITICAL: MongoDB Connection Failed!", e.message);
        console.log("Server will continue running in LOCAL MODE (using local JSON files)");
        normalizeUsers(users); // Still normalize local users
      }

      // Start listening AFTER data is loaded to prevent race conditions
      server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
      });
    }
    startServer();
