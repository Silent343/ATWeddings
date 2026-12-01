// Public measurement ID from the GA4 web data stream. Empty keeps Analytics disabled.
const measurementId = "";
const productionOrigin = "https://elite-events-iqts.vercel.app";

export const analyticsAvailable = location.origin === productionOrigin && /^G-[A-Z0-9]{6,}$/.test(measurementId);

const consentState = (allowed) => ({
  analytics_storage: allowed ? "granted" : "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied"
});
let tagLoaded = false;

export const setAnalyticsConsent = (allowed) => {
  if (!analyticsAvailable) return;
  window["ga-disable-" + measurementId] = !allowed;

  if (!allowed) {
    if (tagLoaded) window.gtag("consent", "update", consentState(false));
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (/^_ga(?:_[A-Z0-9]+)?$/.test(name)) document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
    }
    return;
  }

  if (tagLoaded) {
    window.gtag("consent", "update", consentState(true));
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("consent", "default", consentState(false));
  window.gtag("consent", "update", consentState(true));
  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    page_location: productionOrigin + location.pathname,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: "none"
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
  document.head.append(script);
  tagLoaded = true;
};
