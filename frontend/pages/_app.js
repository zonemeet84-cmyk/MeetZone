import '../styles/globals.css'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], display: 'swap' });

import { SessionProvider } from "next-auth/react"
import Head from 'next/head'
import { useEffect, useState } from 'react'
import axios from 'axios'
import PWAInstallPrompt from '../components/PWAInstallPrompt'
import { useRouter } from 'next/router'
import Script from 'next/script'
import CyberNotification from '../components/CyberNotification'
import MaintenanceBanner from '../components/MaintenanceBanner'
import { checkSessionInactivity, recordUserActivity } from '../lib/authSession'
import { AD_CONFIG } from '../lib/adConfig'

function MyApp({ Component, pageProps: { session, ...pageProps } }) {
  const router = useRouter();

  useEffect(() => {
    // Setup Axios Interceptor for 401 Unauthorized errors
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        
        // If 401 and we haven't retried yet
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          
          try {
            // Attempt to get a new access token using the HttpOnly refresh cookie
            const res = await axios.post("https://api.zonemeet.chat/api/auth/refresh_token", {}, {
              withCredentials: true
            });
            
            if (res.data.token) {
              // Update token in localStorage
              localStorage.setItem("token", res.data.token);
              localStorage.setItem("user", JSON.stringify(res.data.user));
              
              // Update the failed request's auth header and retry it
              originalRequest.headers['Authorization'] = `Bearer ${res.data.token}`;
              return axios(originalRequest);
            }
          } catch (refreshError) {
            // Refresh token failed/expired, force logout
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            if (router.pathname !== '/login' && router.pathname !== '/signup') {
              router.push("/login");
            }
          }
        }
        return Promise.reject(error);
      }
    );

    // Also add default Authorization header for requests if token exists
    axios.interceptors.request.use((config) => {
      const token = localStorage.getItem("token");
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Check 24-hour inactivity session timeout on initial mount
    checkSessionInactivity(router);

    // Throttled activity tracker (records at most once every 30s upon user interaction)
    let lastActiveRecord = Date.now();
    const handleUserInteraction = () => {
      const now = Date.now();
      if (now - lastActiveRecord > 30000) {
        lastActiveRecord = now;
        recordUserActivity();
      }
    };

    window.addEventListener("click", handleUserInteraction, { passive: true });
    window.addEventListener("keydown", handleUserInteraction, { passive: true });
    window.addEventListener("touchstart", handleUserInteraction, { passive: true });

    // Setup Google Analytics page tracking on route change
    const handleRouteChange = (url) => {
      if (window.gtag) {
        window.gtag('config', 'G-31YSDTY29W', {
          page_path: url,
        });
      }
      checkSessionInactivity(router);
      recordUserActivity();
    };
    router.events.on('routeChangeComplete', handleRouteChange);

    return () => {
      axios.interceptors.response.eject(interceptor);
      router.events.off('routeChangeComplete', handleRouteChange);
      window.removeEventListener("click", handleUserInteraction);
      window.removeEventListener("keydown", handleUserInteraction);
      window.removeEventListener("touchstart", handleUserInteraction);
    };
  }, [router]);

  const [maintenance, setMaintenance] = useState({ active: false });
  const allowAdSenseOnRoute =
    AD_CONFIG.adsense.enabled &&
    Boolean(AD_CONFIG.adsense.clientId) &&
    !AD_CONFIG.adsense.blockedRoutes.includes(router.pathname);

  const fetchMaintenance = async () => {
    try {
      const res = await axios.get("https://api.zonemeet.chat/api/maintenance-status");
      if (res.data) {
        setMaintenance(res.data);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchMaintenance();
    const interval = setInterval(fetchMaintenance, 15000);

    // Register PWA Service Worker
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
          console.warn('[PWA] Service worker registration note:', err);
        });
      });
    }

    return () => clearInterval(interval);
  }, []);

  return (
    <SessionProvider session={session}>
      {/* Global Site Tag (gtag.js) - Google Analytics */}
      <Script
        strategy="lazyOnload"
        src="https://www.googletagmanager.com/gtag/js?id=G-31YSDTY29W"
      />
      <Script
        id="gtag-init"
        strategy="lazyOnload"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-31YSDTY29W', {
              page_path: window.location.pathname,
            });
          `,
        }}
      />
      {/* Google AdSense (Only on allowed content/home/blog pages — never on /chat) */}
      {allowAdSenseOnRoute && (
        <Script
          id="adsense-init"
          async
          strategy="afterInteractive"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${AD_CONFIG.adsense.clientId}`}
          crossOrigin="anonymous"
        />
      )}
      <style jsx global>{`
        html, body {
          font-family: ${inter.style.fontFamily};
        }
      `}</style>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content" />
        <link rel="preconnect" href="https://api.zonemeet.chat" />
        <link rel="dns-prefetch" href="https://api.zonemeet.chat" />
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#6366f1" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="ZoneMeet" />
        <link rel="apple-touch-icon" href="/favicon.png" />
      </Head>
      <MaintenanceBanner maintenance={maintenance} onRefresh={fetchMaintenance} />
      <Component {...pageProps} maintenance={maintenance} onRefreshMaintenance={fetchMaintenance} />
      <CyberNotification />
      <PWAInstallPrompt />
    </SessionProvider>
  )
}

export default MyApp
