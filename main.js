const TAURI_OBJ = window["_" + "_TAURI_" + "_"];
document.addEventListener("contextmenu", function(e) { e.preventDefault(); });
document.addEventListener("selectstart", function(e) {
  if (!["INPUT", "TEXTAREA"].includes(e.target.tagName) && !e.target.closest("header, .topbar, [data-tauri-drag-region]")) {
    e.preventDefault();
  }
});
document.addEventListener("mousedown", function(e) {
  if (e.button !== 0 || e.target.closest("button, input, textarea, select, a")) return;
  if (e.target.closest("header, .topbar, [data-tauri-drag-region]")) {
    if (TAURI_OBJ && TAURI_OBJ.window && TAURI_OBJ.window.getCurrentWindow) {
      TAURI_OBJ.window.getCurrentWindow().startDragging().catch(function() {});
    }
    if (TAURI_OBJ && TAURI_OBJ.core && TAURI_OBJ.core.invoke) {
      TAURI_OBJ.core.invoke("plugin:window|start_dragging").catch(function() {});
    }
  }
});

const $ = function(id) { return document.getElementById(id); };
const mk = function(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
};

const invoke = function(cmd, args) {
  return (TAURI_OBJ && TAURI_OBJ.core && TAURI_OBJ.core.invoke) ? TAURI_OBJ.core.invoke(cmd, args) : Promise.reject("Tauri nicht aktiv");
};
const listen = function(ev, cb) {
  return (TAURI_OBJ && TAURI_OBJ.event && TAURI_OBJ.event.listen) ? TAURI_OBJ.event.listen(ev, cb) : Promise.resolve();
};

const GH_URL = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "manifest.json"].join("/");
const CSS_LIVE_URL = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "launcher", "styles.css"].join("/");
const SB_URL = "https://svnmdduonphycxoruvpj.supabase.co";
const SB_KEY = "sb_publishable_jS25zocKi_VsCPgYD2fjAQ_owZXNtmQ";
const sb = (window.supabase && window.supabase.createClient) ? window.supabase.createClient(SB_URL, SB_KEY) : null;

const AVATARS = {
  sylvari: "./assets/Sylvari.png",
  ignis:   "./assets/Ignis.png",
  undinen: "./assets/Undinen.png",
  umbra:   "./assets/Umbra.png"
};

let user = null;
let activeChatFriend = null;
let curLang = localStorage.getItem("yg_lang") || "de";
let minOnPlay = localStorage.getItem("yg_minplay") === "true";
let settingsTab = "general";
let latestVer = "1.2.1";
let activeDownloadUrl = "";

function getInstallDir() { return localStorage.getItem("yg_install_dir") || ""; }
async function chooseInstallDir() {
  try {
    const picked = await invoke("pick_install_dir");
    if (picked) {
      localStorage.setItem("yg_install_dir", picked);
      await refreshPatchState();
    }
  } catch (e) { if (isEn && $("patch-label")) $("patch-label").textContent = "EN-Manifest nicht gefunden: " + targetUrl; }
  return getInstallDir();
}

function applyRealmTheme(r) {
  const realm = r || localStorage.getItem("yg_realm") || "sylvari";
  localStorage.setItem("yg_realm", realm);
  document.body.className = "theme-" + realm;
}
applyRealmTheme();

function setAv(key) {
  const k = AVATARS[key] ? key : "sylvari";
  localStorage.setItem("yg_av", k);
  if ($("my-avatar")) $("my-avatar").style.backgroundImage = "url('" + AVATARS[k] + "')";
}
setAv(localStorage.getItem("yg_av") || "sylvari");

function showModal(title, sub, text) {
  if ($("m-title")) $("m-title").textContent = title || "";
  if ($("m-sub")) $("m-sub").textContent = sub || "";
  if ($("m-body")) $("m-body").textContent = text || "";
  if ($("modal")) $("modal").classList.remove("hidden");
}
if ($("m-close")) $("m-close").onclick = function() { $("modal").classList.add("hidden"); };
if ($("btn-min")) $("btn-min").onclick = function() { if (TAURI_OBJ && TAURI_OBJ.window) TAURI_OBJ.window.getCurrentWindow().minimize(); };
if ($("btn-close")) $("btn-close").onclick = function() { if (TAURI_OBJ && TAURI_OBJ.window) TAURI_OBJ.window.getCurrentWindow().close(); };

document.querySelectorAll(".nav-btn[data-tab]").forEach(function(btn) {
  btn.onclick = function() {
    document.querySelectorAll(".nav-btn").forEach(function(b) { b.classList.remove("active"); });
    document.querySelectorAll(".tab-pane").forEach(function(p) { p.classList.remove("active"); });
    btn.classList.add("active");
    const target = $("tab-" + btn.dataset.tab);
    if (target) target.classList.add("active");
  };
});

function openAvatarPicker() {
  showModal(curLang === "en" ? "CHOOSE AVATAR" : "AVATAR WÄHLEN", "YGGDRASIL", "");
  const body = $("m-body");
  body.replaceChildren();
  const grid = mk("div");
  grid.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:10px;";
  const cur = localStorage.getItem("yg_av") || "sylvari";
  [
    { k: "sylvari", n: "Sylvari", r: "Waldläufer" },
    { k: "ignis",   n: "Ignis",   r: "Drachenritter" },
    { k: "undinen", n: "Undinen", r: "Runenmagier" },
    { k: "umbra",   n: "Umbra",   r: "Schattenklinge" }
  ].forEach(function(it) {
    const c = mk("button");
    const act = cur === it.k;
    c.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 6px;border-radius:8px;cursor:pointer;" +
      (act ? "background:rgba(229,184,75,0.2);border:2px solid #e5b84b;" : "background:#0f172a;border:1px solid rgba(255,255,255,0.12);");
    const img = mk("div");
    img.style.cssText = "width:68px;height:68px;border-radius:50%;background:url('" + AVATARS[it.k] + "') center/cover;border:2px solid #ffe082;";
    c.append(img, mk("strong", "", it.n), mk("small", "", it.r));
    c.style.color = "#ffe082";
    c.onclick = function() { setAv(it.k); $("modal").classList.add("hidden"); };
    grid.appendChild(c);
  });
  body.appendChild(grid);
}
if ($("my-avatar")) $("my-avatar").onclick = openAvatarPicker;

function renderSettings() {
  const de = curLang !== "en";
  showModal(de ? "EINSTELLUNGEN" : "SETTINGS", "YGGDRASIL LAUNCHER • V0.1.1", "");
  const body = $("m-body");
  body.replaceChildren();

  const shell = mk("div");
  shell.style.cssText = "display:grid;grid-template-columns:160px 1fr;gap:16px;min-height:190px;";
  const nav = mk("div");
  nav.style.cssText = "display:flex;flex-direction:column;gap:6px;border-right:1px solid rgba(255,255,255,0.08);padding-right:10px;";

  [
    { id: "general", l: de ? "⚙ Allgemein" : "⚙ General" },
    { id: "updates", l: de ? "⬇ Updates & Spiel" : "⬇ Updates & Game" },
    { id: "audio",   l: de ? "🔊 Audio & Effekte" : "🔊 Audio & Effects" }
  ].forEach(function(t) {
    const b = mk("button", "", t.l);
    const act = settingsTab === t.id;
    b.style.cssText = "text-align:left;padding:8px 10px;border-radius:6px;font-weight:700;font-size:12px;cursor:pointer;border:1px solid " +
      (act ? "rgba(229,184,75,0.6)" : "transparent") + ";background:" + (act ? "rgba(229,184,75,0.16)" : "transparent") + ";color:" + (act ? "#ffe082" : "#94a3b8") + ";";
    b.onclick = function() { settingsTab = t.id; renderSettings(); };
    nav.appendChild(b);
  });

  const pane = mk("div");
  pane.style.cssText = "display:flex;flex-direction:column;justify-content:space-between;";
  const top = mk("div");

  if (settingsTab === "general") {
    const r1 = mk("div");
    r1.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.07);";
    r1.appendChild(mk("span", "", de ? "Launcher-Sprache" : "Launcher Language"));
    const bg = mk("div"); bg.style.cssText = "display:flex;gap:6px;";
    ["de", "en"].forEach(function(c) {
      const lb = mk("button", "", c.toUpperCase());
      const act = curLang === c;
      lb.style.cssText = "padding:4px 10px;border-radius:4px;font-weight:800;font-size:11px;cursor:pointer;border:1px solid #e5b84b;background:" + (act ? "#e5b84b" : "#0f172a") + ";color:" + (act ? "#090d16" : "#cbd5e1") + ";";
      lb.onclick = function() { window.applyLanguageSwitch(c); };
      bg.appendChild(lb);
    });
    r1.appendChild(bg);
    top.appendChild(r1);

    const r2 = mk("div");
    r2.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.07);";
    r2.appendChild(mk("span", "", de ? "Akzentfarbe" : "Accent Color"));
    const dots = mk("div"); dots.style.cssText = "display:flex;gap:8px;";
    const curR = localStorage.getItem("yg_realm") || "sylvari";
    [{ id: "sylvari", c: "#10b981" }, { id: "ignis", c: "#f97316" }, { id: "undinen", c: "#0ea5e9" }, { id: "umbra", c: "#a855f7" }].forEach(function(th) {
      const d = mk("button");
      d.style.cssText = "width:22px;height:22px;border-radius:50%;background:" + th.c + ";cursor:pointer;border:" + (curR === th.id ? "2px solid #fff" : "1px solid #334155") + ";";
      d.onclick = function() { applyRealmTheme(th.id); renderSettings(); };
      dots.appendChild(d);
    });
    r2.appendChild(dots);
    top.appendChild(r2);
  } else if (settingsTab === "updates") {
    const rDir = mk("div");
    rDir.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.07);font-size:12px;";
    rDir.appendChild(mk("span", "", de ? "Installationsordner" : "Install Folder"));
    const bDir = mk("button", "", "📁 " + (getInstallDir() || "C:\\Spiele\\ProjektYggdrasil"));
    bDir.style.cssText = "padding:4px 8px;border-radius:5px;background:#0f172a;border:1px solid rgba(229,184,75,0.4);color:#ffe082;font-size:11px;cursor:pointer;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    bDir.onclick = async function() { await chooseInstallDir(); renderSettings(); };
rDir.appendChild(bDir);
top.appendChild(rDir);
} else {
top.appendChild(mk("div", "", de ? "🔊 UI-Runenklänge sind aktiv." : "🔊 Rune UI sound effects active."));
}
pane.appendChild(top);
if (user) {
const foot = mk("div");
foot.style.cssText = "margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);display:flex;justify-content:center;";
const outBtn = mk("button", "", de ? "🚪 Abmelden" : "🚪 Log Out");
outBtn.style.cssText = "padding:7px 22px;border-radius:6px;background:rgba(153,27,27,0.45);border:1px solid rgba(239,68,68,0.7);color:#fca5a5;font-weight:700;font-size:12px;cursor:pointer;";
outBtn.onclick = async function() {
if (sb) await sb.auth.signOut();
user = null;
$("modal").classList.add("hidden");
$("social-box").classList.add("hidden");
$("auth-box").classList.remove("hidden");
};
foot.appendChild(outBtn);
pane.appendChild(foot);
}
shell.append(nav, pane);
body.appendChild(shell);
}
if ($("btn-settings")) $("btn-settings").onclick = function() { settingsTab = "general"; renderSettings(); };
async function onLoggedIn(u) {
user = u;
$("auth-box").classList.add("hidden");
$("social-box").classList.remove("hidden");
let uname = (u.user_metadata && u.user_metadata.username) ? u.user_metadata.username : u.email.split("@")[0];
if (sb) {
const res = await sb.from("profiles").select("username").eq("id", u.id).maybeSingle();
if (res.data && res.data.username) uname = res.data.username;
else await sb.from("profiles").upsert({ id: u.id, username: uname, status: "online" });
}
$("my-name").textContent = "✦ " + uname + " ✦";
loadFriends();
}
if ($("btn-login")) {
$("btn-login").onclick = async function() {
const email = $("in-email").value.trim();
const password = $("in-pass").value;
if (!email || !password) { $("auth-msg").textContent = "Bitte E-Mail und Passwort eingeben."; return; }
if (!sb) { $("auth-msg").textContent = "Verbindung nicht bereit."; return; }
$("auth-msg").textContent = "Verbinde...";
const res = await sb.auth.signInWithPassword({ email: email, password: password });
if (res.error) $("auth-msg").textContent = res.error.message;
else if (res.data && res.data.user) { $("auth-msg").textContent = ""; onLoggedIn(res.data.user); }
};
if ($("btn-reg")) {
  $("btn-reg").onclick = async function() {
    const username = $("in-user").value.trim();
    const email = $("in-email").value.trim();
    const password = $("in-pass").value;
    if (!username || !email || password.length < 6) { $("auth-msg").textContent = "Name, E-Mail & Passwort (min. 6 Zeichen) angeben."; return; }
    if (!sb) return;
    $("auth-msg").style.color = "#ffe082";
    $("auth-msg").textContent = "Erstelle Konto...";
    const res = await sb.auth.signUp({ email: email, password: password, options: { data: { username: username } } });
    $("auth-msg").style.color = "#f87171";
    if (res.error) {
      $("auth-msg").textContent = (res.error.message.toLowerCase().indexOf("already") !== -1)
        ? "Diese E-Mail-Adresse ist bereits registriert. Bitte logge dich ein."
        : res.error.message;
    } else if (res.data && res.data.user) {
      if (!res.data.user.identities || res.data.user.identities.length === 0) {
        $("auth-msg").textContent = "Diese E-Mail-Adresse ist bereits registriert. Bitte logge dich ein.";
        return;
      }
      $("auth-msg").textContent = "";
      onLoggedIn(res.data.user);
    }
  };
}
async function loadFriends() {
  if (!sb || !user) return;
  const fl = $("friend-list");
  fl.replaceChildren();
  const res = await sb.from("friendships").select("id, user_id, friend_id, status").or("user_id.eq." + user.id + ",friend_id.eq." + user.id).eq("status", "accepted");
  const data = res.data;
  if (!data || data.length === 0) {
    fl.appendChild(mk("small", "", "Noch keine Freunde hinzugefügt."));
    return;
  }
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const otherId = row.user_id === user.id ? row.friend_id : row.user_id;
    const pRes = await sb.from("profiles").select("username, status, last_seen").eq("id", otherId).maybeSingle();
    const prof = pRes.data;
    const item = mk("div", "friend-row");
    item.append(mk("span", "", (prof && prof.status === "online" ? "🟢 " : "⚫ ") + (prof ? prof.username : "Held")), mk("small", "", "💬"));
    item.onclick = function() { activeChatFriend = { id: otherId, name: prof ? prof.username : "Held" }; $("chat-with").textContent = activeChatFriend.name; $("chat-panel").classList.remove("hidden"); };
    fl.appendChild(item);
  }
}

async function loadTopRuns() {
const box = $("top-runs-list");
if (!box) return;
if (!sb) { box.textContent = "Keine Rekorde eingetragen."; return; }
const res = await sb.from("speedruns").select("username, time_seconds").order("time_seconds", { ascending: true }).limit(3);
const data = res.data;
box.replaceChildren();
if (!data || data.length === 0) {
box.appendChild(mk("small", "", "Noch keine Rekorde eingetragen."));
return;
}
data.forEach(function(r, i) {
const m = Math.floor(r.time_seconds / 60);
const s = (r.time_seconds % 60).toFixed(1).padStart(4, "0");
const row = mk("div", "feed-item");
row.append(mk("b", "", "#" + (i + 1) + " " + r.username), document.createTextNode(" • " + m + ":" + s + " min"));
box.appendChild(row);
});
}
let needsInstall = false;
async function refreshPatchState() {
const btn = $("btn-play");
try {
const inst = await invoke("check_installed_version", { installDir: getInstallDir() });
if (!inst) {
needsInstall = true;
btn.textContent = "INSTALLIEREN";
$("patch-label").textContent = "Bereit zur Installation (v" + latestVer + ")";
} else if (inst !== latestVer) {
needsInstall = true;
btn.textContent = "AKTUALISIEREN";
$("patch-label").textContent = "Update verfügbar: v" + inst + " → v" + latestVer;
} else {
needsInstall = false;
btn.textContent = "SPIELEN";
$("patch-label").textContent = "Alle Dateien synchronisiert";
$("patch-bar").style.width = "100%";
$("patch-pct").textContent = "100%";
}
} catch (e) {
btn.textContent = "SPIELEN";
}
}
listen("patch-progress", function(ev) {
const p = Number(ev.payload) || 0;
$("patch-bar").style.width = p + "%";
$("patch-pct").textContent = p + "%";
});
if ($("btn-play")) {
$("btn-play").onclick = async function() {
const btn = $("btn-play");
if (needsInstall) {
if (!getInstallDir()) {
const picked = await chooseInstallDir();
if (!picked) return;
}
btn.disabled = true;
$("patch-label").textContent = "Lade Yggdrasil v" + latestVer + "...";
try {
await invoke("install_or_update_game", { downloadUrl: activeDownloadUrl, targetVersion: latestVer, installDir: getInstallDir() });
await refreshPatchState();
} catch (err) {
$("patch-label").textContent = "Fehler: " + err;
}
btn.disabled = false;
return;
}
try {
await invoke("launch_game", { installDir: getInstallDir() });
if (minOnPlay && TAURI_OBJ && TAURI_OBJ.window) TAURI_OBJ.window.getCurrentWindow().minimize();
} catch (err) {
$("patch-label").textContent = "Fehler: " + err;
}
};
}
async function loadLiveManifest() { if (window.YggI18n) return window.YggI18n.reload();
let d = {
latestVersion: "1.2.1",
downloadUrl: "",
hero: { tag: "◆ VORAB-CHRONIK • CHRONIK 1.2.1", title: "DIE KATAKOMBEN VON WURZELHEIM", desc: "Verkürze die Wartezeit bis zur großen 3D-Demo von Yggdrasil.", date: "31. Dez 2026", fullArticle: "Meistere alle 7 Akte!" },
announcements: [
{ title: "Vorab-Mini-Game: Wartezeit überbrücken", summary: "Die Katakomben von Wurzelheim ist unsere Zwischenlösung bis zur UE5-Demo.", date: "31. Dez 2026", fullArticle: "Spiele jetzt alle 7 Akte." },
{ title: "Völker-Chronik: Die Umbra", summary: "Meister der Schattenklinge und der perfekten Parade.", date: "28. Dez 2026", fullArticle: "Aus dem Dämmermoor." },
{ title: "Schmiedekunst & Runen-Segen", summary: "Sammle Erz und Äther-Splitter in den Ruinen.", date: "24. Dez 2026", fullArticle: "Schalte 6 Runentalente frei." }
],
completedUpdates: [{ changes: [{ type: "NEU", text: "Ruhmeshalle 2.0 & Top 3 Bestzeiten" }] }],
upcomingUpdates: [{ status: "In Arbeit", title: "Offizielle 3D-Demo (UE5)", desc: "3D-Schwertkampf & Hit-to-Learn" }]
};
try {
const targetManifest = (curLang === "en") ? ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "manifest_en.json"].join("/") : GH_URL;
    const r = await fetch(targetManifest + "?t=" + Date.now());
if (r.ok) d = await r.json();
} catch (e) { if (isEn && $("patch-label")) $("patch-label").textContent = "EN-Manifest nicht gefunden: " + targetUrl; }
latestVer = d.latestVersion || "1.2.1";
activeDownloadUrl = d.downloadUrl || "";
$("ver-text").textContent = "Chronik v" + latestVer + " • Europa";
if (d.hero) {
$("hero-tag").textContent = d.hero.tag;
$("hero-title").textContent = d.hero.title;
$("hero-desc").textContent = d.hero.desc;
$("hero-btn").onclick = function() { showModal(d.hero.title, d.hero.date, d.hero.fullArticle); };
}
if (d.heroBackground && d.heroBackground.indexOf("githubusercontent.com\"") === -1) { if ($("hard-bg-img")) $("hard-bg-img").src = d.heroBackground;
const stage = document.querySelector(".stage");
if (stage) {
const low = d.heroBackground.toLowerCase();
if (low.indexOf(".mp4") !== -1 || low.indexOf(".webm") !== -1) {
const vid = document.createElement("video");
vid.src = d.heroBackground; vid.autoplay = true; vid.loop = true; vid.muted = true; vid.playsInline = true;
vid.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;";
stage.prepend(vid);
} else {
stage.style.backgroundImage = "linear-gradient(90deg, rgba(6,8,12,0.75) 0%, rgba(6,8,12,0.18) 55%, rgba(6,8,12,0.65) 100%), url('" + d.heroBackground + "')";
}
}
}
const nl = $("news-list");
nl.replaceChildren();
const ann = Array.isArray(d.announcements) ? d.announcements : [];
ann.slice(0, 3).forEach(function(n) {
const c = mk("div", "news-card");
const top = mk("div");
top.append(mk("h3", "", n.title), mk("p", "", n.summary));
c.append(top, mk("small", "", "◆ " + n.date + " • Lesen"));
c.onclick = function() { showModal(n.title, n.date, n.fullArticle); };
nl.appendChild(c);
});
$("quick-list").replaceChildren();
$("done-list").replaceChildren();
$("plan-list").replaceChildren();
const comp = Array.isArray(d.completedUpdates) ? d.completedUpdates : [];
comp.forEach(function(p) {
const ch = Array.isArray(p.changes) ? p.changes : [];
ch.forEach(function(c) {
const row1 = mk("div", "feed-item"); row1.append(mk("b", "", "[" + c.type + "]"), document.createTextNode(c.text)); $("quick-list").appendChild(row1);
const row2 = mk("div", "feed-item"); row2.append(mk("b", "", "[" + c.type + "]"), document.createTextNode(c.text)); $("done-list").appendChild(row2);
});
});
const upc = Array.isArray(d.upcomingUpdates) ? d.upcomingUpdates : [];
upc.forEach(function(u) {
const row = mk("div", "feed-item"); row.append(mk("b", "", "[" + u.status + "]"), document.createTextNode(u.title + " – " + u.desc)); $("plan-list").appendChild(row);
});
await refreshPatchState();
}
(async function() {
try {
const rCss = { ok: false };
if (rCss.ok) { const st = document.createElement("style"); st.textContent = await rCss.text(); document.head.appendChild(st); }
} catch (e) { if (isEn && $("patch-label")) $("patch-label").textContent = "EN-Manifest nicht gefunden: " + targetUrl; }
if (sb) {
const sRes = await sb.auth.getSession();
if (sRes.data && sRes.data.session && sRes.data.session.user) onLoggedIn(sRes.data.session.user);
}
await loadLiveManifest();
await loadTopRuns();
})();

// === SOCIAL-AND-PLAY-COMPLETE ===
(function() {
  // 1. Einklappbarer Header für die Freundesliste
  var fl = $("friend-list");
  if (fl && !$("fl-toggle-head")) {
    var flHead = mk("div");
    flHead.id = "fl-toggle-head";
    flHead.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:6px 4px;margin-top:4px;border-bottom:1px solid rgba(255,255,255,0.08);cursor:pointer;font-size:11.5px;font-weight:700;color:#ffe082;";
    var flTitle = mk("span", "", "👥 FREUNDESLISTE");
    var flArrow = mk("span", "", "▾");
    flHead.append(flTitle, flArrow);
    fl.parentNode.insertBefore(flHead, fl);

    var flOpen = true;
    flHead.onclick = function() {
      flOpen = !flOpen;
      fl.style.display = flOpen ? "flex" : "none";
      flArrow.textContent = flOpen ? "▾" : "▸";
    };
  }

  // 2. Feedback-Text unter "Freund hinzufügen"
  var fMsg = $("friend-msg");
  if (!fMsg && $("in-friend")) {
    fMsg = mk("div");
    fMsg.id = "friend-msg";
    fMsg.style.cssText = "font-size:11.5px;min-height:16px;margin-top:2px;color:#ffe082;";
    $("in-friend").parentNode.insertAdjacentElement("afterend", fMsg);
  }

  // 3. Freund hinzufügen mit echter Suche & Rückmeldung
  if ($("btn-add-friend")) {
    $("btn-add-friend").onclick = async function() {
      var targetName = $("in-friend") ? $("in-friend").value.trim() : "";
      if (!targetName) {
        if (fMsg) { fMsg.style.color = "#f87171"; fMsg.textContent = "Bitte Spielernamen eingeben."; }
        return;
      }
      if (!sb || !user) {
        if (fMsg) { fMsg.style.color = "#f87171"; fMsg.textContent = "Bitte zuerst einloggen."; }
        return;
      }
      if (fMsg) { fMsg.style.color = "#ffe082"; fMsg.textContent = "Suche Spieler..."; }

      var pRes = await sb.from("profiles").select("id, username").ilike("username", targetName).maybeSingle();
      if (pRes.error || !pRes.data) {
        if (fMsg) { fMsg.style.color = "#f87171"; fMsg.textContent = "Spieler '" + targetName + "' existiert nicht."; }
        return;
      }
      if (pRes.data.id === user.id) {
        if (fMsg) { fMsg.style.color = "#f87171"; fMsg.textContent = "Du kannst dich nicht selbst hinzufügen."; }
        return;
      }

      var ins = await sb.from("friendships").insert({ user_id: user.id, friend_id: pRes.data.id, status: "pending" });
      if (ins.error) {
        if (fMsg) { fMsg.style.color = "#f87171"; fMsg.textContent = "Fehler: " + (ins.error.message || "Bereits angefragt."); }
      } else {
        if ($("in-friend")) $("in-friend").value = "";
        if (fMsg) { fMsg.style.color = "#10b981"; fMsg.textContent = "✔ " + pRes.data.username + " hinzugefügt!"; }
        if (typeof loadFriends === "function") loadFriends(); if (typeof window.refreshSocialStateNow === "function") window.refreshSocialStateNow();
      }
    };
  }

  // 4. Chat schließen Button absichern
  if ($("chat-close")) {
    $("chat-close").onclick = function() {
      if ($("chat-panel")) $("chat-panel").classList.add("hidden");
    };
  }

  // 5. Fallback-Download-URL setzen, falls manifest.json noch lädt
  if (!activeDownloadUrl) {
    activeDownloadUrl = "https://github.com";
  }
})();

// === LAUNCH-AND-INSTALL-BAR-ANIM ===
(function() {
  var playBtn = $("btn-play");
  if (!playBtn) return;
  playBtn.onclick = async function() {
    var bar = $("patch-bar");
    var pct = $("patch-pct");
    var lbl = $("patch-label");

    if (needsInstall) {
      if (!getInstallDir()) {
        var picked = await chooseInstallDir();
        if (!picked) return;
      }
      playBtn.disabled = true;
      if (bar) bar.style.width = "6%";
      if (pct) pct.textContent = "6%";
      if (lbl) lbl.textContent = "Lade Yggdrasil v" + latestVer + "...";
      try {
        await invoke("install_or_update_game", { downloadUrl: activeDownloadUrl, targetVersion: latestVer, installDir: getInstallDir() });
        if (bar) bar.style.width = "100%";
        if (pct) pct.textContent = "100%";
        await refreshPatchState();
      } catch (err) {
        if (lbl) lbl.textContent = "Fehler: " + err;
      }
      playBtn.disabled = false;
      return;
    }

    // Spielstart mit flüssigem grünen Ladebalken (0% -> 100%)
    playBtn.disabled = true;
    if (lbl) lbl.textContent = "✦ Beschwöre Welt von Yggdrasil...";
    var prog = 0;
    if (bar) bar.style.width = "0%";
    if (pct) pct.textContent = "0%";

    var timer = setInterval(function() {
      prog = Math.min(prog + 18, 92);
      if (bar) bar.style.width = prog + "%";
      if (pct) pct.textContent = prog + "%";
    }, 90);

    try {
      await invoke("launch_game", { installDir: getInstallDir() });
      clearInterval(timer);
      if (bar) bar.style.width = "100%";
      if (pct) pct.textContent = "100%";
      if (lbl) lbl.textContent = "✦ Welt von Yggdrasil läuft!";
      if (minOnPlay && TAURI_OBJ && TAURI_OBJ.window) {
        TAURI_OBJ.window.getCurrentWindow().minimize();
      }
    } catch (err) {
      clearInterval(timer);
      if (bar) bar.style.width = "100%";
      if (pct) pct.textContent = "100%";
      if (lbl) lbl.textContent = "Fehler: " + err;
    }
    playBtn.disabled = false;
  };
})();


}

// === CLEAN-SIDEBAR-AND-AUDIO-2027 ===
(function() {
  // Einklappbare Profil-Seitenleiste
  var tBtn = document.getElementById("btn-toggle-sidebar");
  var sb = document.querySelector(".sidebar");
  if (tBtn && sb) {
    var col = localStorage.getItem("yg_sb_collapsed") === "true";
    function syncSb() {
      sb.style.display = col ? "none" : "flex";
      tBtn.textContent = col ? "❮" : "❯";
    }
    syncSb();
    tBtn.onclick = function() {
      col = !col;
      localStorage.setItem("yg_sb_collapsed", String(col));
      syncSb();
    };
  }

  // Glasklare Audio-Zustände: yg_bgm (Musik), yg_sfx (Klicks), yg_vol (0.0 - 1.0)
  if (localStorage.getItem("yg_bgm") === null) localStorage.setItem("yg_bgm", "true");
  if (localStorage.getItem("yg_sfx") === null) localStorage.setItem("yg_sfx", "true");
  if (localStorage.getItem("yg_vol") === null) localStorage.setItem("yg_vol", "0.5");

  function getVol() { return Math.max(0, Math.min(1, parseFloat(localStorage.getItem("yg_vol") || "0.5"))); }
  function isBgmOn() { return localStorage.getItem("yg_bgm") === "true" && getVol() > 0.01; }
  function isSfxOn() { return localStorage.getItem("yg_sfx") === "true" && getVol() > 0.01; }

  var rustTimer = null;
  function syncAudioToRust(immediate) {
    var m = document.getElementById("btn-mute");
    var anyOn = isBgmOn() || isSfxOn();
    if (m) {
      m.textContent = anyOn ? "🔊" : "🔇";
      m.classList.toggle("sound-on", anyOn);
      m.classList.toggle("sound-off", !anyOn);
    }
    clearTimeout(rustTimer);
    rustTimer = setTimeout(function() {
      if (typeof invoke === "function") {
        invoke("set_audio_state", { bgmOn: isBgmOn(), volume: getVol() }).catch(function() {});
      }
    }, immediate ? 10 : 150);
  }

  // Klick-Sounds respektieren ausschließlich yg_sfx
  if (typeof window.playClick === "function") {
    var origPlayClick = window.playClick;
    window.playClick = function() {
      if (isSfxOn()) return origPlayClick.apply(this, arguments);
    };
  }

  // Master-Mute oben rechts: Schaltet BEIDES komplett aus oder BEIDES komplett wieder ein
  var muteBtn = document.getElementById("btn-mute");
  if (muteBtn) {
    muteBtn.onclick = function(e) {
      e.stopImmediatePropagation();
      var turnOn = !(isBgmOn() || isSfxOn());
      localStorage.setItem("yg_bgm", String(turnOn));
      localStorage.setItem("yg_sfx", String(turnOn));
      if (turnOn && getVol() <= 0.01) localStorage.setItem("yg_vol", "0.5");
      if (typeof renderSettings === "function" && !document.getElementById("modal").classList.contains("hidden")) {
        renderSettings();
      }
      syncAudioToRust(true);
    };
  }

  // Einstellungs-Buttons: Komplett unabhängig voneinander
  document.addEventListener("click", function(e) {
    var btn = e.target.closest("#m-body button");
    if (!btn) return;
    var rowTxt = (btn.parentElement ? btn.parentElement.textContent : "") || "";

    if (rowTxt.indexOf("Hintergrundmusik") !== -1 || rowTxt.indexOf("Background Music") !== -1) {
      e.stopImmediatePropagation();
      var nextBgm = localStorage.getItem("yg_bgm") !== "true";
      localStorage.setItem("yg_bgm", String(nextBgm));
      if (typeof renderSettings === "function") renderSettings();
      syncAudioToRust(true);
    } else if (rowTxt.indexOf("UI-Klick") !== -1 || rowTxt.indexOf("UI Click") !== -1) {
      e.stopImmediatePropagation();
      var nextSfx = localStorage.getItem("yg_sfx") !== "true";
      localStorage.setItem("yg_sfx", String(nextSfx));
      if (typeof renderSettings === "function") renderSettings();
      syncAudioToRust(true);
    }
  }, true);

  // Lautstärke-Regler: Absturzfrei beim Ziehen (150ms) & beim Loslassen
  document.addEventListener("input", function(e) {
    if (e.target && e.target.type === "range" && e.target.closest("#m-body")) {
      localStorage.setItem("yg_vol", String(parseFloat(e.target.value) / 100));
      syncAudioToRust(false);
    }
  });
  document.addEventListener("change", function(e) {
    if (e.target && e.target.type === "range" && e.target.closest("#m-body")) {
      localStorage.setItem("yg_vol", String(parseFloat(e.target.value) / 100));
      syncAudioToRust(true);
    }
  });

  setTimeout(function() { syncAudioToRust(true); }, 350);
})();


// === ENSURE-LOGIN-ACTIVE-2027 ===
(function() {
  var lBtn = document.getElementById("btn-login");
  var pIn  = document.getElementById("in-pass") || document.getElementById("login-pass");
  if (pIn) {
    pIn.addEventListener("keydown", function(e) {
      if (e.key === "Enter" && lBtn) lBtn.click();
    });
  }
})();

// === FRIEND-REQUEST-POPUP-AND-PENDING-STATE-2027 ===
(function() {
  var knownReqIds = {};

  function showFriendInvitePopup(reqRow, senderName) {
    if (document.getElementById("yg-req-popup-" + reqRow.id)) return;
    var en = localStorage.getItem("yg_lang") === "en";

    var pop = document.createElement("div");
    pop.id = "yg-req-popup-" + reqRow.id;
    pop.style.cssText = "position:fixed;right:24px;bottom:74px;width:320px;z-index:9999;background:linear-gradient(180deg,#111827,#070b14);border:1.5px solid #e5b84b;border-radius:10px;padding:14px 16px;box-shadow:0 16px 45px rgba(0,0,0,0.9),0 0 20px rgba(229,184,75,0.25);animation:fadeIn 0.25s ease;";
    pop.innerHTML =
      '<div style="color:#ffe082;font-size:11px;font-weight:800;letter-spacing:0.8px;margin-bottom:4px;">⚔ ' + (en ? 'FRIEND REQUEST' : 'FREUNDSCHAFTSANFRAGE') + '</div>' +
      '<div style="color:#f8fafc;font-size:13px;margin-bottom:12px;"><b>' + senderName + '</b> ' + (en ? 'wants to join your fellowship.' : 'möchte deiner Gefährtenliste beitreten.') + '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" id="acc-' + reqRow.id + '" class="btn-gold-sm" style="flex:1;padding:7px;">✔ ' + (en ? 'Accept' : 'Annehmen') + '</button>' +
        '<button type="button" id="ign-' + reqRow.id + '" class="btn-dark-sm" style="flex:1;padding:7px;color:#f87171;">✕ ' + (en ? 'Ignore' : 'Ignorieren') + '</button>' +
      '</div>';

    document.body.appendChild(pop);

    document.getElementById("acc-" + reqRow.id).onclick = async function() {
      pop.remove();
      if (typeof sb !== "undefined" && sb) {
        await sb.from("friendships").update({ status: "accepted" }).eq("id", reqRow.id);
        if (typeof loadFriends === "function") loadFriends(); if (typeof window.refreshSocialStateNow === "function") window.refreshSocialStateNow();
      }
    };

    document.getElementById("ign-" + reqRow.id).onclick = async function() {
      pop.remove();
      if (typeof sb !== "undefined" && sb) {
        await sb.from("friendships").delete().eq("id", reqRow.id);
        if (typeof loadFriends === "function") loadFriends(); if (typeof window.refreshSocialStateNow === "function") window.refreshSocialStateNow();
      }
    };
  }

  window.refreshSocialStateNow = async function() {
    if (typeof sb === "undefined" || !sb || typeof user === "undefined" || !user) return;
    var en = localStorage.getItem("yg_lang") === "en";

    // 1. Eingehende ausstehende Online prüfen -> Popup öffnen
    var incRes = await sb.from("friendships").select("*").eq("friend_id", user.id).eq("status", "pending");
    if (incRes.data && incRes.data.length) {
      for (var i = 0; i < incRes.data.length; i++) {
        var r = incRes.data[i];
        if (!knownReqIds[r.id]) {
          knownReqIds[r.id] = true;
          var pRes = await sb.from("profiles").select("username").eq("id", r.user_id).single();
          var sName = (pRes.data && pRes.data.username) ? pRes.data.username : "Held";
          showFriendInvitePopup(r, sName);
        }
      }
    }

    // 2. Eigene ausgehende "Ausstehend"-Online ausgegraut in der Freundesliste anzeigen
    var outRes = await sb.from("friendships").select("*").eq("user_id", user.id).eq("status", "pending");
    var flBox = document.getElementById("friend-list") || document.querySelector(".friend-list");
    if (flBox && outRes.data) {
      // Alte Ausstehend-Zeilen aufräumen
      var newPendingNodes = [];
      for (var j = 0; j < outRes.data.length; j++) {
        var o = outRes.data[j];
        var fp = await sb.from("profiles").select("username").eq("id", o.friend_id).single();
        var fName = (fp.data && fp.data.username) ? fp.data.username : "Held";
        var row = document.createElement("div");
        row.className = "yg-pending-row";
        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:7px 9px;margin-top:6px;border-radius:6px;background:rgba(15,23,42,0.55);border:1px dashed #334155;opacity:0.55;cursor:not-allowed;font-size:12px;";
        row.innerHTML = '<span style="color:#94a3b8;">👤 ' + fName + '</span><small style="color:#fbbf24;font-weight:700;">⏳ ' + (en ? 'Pending' : 'Ausstehend') + '</small>';
        newPendingNodes.push(row);
      }
    flBox.querySelectorAll('.yg-pending-row').forEach(function(el) { el.remove(); }); newPendingNodes.forEach(function(n) { flBox.appendChild(n); });
}
  }

  // Alle 3.5 Sekunden auf neue FreundschaftsOnline & angenommene Einladungen prüfen
  setInterval(window.refreshSocialStateNow, 3000);
  setTimeout(window.refreshSocialStateNow, 1000);
})();


// === FLOATING-DRAGGABLE-CHAT-WINDOW-2027 ===
(function() {
  var chatInitDone = false;

  function setupFloatingChat() {
    var panel = document.getElementById("chat-panel");
    if (!panel || chatInitDone) return;
    chatInitDone = true;

    // Aus der schmalen Sidebar lösen und frei schwebend auf document.body platzieren
    document.body.appendChild(panel);
    panel.style.cssText =
      "position:fixed;right:295px;bottom:76px;width:340px;height:390px;z-index:9500;" +
      "background:linear-gradient(180deg,rgba(12,18,32,0.96),rgba(6,10,18,0.98));" +
      "backdrop-filter:blur(16px);border:1.5px solid rgba(229,184,75,0.55);border-radius:12px;" +
      "box-shadow:0 20px 55px rgba(0,0,0,0.92),0 0 24px rgba(229,184,75,0.18);" +
      "display:flex;flex-direction:column;padding:0;overflow:hidden;";

    // Kopfzeile edel gestalten & ziehbar (Drag & Drop) machen
    var head = panel.firstElementChild;
    if (head) {
      head.style.cssText =
        "height:42px;padding:0 14px;background:linear-gradient(180deg,#131c31,#0a0f1c);" +
        "border-bottom:1px solid rgba(229,184,75,0.35);display:flex;align-items:center;" +
        "justify-content:space-between;cursor:move;user-select:none;flex-shrink:0;";

      var titleEl = document.getElementById("chat-with");
      if (titleEl) {
        titleEl.style.cssText = "color:#ffe082;font-weight:800;font-size:13.5px;letter-spacing:0.4px;";
      }

      var closeBtn = document.getElementById("chat-close");
      if (closeBtn) {
        closeBtn.style.cssText = "background:transparent;border:none;color:#94a3b8;font-size:15px;cursor:pointer;padding:2px 6px;";
        closeBtn.onclick = function() { panel.classList.add("hidden"); };
      }

      // Drag & Drop für das schwebende Chat-Fenster
      head.addEventListener("mousedown", function(e) {
        if (e.target && e.target.id === "chat-close") return;
        e.preventDefault();
        var sx = e.clientX, sy = e.clientY;
        var rect = panel.getBoundingClientRect();
        panel.style.right = "auto";
        panel.style.bottom = "auto";
        panel.style.left = rect.left + "px";
        panel.style.top = rect.top + "px";
        var ol = rect.left, ot = rect.top;

        function onMove(ev) {
          panel.style.left = Math.max(8, Math.min(window.innerWidth - 348, ol + (ev.clientX - sx))) + "px";
          panel.style.top  = Math.max(46, Math.min(window.innerHeight - 398, ot + (ev.clientY - sy))) + "px";
        }
        function onUp() {
          document.removeEventListener("mousemove", onMove);
          document.removeEventListener("mouseup", onUp);
        }
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
      });
    }

    // Nachrichtenbereich edel formatieren
    var msgs = document.getElementById("chat-messages") || panel.children[1];
    if (msgs) {
      msgs.style.cssText =
        "flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px;font-size:12.5px;";
    }

    // Eingabeleiste unten edel einpassen
    var foot = panel.lastElementChild;
    if (foot && foot !== head) {
      foot.style.cssText =
        "padding:10px 12px;background:#070b14;border-top:1px solid rgba(229,184,75,0.28);" +
        "display:flex;gap:8px;align-items:center;flex-shrink:0;";
      var inp = foot.querySelector("input");
      if (inp) {
        inp.style.cssText =
          "flex:1;background:#0b111e;border:1px solid #1e293b;color:#f8fafc;" +
          "padding:8px 11px;border-radius:7px;font-size:12.5px;outline:none;margin:0;";
      }
    }
  }

  // Prüfen, ob panel bereits im DOM ist
  setInterval(setupFloatingChat, 300);
})();


// === HOOK-LOADFRIENDS-NO-FLICKER-2027 ===
(function() {
  if (typeof loadFriends === "function") {
    var _origLF = loadFriends;
    loadFriends = async function() {
      await _origLF.apply(this, arguments);
      if (typeof window.refreshSocialStateNow === "function") {
        await window.refreshSocialStateNow();
      }
    };
  }
})();


// === AUTO-REFRESH-FRIENDS-LIST-2027 ===
(function() {
  setInterval(function() {
    if (typeof loadFriends === "function" && typeof user !== "undefined" && user) {
      loadFriends();
    }
  }, 4000);
  setTimeout(function() {
    if (typeof loadFriends === "function" && typeof user !== "undefined" && user) {
      loadFriends();
    }
  }, 1000);
})();


// === ROCK-SOLID-FRIENDS-AND-FLOATING-CHAT-2027 ===
(function() {
  var shownPopups = {};

  function openFloatingChatFor(friendId, friendName) { if (typeof window.openDesktopChatWindow === "function") { window.openDesktopChatWindow(friendId, friendName); return; }
    if (typeof activeChatFriend !== "undefined") activeChatFriend = { id: friendId, name: friendName };
    window.ygActiveChatId = friendId;
    var panel = document.getElementById("chat-panel");
    var title = document.getElementById("chat-with");
    if (title) title.textContent = "💬 " + friendName;
    if (panel) panel.classList.remove("hidden");
    if (typeof loadMessages === "function") loadMessages();
  }

  function showInviteBanner(row, senderName) {
    if (shownPopups[row.id] || document.getElementById("yg-inv-" + row.id)) return;
    shownPopups[row.id] = true;
    var en = localStorage.getItem("yg_lang") === "en";
    var pop = document.createElement("div");
    pop.id = "yg-inv-" + row.id;
    pop.style.cssText = "position:fixed;right:24px;bottom:76px;width:320px;z-index:9999;background:linear-gradient(180deg,#111827,#070b14);border:1.5px solid #e5b84b;border-radius:10px;padding:14px 16px;box-shadow:0 16px 45px rgba(0,0,0,0.92);";
    pop.innerHTML =
      '<div style="color:#ffe082;font-size:11px;font-weight:800;margin-bottom:4px;">⚔ ' + (en ? "FRIEND REQUEST" : "FREUNDSCHAFTSANFRAGE") + '</div>' +
      '<div style="color:#f8fafc;font-size:13px;margin-bottom:12px;"><b>' + senderName + '</b> ' + (en ? "wants to add you." : "möchte dich als Freund hinzufügen.") + '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" id="yg-acc-' + row.id + '" class="btn-gold-sm" style="flex:1;padding:7px;">✔ ' + (en ? "Accept" : "Annehmen") + '</button>' +
        '<button type="button" id="yg-ign-' + row.id + '" class="btn-dark-sm" style="flex:1;padding:7px;color:#f87171;">✕ ' + (en ? "Ignore" : "Ignorieren") + '</button>' +
      '</div>';
    document.body.appendChild(pop);

    document.getElementById("yg-acc-" + row.id).onclick = async function() {
      pop.remove();
      var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
      if (client) await client.from("friendships").update({ status: "accepted" }).eq("id", row.id);
      syncSocialFull();
    };
    document.getElementById("yg-ign-" + row.id).onclick = async function() {
      pop.remove();
      var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
      if (client) await client.from("friendships").delete().eq("id", row.id);
      syncSocialFull();
    };
  }

  async function syncSocialFull() {
    var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
    var me = window.ygCurrentUser || (typeof user !== "undefined" ? user : null);
    var fl = document.getElementById("friend-list");
    if (!client || !me || !fl) return;

    var en = localStorage.getItem("yg_lang") === "en";

    // Alle Freundschaften abrufen, an denen ich beteiligt bin
    var r1 = await client.from("friendships").select("*").eq("user_id", me.id);
    var r2 = await client.from("friendships").select("*").eq("friend_id", me.id);
    var allRows = [].concat(r1.data || [], r2.data || []);

    // Duplikate vermeiden
    var seenPair = {};
    var uniqueRows = [];
    for (var i = 0; i < allRows.length; i++) {
      var rw = allRows[i];
      var other = rw.user_id === me.id ? rw.friend_id : rw.user_id;
      if (!seenPair[other]) {
        seenPair[other] = true;
        uniqueRows.push(rw);
      }
    }

    var frag = document.createDocumentFragment();
    var onlineCount = 0;

    for (var k = 0; k < uniqueRows.length; k++) {
      var itemRow = uniqueRows[k];
      var isIncomingPending = (itemRow.status === "pending" && itemRow.friend_id === me.id);
      var isOutgoingPending = (itemRow.status === "pending" && itemRow.user_id === me.id);
      var otherId = itemRow.user_id === me.id ? itemRow.friend_id : itemRow.user_id;

      var pRes = await client.from("profiles").select("username, status, last_seen").eq("id", otherId).maybeSingle();
      var uname = (pRes.data && pRes.data.username) ? pRes.data.username : "Held";
      var rawStat = (pRes.data && pRes.data.status) ? pRes.data.status : "offline";
      var rawLast = pRes.data ? pRes.data.last_seen : null;
      var lastSeenMs = rawLast ? new Date(rawLast).getTime() : Date.now();
      var isAlive = (Date.now() - lastSeenMs) < 90000;
      var ustat = isAlive ? rawStat : "offline";

      if (isIncomingPending) {
        showInviteBanner(itemRow, uname);
        continue;
      }

      var div = document.createElement("div");
      if (isOutgoingPending) {
        div.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 10px;margin-top:6px;border-radius:7px;background:rgba(15,23,42,0.55);border:1px dashed #334155;opacity:0.55;cursor:not-allowed;font-size:12.5px;";
        div.innerHTML = '<span style="color:#94a3b8;">👤 ' + uname + '</span><small style="color:#fbbf24;font-weight:700;">⏳ ' + (en ? "Pending" : "Ausstehend") + '</small>';
      } else {
        if (ustat === "online") onlineCount++;
        var dot = (ustat === "online") ? "🟢" : ((ustat === "away" || ustat === "afk") ? "🟡" : "⚫");
        div.className = "friend-row";
        div.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 10px;margin-top:6px;border-radius:7px;background:rgba(15,23,42,0.85);border:1px solid rgba(229,184,75,0.28);cursor:pointer;font-size:13px;";
        div.innerHTML = '<span style="color:#f8fafc;font-weight:600;">' + dot + ' ' + uname + '</span><span style="color:#ffe082;">💬</span>';
        (function(fid, fn) {
          div.onclick = function() { openFloatingChatFor(fid, fn); };
        })(otherId, uname);
      }
      frag.appendChild(div);
    }

    if (!frag.childNodes.length) {
      var empty = document.createElement("small");
      empty.style.color = "#64748b";
      empty.textContent = en ? "No friends added yet." : "Noch keine Freunde hinzugefügt.";
      frag.appendChild(empty);
    }

    fl.replaceChildren(frag);
    fl.style.display = "block";

    // Zähler oben in der Leiste aktualisieren (👥 1)
    document.querySelectorAll(".icon-btn").forEach(function(b) {
      if (b.textContent && b.textContent.indexOf("👥") !== -1) {
        b.textContent = "👥 " + onlineCount;
      }
    });
  }

  setInterval(syncSocialFull, 3500);
  setTimeout(syncSocialFull, 900);
})();


// === CHAT-RESIZE-AND-DIRECT-SEND-2027 ===
(function() {
  var chatWireDone = false;

  async function renderChatHistory() {
    var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
    var me = window.ygCurrentUser || (typeof user !== "undefined" ? user : null);
    var fid = window.ygActiveChatId;
    var box = document.getElementById("chat-messages") || (document.getElementById("chat-panel") && document.getElementById("chat-panel").children[1]);
    if (!client || !me || !fid || !box) return;

    var r1 = await client.from("messages").select("*").eq("sender_id", me.id).eq("receiver_id", fid);
    var r2 = await client.from("messages").select("*").eq("sender_id", fid).eq("receiver_id", me.id);
    var all = [].concat(r1.data || [], r2.data || []).sort(function(a, b) {
      return new Date(a.created_at) - new Date(b.created_at);
    });

    box.innerHTML = all.map(function(m) {
      var mine = (m.sender_id === me.id);
      var align = mine ? "align-self:flex-end;background:linear-gradient(180deg,#e5b84b33,#d49b2722);border:1px solid #e5b84b66;color:#fff;" : "align-self:flex-start;background:#0f172a;border:1px solid #1e293b;color:#e2e8f0;";
      var timeStr = m.created_at ? new Date(m.created_at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
      return '<div style="max-width:80%;padding:7px 11px;border-radius:9px;font-size:12.5px;line-height:1.35;' + align + '">' +
        '<div>' + (m.content || m.message || m.text || "") + '</div>' +
        '<div style="font-size:9.5px;color:#94a3b8;text-align:right;margin-top:2px;">' + timeStr + '</div></div>';
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  async function sendDirectChatMessage() {
    var panel = document.getElementById("chat-panel");
    if (!panel) return;
    var inp = panel.querySelector("input");
    var txt = inp ? inp.value.trim() : "";
    var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
    var me = window.ygCurrentUser || (typeof user !== "undefined" ? user : null);
    var fid = window.ygActiveChatId;
    if (!txt || !client || !me || !fid) return;

    inp.value = "";
    var ins = await client.from("messages").insert({ sender_id: me.id, receiver_id: fid, content: txt });
    if (ins.error) {
      await client.from("messages").insert({ sender_id: me.id, receiver_id: fid, message: txt });
    }
    await renderChatHistory();
  }

  function wireChatControls() {
    var panel = document.getElementById("chat-panel");
    if (!panel || chatWireDone) return;
    chatWireDone = true;

    // Goldener Resize-Anfasser unten rechts am schwebenden Chat-Fenster
    var grip = document.createElement("div");
    grip.title = "Größe ändern";
    grip.style.cssText = "position:absolute;right:2px;bottom:2px;width:15px;height:15px;cursor:nwse-resize;z-index:10;background:linear-gradient(135deg,transparent 50%,#e5b84b 50%);border-radius:0 0 10px 0;";
    panel.appendChild(grip);

    grip.addEventListener("mousedown", function(e) {
      e.preventDefault();
      e.stopPropagation();
      var sx = e.clientX, sy = e.clientY;
      var ow = panel.offsetWidth, oh = panel.offsetHeight;
      function onMove(ev) {
        panel.style.width  = Math.max(260, Math.min(720, ow + (ev.clientX - sx))) + "px";
        panel.style.height = Math.max(240, Math.min(640, oh + (ev.clientY - sy))) + "px";
      }
      function onUp() {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });

    // Senden-Button (▶) & Enter-Taste direkt verdrahten
    var foot = panel.lastElementChild === grip ? panel.children[panel.children.length - 2] : panel.lastElementChild;
    if (foot) {
      var inp = foot.querySelector("input");
      var btn = foot.querySelector("button");
      if (btn) btn.onclick = function(e) { e.preventDefault(); sendDirectChatMessage(); };
      if (inp) {
        inp.setAttribute("autocomplete", "off"); inp.setAttribute("name", "yg_chat_msg_" + Date.now());
        inp.addEventListener("keydown", function(e) {
          if (e.key === "Enter") { e.preventDefault(); sendDirectChatMessage(); }
        });
      }
    }
  }

  setInterval(function() {
    wireChatControls();
    var panel = document.getElementById("chat-panel");
    if (panel && !panel.classList.contains("hidden") && window.ygActiveChatId) {
      renderChatHistory();
    }
  }, 2000);
})();


// === LIVE-PRESENCE-HEARTBEAT-2027 ===
setInterval(function() {
  var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
  var me = window.ygCurrentUser || (typeof user !== "undefined" ? user : null);
  if (client && me) {
    client.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", me.id).then(function() {});
  }
}, 15000);


// === IMMEDIATE-STATUS-AND-HEARTBEAT-SYNC-2027 ===
(function() {
  async function pushMyPresence() {
    var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
    var me = window.ygCurrentUser || (typeof user !== "undefined" ? user : null);
    if (!client || !me) return;
    var sel = document.querySelector(".sidebar select");
    var rawVal = sel ? (sel.value || sel.options[sel.selectedIndex].text || "").toLowerCase() : "online";
    var val = rawVal.indexOf("off") !== -1 ? "offline" : ((rawVal.indexOf("away") !== -1 || rawVal.indexOf("abwes") !== -1 || rawVal.indexOf("afk") !== -1) ? "away" : "online");
    await client.from("profiles").update({
      status: val,
      last_seen: new Date().toISOString()
    }).eq("id", me.id);
  }

  document.addEventListener("change", function(e) {
    if (e.target && (e.target.classList.contains("status-select") || e.target.id === "status-select")) {
      pushMyPresence();
    }
  });

  setTimeout(pushMyPresence, 800);
  setInterval(pushMyPresence, 15000);
})();


// === STANDALONE-DESKTOP-CHAT-WINDOW-2027 ===
(function() {
  var params = new URLSearchParams(window.location.search);
  var chatTargetId = params.get("chatWith");
  var chatTargetName = params.get("chatName");

  if (chatTargetId) {
    // Im Popout-Chatfenster: Haupt-Launcher ausblenden und reines Vollbild-Chatfenster anzeigen
    var style = document.createElement("style");
    style.textContent =
      "body > *:not(#yg-popout-chat) { display: none !important; }" +
      "html, body { margin:0; padding:0; width:100%; height:100%; background:#070b14; overflow:hidden; font-family:system-ui,sans-serif; }";
    document.head.appendChild(style);

    var wrap = document.createElement("div");
    wrap.id = "yg-popout-chat";
    wrap.style.cssText = "display:flex;flex-direction:column;width:100vw;height:100vh;background:linear-gradient(180deg,#0c1220,#060a12);border:1.5px solid rgba(229,184,75,0.55);box-sizing:border-box;";
    wrap.innerHTML =
      '<div data-tauri-drag-region style="height:42px;padding:0 14px;background:linear-gradient(180deg,#131c31,#0a0f1c);border-bottom:1px solid rgba(229,184,75,0.35);display:flex;align-items:center;justify-content:space-between;cursor:move;user-select:none;flex-shrink:0;">' +
        '<span data-tauri-drag-region style="color:#ffe082;font-weight:800;font-size:13.5px;">💬 ' + (chatTargetName || "Chat") + '</span>' +
        '<button id="pop-close" style="background:transparent;border:none;color:#94a3b8;font-size:16px;cursor:pointer;">✕</button>' +
      '</div>' +
      '<div id="pop-msgs" style="flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px;font-size:13px;"></div>' +
      '<div style="padding:10px 12px;background:#070b14;border-top:1px solid rgba(229,184,75,0.28);display:flex;gap:8px;flex-shrink:0;">' +
        '<input id="pop-inp" autocomplete="off" placeholder="Nachricht..." style="flex:1;background:#0b111e;border:1px solid #1e293b;color:#f8fafc;padding:9px 11px;border-radius:7px;font-size:13px;outline:none;" />' +
        '<button id="pop-send" class="btn-gold-sm" style="padding:0 14px;">▶</button>' +
      '</div>';
    document.body.appendChild(wrap);

    document.getElementById("pop-close").onclick = function() {
      if (window.__TAURI__ && window.__TAURI__.window) window.__TAURI__.window.getCurrentWindow().close();
      else window.close();
    };

    async function loadPopHistory() {
      var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
      var me = window.ygCurrentUser || (typeof user !== "undefined" ? user : null);
      var box = document.getElementById("pop-msgs");
      if (!client || !me || !box) return;
      var r1 = await client.from("messages").select("*").eq("sender_id", me.id).eq("receiver_id", chatTargetId);
      var r2 = await client.from("messages").select("*").eq("sender_id", chatTargetId).eq("receiver_id", me.id);
      var all = [].concat(r1.data || [], r2.data || []).sort(function(a, b) { return new Date(a.created_at) - new Date(b.created_at); });
      box.innerHTML = all.map(function(m) {
        var mine = (m.sender_id === me.id);
        var st = mine ? "align-self:flex-end;background:linear-gradient(180deg,#e5b84b33,#d49b2722);border:1px solid #e5b84b66;color:#fff;" : "align-self:flex-start;background:#0f172a;border:1px solid #1e293b;color:#e2e8f0;";
        var tm = m.created_at ? new Date(m.created_at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
        return '<div style="max-width:82%;padding:7px 11px;border-radius:9px;line-height:1.35;' + st + '"><div>' + (m.content || m.message || "") + '</div><div style="font-size:9.5px;color:#94a3b8;text-align:right;margin-top:2px;">' + tm + '</div></div>';
      }).join("");
      box.scrollTop = box.scrollHeight;
    }

    async function sendPopMsg() {
      var inp = document.getElementById("pop-inp");
      var txt = inp.value.trim();
      var client = window.ygSb || (typeof sb !== "undefined" ? sb : null);
      var me = window.ygCurrentUser || (typeof user !== "undefined" ? user : null);
      if (!txt || !client || !me) return;
      inp.value = "";
      var ins = await client.from("messages").insert({ sender_id: me.id, receiver_id: chatTargetId, content: txt });
      if (ins.error) await client.from("messages").insert({ sender_id: me.id, receiver_id: chatTargetId, message: txt });
      loadPopHistory();
    }

    document.getElementById("pop-send").onclick = sendPopMsg;
    document.getElementById("pop-inp").onkeydown = function(e) { if (e.key === "Enter") sendPopMsg(); };
    setInterval(loadPopHistory, 1800);
    setTimeout(loadPopHistory, 700);
  }

  // Überschreibe openFloatingChatFor so, dass ein echtes Desktop-Fenster geöffnet wird
  window.openDesktopChatWindow = async function(friendId, friendName) {
    try {
      var T = window.__TAURI__;
      if (T && T.webviewWindow && T.webviewWindow.WebviewWindow) {
        var label = "chat_" + friendId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
        var existing = await T.webviewWindow.WebviewWindow.getByLabel(label);
        if (existing) {
          await existing.setFocus();
          return;
        }
        var url = "index.html?chatWith=" + encodeURIComponent(friendId) + "&chatName=" + encodeURIComponent(friendName);
        new T.webviewWindow.WebviewWindow(label, {
          url: url,
          title: "Yggdrasil Chat – " + friendName,
          width: 360,
          height: 460,
          minWidth: 280,
          minHeight: 320,
          decorations: false,
          resizable: true,
          alwaysOnTop: false
        });
        return;
      }
    } catch (e) {}
    // Fallback: In-App-Fenster
    window.ygActiveChatId = friendId;
    var panel = document.getElementById("chat-panel");
    var title = document.getElementById("chat-with");
    if (title) title.textContent = "💬 " + friendName;
    if (panel) panel.classList.remove("hidden");
  };
})();


// === SHOW-INSTALLED-LAUNCHER-VERSION-BOTTOM-LEFT-2027 ===
(function() {
  var cachedAppVer = "0.1.1";

  async function resolveInstalledLauncherVersion() {
    try {
      var T = window.__TAURI__;
      if (T && T.app && typeof T.app.getVersion === "function") {
        var v = await T.app.getVersion();
        if (v) cachedAppVer = v;
      }
    } catch (e) {}
    updateFooterLauncherVer();
  }

  function updateFooterLauncherVer() {
    var en = localStorage.getItem("yg_lang") === "en";
    var region = en ? "Europe" : "Europa";
    var targetText = "Launcher v" + cachedAppVer + " • " + region;

    document.querySelectorAll("footer span, footer small, .footer span, .footer small, #foot-ver, #footer-ver").forEach(function(el) {
      var txt = el.textContent || "";
      if (txt.indexOf("Chronik v") !== -1 || txt.indexOf("Chronicle v") !== -1 || txt.indexOf("Launcher v") !== -1) {
        if (el.textContent !== targetText) el.textContent = targetText;
      }
    });
  }

  resolveInstalledLauncherVersion();
  setInterval(updateFooterLauncherVer, 500);
})();


// === CUSTOM-DARK-FANTASY-INSTALL-WIZARD-2027 ===
(function() {
  if (!localStorage.getItem("yg_install_dir")) {
    localStorage.setItem("yg_install_dir", "C:\\Spiele\\ProjektYggdrasil");
  }

  function showInstallWizard(onConfirm) {
    if (document.getElementById("yg-install-wizard")) return;
    var en = localStorage.getItem("yg_lang") === "en";
    var curDir = localStorage.getItem("yg_install_dir") || "C:\\Spiele\\ProjektYggdrasil";

    var overlay = document.createElement("div");
    overlay.id = "yg-install-wizard";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:9800;background:rgba(3,6,12,0.82);backdrop-filter:blur(8px);" +
      "display:flex;align-items:center;justify-content:center;";

    var card = document.createElement("div");
    card.style.cssText =
      "width:460px;background:linear-gradient(180deg,#111827,#070b14);border:1.5px solid #e5b84b;" +
      "border-radius:12px;padding:22px 24px;box-shadow:0 24px 65px rgba(0,0,0,0.95),0 0 30px rgba(229,184,75,0.2);";

    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<span style="color:#ffe082;font-size:11px;font-weight:800;letter-spacing:1px;">◆ YGGDRASIL INSTALLER</span>' +
        '<button type="button" id="wiz-close" style="background:transparent;border:none;color:#94a3b8;font-size:16px;cursor:pointer;">✕</button>' +
      '</div>' +
      '<h2 style="margin:0 0 8px;color:#f8fafc;font-size:18px;font-weight:800;">' + (en ? 'Choose Installation Location' : 'Installationsort wählen') + '</h2>' +
      '<p style="margin:0 0 16px;color:#94a3b8;font-size:12.5px;line-height:1.45;">' +
        (en ? 'Select the folder where <b>Yggdrasil</b> should be installed and updated.' : 'Wähle den Ordner aus, in dem <b>Yggdrasil</b> installiert und aktuell gehalten werden soll.') +
      '</p>' +
      '<label style="display:block;color:#cbd5e1;font-size:11.5px;font-weight:700;margin-bottom:6px;">' + (en ? 'Installation Folder:' : 'Zielordner:') + '</label>' +
      '<div style="display:flex;gap:8px;margin-bottom:14px;">' +
        '<input id="wiz-path" type="text" value="' + curDir + '" style="flex:1;background:#05080f;border:1px solid #334155;color:#f8fafc;padding:9px 11px;border-radius:7px;font-size:12.5px;outline:none;" />' +
        '<button type="button" id="wiz-browse" class="btn-dark-sm" style="padding:0 13px;white-space:nowrap;">📁 ' + (en ? 'Browse...' : 'Durchsuchen...') + '</button>' +
      '</div>' +
      '<label style="display:flex;align-items:center;gap:8px;color:#cbd5e1;font-size:12px;margin-bottom:18px;cursor:pointer;">' +
        '<input id="wiz-remember" type="checkbox" checked style="accent-color:#e5b84b;width:15px;height:15px;" />' +
        '<span>' + (en ? 'Remember this path for future updates' : 'Diesen Pfad für zukünftige Updates merken') + '</span>' +
      '</label>' +
      '<div style="display:flex;justify-content:flex-end;gap:10px;">' +
        '<button type="button" id="wiz-cancel" class="btn-dark-sm" style="padding:9px 16px;">' + (en ? 'Cancel' : 'Abbrechen') + '</button>' +
        '<button type="button" id="wiz-start" class="btn-gold-sm" style="padding:9px 20px;font-weight:800;">⚔ ' + (en ? 'INSTALL NOW' : 'JETZT INSTALLIEREN') + '</button>' +
      '</div>';

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    function closeWiz() { overlay.remove(); }
    document.getElementById("wiz-close").onclick = closeWiz;
    document.getElementById("wiz-cancel").onclick = closeWiz;

    document.getElementById("wiz-browse").onclick = async function() {
      try {
        var T = window.__TAURI__;
        if (T && T.dialog && typeof T.dialog.open === "function") {
          var picked = await T.dialog.open({
            directory: true,
            multiple: false,
            defaultPath: "C:\\",
            title: en ? "Select Yggdrasil Folder" : "Yggdrasil-Ordner wählen"
          });
          if (picked) document.getElementById("wiz-path").value = picked;
          return;
        }
        if (typeof invoke === "function") {
          var p2 = await invoke("pick_install_dir");
          if (p2) document.getElementById("wiz-path").value = p2;
        }
      } catch (e) {}
    };

    document.getElementById("wiz-start").onclick = function() {
      var chosen = document.getElementById("wiz-path").value.trim() || "C:\\Spiele\\ProjektYggdrasil";
      localStorage.setItem("yg_install_dir", chosen);
      if (document.getElementById("wiz-remember").checked) {
        localStorage.setItem("yg_dir_confirmed", "1");
      }
      closeWiz();
      if (typeof onConfirm === "function") onConfirm(chosen);
    };
  }

  // Klick auf "INSTALLIEREN" (solange noch nicht installiert) abfangen -> zuerst unseren edlen Installer öffnen!
  var bypassOnce = false;
  document.addEventListener("click", function(e) {
    var btn = e.target.closest("#btn-play");
    if (!btn || bypassOnce) return;
    var txt = (btn.textContent || "").toUpperCase();
    // Nur bei Erstinstallation ("INSTALLIEREN" / "INSTALL") fragen – bei "SPIELEN" oder "AKTUALISIEREN" direkt loslegen
    if (txt.indexOf("INSTALL") !== -1) {
      e.stopImmediatePropagation();
      e.preventDefault();
      showInstallWizard(function() {
        bypassOnce = true;
        btn.click();
        setTimeout(function() { bypassOnce = false; }, 300);
      });
    }
  }, true);
})();


// === FIX-MINIMIZE-AND-REMOVE-WHITE-TOOLTIP-2027 ===
(function() {
  function cleanBadgesAndMinimize() {
    document.querySelectorAll(".icon-btn, button").forEach(function(b) {
      if (b.textContent && b.textContent.indexOf("👥") !== -1) {
        b.setAttribute("title", "Online");
      }
    });
    var minBtn = document.getElementById("btn-min");
    if (minBtn && !minBtn.dataset.minWired) {
      minBtn.dataset.minWired = "1";
      minBtn.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        var T = window.__TAURI__;
        if (T && T.window && typeof T.window.getCurrentWindow === "function") {
          if (T.core && T.core.invoke) { T.core.invoke("plugin:window|minimize").catch(function(){}); } else { T.window.getCurrentWindow().minimize(); }
        }
      };
    }
  }
  cleanBadgesAndMinimize();
  setInterval(cleanBadgesAndMinimize, 600);
})();


// === FORCE-MINIMIZE-CAPTURE-2027 ===
document.addEventListener("mousedown", function(e) {
  var mBtn = e.target.closest("#btn-min");
  if (mBtn) {
    e.stopImmediatePropagation();
    e.preventDefault();
    var T = window.__TAURI__;
    if (T && T.core && T.core.invoke) {
      T.core.invoke("plugin:window|minimize").catch(function() {});
    } else if (T && T.window) {
      T.window.getCurrentWindow().minimize();
    }
  }
}, true);


// === REPAIR-GAME-FILES-BUTTON-2027 ===
(function() {
  setInterval(function() {
    var modal = document.getElementById("modal");
    var body = document.getElementById("m-body");
    if (!modal || modal.classList.contains("hidden") || !body) return;
    if (document.getElementById("btn-repair-game")) return;
    if (body.textContent.indexOf("Installationspfad") === -1 && body.textContent.indexOf("Installation Path") === -1) return;

    var en = localStorage.getItem("yg_lang") === "en";
    var wrap = document.createElement("div");
    wrap.style.cssText = "margin-top:14px;padding-top:12px;border-top:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;";
    wrap.innerHTML =
      '<span style="color:#94a3b8;font-size:12px;">' + (en ? 'Corrupted or outdated files?' : 'Beschädigte oder veraltete Spieldateien?') + '</span>' +
      '<button type="button" id="btn-repair-game" class="btn-dark-sm" style="border-color:#e5b84b66;color:#ffe082;">🔄 ' + (en ? 'Repair & Reinstall' : 'Reparieren & Neu laden') + '</button>';
    body.appendChild(wrap);

    document.getElementById("btn-repair-game").onclick = function() {
      var dir = localStorage.getItem("yg_install_dir") || "C:\\Spiele\\ProjektYggdrasil";
      localStorage.removeItem("yg_installed_ver");
      modal.classList.add("hidden");
      var playBtn = document.getElementById("btn-play");
      if (playBtn) {
        playBtn.textContent = en ? "UPDATE" : "AKTUALISIEREN";
        playBtn.click();
      }
    };
  }, 250);
})();


// === FINAL-POLISH-SWITCHES-MINIMIZE-ONLINE-2027 ===
(function() {
  // 1. Runen-Klick-Sound
  var audioCtx = null;
  function playRuneTone() {
    if (localStorage.getItem("yg_sfx") === "false") return;
    var vol = Math.max(0, Math.min(1, parseFloat(localStorage.getItem("yg_vol") || "0.5")));
    if (vol <= 0.01) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(780, audioCtx.currentTime + 0.07);
      gain.gain.setValueAtTime(vol * 0.14, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.085);
    } catch (e) {}
  }
  document.addEventListener("click", function(e) {
    if (e.target && e.target.closest("button, .nav-btn, .icon-btn, .news-card, .yg-switch")) playRuneTone();
  }, true);

  // 2. Edle Kippschalter (Switches) NUR im rechten Einstellungsbereich einbauen (linke Reiter bleiben immer erhalten!)
  function renderSwitchHtml(id, isOn, en) {
    var bg = isOn ? "linear-gradient(135deg,#f6d365,#d49b27)" : "#0b111e";
    var bd = isOn ? "1px solid #ffe082" : "1px solid #334155";
    var sh = isOn ? "0 0 12px rgba(229,184,75,0.45)" : "inset 0 2px 5px rgba(0,0,0,0.75)";
    var kl = isOn ? "25px" : "3px";
    var kb = isOn ? "#090d16" : "#64748b";
    var tx = isOn ? (en ? "ON" : "AN") : (en ? "OFF" : "AUS");
    var tc = isOn ? "#ffe082" : "#64748b";
    return '<div style="display:flex;align-items:center;gap:10px;">' +
      '<span style="font-size:11px;font-weight:800;letter-spacing:0.6px;color:' + tc + ';min-width:26px;text-align:right;">' + tx + '</span>' +
      '<div id="' + id + '" class="yg-switch" style="position:relative;width:48px;height:25px;border-radius:999px;cursor:pointer;transition:all 0.2s ease;background:' + bg + ';border:' + bd + ';box-shadow:' + sh + ';flex-shrink:0;">' +
        '<div style="position:absolute;top:2.5px;left:' + kl + ';width:18px;height:18px;border-radius:50%;background:' + kb + ';transition:left 0.2s ease;box-shadow:0 2px 4px rgba(0,0,0,0.6);"></div>' +
      '</div></div>';
  }

  function enhanceAudioTabPreservingSidebar() {
    var body = document.getElementById("m-body");
    if (!body || document.getElementById("yg-audio-cards")) return;

    // Finde gezielt den rechten Inhalts-Container (nicht die linke Reiter-Leiste!)
    var targetPane = null;
    body.querySelectorAll("div").forEach(function(d) {
      if (!targetPane && d.children.length === 0 && (d.textContent.indexOf("Runenklänge") !== -1 || d.textContent.indexOf("Rune UI") !== -1)) { targetPane = d.parentElement; }
    });
    if (!targetPane) return;

    var en = localStorage.getItem("yg_lang") === "en";
    var bgm = localStorage.getItem("yg_bgm") !== "false";
    var sfx = localStorage.getItem("yg_sfx") !== "false";
    var volPct = Math.round(Math.max(0, Math.min(1, parseFloat(localStorage.getItem("yg_vol") || "0.5"))) * 100);

    var cardCss = "display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:linear-gradient(180deg,rgba(14,20,36,0.92),rgba(8,12,22,0.95));border:1px solid rgba(229,184,75,0.22);border-radius:10px;";
    var iconCss = "width:34px;height:34px;border-radius:8px;background:rgba(229,184,75,0.12);border:1px solid rgba(229,184,75,0.35);display:inline-flex;align-items:center;justify-content:center;font-size:15px;margin-right:11px;flex-shrink:0;";

    var wrap = document.createElement("div");
    wrap.id = "yg-audio-cards";
    wrap.style.cssText = "display:flex;flex-direction:column;gap:10px;width:100%;";
    wrap.innerHTML =
      '<div style="' + cardCss + '">' +
        '<div style="display:flex;align-items:center;"><span style="' + iconCss + '">🎵</span>' +
        '<div><div style="color:#f8fafc;font-weight:700;font-size:13px;">' + (en ? "Background Music" : "Hintergrundmusik") + '</div>' +
        '<div style="color:#64748b;font-size:11px;">' + (en ? "Atmospheric World Tree melody" : "Atmosphärische Weltenbaum-Melodie") + '</div></div></div>' +
        renderSwitchHtml("sw-bgm", bgm, en) +
      '</div>' +
      '<div style="' + cardCss + '">' +
        '<div style="display:flex;align-items:center;"><span style="' + iconCss + '">🔔</span>' +
        '<div><div style="color:#f8fafc;font-weight:700;font-size:13px;">' + (en ? "UI Click Sounds" : "UI-Klick-Sounds") + '</div>' +
        '<div style="color:#64748b;font-size:11px;">' + (en ? "Subtle rune chimes on clicks" : "Dezente Runenklänge bei Klicks") + '</div></div></div>' +
        renderSwitchHtml("sw-sfx", sfx, en) +
      '</div>' +
      '<div style="' + cardCss + 'flex-direction:column;align-items:stretch;gap:10px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<div style="display:flex;align-items:center;"><span style="' + iconCss + '">🎚</span>' +
          '<div><div style="color:#f8fafc;font-weight:700;font-size:13px;">' + (en ? "Master Volume" : "Gesamtlautstärke") + '</div>' +
          '<div style="color:#64748b;font-size:11px;">' + (en ? "Music & interface sound level" : "Musik- & Interface-Lautstärke") + '</div></div></div>' +
          '<span id="lbl-vol" style="color:#ffe082;font-weight:800;font-size:12px;background:rgba(229,184,75,0.14);border:1px solid rgba(229,184,75,0.38);padding:3px 9px;border-radius:6px;">' + volPct + '%</span>' +
        '</div>' +
        '<input type="range" id="rng-vol" min="0" max="100" value="' + volPct + '" style="width:100%;height:6px;border-radius:99px;outline:none;cursor:pointer;accent-color:#f6d365;background:linear-gradient(90deg,#f6d365 ' + volPct + '%,#1e293b ' + volPct + '%);" />' +
      '</div>';

    targetPane.innerHTML = "";
    targetPane.appendChild(wrap);

    function updateSwitchVisual(swId, isOn) {
      var sw = document.getElementById(swId);
      if (!sw) return;
      var lbl = sw.previousElementSibling;
      var knob = sw.firstElementChild;
      sw.style.background = isOn ? "linear-gradient(135deg,#f6d365,#d49b27)" : "#0b111e";
      sw.style.border = isOn ? "1px solid #ffe082" : "1px solid #334155";
      sw.style.boxShadow = isOn ? "0 0 12px rgba(229,184,75,0.45)" : "inset 0 2px 5px rgba(0,0,0,0.75)";
      if (knob) {
        knob.style.left = isOn ? "25px" : "3px";
        knob.style.background = isOn ? "#090d16" : "#64748b";
      }
      if (lbl) {
        lbl.textContent = isOn ? (en ? "ON" : "AN") : (en ? "OFF" : "AUS");
        lbl.style.color = isOn ? "#ffe082" : "#64748b";
      }
    }
    document.getElementById("sw-bgm").onclick = function(e) {
      e.stopPropagation();
      var next = localStorage.getItem("yg_bgm") !== "true";
      localStorage.setItem("yg_bgm", String(next));
      updateSwitchVisual("sw-bgm", next);
      var v = Math.max(0, Math.min(1, parseFloat(localStorage.getItem("yg_vol") || "0.5")));
      var T = window.__TAURI__;
      if (T && T.core && typeof T.core.invoke === "function") {
        T.core.invoke("set_audio_state", { bgmOn: next && v > 0.01, volume: v }).catch(function() {});
      }
      var m = document.getElementById("btn-mute");
      var anyOn = (next || localStorage.getItem("yg_sfx") !== "false") && v > 0.01;
      if (m) { m.textContent = anyOn ? "🔊" : "🔇"; }
    };
    document.getElementById("sw-sfx").onclick = function(e) {
      e.stopPropagation();
      var next = localStorage.getItem("yg_sfx") !== "true";
      localStorage.setItem("yg_sfx", String(next));
      updateSwitchVisual("sw-sfx", next);
    };
    document.getElementById("rng-vol").oninput = function(ev) {
      var v = ev.target.value;
      document.getElementById("lbl-vol").textContent = v + "%";
      ev.target.style.background = "linear-gradient(90deg,#f6d365 " + v + "%,#1e293b " + v + "%)";
    };
  }

  // 3. Minimieren-Button oben rechts auf JEDER möglichen ID / Zeichen abfangen
  document.addEventListener("mousedown", function(e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var t = (btn.textContent || "").trim();
    if (btn.id === "btn-min" || btn.id === "win-min" || t === "—" || t === "_" || t === "-") {
      e.stopImmediatePropagation();
      e.preventDefault();
      var T = window.__TAURI__;
      if (T && T.core && typeof T.core.invoke === "function") {
        T.core.invoke("minimize_main_window").catch(function() {
          if (T.window) T.window.getCurrentWindow().minimize();
        });
      }
    }
  }, true);

  // 4. Freunde-Badge Tooltip dauerhaft auf "Online" setzen
  setInterval(function() {
    var modal = document.getElementById("modal");
    if (modal && !modal.classList.contains("hidden")) enhanceAudioTabPreservingSidebar();
    document.querySelectorAll(".icon-btn, button").forEach(function(b) {
      if (b.textContent && b.textContent.indexOf("👥") !== -1 && b.getAttribute("title") !== "Online") {
        b.setAttribute("title", "Online");
      }
    });
  }, 150);
})();


// === AUTOMATIC-LAUNCHER-SELF-UPDATE-TRIGGER-2027 ===
(function() {
  function isNewer(rem, loc) {
    var r = String(rem || "0").replace(/^v/i, "").split(".").map(Number);
    var l = String(loc || "0").replace(/^v/i, "").split(".").map(Number);
    for (var i = 0; i < Math.max(r.length, l.length); i++) {
      if ((r[i] || 0) > (l[i] || 0)) return true;
      if ((r[i] || 0) < (l[i] || 0)) return false;
    }
    return false;
  }

  async function runLauncherUpdateCheck() {
    try {
      var T = window.__TAURI__;
      if (!T || !T.core) return; var footTxt = document.body.innerText || ""; var mVer = footTxt.match(/Launcher v(\d+\.\d+\.\d+)/); var curVer = mVer ? mVer[1] : "0.1.1";
      var u = "https://" + atob("cmF3LmdpdGh1YnVzZXJjb250ZW50LmNvbQ==") + "/endstalker/yggdrasil-live/main/manifest.json?t=" + Date.now();
      var res = await fetch(u, { cache: "no-store" });
      if (!res.ok) return;
      var mf = await res.json();
      var remVer = mf.launcherVersion;
      var exeUrl = mf.launcherSetupUrl || mf.launcherUrl;
      if (remVer && exeUrl && isNewer(remVer, curVer)) {
        var st = document.getElementById("sync-text") || document.querySelector(".status-text");
        if (st) st.textContent = "🔄 Launcher-Update v" + remVer + " wird gestartet...";
        await T.core.invoke("self_update_launcher", { setupUrl: exeUrl });
      }
    } catch (e) {}
  }

  setTimeout(runLauncherUpdateCheck, 1800);
})();

window.YggI18n = (function() {
  var BASE = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main"].join("/");
  var URLS = { de: BASE + "/manifest.json", en: BASE + "/manifest_en.json" };

  var DICT = {
    de: {
      tabChron: "◆ CHRONIKEN", tabPatch: "◆ PATCH-SCHMIEDE", tabShop: '◆ SCHATZKAMMER <span class="badge-soon">BALD</span>',
      heroBtn: "CHRONIK ÖFFNEN →", boxWisdom: "✦ WEISHEIT DER SEHER", boxAll: "Alle →", boxTop: "🏆 TOP 3 BESTZEITEN",
      patchDone: "✔ ABGESCHLOSSENE UPDATES", patchPlan: "⏳ IN ARBEIT & GEPLANT",
      authTitle: "◆ WELTENBAUM-KONTO", phUser: "Spielername (nur bei Neu)", phEmail: "E-Mail-Adresse", phPass: "Passwort (min. 6 Zeichen)",
      btnLogin: "EINLOGGEN", btnReg: "NEUES KONTO ERSTELLEN", phFriend: "Freund hinzufügen...", phChat: "Nachricht...",
      flTitle: "👥 FREUNDESLISTE", stBusy: "🟠 Beschäftigt", stAway: "🟡 Abwesend", stInv: "⚫ Unsichtbar",
      verFmt: "Chronik v{v} • Europa", syncOk: "Alle Dateien synchronisiert",
      btnPlay: "SPIELEN", btnInst: "INSTALLIEREN", btnUpd: "AKTUALISIEREN",
      readMore: "Lesen", noRuns: "Noch keine Rekorde eingetragen.", noFriends: "Noch keine Freunde hinzugefügt."
    },
    en: {
      tabChron: "◆ CHRONICLES", tabPatch: "◆ PATCH FORGE", tabShop: '◆ TREASURY <span class="badge-soon">SOON</span>',
      heroBtn: "OPEN CHRONICLE →", boxWisdom: "✦ SEERS' WISDOM", boxAll: "All →", boxTop: "🏆 TOP 3 BEST TIMES",
      patchDone: "✔ COMPLETED UPDATES", patchPlan: "⏳ IN PROGRESS & PLANNED",
      authTitle: "◆ WORLD TREE ACCOUNT", phUser: "Player name (new account only)", phEmail: "Email address", phPass: "Password (min. 6 chars)",
      btnLogin: "LOG IN", btnReg: "CREATE NEW ACCOUNT", phFriend: "Add friend...", phChat: "Message...",
      flTitle: "👥 FRIENDS LIST", stBusy: "🟠 Busy", stAway: "🟡 Away", stInv: "⚫ Invisible",
      verFmt: "Chronicle v{v} • Europe", syncOk: "All files synchronized",
      btnPlay: "PLAY", btnInst: "INSTALL", btnUpd: "UPDATE",
      readMore: "Read", noRuns: "No records yet.", noFriends: "No friends added yet."
    }
  };

  function getLang() { return localStorage.getItem("yg_lang") === "en" ? "en" : "de"; }

  function applyDom(lang) {
    var t = DICT[lang];
    var q = function(s) { return document.querySelector(s); };
    var id = function(s) { return document.getElementById(s); };

    if (q('.nav-btn[data-tab="chroniken"]')) q('.nav-btn[data-tab="chroniken"]').textContent = t.tabChron;
    if (q('.nav-btn[data-tab="patchnotes"]')) q('.nav-btn[data-tab="patchnotes"]').textContent = t.tabPatch;
    if (q('.nav-btn[disabled]')) q('.nav-btn[disabled]').innerHTML = t.tabShop;
    if (id("hero-btn")) id("hero-btn").textContent = t.heroBtn;

    var bh = document.querySelectorAll(".bottom-grid .box-head span");
    if (bh[0]) bh[0].textContent = t.boxWisdom;
    if (bh[1]) bh[1].textContent = t.boxTop;
    if (id("btn-all-notes")) id("btn-all-notes").textContent = t.boxAll;

    var ph = document.querySelectorAll("#tab-patchnotes .box-head span");
    if (ph[0]) ph[0].textContent = t.patchDone;
    if (ph[1]) ph[1].textContent = t.patchPlan;

    if (q("#auth-box .box-head span")) q("#auth-box .box-head span").textContent = t.authTitle;
    if (id("in-user")) id("in-user").placeholder = t.phUser;
    if (id("in-email")) id("in-email").placeholder = t.phEmail;
    if (id("in-pass")) id("in-pass").placeholder = t.phPass;
    if (id("btn-login")) id("btn-login").textContent = t.btnLogin;
    if (id("btn-reg")) id("btn-reg").textContent = t.btnReg;
    if (id("in-friend")) id("in-friend").placeholder = t.phFriend;
    if (id("in-chat")) id("in-chat").placeholder = t.phChat;
    if (q("#fl-toggle-head span")) q("#fl-toggle-head span").textContent = t.flTitle;

    var st = id("st-select");
    if (st && st.options.length >= 4) { st.options[1].text = t.stBusy; st.options[2].text = t.stAway; st.options[3].text = t.stInv; }

    var ver = (typeof latestVer !== "undefined" && latestVer) ? latestVer : "1.2.1";
    if (id("ver-text")) id("ver-text").textContent = t.verFmt.replace("{v}", ver);

    var pl = id("patch-label");
    if (pl && (pl.textContent.indexOf("synchronisiert") !== -1 || pl.textContent.indexOf("synchronized") !== -1)) pl.textContent = t.syncOk;

    var pb = id("btn-play"); if (pb && typeof needsInstall !== "undefined" && !needsInstall) pb.textContent = t.btnPlay;
    if (pb) {
      var curB = pb.textContent.trim();
      if (curB === "SPIELEN" || curB === "PLAY") pb.textContent = t.btnPlay;
      else if (curB === "INSTALLIEREN" || curB === "INSTALL") pb.textContent = t.btnInst;
      else if (curB === "AKTUALISIEREN" || curB === "UPDATE") pb.textContent = t.btnUpd;
    }

    var tr = id("top-runs-list");
    if (tr && (tr.textContent.indexOf("Rekorde") !== -1 || tr.textContent.indexOf("records") !== -1)) tr.innerHTML = '<small style="color:#64748b;">' + t.noRuns + '</small>';
    var fl = id("friend-list");
    if (fl && (fl.textContent.indexOf("Freunde") !== -1 || fl.textContent.indexOf("friends") !== -1)) fl.innerHTML = '<small style="color:#64748b;">' + t.noFriends + '</small>';
  }

  async function fetchManifest(lang) {
    var t = DICT[lang];
    try {
      var res = await fetch(URLS[lang] + "?t=" + Date.now());
      if (!res.ok) return;
      var d = await res.json();
      if (typeof latestVer !== "undefined") latestVer = d.latestVersion || "1.2.1";
      if (typeof activeDownloadUrl !== "undefined") activeDownloadUrl = d.downloadUrl || "";

      if (d.hero) {
        if (document.getElementById("hero-tag")) document.getElementById("hero-tag").textContent = d.hero.tag || "";
        if (document.getElementById("hero-title")) document.getElementById("hero-title").textContent = d.hero.title || "";
        if (document.getElementById("hero-desc")) document.getElementById("hero-desc").textContent = d.hero.desc || "";
        if (document.getElementById("hero-btn")) document.getElementById("hero-btn").onclick = function() { if (typeof showModal === "function") showModal(d.hero.title, d.hero.date, d.hero.fullArticle); };
      }

      var nl = document.getElementById("news-list");
      if (nl && Array.isArray(d.announcements)) {
        nl.replaceChildren();
        d.announcements.slice(0, 3).forEach(function(n) {
          var c = document.createElement("div"); c.className = "news-card";
          var top = document.createElement("div");
          var h3 = document.createElement("h3"); h3.textContent = n.title;
          var p = document.createElement("p"); p.textContent = n.summary;
          top.append(h3, p);
          var sm = document.createElement("small"); sm.textContent = "◆ " + n.date + " • " + t.readMore;
          c.append(top, sm);
          c.onclick = function() { if (typeof showModal === "function") showModal(n.title, n.date, n.fullArticle); };
          nl.appendChild(c);
        });
      }

      var ql = document.getElementById("quick-list"), dl = document.getElementById("done-list"), pl = document.getElementById("plan-list");
      if (ql) ql.replaceChildren(); if (dl) dl.replaceChildren(); if (pl) pl.replaceChildren();

      (d.completedUpdates || []).forEach(function(p) {
        (p.changes || []).forEach(function(c) {
          [ql, dl].forEach(function(target) {
            if (!target) return;
            var row = document.createElement("div"); row.className = "feed-item";
            var b = document.createElement("b"); b.textContent = "[" + c.type + "]";
            row.append(b, document.createTextNode(" " + c.text));
            target.appendChild(row);
          });
        });
      });

      (d.upcomingUpdates || []).forEach(function(u) {
        if (!pl) return;
        var row = document.createElement("div"); row.className = "feed-item";
        var b = document.createElement("b"); b.textContent = "[" + u.status + "]";
        row.append(b, document.createTextNode(" " + u.title + " – " + u.desc));
        pl.appendChild(row);
      });
    } catch (e) {}
  }

  async function set(lang) {
    var clean = (lang === "en") ? "en" : "de";
    localStorage.setItem("yg_lang", clean);
    if (typeof curLang !== "undefined") curLang = clean;
    applyDom(clean);
    if (document.getElementById("modal") && !document.getElementById("modal").classList.contains("hidden") && typeof renderSettings === "function") renderSettings();
    await fetchManifest(clean);
    applyDom(clean);
  }

  document.addEventListener("click", function(e) {
    var btn = e.target.closest("#m-body button");
    if (!btn) return;
    var txt = (btn.textContent || "").trim();
    if (txt === "DE") { e.stopImmediatePropagation(); set("de"); }
    if (txt === "EN") { e.stopImmediatePropagation(); set("en"); }
  }, true);

  setTimeout(function() { set(getLang()); }, 100);
  return { set: set, reload: function() { return set(getLang()); } };
})();


// === LIVE-DYNAMIC-LAUNCHER-BACKGROUND-2027 ===
(function() {
  async function applyLiveBackground() {
    try {
      var u = "https://" + atob("cmF3LmdpdGh1YnVzZXJjb250ZW50LmNvbQ==") + "/endstalker/yggdrasil-live/main/manifest.json?t=" + Date.now();
      var res = await fetch(u, { cache: "no-store" });
      if (!res.ok) return;
      var mf = await res.json();
      var bg = mf.heroImage || mf.bgImage;
      if (bg) {
        var target = document.querySelector(".stage") || document.body;
        if (target) {
          target.style.backgroundImage = "linear-gradient(180deg,rgba(6,10,18,0.45),rgba(6,10,18,0.85)), url('" + bg + "')";
          target.style.backgroundSize = "cover";
          target.style.backgroundPosition = "center";
        }
      }
    } catch (e) {}
  }
  setTimeout(applyLiveBackground, 500);
})();


// === WINTER-THEME-AND-LAYOUT-SWITCHER-2027 ===
(function() {
  var snowCanvas = null;
  var snowAnim = null;

  function applyLauncherLayout(themeName) {
    var mode = (themeName === "winter") ? "winter" : "classic";
    localStorage.setItem("yg_layout_theme", mode);

    var oldStyle = document.getElementById("yg-winter-theme-css");
    var oldGarland = document.getElementById("yg-xmas-garland");
    var oldHat = document.getElementById("yg-xmas-hat");

    if (mode === "classic") {
      if (oldStyle) oldStyle.remove();
      if (oldGarland) oldGarland.remove();
      if (oldHat) oldHat.remove();
      if (snowAnim) { cancelAnimationFrame(snowAnim); snowAnim = null; }
      if (snowCanvas) { snowCanvas.remove(); snowCanvas = null; }
      return;
    }

    if (!oldStyle) {
      oldStyle = document.createElement("style");
      oldStyle.id = "yg-winter-theme-css";
      oldStyle.textContent =
        "@keyframes ygTwinkle { 0%,100% { opacity:0.45; transform:scale(0.92); } 50% { opacity:1; transform:scale(1.15); } }" +
        "body, .app-shell { background: radial-gradient(circle at top, #0d2240 0%, #050b16 100%) !important; }" +
        ".topbar { background: linear-gradient(180deg, rgba(11, 27, 52, 0.96), rgba(6, 15, 30, 0.98)) !important; border-bottom: 2px solid #7dd3fc !important; }" +
        ".sidebar { background: linear-gradient(180deg, rgba(9, 22, 42, 0.94), rgba(5, 11, 22, 0.98)) !important; border-left: 1px solid rgba(186, 230, 253, 0.35) !important; }" +
        ".brand-title, .nav-btn.active, .card-title, h1, h2, h3 { color: #f0f9ff !important; text-shadow: 0 0 14px rgba(125, 211, 252, 0.55) !important; }" +
        ".nav-btn.active { border-bottom: 2px solid #f87171 !important; }" +
        // Schneehauben & Eis-Kanten oben auf allen Karten!
        ".news-card, .feed-box, .wisdom-box, .top-box, .auth-card { " +
          "position: relative !important; " +
          "background: linear-gradient(180deg, rgba(14, 31, 58, 0.88), rgba(7, 15, 30, 0.93)) !important; " +
          "border: 1px solid rgba(186, 230, 253, 0.4) !important; " +
          "border-top: 4px solid #f8fafc !important; " +
          "box-shadow: 0 -2px 10px rgba(255, 255, 255, 0.35), 0 10px 28px rgba(2, 12, 27, 0.7) !important; " +
        "}" +
        ".news-card::before, .feed-box::before, .wisdom-box::before, .top-box::before { " +
          "content: '❄ ❄ ❄'; position: absolute; top: -11px; right: 12px; font-size: 11px; color: #e0f2fe; " +
          "text-shadow: 0 0 6px #38bdf8; pointer-events: none; letter-spacing: 4px; " +
        "}" +
        "#btn-play, .btn-gold-sm { " +
          "background: linear-gradient(180deg, #bae6fd 0%, #0284c7 100%) !important; " +
          "color: #04101d !important; border: 1.5px solid #ffffff !important; " +
          "box-shadow: 0 0 22px rgba(125, 211, 252, 0.65) !important; " +
        "}" +
        ".avatar-ring, .avatar { border-color: #f87171 !important; box-shadow: 0 0 18px rgba(248, 113, 113, 0.55), 0 0 26px rgba(125, 211, 252, 0.45) !important; }" +
        ".footer, footer { background: rgba(5, 11, 22, 0.96) !important; border-top: 1px solid rgba(186, 230, 253, 0.3) !important; }";
      document.head.appendChild(oldStyle);
    }

    // Festliche Tannengirlande & glimmende Weihnachtslichter unter der Topbar
    var topbar = document.querySelector(".topbar");
    if (topbar && !oldGarland) {
      var garland = document.createElement("div");
      garland.id = "yg-xmas-garland";
      garland.style.cssText = "position:fixed;top:54px;left:0;right:260px;height:18px;pointer-events:none;z-index:25;display:flex;justify-content:space-around;align-items:center;background:linear-gradient(180deg,rgba(6,78,59,0.55),transparent);border-top:2px dashed #15803d;";
      var colors = ["#ef4444", "#facc15", "#38bdf8", "#4ade80", "#f472b6"];
      var bulbs = "";
      for (var b = 0; b < 22; b++) {
        var col = colors[b % colors.length];
        var delay = (b * 0.23).toFixed(2);
        bulbs += '<span style="width:7px;height:10px;border-radius:50%;background:' + col + ';box-shadow:0 0 10px ' + col + ';animation:ygTwinkle 1.8s infinite ' + delay + 's;"></span>';
      }
      garland.innerHTML = bulbs;
      document.body.appendChild(garland);
    }

    // Kleine Weihnachtsmütze auf den Profil-Avatar setzen
    var av = document.querySelector(".avatar-ring, .avatar");
    if (av && !oldHat) {
      av.style.position = "relative";
      av.style.overflow = "visible";
      var hat = document.createElement("div");
      hat.id = "yg-xmas-hat";
      hat.textContent = "🎅";
      hat.style.cssText = "position:absolute;top:-16px;right:-10px;font-size:26px;transform:rotate(18deg);pointer-events:none;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.7));z-index:10;";
      av.appendChild(hat);
    }

    // Dichter Schneefall
    if (!snowCanvas) {
      snowCanvas = document.createElement("canvas");
      snowCanvas.id = "yg-snow-canvas";
      snowCanvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:20;";
      document.body.appendChild(snowCanvas);
      var ctx = snowCanvas.getContext("2d");
      var flakes = [];
      for (var i = 0; i < 110; i++) {
        flakes.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: 1.2 + Math.random() * 2.8,
          vy: 0.45 + Math.random() * 1.25,
          vx: (Math.random() - 0.5) * 0.65
        });
      }
      function drawSnow() {
        if (!snowCanvas) return;
        snowCanvas.width = window.innerWidth;
        snowCanvas.height = window.innerHeight;
        ctx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
        ctx.fillStyle = "rgba(240, 249, 255, 0.85)";
        for (var j = 0; j < flakes.length; j++) {
          var f = flakes[j];
          f.y += f.vy;
          f.x += f.vx;
          if (f.y > snowCanvas.height) { f.y = -5; f.x = Math.random() * snowCanvas.width; }
          if (f.x > snowCanvas.width) f.x = 0;
          if (f.x < 0) f.x = snowCanvas.width;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        snowAnim = requestAnimationFrame(drawSnow);
      }
      drawSnow();
    }
  }

  window.setYggdrasilLayout = applyLauncherLayout;

  async function syncGlobalLayout() {
    var localChoice = localStorage.getItem("yg_layout_theme");
    if (localChoice) applyLauncherLayout(localChoice);
    try {
      var u = "https://" + atob("cmF3LmdpdGh1YnVzZXJjb250ZW50LmNvbQ==") + "/endstalker/yggdrasil-live/main/manifest.json?t=" + Date.now();
      var res = await fetch(u, { cache: "no-store" });
      if (res.ok) {
        var mf = await res.json();
        if (mf.launcherTheme && !localStorage.getItem("yg_layout_user_override")) {
          applyLauncherLayout(mf.launcherTheme);
        }
      }
    } catch (e) {}
  }

  setTimeout(syncGlobalLayout, 400);
})();
