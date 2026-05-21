// Cloudflare Worker: choose CDN by client country
export default {
  async fetch(request) {
    const country = request.cf?.country || "US";

    let cdnHost = "cdn-global.tinyimage.com";
    if (["US", "CA", "MX"].includes(country)) cdnHost = "cdn-us.tinyimage.com";
    else if (["BR", "AR", "CL"].includes(country)) cdnHost = "cdn-sa.tinyimage.com";
    else if (["DE", "FR", "GB", "NL", "ES", "IT"].includes(country)) cdnHost = "cdn-eu.tinyimage.com";
    else if (["SG", "JP", "KR", "AU", "NZ", "IN"].includes(country)) cdnHost = "cdn-ap.tinyimage.com";

    const url = new URL(request.url);

    // Route static files to CDN, keep API on origin
    if (url.pathname.startsWith("/files/") || url.pathname.startsWith("/assets/")) {
      url.hostname = cdnHost;
    } else {
      url.hostname = "origin.tinyimage.com";
    }

    return fetch(new Request(url.toString(), request));
  },
};
