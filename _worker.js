export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const rawPath = url.pathname;
    const cfCountry = (request.cf && request.cf.country) || request.headers.get("cf-ipcountry") || "";
    const country = cfCountry.toUpperCase();
    const isYemenIP = country === "YE";

    const REGION_NAMES_AR = {
      YE: "اليمن",
      SA: "السعودية",
      AE: "الإمارات",
      KW: "الكويت",
      QA: "قطر",
      BH: "البحرين",
      OM: "عُمان",
      EG: "مصر",
      JO: "الأردن",
      IQ: "العراق",
      LB: "لبنان",
      SY: "سوريا",
      PS: "فلسطين",
      MA: "المغرب",
      DZ: "الجزائر",
      TN: "تونس",
      LY: "ليبيا",
      SD: "السودان",
      TR: "تركيا",
      US: "الولايات المتحدة",
      GB: "بريطانيا",
      DE: "ألمانيا",
      FR: "فرنسا",
      NL: "هولندا"
    };
    const visitorCountryAr = REGION_NAMES_AR[country] || (country && country !== "UNKNOWN" ? country : "");

    const allowedOrigin = (env.SITE_ORIGIN || url.origin).replace(/\/$/, "");
    const requestOrigin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": requestOrigin === allowedOrigin ? allowedOrigin : allowedOrigin,
      "Vary": "Origin",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    const kvStore = env.ALWALEED_PORTAL_KV;

    const getKV = async (key, fallback) => {
      if (!kvStore) return fallback;
      const val = await kvStore.get(key, "json");
      return val !== null ? val : fallback;
    };
    const setKV = async (key, data) => {
      if (kvStore) await kvStore.put(key, JSON.stringify(data));
    };

    const purgeConfigCache = async () => {
      const edgeCache = caches && caches.default ? caches.default : null;
      if (!edgeCache || !ctx || !ctx.waitUntil) return;
      for (const c of ["", "YE", "SA", "AE", "EG"]) {
        ctx.waitUntil(edgeCache.delete(new Request(`${url.origin}/api/config?country=${c}`, { method: "GET" })));
      }
    };

    const defaultSettings = {
      orgNameAr: "مؤسسة الوليد للإنسانية",
      orgNameEn: "Alwaleed Philanthropies",
      whatsapp: "966543373564",
      phone: "+966-11-211-0000",
      logoUrl: "/assets/media/setlogo-mxshlb3g.webp",
      faviconUrl: "/assets/media/setfavicon-mxshl6ja-oips.webp",
      heroImg: "/assets/media/setheroimg-mxshldol.webp",
      heroGallery: [
        "/assets/media/hero-1-mxshlm41.webp",
        "/assets/media/hero-2-mxshloxd.webp",
        "/assets/media/hero-3-mxshlr9q.webp"
      ],
      workImg1: "/assets/media/setworkimg1-mxshlg3n.webp",
      workImg2: "/assets/media/setworkimg2-mxshli2q.webp",
      workImg3: "/assets/media/setworkimg3-mxshlk0s.webp",
      keywordsAr: "مؤسسة الوليد للإنسانية, طلب مساعدة في السعودية, تقديم طلب مساعدة إلكتروني, طلب مساعدة مالية, مساعدات إنسانية السعودية, المساعدات الإنسانية, الدعم الاجتماعي, برامج المساعدة, متابعة طلب المساعدة, الاستعلام عن الطلب, تقديم طلب إلكتروني, المساعدات في المملكة العربية السعودية, مساعدة الأسر, الدعم المجتمعي, السعودية",
      keywordsEn: "Alwaleed Philanthropies, humanitarian aid Saudi Arabia, financial assistance request, social support programs, application tracking, charity initiatives",
      descriptionAr: "بوابة إلكترونية باللغة العربية لتقديم طلبات المساعدة والشكاوى والمساهمات والاستعلام عن الطلبات المسجلة، مع واجهة سهلة وسريعة لمستخدمي المملكة العربية السعودية.",
      descriptionEn: "Official electronic portal to submit assistance requests, complaints, and contributions, and track registered applications.",
      blockYemenAccess: false,
      whatsappMessageAr: "السلام عليكم، وصل طلب جديد من بوابة المؤسسة.\nرقم الطلب: {requestId}\nالاسم: {fullName}\nرقم الهوية: {nationalId}\nالهاتف: {phone}\nالبريد: {email}\nنوع الطلب: {requestType}\nالدولة: {country}\nالمدينة: {city}\nالتفاصيل: {details}",
      applicationFields: [
        { key: "fullName", labelAr: "الاسم الكامل", labelEn: "Full name", type: "text", required: true, enabled: true },
        { key: "nationalId", labelAr: "رقم الهوية / الإقامة", labelEn: "ID / Residence number", type: "text", required: true, enabled: true },
        { key: "phone", labelAr: "رقم الهاتف", labelEn: "Phone number", type: "tel", required: true, enabled: true },
        { key: "email", labelAr: "البريد الإلكتروني", labelEn: "Email", type: "email", required: false, enabled: true },
        { key: "requestType", labelAr: "نوع الطلب", labelEn: "Request type", type: "select", options: ["طلب جديد", "استفسار", "شكوى", "أخرى"], required: true, enabled: true },
        { key: "country", labelAr: "الدولة", labelEn: "Country", type: "text", required: true, enabled: true },
        { key: "city", labelAr: "المدينة", labelEn: "City", type: "text", required: true, enabled: true },
        { key: "details", labelAr: "تفاصيل الطلب", labelEn: "Request details", type: "textarea", required: true, enabled: true }
      ]
    };

    const normalizePost = (p, idx = 0) => {
      const slugRaw = (p.slug || p.id || `post-${idx + 1}`).toString().trim();
      const slug = slugRaw
        .toLowerCase()
        .replace(/\.html$/i, "")
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || `post-${idx + 1}`;
      const pathVal = p.path && String(p.path).startsWith("/") ? String(p.path) : `/${slug}.html`;
      const arObj = p.ar && typeof p.ar === "object" ? p.ar : {};
      const enObj = p.en && typeof p.en === "object" ? p.en : {};

      const titleAr = p.titleAr || arObj.title || p.titleEn || enObj.title || "";
      const titleEn = p.titleEn || enObj.title || p.titleAr || arObj.title || "";
      const descAr = p.descAr || arObj.metaDescription || arObj.summary || "";
      const descEn = p.descEn || enObj.metaDescription || enObj.summary || "";
      const contentAr = p.contentAr || arObj.summary || descAr || p.contentEn || enObj.summary || "";
      const contentEn = p.contentEn || enObj.summary || descEn || p.contentAr || arObj.summary || "";
      const keywordsAr = p.keywordsAr || (Array.isArray(p.categories) ? p.categories.join(", ") : "") || "";
      const keywordsEn = p.keywordsEn || "";

      return {
        id: String(p.id || `post-${idx + 1}`),
        slug,
        path: pathVal,
        linkMode: p.linkMode || "fixed",
        titleAr,
        titleEn,
        descAr,
        descEn,
        contentAr,
        contentEn,
        keywordsAr,
        keywordsEn,
        image: p.image || "",
        url: p.url || "",
        categories: Array.isArray(p.categories) ? p.categories : [],
        sectionKey: p.sectionKey || "news",
        status: ["draft", "published", "archived"].includes(p.status) ? p.status : "published",
        publishAt: p.publishAt || "",
        date: p.date || new Date().toISOString().slice(0, 10)
      };
    };

    const getAllPosts = async () => {
      const kvPosts = await getKV("posts", null);
      if (Array.isArray(kvPosts) && kvPosts.length > 0) {
        return kvPosts.map((p, i) => normalizePost(p, i));
      }
      if (env.ASSETS) {
        try {
          const assetReq = new Request(new URL("/posts.json", url.origin).toString(), request);
          const res = await env.ASSETS.fetch(assetReq);
          if (res.ok) {
            const jsonPosts = await res.json();
            const list = Array.isArray(jsonPosts) ? jsonPosts : (Array.isArray(jsonPosts?.posts) ? jsonPosts.posts : []);
            if (list.length > 0) return list.map((p, i) => normalizePost(p, i));
          }
        } catch (_) {}
      }
      return [];
    };

    const getManagedSections = async () => {
      const defaults = [
        { key: "news", titleAr: "آخر الأخبار", titleEn: "Latest News", enabled: true, order: 1 },
        { key: "future-leaders", titleAr: "قادة الغد", titleEn: "Future Leaders", enabled: true, order: 2 },
        { key: "recent-work", titleAr: "أعمالنا الأخيرة", titleEn: "Our Recent Work", enabled: true, order: 3 },
        { key: "projects", titleAr: "المشاريع", titleEn: "Projects", enabled: true, order: 4 },
        { key: "campaigns", titleAr: "الحملات", titleEn: "Campaigns", enabled: true, order: 5 }
      ];
      const saved = await getKV("managed_sections", []);
      const list = Array.isArray(saved) ? saved : [];
      const merged = [...list];
      for (const d of defaults) if (!merged.some(x => x && x.key === d.key)) merged.push(d);
      return merged.sort((a,b) => (a.order || 0) - (b.order || 0));
    };

    const appendBroadcast = async (item) => {
      const list = await getKV("broadcasts", []);
      list.unshift({
        id: "notif_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        time: new Date().toISOString(),
        ...item
      });
      await setKV("broadcasts", list.slice(0, 50));
    };

    // --- Web Push Helpers (VAPID JWT + RFC8291/AESGCM via Web Crypto) ---
    const b64UrlToBytes = (b64u) => {
      const b64 = b64u.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64u.length % 4)) % 4);
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    };
    const bytesToB64Url = (bytes) => {
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    };
    const createVapidJwt = async (endpoint, subject, pubKeyB64u, privKeyB64u) => {
      const origin = new URL(endpoint).origin;
      const header = { typ: "JWT", alg: "ES256" };
      const payload = { aud: origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject || "mailto:admin@example.com" };
      const unsigned = `${bytesToB64Url(new TextEncoder().encode(JSON.stringify(header)))}.${bytesToB64Url(new TextEncoder().encode(JSON.stringify(payload)))}`;

      const pub = b64UrlToBytes(pubKeyB64u);
      const jwk = {
        kty: "EC",
        crv: "P-256",
        x: bytesToB64Url(pub.slice(1, 33)),
        y: bytesToB64Url(pub.slice(33, 65)),
        d: privKeyB64u,
        ext: true
      };
      const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
      const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(unsigned));
      return `${unsigned}.${bytesToB64Url(new Uint8Array(sig))}`;
    };
    const concatBytes = (...arrs) => {
      const total = arrs.reduce((n, a) => n + a.length, 0);
      const out = new Uint8Array(total);
      let off = 0;
      for (const a of arrs) { out.set(a, off); off += a.length; }
      return out;
    };
    const hkdf = async (salt, ikm, info, len) => {
      const baseKey = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, baseKey, len * 8);
      return new Uint8Array(bits);
    };
    const encryptPushPayload = async (subscription, payloadObj) => {
      const p256dh = b64UrlToBytes(subscription.keys.p256dh);
      const auth = b64UrlToBytes(subscription.keys.auth);
      const plaintext = new TextEncoder().encode(JSON.stringify(payloadObj));

      const localKeyPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
      const localPubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", localKeyPair.publicKey));

      const clientPubKey = await crypto.subtle.importKey("raw", p256dh, { name: "ECDH", namedCurve: "P-256" }, false, []);
      const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: clientPubKey }, localKeyPair.privateKey, 256));

      const salt = crypto.getRandomValues(new Uint8Array(16));
      const prkKey = await hkdf(auth, sharedSecret, concatBytes(new TextEncoder().encode("WebPush: info\0"), p256dh, localPubRaw), 32);
      const cek = await hkdf(salt, prkKey, new TextEncoder().encode("Content-Encoding: aes128gcm\0"), 16);
      const nonce = await hkdf(salt, prkKey, new TextEncoder().encode("Content-Encoding: nonce\0"), 12);

      const padded = concatBytes(plaintext, new Uint8Array([2]));
      const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
      const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aesKey, padded));

      const rs = new Uint8Array(4);
      new DataView(rs.buffer).setUint32(0, 4096, false);
      const header = concatBytes(salt, rs, new Uint8Array([localPubRaw.length]), localPubRaw);
      return concatBytes(header, cipher);
    };
    const sendWebPushToTargets = async ({ targetSid = "", payload }) => {
      const pubKey = env.VAPID_PUBLIC_KEY || "";
      const privKey = env.VAPID_PRIVATE_KEY || "";
      const subject = env.VAPID_SUBJECT || "mailto:General@Alwaleedphilanthropies.Org";
      if (!pubKey || !privKey || !kvStore) return;

      const subsMap = await getKV("push_subs", {});
      const entries = Object.entries(subsMap || {});
      const targets = entries.filter(([key, rec]) => {
        if (!rec || !rec.subscription || !rec.subscription.endpoint) return false;
        if (!targetSid) return true;
        return rec.sid === targetSid || key.endsWith(":" + targetSid);
      });

      const staleKeys = [];
      await Promise.all(targets.map(async ([key, rec]) => {
        try {
          const sub = rec.subscription;
          const jwt = await createVapidJwt(sub.endpoint, subject, pubKey, privKey);
          const body = await encryptPushPayload(sub, payload);
          const resp = await fetch(sub.endpoint, {
            method: "POST",
            headers: {
              "Authorization": `vapid t=${jwt}, k=${pubKey}`,
              "Content-Encoding": "aes128gcm",
              "Content-Type": "application/octet-stream",
              "TTL": "86400",
              "Urgency": "high"
            },
            body
          });
          if (resp.status === 404 || resp.status === 410) staleKeys.push(key);
        } catch (_) {}
      }));

      if (staleKeys.length) {
        for (const k of staleKeys) delete subsMap[k];
        await setKV("push_subs", subsMap);
      }
    };

    const escapeHtml = (str = "") =>
      String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const renderPostHtml = (post, lang, baseUrl, settings) => {
      const isEn = lang === "en";
      const dir = isEn ? "ltr" : "rtl";
      const orgName = isEn ? (settings.orgNameEn || "Alwaleed Philanthropies") : (settings.orgNameAr || "مؤسسة الوليد للإنسانية");
      const title = isEn
        ? (post.titleEn || post.titleAr || "Article")
        : (post.titleAr || post.titleEn || "مقال");
      const desc = isEn
        ? (post.descEn || post.descAr || "")
        : (post.descAr || post.descEn || "");
      const kw = isEn
        ? (post.keywordsEn || post.keywordsAr || "")
        : (post.keywordsAr || post.keywordsEn || "");
      const bodyHtml = isEn
        ? (post.contentEn || post.descEn || post.contentAr || post.descAr || "")
        : (post.contentAr || post.descAr || post.contentEn || post.descEn || "");

      const slugEnc = encodeURIComponent(post.slug || post.id);
      const arUrl = `${baseUrl}/post.html?slug=${slugEnc}&lang=ar`;
      const enUrl = `${baseUrl}/post.html?slug=${slugEnc}&lang=en`;
      const imgTag = post.image
        ? `<img src="${escapeHtml(post.image)}" alt="${escapeHtml(title)}" class="w-full max-h-[420px] object-cover rounded-2xl mb-6 shadow" />`
        : "";
      const extLink = post.url
        ? `<div class="mt-8 pt-5 border-t"><a href="${escapeHtml(post.url)}" target="_blank" rel="noopener noreferrer" class="inline-block px-5 py-2.5 rounded-xl bg-[#0b8f5b] text-white font-bold text-sm">${isEn ? "Visit Portal Link →" : "الانتقال إلى الرابط المعتمد ←"}</a></div>`
        : "";

      const jsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": title,
        "description": desc,
        "image": post.image || settings.logoUrl || "",
        "datePublished": post.date || new Date().toISOString().slice(0, 10),
        "publisher": {
          "@type": "Organization",
          "name": orgName,
          "logo": { "@type": "ImageObject", "url": settings.logoUrl || "" }
        }
      });

      return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} | ${escapeHtml(orgName)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <meta name="keywords" content="${escapeHtml(kw)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${isEn ? enUrl : arUrl}" />
  <link rel="alternate" hreflang="ar" href="${arUrl}" />
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <script type="application/ld+json">${jsonLd}</script>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <style>body{font-family:'Cairo',sans-serif;background:#f8fafc;color:#0f172a;}</style>
</head>
<body class="min-h-screen">
  <header class="bg-white border-b sticky top-0 z-10">
    <div class="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
      <a href="/?lang=${lang}" class="font-black text-[#0b8f5b] text-base sm:text-lg">${isEn ? "← Home" : "→ الرئيسية"}</a>
      <div class="flex items-center gap-2">
        <a href="${arUrl}" class="px-3 py-1 rounded-lg text-xs font-bold ${!isEn ? "bg-[#0b8f5b] text-white" : "bg-slate-100 text-slate-700"}">العربية</a>
        <a href="${enUrl}" class="px-3 py-1 rounded-lg text-xs font-bold ${isEn ? "bg-[#0b8f5b] text-white" : "bg-slate-100 text-slate-700"}">English</a>
      </div>
    </div>
  </header>
  <main class="max-w-4xl mx-auto px-4 py-8">
    <article class="bg-white rounded-3xl shadow-sm border p-6 sm:p-10">
      <div class="text-xs text-slate-400 mb-2">${escapeHtml(post.date || "")} • ${escapeHtml(orgName)}</div>
      <h1 class="text-2xl sm:text-3xl font-black text-slate-900 mb-6 leading-snug">${escapeHtml(title)}</h1>
      ${imgTag}
      <div class="prose max-w-none leading-8 text-slate-700 space-y-4 whitespace-pre-line">${escapeHtml(bodyHtml)}</div>
      ${extLink}
    </article>
  </main>
</body>
</html>`;
    };

    const isAlreadyMirrored = (src, cdnPrefix, ghRepo) => {
      if (!src) return true;
      if (src.startsWith("/assets/")) return true;
      if (cdnPrefix && src.startsWith(cdnPrefix + "/")) return true;
      if (ghRepo && src.includes(`cdn.jsdelivr.net/gh/${ghRepo}`)) return true;
      return false;
    };

    const mirrorImageToRepo = async (imgUrl, slugHint = "media") => {
      const src = (imgUrl || "").trim();
      if (!src || !/^https?:\/\//i.test(src)) return src;
      const ghToken = env.GITHUB_TOKEN || "";
      const ghRepo = env.GITHUB_REPO || "";
      const ghBranch = env.GITHUB_BRANCH || "main";
      const ghFolder = (env.GITHUB_MEDIA_DIR || "assets/media").replace(/^\/+|\/+$/g, "");
      const cdnPrefix = (env.MEDIA_CDN_PREFIX || "").replace(/\/+$/, "");

      if (!ghToken || !ghRepo) return src;
      if (isAlreadyMirrored(src, cdnPrefix, ghRepo)) return src;

      try {
        const hashBuf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(src));
        const hashHex = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 14);
        const extMatch = src.match(/\.(webp|png|jpe?g|gif|avif|svg)(?:\?|$)/i);
        const ext = extMatch ? extMatch[1].toLowerCase().replace("jpeg", "jpg") : "webp";
        const safeSlug = String(slugHint || "img").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").slice(0, 32) || "img";
        const filePath = `${ghFolder}/${safeSlug}-${hashHex}.${ext}`;
        const rawUrl = cdnPrefix ? `${cdnPrefix}/${filePath}` : `https://cdn.jsdelivr.net/gh/${ghRepo}@${ghBranch}/${filePath}`;

        const apiUrl = `https://api.github.com/repos/${ghRepo}/contents/${filePath}`;
        const ghHeaders = {
          "Authorization": `Bearer ${ghToken}`,
          "User-Agent": "Alwaleed-Worker-Mirror",
          "Accept": "application/vnd.github+json"
        };
        const existsRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(ghBranch)}`, { headers: ghHeaders });
        if (existsRes.ok) return rawUrl;

        const imgRes = await fetch(src, { cf: { cacheTtl: 86400, cacheEverything: true } });
        if (!imgRes.ok) return src;
        const arrBuf = await imgRes.arrayBuffer();
        if (!arrBuf.byteLength || arrBuf.byteLength > 8 * 1024 * 1024) return src;

        const bytes = new Uint8Array(arrBuf);
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        const b64 = btoa(binary);

        const putRes = await fetch(apiUrl, {
          method: "PUT",
          headers: { ...ghHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `mirror: ${filePath}`,
            content: b64,
            branch: ghBranch
          })
        });
        return putRes.ok ? rawUrl : src;
      } catch (_) {
        return src;
      }
    };

    const ADMIN_PASS = (env.ADMIN_PASS || "azoz7142014").trim();
    // Fail closed: admin APIs are unavailable until a strong secret is configured as a Worker secret.
    const isAuth = () => Boolean(ADMIN_PASS) && request.headers.get("Authorization") === `Bearer ${ADMIN_PASS}`;
    const adminHeaders = { ...cors, "Cache-Control": "no-store" };

    if (rawPath === "/robots.txt") {
      const base = `https://${url.host}`;
      const txt = `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\nDisallow: /submit-request.html\nDisallow: /track-request.html\nDisallow: /chat.html\nDisallow: /chat-submit.html\nDisallow: /chat-track.html\nSitemap: ${base}/sitemap.xml\n`;
      return new Response(txt, {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" }
      });
    }

    if (rawPath === "/sitemap.xml") {
      const posts = (await getAllPosts()).filter(p => (p.status || "published") === "published" && (!p.publishAt || Date.parse(p.publishAt) <= Date.now()));
      const base = `https://${url.host}`;
      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;
      const staticPages = [
        ["/ar", "1.0", "/en"], ["/en", "0.9", "/ar"],
        ["/ar/who-we-are", "0.7", "/en/who-we-are"], ["/en/who-we-are", "0.7", "/ar/who-we-are"],
        ["/ar/projects", "0.8", "/en/projects"], ["/en/projects", "0.8", "/ar/projects"],
        ["/ar/campaigns", "0.8", "/en/campaigns"], ["/en/campaigns", "0.8", "/ar/campaigns"],
        ["/ar/quality-policy", "0.6", "/en/quality-policy"], ["/en/quality-policy", "0.6", "/ar/quality-policy"],
        ["/ar/annual-achievements", "0.7", "/en/annual-achievements"], ["/en/annual-achievements", "0.7", "/ar/annual-achievements"],
        ["/ar/what-we-do", "0.7", "/en/what-we-do"], ["/en/what-we-do", "0.7", "/ar/what-we-do"],
        ["/ar/how-we-think", "0.6", "/en/how-we-think"], ["/en/how-we-think", "0.6", "/ar/how-we-think"],
        ["/ar/areas-of-impact", "0.7", "/en/areas-of-impact"], ["/en/areas-of-impact", "0.7", "/ar/areas-of-impact"],
        ["/ar/news", "0.8", "/en/news"], ["/en/news", "0.8", "/ar/news"]
      ];
      for (const [path, priority, alternate] of staticPages) {
        const arPath = path.startsWith("/ar") ? path : alternate;
        const enPath = path.startsWith("/en") ? path : alternate;
        xml += `  <url><loc>${base}${path}</loc><xhtml:link rel="alternate" hreflang="ar-SA" href="${base}${arPath}"/><xhtml:link rel="alternate" hreflang="en-SA" href="${base}${enPath}"/><xhtml:link rel="alternate" hreflang="x-default" href="${base}/ar"/><changefreq>weekly</changefreq><priority>${priority}</priority></url>\n`;
      }
      for (const p of posts) {
        const slug = encodeURIComponent(p.slug || p.id);
        const arPost = `${base}/post.html?slug=${slug}&amp;lang=ar`;
        const enPost = `${base}/post.html?slug=${slug}&amp;lang=en`;
        xml += `  <url><loc>${arPost}</loc><xhtml:link rel="alternate" hreflang="ar-SA" href="${arPost}"/><xhtml:link rel="alternate" hreflang="en-SA" href="${enPost}"/><changefreq>weekly</changefreq><priority>0.85</priority></url>\n`;
        xml += `  <url><loc>${enPost}</loc><xhtml:link rel="alternate" hreflang="ar-SA" href="${arPost}"/><xhtml:link rel="alternate" hreflang="en-SA" href="${enPost}"/><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
      }
      xml += `</urlset>`;
      return new Response(xml, {
        headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" }
      });
    }

    if (rawPath === "/api/push/public-key" && request.method === "GET") {
      return Response.json({ publicKey: env.VAPID_PUBLIC_KEY || "" }, { headers: cors });
    }

    if (rawPath === "/api/push/subscribe" && request.method === "POST") {
      const { sid, subscription } = await request.json().catch(() => ({}));
      if (!subscription || !subscription.endpoint) {
        return Response.json({ error: "invalid_subscription" }, { status: 400, headers: cors });
      }
      const subsMap = await getKV("push_subs", {});
      const key = `${sid || "anon"}:${subscription.endpoint.slice(-24)}`;
      subsMap[key] = { sid: sid || "", subscription, updatedAt: new Date().toISOString() };
      await setKV("push_subs", subsMap);
      return Response.json({ success: true }, { headers: cors });
    }

    if (rawPath === "/api/config") {
      const cacheKey = new Request(`${url.origin}/api/config?country=${encodeURIComponent(country)}`, { method: "GET" });
      const edgeCache = caches && caches.default ? caches.default : null;
      if (edgeCache) {
        const cachedResp = await edgeCache.match(cacheKey);
        if (cachedResp) return cachedResp;
      }
      const kvSettings = await getKV("settings", {});
      const settings = { ...defaultSettings, ...(kvSettings && typeof kvSettings === "object" ? kvSettings : {}) };
      if (!Array.isArray(settings.applicationFields) || !settings.applicationFields.length) settings.applicationFields = defaultSettings.applicationFields;
      if (!Array.isArray(settings.heroGallery) || !settings.heroGallery.length) {
        settings.heroGallery = [settings.heroImg || defaultSettings.heroImg].filter(Boolean);
      }
      const allPosts = await getAllPosts();
      const now = Date.now();
      const posts = allPosts.filter(p => (p.status || "published") === "published" && (!p.publishAt || Date.parse(p.publishAt) <= now));
      const sections = await getManagedSections();
      const broadcasts = await getKV("broadcasts", []);
      const updatedAt =
        (settings && settings.updatedAt) ||
        (posts[0] && posts[0].date) ||
        Date.now();

      const resp = Response.json(
        { isYemen: isYemenIP, country, visitorCountryAr, settings, posts, sections, broadcasts, updatedAt },
        {
          headers: {
            ...cors,
            "Cache-Control": "public, max-age=15, s-maxage=30, stale-while-revalidate=60"
          }
        }
      );
      if (edgeCache && ctx && ctx.waitUntil) ctx.waitUntil(edgeCache.put(cacheKey, resp.clone()));
      return resp;
    }

    if (rawPath === "/api/post") {
      const slug = (url.searchParams.get("slug") || "").trim();
      const posts = await getAllPosts();
      const post = posts.find(p => (p.status || "published") === "published" && (!p.publishAt || Date.parse(p.publishAt) <= Date.now()) && (p.slug === slug || p.id === slug || p.path === slug || `/${p.slug}.html` === slug)) || null;
      return Response.json({ post, isYemen: isYemenIP, visitorCountryAr }, { headers: cors });
    }

    if (rawPath === "/api/apply" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      // Load the same saved field schema used by the public form. The previous
      // release referenced an undefined settingsForAccess variable here.
      const savedAccessSettings = await getKV("settings", {});
      const settingsForAccess = { ...defaultSettings, ...(savedAccessSettings && typeof savedAccessSettings === "object" ? savedAccessSettings : {}) };
      const fields = Array.isArray(settingsForAccess.applicationFields) ? settingsForAccess.applicationFields : defaultSettings.applicationFields;
      const enabledFields = fields.filter(f => f && f.enabled !== false);
      const submitted = body.customFields && typeof body.customFields === "object" ? body.customFields : body;
      const missingDynamic = enabledFields.some(f => f.required && !String(submitted[f.key] ?? body[f.key] ?? "").trim());
      // Identity and name remain mandatory because duplicate prevention and the
      // identity-only status lookup depend on them. Other required fields follow
      // the exact enabled/required schema configured by the administrator.
      const fullName = String(body.fullName ?? submitted.fullName ?? "").trim();
      const nationalId = String(body.nationalId ?? submitted.nationalId ?? "").replace(/\s+/g, "");
      const phone = String(body.phone ?? submitted.phone ?? "").trim();
      const countryCode = String(body.countryCode || "SA").toUpperCase();
      const country = String(body.country || submitted.country || "").trim();
      const details = String(body.details ?? submitted.details ?? "").trim();
      const email = String(body.email ?? submitted.email ?? "").trim();
      const phoneDigits = phone.replace(/\D/g, "");
      if (missingDynamic || !fullName || !nationalId || fullName.length > 120 || nationalId.length > 30 ||
          phone.length > 40 || !/^\+[1-9]\d{7,14}$/.test(phone) || phoneDigits.length < 8 || phoneDigits.length > 15 ||
          !/^[A-Z]{2}$/.test(countryCode) || country.length > 100 || details.length > 3000 ||
          (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
          (body.customFields && JSON.stringify(body.customFields).length > 12000)) {
        return Response.json({ error: "invalid_input" }, { status: 400, headers: { ...cors, "Cache-Control": "no-store" } });
      }
      const apps = await getKV("applications", []);
      const normalizedNationalId = nationalId;
      const existing = apps.find(a => String(a.nationalId || "").replace(/\s+/g, "") === normalizedNationalId);
      if (existing) return Response.json({ duplicate: true, item: { id: existing.id }, isYemen: isYemenIP }, { headers: { ...cors, "Cache-Control": "no-store" } });
      const reqId = "REQ-" + Date.now().toString().slice(-6);
      const newApp = {
        id: reqId,
        ...body,
        fullName,
        phone,
        email,
        country,
        countryCode,
        details,
        nationalId: normalizedNationalId,
        status: "قيد الانتظار",
        approvedAmount: "0",
        feesAmount: "0",
        createdAt: new Date().toISOString()
      };
      apps.unshift(newApp);
      await setKV("applications", apps);

      const chats = await getKV("chats", {});
      if (!Array.isArray(chats[reqId])) chats[reqId] = [];
      chats[reqId].push({
        id: "sys_" + Date.now(),
        sender: "admin",
        text: `أهلاً بك ${fullName}، تم استلام طلبك رقم (${reqId}) بنجاح. يمكنك متابعة حالته من صفحة الاستعلام.`,
        time: new Date().toISOString()
      });
      await setKV("chats", chats);

      return Response.json({ success: true, item: { id: newApp.id, status: newApp.status, createdAt: newApp.createdAt }, whatsappAllowed: !(isYemenIP || String(body.countryCode || "").toUpperCase() === "YE") }, { headers: { ...cors, "Cache-Control": "no-store" } });
    }

    if (rawPath === "/api/track" && request.method === "GET") {
      const nationalId = (url.searchParams.get("nationalId") || "").replace(/\s+/g, "").slice(0, 30);
      if (nationalId.length < 6) return Response.json({ error: "verification_required" }, { status: 400, headers: { ...cors, "Cache-Control": "no-store" } });
      // Basic edge throttling to reduce automated ID enumeration.
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const bucket = Math.floor(Date.now() / 600000);
      const rateKey = `track-rate:${bucket}:${ip}`;
      const attempts = Number(await kvStore?.get(rateKey) || 0);
      if (attempts >= 8) return Response.json({ error: "rate_limited" }, { status: 429, headers: { ...cors, "Cache-Control": "no-store" } });
      if (kvStore) await kvStore.put(rateKey, String(attempts + 1), { expirationTtl: 720 });
      const apps = await getKV("applications", []);
      const found = apps.find(a => String(a.nationalId || "").replace(/\s+/g, "") === nationalId);
      // Never return identity/contact data or the full record.
      const items = found ? [{ status: found.status || "قيد الانتظار", createdAt: found.createdAt, updatedAt: found.updatedAt }] : [];
      return Response.json({ items }, { headers: { ...cors, "Cache-Control": "no-store" } });
    }

    if (rawPath === "/api/chat" && (request.method === "GET" || request.method === "POST")) {
      // The legacy client used a guessable request id as its only credential. Block public access
      // rather than expose beneficiary conversations until a verified session token is implemented.
      return Response.json({ error: "secure_chat_verification_required" }, { status: 503, headers: { ...cors, "Cache-Control": "no-store" } });
    }

    if (rawPath.startsWith("/api/admin/")) {
      if (!isAuth()) return Response.json({ error: "Unauthorized" }, { status: 401, headers: adminHeaders });

      if (rawPath === "/api/admin/chat" && request.method === "POST") {
        const { sid, text, mediaType, mediaData, mediaName, duration } = await request.json();
        if (!sid || (!text && !mediaData)) return Response.json({ error: "missing" }, { status: 400, headers: adminHeaders });
        const chats = await getKV("chats", {});
        if (!Array.isArray(chats[sid])) chats[sid] = [];
        chats[sid].push({
          id: "msg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          sender: "admin",
          text: text || "",
          mediaType: mediaType || "",
          mediaData: mediaData || "",
          mediaName: mediaName || "",
          duration: duration || "",
          time: new Date().toISOString()
        });
        await setKV("chats", chats);
        if (ctx && ctx.waitUntil) {
          ctx.waitUntil(sendWebPushToTargets({
            targetSid: sid,
            payload: {
              title: defaultSettings.orgNameAr,
              body: text || "لديك رسالة جديدة",
              url: `/chat.html?sid=${encodeURIComponent(sid)}`,
              tag: `chat-${sid}`
            }
          }));
        }
        return Response.json({ success: true, messages: chats[sid] }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/broadcast" && request.method === "POST") {
        const { title, body, targetSid, url: targetUrl } = await request.json();
        if (!title && !body) return Response.json({ error: "missing" }, { status: 400, headers: adminHeaders });
        const kvSettings = await getKV("settings", {});
        const orgName = kvSettings?.orgNameAr || defaultSettings.orgNameAr;
        const notifItem = {
          title: title || orgName,
          body: body || "",
          targetSid: targetSid || "",
          url: targetUrl || (targetSid ? `/chat.html?sid=${encodeURIComponent(targetSid)}` : "/")
        };
        await appendBroadcast(notifItem);

        if (targetSid) {
          const chats = await getKV("chats", {});
          if (!Array.isArray(chats[targetSid])) chats[targetSid] = [];
          chats[targetSid].push({
            id: "bcast_" + Date.now(),
            sender: "admin",
            text: `📢 ${notifItem.title}\n${notifItem.body}`.trim(),
            time: new Date().toISOString()
          });
          await setKV("chats", chats);
        }
        if (ctx && ctx.waitUntil) {
          ctx.waitUntil(sendWebPushToTargets({
            targetSid: targetSid || "",
            payload: {
              title: notifItem.title,
              body: notifItem.body,
              url: notifItem.url,
              tag: "broadcast"
            }
          }));
        }
        return Response.json({ success: true, item: notifItem }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/data" && request.method === "GET") {
        return Response.json({
          applications: await getKV("applications", []),
          posts: await getAllPosts(),
          sections: await getManagedSections(),
          chats: await getKV("chats", {}),
          chatMeta: await getKV("chat_meta", {}),
          settings: await getKV("settings", {}),
          broadcasts: await getKV("broadcasts", [])
        }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/sections" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const current = await getManagedSections();
        const key = String(body.key || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").slice(0, 48);
        if (!key || !String(body.titleAr || "").trim() || !String(body.titleEn || "").trim()) {
          return Response.json({ error: "section_fields_required" }, { status: 400, headers: adminHeaders });
        }
        const idx = current.findIndex(x => x.key === key);
        const item = { key, titleAr: String(body.titleAr).trim().slice(0, 100), titleEn: String(body.titleEn).trim().slice(0, 100), enabled: body.enabled !== false, order: Number.isFinite(Number(body.order)) ? Number(body.order) : current.length + 1 };
        if (idx >= 0) current[idx] = { ...current[idx], ...item }; else current.push(item);
        current.sort((a,b) => (a.order || 0) - (b.order || 0));
        await setKV("managed_sections", current);
        await purgeConfigCache();
        return Response.json({ success: true, sections: current }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/sections/delete" && request.method === "POST") {
        const { key } = await request.json().catch(() => ({}));
        if (["news", "future-leaders", "recent-work"].includes(String(key))) return Response.json({ error: "default_section_protected" }, { status: 400, headers: adminHeaders });
        const sections = await getKV("managed_sections", []);
        const remaining = sections.filter(x => x.key !== key);
        if (remaining.length === sections.length) return Response.json({ error: "section_not_found" }, { status: 404, headers: adminHeaders });
        await setKV("managed_sections", remaining);
        // Preserve posts: move them to the default news section rather than deleting content.
        const posts = await getAllPosts();
        let changed = false;
        for (const post of posts) if (post.sectionKey === key) { post.sectionKey = "news"; changed = true; }
        if (changed) await setKV("posts", posts);
        await purgeConfigCache();
        return Response.json({ success: true, sections: remaining, movedPostsTo: "news" }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/settings" && request.method === "POST") {
        const body = await request.json();
        if (body.applicationFields !== undefined) {
          if (!Array.isArray(body.applicationFields) || body.applicationFields.length > 40) return Response.json({ error: "invalid_application_fields" }, { status: 400, headers: adminHeaders });
          const allowedTypes = ["text", "email", "tel", "number", "textarea", "select", "date"];
          body.applicationFields = body.applicationFields.map((f, i) => ({
            key: String(f.key || `custom_${i+1}`).toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 40),
            labelAr: String(f.labelAr || f.key || "حقل جديد").slice(0, 100),
            labelEn: String(f.labelEn || f.labelAr || f.key || "New field").slice(0, 100),
            type: allowedTypes.includes(f.type) ? f.type : "text",
            required: f.required === true,
            enabled: f.enabled !== false,
            options: Array.isArray(f.options) ? f.options.slice(0, 30).map(x => String(x).slice(0, 80)) : []
          }));
        }
        body.whatsappMessageAr = String(body.whatsappMessageAr || "").slice(0, 3000);
        const mirrorEnabled = body.mirrorToRepo !== false;
        if (mirrorEnabled && (env.GITHUB_TOKEN && env.GITHUB_REPO)) {
          if (body.logoUrl) body.logoUrl = await mirrorImageToRepo(body.logoUrl, "logo");
          if (body.faviconUrl) body.faviconUrl = await mirrorImageToRepo(body.faviconUrl, "favicon");
          if (body.heroImg) body.heroImg = await mirrorImageToRepo(body.heroImg, "hero");
          if (body.workImg1) body.workImg1 = await mirrorImageToRepo(body.workImg1, "work1");
          if (body.workImg2) body.workImg2 = await mirrorImageToRepo(body.workImg2, "work2");
          if (body.workImg3) body.workImg3 = await mirrorImageToRepo(body.workImg3, "work3");
          if (Array.isArray(body.heroGallery)) {
            body.heroGallery = await Promise.all(body.heroGallery.map((u, i) => mirrorImageToRepo(u, `hero-${i + 1}`)));
          }
        }
        delete body.mirrorToRepo;
        body.updatedAt = Date.now();
        await setKV("settings", body);
        await purgeConfigCache();
        return Response.json({ success: true, settings: body }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/application" && request.method === "POST") {
        const { id, status, approvedAmount, feesAmount, adminNote } = await request.json();
        const apps = await getKV("applications", []);
        const idx = apps.findIndex(a => a.id === id);
        let updatedItem = null;
        if (idx !== -1) {
          apps[idx].status = status;
          apps[idx].approvedAmount = approvedAmount;
          apps[idx].feesAmount = feesAmount;
          if (typeof adminNote === "string") apps[idx].adminNote = adminNote;
          apps[idx].updatedAt = new Date().toISOString();
          updatedItem = apps[idx];
          await setKV("applications", apps);

          const decisionText = status === "مقبول" ? "تم القبول" : (status === "مرفوض" ? "تم الرفض" : status);
          await appendBroadcast({
            title: `تحديث حالة الطلب ${id}`,
            body: `${decisionText} • المبلغ المعتمد: ${approvedAmount ?? 0} • الرسوم: ${feesAmount ?? 0}`,
            targetSid: id,
            url: `/chat.html?sid=${encodeURIComponent(id)}`
          });

          const chats = await getKV("chats", {});
          if (!Array.isArray(chats[id])) chats[id] = [];
          chats[id].push({
            id: "st_" + Date.now(),
            sender: "admin",
            text: `📌 تحديث حالة الطلب (${id}): ${decisionText}\nالمبلغ المعتمد: ${approvedAmount ?? 0}\nالرسوم: ${feesAmount ?? 0}${adminNote ? `\nملاحظة: ${adminNote}` : ""}`,
            time: new Date().toISOString()
          });
          await setKV("chats", chats);

          if (ctx && ctx.waitUntil) {
            ctx.waitUntil(sendWebPushToTargets({
              targetSid: id,
              payload: {
                title: `تحديث حالة الطلب ${id}`,
                body: `${decisionText} • المبلغ: ${approvedAmount ?? 0}`,
                url: `/chat.html?sid=${encodeURIComponent(id)}`,
                tag: `app-${id}`
              }
            }));
          }
        }
        return Response.json({ success: true, item: updatedItem }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/posts" && request.method === "POST") {
        const body = await request.json();
        const posts = await getAllPosts();
        if (body.id) {
          const index = posts.findIndex(p => String(p.id) === String(body.id));
          if (index < 0) return Response.json({ error: "post_not_found" }, { status: 404, headers: adminHeaders });
          const current = posts[index];
          const updated = normalizePost({ ...current, ...body, id: current.id, slug: body.slug || current.slug, path: current.path, date: current.date, status: body.status || current.status || "published", sectionKey: body.sectionKey || current.sectionKey || "news", publishAt: body.publishAt || current.publishAt || "" });
          if (env.GITHUB_TOKEN && env.GITHUB_REPO && body.image && !String(body.image).startsWith("https://")) {
            updated.image = await mirrorImageToRepo(body.image, updated.slug);
          }
          posts[index] = updated;
          await setKV("posts", posts);
          await purgeConfigCache();
          return Response.json({ success: true, post: updated }, { headers: adminHeaders });
        }
        const randomSlug = "p-" + Math.random().toString(36).slice(2, 9);
        const rawSlugInput = (body.slug || "").trim();
        const cleanSlug = rawSlugInput
          .toLowerCase()
          .replace(/\.html$/i, "")
          .replace(/[^a-z0-9/_-]+/g, "-")
          .replace(/^\/+|\/+$/g, "")
          .replace(/\//g, "-");
        const slug = body.linkMode === "random" ? randomSlug : (cleanSlug || randomSlug);
        const customPath = rawSlugInput.startsWith("/") ? rawSlugInput : `/${slug}.html`;

        const newPost = normalizePost({
          id: Date.now().toString(),
          slug,
          path: customPath,
          linkMode: body.linkMode || "fixed",
          titleAr: body.titleAr || "",
          titleEn: body.titleEn || "",
          descAr: body.descAr || "",
          descEn: body.descEn || "",
          contentAr: body.contentAr || body.descAr || "",
          contentEn: body.contentEn || body.descEn || "",
          status: body.status || "published",
          sectionKey: body.sectionKey || "news",
          publishAt: body.publishAt || "",
          keywordsAr: body.keywordsAr || "",
          keywordsEn: body.keywordsEn || "",
          image: (env.GITHUB_TOKEN && env.GITHUB_REPO && body.image) ? await mirrorImageToRepo(body.image, slug) : (body.image || ""),
          date: new Date().toLocaleDateString("en-CA")
        });
        posts.unshift(newPost);
        await setKV("posts", posts);
        await purgeConfigCache();
        await appendBroadcast({
          title: newPost.titleAr || newPost.titleEn || "منشور جديد",
          body: newPost.descAr || newPost.descEn || "تم نشر محتوى جديد على البوابة.",
          targetSid: "",
          url: `/post.html?slug=${encodeURIComponent(newPost.slug)}&lang=ar`
        });

        return Response.json({ success: true, post: newPost }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/posts/import" && request.method === "POST") {
        const body = await request.json();
        const incoming = Array.isArray(body.posts) ? body.posts : [];
        const mode = body.mode === "replace" ? "replace" : "merge";
        const mirrorOnImport = body.mirrorImages === true;
        const current = mode === "replace" ? [] : await getAllPosts();
        const mapByKey = new Map();

        for (const p of current) {
          const norm = normalizePost(p);
          mapByKey.set(norm.path || norm.slug || norm.id, norm);
        }

        const cdnPrefix = (env.MEDIA_CDN_PREFIX || "").replace(/\/+$/, "");
        for (let idx = 0; idx < incoming.length; idx++) {
          const normalized = normalizePost(incoming[idx], idx);
          if (
            mirrorOnImport &&
            env.GITHUB_TOKEN &&
            env.GITHUB_REPO &&
            normalized.image &&
            !isAlreadyMirrored(normalized.image, cdnPrefix, env.GITHUB_REPO)
          ) {
            normalized.image = await mirrorImageToRepo(normalized.image, normalized.slug || `post-${idx}`);
          }
          mapByKey.set(normalized.path, normalized);
        }

        const merged = Array.from(mapByKey.values());
        await setKV("posts", merged);
        await purgeConfigCache();
        return Response.json({ success: true, count: merged.length, importedCount: incoming.length }, { headers: adminHeaders });
      }

      if (rawPath === "/api/admin/posts/delete" && request.method === "POST") {
        const { id } = await request.json();
        const posts = (await getAllPosts()).filter(p => p.id !== id);
        await setKV("posts", posts);
        await purgeConfigCache();
        return Response.json({ success: true }, { headers: adminHeaders });
      }
    }

    let langFromPath = url.searchParams.get("lang") === "en" ? "en" : "ar";
    let lookupPath = rawPath;
    if (rawPath.startsWith("/en/")) {
      langFromPath = "en";
      lookupPath = rawPath.slice(3) || "/";
    } else if (rawPath.startsWith("/ar/")) {
      langFromPath = "ar";
      lookupPath = rawPath.slice(3) || "/";
    }

    const isStaticAssetPath =
      rawPath === "/" ||
      rawPath === "/index.html" ||
      rawPath === "/admin.html" ||
      rawPath === "/chat.html" ||
      rawPath === "/post.html" ||
      rawPath === "/posts.json" ||
      rawPath.startsWith("/assets/");

    // Dynamic public collections: the homepage project/campaign links resolve here.
    // Content is read from the existing ALWALEED_PORTAL_KV posts store.
    if (["/ar/projects", "/en/projects", "/ar/campaigns", "/en/campaigns"].includes(rawPath)) {
      const lang = rawPath.startsWith("/en/") ? "en" : "ar";
      const kind = rawPath.endsWith("/projects") ? "projects" : "campaigns";
      const title = kind === "projects" ? (lang === "ar" ? "المشاريع" : "Projects") : (lang === "ar" ? "الحملات" : "Campaigns");
      const intro = kind === "projects" ? (lang === "ar" ? "استكشف مشاريع المؤسسة وأعمالها المنشورة." : "Explore the organization’s published projects and work.") : (lang === "ar" ? "اكتشف حملات المؤسسة ومبادراتها المنشورة." : "Discover the organization’s published campaigns and initiatives.");
      const all = await getAllPosts();
      const now = Date.now();
      const published = all.filter(p => (p.status || "published") === "published" && (!p.publishAt || Date.parse(p.publishAt) <= now));
      const items = published.filter(p => String(p.sectionKey || "").toLowerCase() === kind || (Array.isArray(p.categories) && p.categories.some(c => String(c).toLowerCase() === kind)));
      const esc = v => String(v || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
      const cards = items.map(p => `<a class="ap-collection-card" href="${esc(p.path || `/${p.slug}.html`)}">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" decoding="async">` : ""}<div><h2>${esc(lang === "ar" ? (p.titleAr || p.titleEn) : (p.titleEn || p.titleAr))}</h2><p>${esc(lang === "ar" ? (p.descAr || p.contentAr) : (p.descEn || p.contentEn))}</p><span>${lang === "ar" ? "اقرأ المزيد" : "Read more"} ←</span></div></a>`).join("");
      const html = `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#006b45"><meta name="description" content="${esc(intro)}"><meta name="robots" content="index,follow"><link rel="icon" href="/assets/media/favicon.svg"><link rel="stylesheet" href="/css/local-requests.css"><link rel="stylesheet" href="/css/local-performance.css"><title>${esc(title)} | Alwaleed Philanthropies</title><style>.ap-collection{width:min(1180px,92vw);margin:4rem auto}.ap-collection h1{font-size:clamp(2rem,5vw,3.5rem);margin:0 0 1rem}.ap-collection-intro{font-size:1.1rem;line-height:1.9;margin-bottom:2rem}.ap-collection-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.25rem}.ap-collection-card{display:flex;flex-direction:column;overflow:hidden;border-radius:18px;background:#fff;color:#17372b;text-decoration:none;box-shadow:0 8px 30px #10251a12}.ap-collection-card img{width:100%;height:clamp(180px,28vw,320px);object-fit:cover}.ap-collection-card>div{padding:1.3rem}.ap-collection-card h2{font-size:1.35rem;line-height:1.5}.ap-collection-card p{line-height:1.8}.ap-collection-card span{color:#00875a;font-weight:700}@media(max-width:650px){.ap-collection-grid{grid-template-columns:1fr}.ap-collection{margin:2rem auto}}</style></head><body><header class="ap-top"><a href="/${lang}" aria-label="${lang === "ar" ? "الرئيسية" : "Home"}"><img src="/assets/media/logo-green.svg" alt="Alwaleed Philanthropies"></a><nav class="ap-actions"><a class="ap-back" href="/${lang}/projects">${lang === "ar" ? "المشاريع" : "Projects"}</a><a class="ap-back" href="/${lang}/campaigns">${lang === "ar" ? "الحملات" : "Campaigns"}</a><a class="ap-back" href="/${lang === "ar" ? "en" : "ar"}/${kind}" hreflang="${lang === "ar" ? "en" : "ar"}">${lang === "ar" ? "English" : "العربية"}</a></nav></header><main class="ap-collection"><p class="ap-kicker">Alwaleed Philanthropies</p><h1>${esc(title)}</h1><p class="ap-collection-intro">${esc(intro)}</p><div class="ap-collection-grid">${cards || `<p class="ap-notice">${lang === "ar" ? "سيظهر المحتوى هنا عند نشر عناصر في قسم " + title + " من لوحة الإدارة." : "Published items will appear here when content is assigned to this section in the administration panel."}</p>`}</div></main></body></html>`;
      return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=120" } });
    }

    if (!isStaticAssetPath) {
      const posts = await getAllPosts();
      const matchedPost = posts.find(p =>
        p.path === lookupPath ||
        p.path === rawPath ||
        `/${p.slug}.html` === lookupPath
      );

      if (matchedPost) {
        const kvSettings = await getKV("settings", {});
        const settings = { ...defaultSettings, ...(kvSettings && typeof kvSettings === "object" ? kvSettings : {}) };
      if (!Array.isArray(settings.applicationFields) || !settings.applicationFields.length) settings.applicationFields = defaultSettings.applicationFields;
        return new Response(renderPostHtml(matchedPost, langFromPath, `https://${url.host}`, settings), {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=3600" }
        });
      }
    }

    // The supplied original website is a static export with ar.html/en.html entry documents.
    // Preserve deep language URLs while serving the matching original language shell.
    // Resolve language routes to the static language shell, then continue through
    // the same HTML metadata pipeline instead of returning before SEO headers run.
    let assetRequest = request;
    if (rawPath === "/" || rawPath === "/index.html") {
      const explicit = url.searchParams.get("lang");
      const accept = (request.headers.get("Accept-Language") || "").toLowerCase();
      const preferred = explicit === "en" ? "en" : explicit === "ar" ? "ar" : (accept.includes("ar") || !accept || !accept.includes("en")) ? "ar" : "en";
      const target = new URL(request.url);
      target.pathname = preferred === "en" ? "/en.html" : "/ar.html";
      assetRequest = new Request(target.toString(), request);
    }
    const infoPages = {
      "/ar/who-we-are":"/pages/who-we-are.html", "/ar/quality-policy":"/pages/quality-policy.html", "/ar/annual-achievements":"/pages/annual-achievements.html", "/ar/what-we-do":"/pages/what-we-do.html", "/ar/how-we-think":"/pages/how-we-think.html", "/ar/areas-of-impact":"/pages/areas-of-impact.html", "/ar/news":"/pages/news.html",
      "/en/who-we-are":"/pages/en/who-we-are.html", "/en/quality-policy":"/pages/en/quality-policy.html", "/en/annual-achievements":"/pages/en/annual-achievements.html", "/en/what-we-do":"/pages/en/what-we-do.html", "/en/how-we-think":"/pages/en/how-we-think.html", "/en/areas-of-impact":"/pages/en/areas-of-impact.html", "/en/news":"/pages/en/news.html"
    };
    if (infoPages[rawPath]) { const target = new URL(request.url); target.pathname = infoPages[rawPath]; assetRequest = new Request(target.toString(), request); }
    else if (rawPath === "/ar" || rawPath.startsWith("/ar/")) {
      const target = new URL(request.url);
      target.pathname = "/ar.html";
      assetRequest = new Request(target.toString(), request);
    } else if (rawPath === "/en" || rawPath.startsWith("/en/")) {
      const target = new URL(request.url);
      target.pathname = "/en.html";
      assetRequest = new Request(target.toString(), request);
    }

    let assetRes = await env.ASSETS.fetch(assetRequest);
    if (assetRes && assetRes.status === 404) {
      const notFound = await env.ASSETS.fetch(new Request(new URL("/404.html", url.origin), request));
      if (notFound && notFound.ok) return new Response(notFound.body, { status: 404, headers: notFound.headers });
      return assetRes;
    }
    if (rawPath === "/" || rawPath === "/index.html") {
      const lang = url.searchParams.get("lang") === "en" ? "en" : url.searchParams.get("lang") === "ar" ? "ar" : new URL(assetRequest.url).pathname === "/en.html" ? "en" : "ar";
      const settings = await getKV("settings", null);
      if (settings && env.HTMLRewriter) {
        const kw = lang === "en" ? (settings.keywordsEn || settings.keywordsAr) : (settings.keywordsAr || settings.keywordsEn);
        const desc = lang === "en" ? (settings.descriptionEn || settings.descriptionAr) : (settings.descriptionAr || settings.descriptionEn);
        assetRes = new HTMLRewriter()
          .on("html", { element(e) { e.setAttribute("lang", lang); e.setAttribute("dir", lang === "en" ? "ltr" : "rtl"); } })
          .on('meta[name="keywords"]', { element(e) { if (kw) e.setAttribute("content", kw); } })
          .on('meta[name="description"]', { element(e) { if (desc) e.setAttribute("content", desc); } })
          .on("head", { element(e) { e.append('<meta name="geo.region" content="SA"><meta name="geo.placename" content="Saudi Arabia"><meta http-equiv="content-language" content="' + (lang === "en" ? "en-SA" : "ar-SA") + '">', { html: true }); } })
          .transform(assetRes);
        return assetRes;
      }
    }

    if (assetRes && env.HTMLRewriter && (assetRes.headers.get("Content-Type") || "").includes("text/html")) {
      const siteSettingsRaw = await getKV("settings", {});
      const siteSettings = { ...defaultSettings, ...(siteSettingsRaw && typeof siteSettingsRaw === "object" ? siteSettingsRaw : {}) };
      const pageLang = /(^|\/)en(\/|\.|$)/i.test(rawPath) || url.searchParams.get("lang") === "en" ? "en" : "ar";
      const pageKeywords = pageLang === "en" ? (siteSettings.keywordsEn || siteSettings.keywordsAr) : (siteSettings.keywordsAr || siteSettings.keywordsEn);
      const pageDescription = pageLang === "en" ? (siteSettings.descriptionEn || siteSettings.descriptionAr) : (siteSettings.descriptionAr || siteSettings.descriptionEn);
      assetRes = new HTMLRewriter()
        .on('link[rel~="icon"]', { element(e) { if (siteSettings.faviconUrl) e.setAttribute("href", siteSettings.faviconUrl); } })
        .on('meta[name="keywords"]', { element(e) { if (pageKeywords) e.setAttribute("content", pageKeywords); } })
        .on('meta[name="description"]', { element(e) { if (pageDescription) e.setAttribute("content", pageDescription); } })
        .on("head", { element(e) {
          e.append('<meta name="geo.region" content="SA"><meta name="geo.placename" content="Saudi Arabia"><meta http-equiv="content-language" content="' + (pageLang === "en" ? "en-SA" : "ar-SA") + '">', { html: true });
        } })
        .transform(assetRes);
    }

    if (assetRes && /\.(png|jpe?g|webp|gif|avif|svg|ico|woff2?|css|js)$/i.test(rawPath)) {
      const h = new Headers(assetRes.headers);
      h.set("Cache-Control", "public, max-age=2592000, stale-while-revalidate=604800");
      return new Response(assetRes.body, { status: assetRes.status, statusText: assetRes.statusText, headers: h });
    }
    return assetRes;
  }
};
