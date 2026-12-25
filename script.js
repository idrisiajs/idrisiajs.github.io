(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Newest video: play here, on tap */
$("playBtn").addEventListener("click", () => {
  const f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent($("playBtn").dataset.id) + "?autoplay=1&rel=0";
  f.title = $("newTitle").textContent;
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.referrerPolicy = "strict-origin-when-cross-origin";
  $("player").replaceChildren(f);
  f.focus();
});
if (!calm && "IntersectionObserver" in window) {
  new IntersectionObserver((es) => es.forEach((e) => {
    e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
  }), { threshold: 0.3 }).observe($("teaser"));
}

/* Shorts: move on hover, or when centred on a phone */
const reel = $("reel");
const run = (li, on) => {
  const v = li.querySelector("video");
  if (!v || calm) return;
  if (on) v.play().then(() => li.classList.add("on")).catch(() => {});
  else { v.pause(); li.classList.remove("on"); }
};
let watcher = null;
function wire(li) {
  if (matchMedia("(hover: hover)").matches) {
    li.addEventListener("mouseenter", () => run(li, true));
    li.addEventListener("mouseleave", () => run(li, false));
    li.addEventListener("focusin", () => run(li, true));
    li.addEventListener("focusout", () => run(li, false));
  } else if ("IntersectionObserver" in window) {
    watcher = watcher || new IntersectionObserver((es) => es.forEach((e) => run(e.target, e.isIntersecting)), { threshold: 0.85 });
    watcher.observe(li);
  }
}
reel.querySelectorAll(".short").forEach(wire);
const step = (d) => reel.scrollBy({ left: d * reel.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
$("prev").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));

/* New uploads appear by themselves. If YouTube does not answer, the page keeps the list it came with. */
const cfg = window.IDRISIAJS_CONFIG || {};
const key = String(cfg.YOUTUBE_API_KEY || "").trim();
const api = async (path, params) => {
  const u = new URL("https://www.googleapis.com/youtube/v3/" + path);
  Object.entries({ ...params, key }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u);
  if (!r.ok) throw new Error("YouTube " + r.status);
  return r.json();
};
const secs = (s) => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s || ""); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
const tidy = (t) => t.replace(/#\w+/g, "").replace(/\s+/g, " ").trim();
const day = (d) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const out = (href, ...kids) => el("a", { href, target: "_blank", rel: "noopener" }, ...kids);
const gameOf = (t) => /dandy/i.test(t) ? "Dandy's World" : /fisch/i.test(t) ? "Fisch" : /garden/i.test(t) ? "Grow a Garden 2" : /doors/i.test(t) ? "DOORS" : "Roblox";

async function refresh() {
  const ch = await api("channels", { part: "contentDetails", forHandle: String(cfg.CHANNEL_HANDLE || "idrisiajs").replace(/^@/, "") });
  const uploads = ch.items[0].contentDetails.relatedPlaylists.uploads;
  const list = await api("playlistItems", { part: "contentDetails", playlistId: uploads, maxResults: 50 });
  const ids = list.items.map((x) => x.contentDetails.videoId);
  const info = await api("videos", { part: "snippet,contentDetails,status", id: ids.join(",") });
  const all = info.items.filter((v) => v.status.privacyStatus === "public" && v.snippet.liveBroadcastContent === "none")
    .sort((a, b) => b.snippet.publishedAt.localeCompare(a.snippet.publishedAt))
    .map((v) => ({ id: v.id, title: v.snippet.title, date: v.snippet.publishedAt, short: secs(v.contentDetails.duration) <= 60 || (/#shorts\b/i.test(v.snippet.title) && secs(v.contentDetails.duration) <= 180) }));
  const long = all.filter((v) => !v.short);
  if (long.length) showLong(long);
  all.filter((v) => v.short).reverse().forEach((v) => { if (!reel.querySelector(`[data-id="${CSS.escape(v.id)}"]`)) addShort(v); });
}
function showLong(long) {
  const n = long[0];
  if (n.id !== $("playBtn")?.dataset.id && $("playBtn")) {
    $("playBtn").dataset.id = n.id;
    $("teaser").remove();
    $("teaserImg").src = `https://i.ytimg.com/vi/${n.id}/hqdefault.jpg`;
    $("teaserImg").hidden = false;
    $("newTitle").textContent = tidy(n.title);
    $("newLink").href = "https://www.youtube.com/watch?v=" + n.id;
  }
  const rest = long.slice(1, 4);
  if (rest.length) $("moreVideos").replaceChildren(...rest.map((v) => {
    const a = out("https://www.youtube.com/watch?v=" + v.id, el("img", { src: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`, alt: "", loading: "lazy" }), el("span", {}, el("strong", { textContent: tidy(v.title) }), el("small", { textContent: day(v.date) })));
    a.className = "row";
    return el("li", {}, a);
  }));
}
function addShort(v) {
  const old = v.date < "2026-12-01";
  const li = el("li", { className: "short" }, out("https://www.youtube.com/shorts/" + v.id,
    el("span", { className: "short-pic" }, el("img", { src: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, alt: "", loading: "lazy" })),
    el("strong", { textContent: tidy(v.title) }), el("small", { textContent: gameOf(v.title) })));
  li.dataset.id = v.id;
  old ? reel.append(li) : reel.prepend(li);
}
if (key && !key.startsWith("PASTE_")) refresh().catch((e) => console.warn("Video list not refreshed:", e.message));
})();
