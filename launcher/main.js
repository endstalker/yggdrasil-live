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
  } catch (e) {}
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
  showModal(de ? "EINSTELLUNGEN" : "SETTINGS", "YGGDRASIL LAUNCHER • V1.2.1", "");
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
      lb.onclick = function() { curLang = c; localStorage.setItem("yg_lang", c); renderSettings(); };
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
  const res = await sb.from("friendships").select("id, user_id, friend_id, status").or("user_id.eq." + user.id + ",friend_id.eq." + user.id);
  const data = res.data;
  if (!data || data.length === 0) {
    fl.appendChild(mk("small", "", "Noch keine Freunde hinzugefügt."));
    return;
  }
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const otherId = row.user_id === user.id ? row.friend_id : row.user_id;
    const pRes = await sb.from("profiles").select("username, status").eq("id", otherId).maybeSingle();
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
async function loadLiveManifest() {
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
const targetManifest = (curLang === "en") ? GH_URL.replace("manifest.json", "manifest_en.json") : GH_URL;
    const r = await fetch(targetManifest + "?t=" + Date.now());
if (r.ok) d = await r.json();
} catch (e) {}
latestVer = d.latestVersion || "1.2.1";
activeDownloadUrl = d.downloadUrl || "";
$("ver-text").textContent = "Chronik v" + latestVer + " • Europa";
if (d.hero) {
$("hero-tag").textContent = d.hero.tag;
$("hero-title").textContent = d.hero.title;
$("hero-desc").textContent = d.hero.desc;
$("hero-btn").onclick = function() { showModal(d.hero.title, d.hero.date, d.hero.fullArticle); };
}
if (d.heroBackground) {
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
const rCss = await fetch(CSS_LIVE_URL + "?t=" + Date.now());
if (rCss.ok) { const st = document.createElement("style"); st.textContent = await rCss.text(); document.head.appendChild(st); }
} catch (e) {}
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

      var ins = await sb.from("friendships").insert({ user_id: user.id, friend_id: pRes.data.id, status: "accepted" });
      if (ins.error) {
        if (fMsg) { fMsg.style.color = "#f87171"; fMsg.textContent = "Bereits in der Liste oder Fehler."; }
      } else {
        if ($("in-friend")) $("in-friend").value = "";
        if (fMsg) { fMsg.style.color = "#10b981"; fMsg.textContent = "✔ " + pRes.data.username + " hinzugefügt!"; }
        if (typeof loadFriends === "function") loadFriends();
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

// === FULL-LAUNCHER-I18N ===
function applyFullLanguage(lang) {
  var en = (lang || curLang) === "en";

  // Top-Tabs
  var tChron = document.querySelector('.nav-btn[data-tab="chroniken"]');
  if (tChron) tChron.textContent = en ? "◆ CHRONICLES" : "◆ CHRONIKEN";
  var tPatch = document.querySelector('.nav-btn[data-tab="patchnotes"]');
  if (tPatch) tPatch.textContent = en ? "◆ PATCH FORGE" : "◆ PATCH-SCHMIEDE";
  var tShop = document.querySelector('.nav-btn[disabled]');
  if (tShop) {
    tShop.innerHTML = en
      ? '◆ TREASURY <span class="badge-soon">SOON</span>'
      : '◆ SCHATZKAMMER <span class="badge-soon">BALD</span>';
  }

  // Hero-Button
  if ($("hero-btn")) $("hero-btn").textContent = en ? "OPEN CHRONICLE →" : "CHRONIK ÖFFNEN →";

  // Untere Box-Köpfe & "Lesen / Read"
  var heads = document.querySelectorAll(".bottom-grid .box-head span");
  if (heads[0]) heads[0].textContent = en ? "✦ SEERS' WISDOM" : "✦ WEISHEIT DER SEHER";
  if (heads[1]) heads[1].textContent = en ? "🏆 TOP 3 BEST TIMES" : "🏆 TOP 3 BESTZEITEN";
  if ($("btn-all-notes")) $("btn-all-notes").textContent = en ? "All →" : "Alle →";

  document.querySelectorAll(".news-card small").forEach(function(sm) {
    sm.textContent = sm.textContent.replace(en ? "Lesen" : "Read", en ? "Read" : "Lesen");
  });

  // Patch-Schmiede Köpfe
  var pHeads = document.querySelectorAll("#tab-patchnotes .box-head span");
  if (pHeads[0]) pHeads[0].textContent = en ? "✔ COMPLETED UPDATES" : "✔ ABGESCHLOSSENE UPDATES";
  if (pHeads[1]) pHeads[1].textContent = en ? "⏳ IN PROGRESS & PLANNED" : "⏳ IN ARBEIT & GEPLANT";

  // Seitenleiste (Auth & Freunde)
  var authHead = document.querySelector("#auth-box .box-head span");
  if (authHead) authHead.textContent = en ? "◆ WORLD TREE ACCOUNT" : "◆ WELTENBAUM-KONTO";
  if ($("in-user")) $("in-user").placeholder = en ? "Player name (new account only)" : "Spielername (nur bei Neu)";
  if ($("in-email")) $("in-email").placeholder = en ? "Email address" : "E-Mail-Adresse";
  if ($("in-pass")) $("in-pass").placeholder = en ? "Password (min. 6 chars)" : "Passwort (min. 6 Zeichen)";
  if ($("btn-login")) $("btn-login").textContent = en ? "LOG IN" : "EINLOGGEN";
  if ($("btn-reg")) $("btn-reg").textContent = en ? "CREATE NEW ACCOUNT" : "NEUES KONTO ERSTELLEN";

  if ($("in-friend")) $("in-friend").placeholder = en ? "Add friend..." : "Freund hinzufügen...";
  if ($("in-chat")) $("in-chat").placeholder = en ? "Message..." : "Nachricht...";

  var flTitle = document.querySelector("#fl-toggle-head span");
  if (flTitle) flTitle.textContent = en ? "👥 FRIENDS LIST" : "👥 FREUNDESLISTE";

  var stSel = $("st-select");
  if (stSel && stSel.options.length >= 4) {
    stSel.options[0].text = en ? "🟢 Online" : "🟢 Online";
    stSel.options[1].text = en ? "🟠 Busy" : "🟠 Beschäftigt";
    stSel.options[2].text = en ? "🟡 Away" : "🟡 Abwesend";
    stSel.options[3].text = en ? "⚫ Invisible" : "⚫ Unsichtbar";
  }

  // Footer & Hauptbutton
  var verTxt = $("ver-text");
  if (verTxt) {
    verTxt.textContent = verTxt.textContent
      .replace("Chronik v", en ? "Chronicle v" : "Chronik v")
      .replace("Chronicle v", en ? "Chronicle v" : "Chronik v")
      .replace(en ? "Europa" : "Europe", en ? "Europe" : "Europa");
  }
  var pLbl = $("patch-label");
  if (pLbl) {
    if (pLbl.textContent.indexOf("synchronisiert") !== -1 || pLbl.textContent.indexOf("synchronized") !== -1) {
      pLbl.textContent = en ? "All files synchronized" : "Alle Dateien synchronisiert";
    }
  }
  var playBtn = $("btn-play");
  if (playBtn) {
    if (needsInstall) {
      playBtn.textContent = (playBtn.textContent === "AKTUALISIEREN" || playBtn.textContent === "UPDATE")
        ? (en ? "UPDATE" : "AKTUALISIEREN")
        : (en ? "INSTALL" : "INSTALLIEREN");
    } else {
      playBtn.textContent = en ? "PLAY" : "SPIELEN";
    }
  }
}

// Beim Sprachwechsel in den Einstellungen sofort gesamte UI aktualisieren
var origRenderSettings = renderSettings;
renderSettings = function() {
  origRenderSettings();
  applyFullLanguage(curLang);
};

applyFullLanguage(curLang);

rn
rn
rn
}

// === UNIFIED-AUDIO-AND-SIDEBAR-2027 ===
(function() {
  var sbEl = document.querySelector("aside.sidebar");
  if (sbEl && !$("btn-toggle-sidebar")) {
    var tBtn = mk("button", "", "❯"); tBtn.id = "btn-toggle-sidebar"; sbEl.appendChild(tBtn);
    var col = localStorage.getItem("yg_sb_collapsed") === "true";
    function syncSb() { sbEl.classList.toggle("collapsed", col); tBtn.textContent = col ? "❮" : "❯"; tBtn.style.left = col ? "0px" : "-13px"; }
    syncSb(); tBtn.onclick = function() { col = !col; localStorage.setItem("yg_sb_collapsed", String(col)); syncSb(); };
  }

  function vol() { var v = localStorage.getItem("yg_vol"); return v !== null ? Number(v) : 0.75; }
  function sfxOn() { return localStorage.getItem("yg_sfx") !== "false" && vol() > 0.01; }
  function bgmOn() { return localStorage.getItem("yg_bgm") !== "false" && sfxOn(); }

  function syncAudio() {
    invoke("set_audio_state", { bgmOn: bgmOn(), volume: vol() }).catch(function() {});
    var m = $("btn-mute");
    if (m) {
      m.textContent = sfxOn() ? "🔊" : "🔇";
      m.classList.toggle("sound-on", sfxOn());
      m.classList.toggle("sound-off", !sfxOn());
    }
  }
  setTimeout(syncAudio, 300);

  if ($("btn-mute")) {
    $("btn-mute").onclick = function() {
      var next = !sfxOn();
      localStorage.setItem("yg_sfx", String(next));
      if (next && vol() <= 0.01) localStorage.setItem("yg_vol", "0.75");
      syncAudio();
      if (next) invoke("play_click_sound", { volume: vol() }).catch(function() {});
    };
  }

  document.addEventListener("click", function(e) {
    if (sfxOn() && e.target.closest("button, .news-card, .friend-row") && e.target.id !== "btn-mute") {
      invoke("play_click_sound", { volume: vol() }).catch(function() {});
    }
  });

  var oldSet = renderSettings;
  renderSettings = function() {
    oldSet();
    if (settingsTab !== "audio") return;
    var top = $("m-body").querySelector("div > div:nth-child(2) > div");
    if (!top) return;
    top.replaceChildren();

    function addSw(txt, key) {
      var r = mk("div");
      r.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.08);";
      var on = localStorage.getItem(key) !== "false";
      var b = mk("button", "", on ? "AN" : "AUS");
      b.style.cssText = "padding:4px 12px;border-radius:5px;font-weight:800;cursor:pointer;background:" + (on ? "#e5b84b" : "#1e293b") + ";color:" + (on ? "#090d16" : "#cbd5e1") + ";border:1px solid #e5b84b;";
      b.onclick = function() {
        localStorage.setItem(key, String(!on));
        if (!on) localStorage.setItem("yg_sfx", "true");
        syncAudio();
        renderSettings();
      };
      r.append(mk("span", "", txt), b);
      top.appendChild(r);
    }

    addSw("🎵 Hintergrundmusik", "yg_bgm");
    addSw("🔔 UI-Klick-Sounds", "yg_sfx");

    var vr = mk("div");
    vr.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:12px 0;";
    var sl = document.createElement("input");
    sl.type = "range"; sl.min = "0"; sl.max = "100";
    sl.value = String(Math.round(vol() * 100));
    sl.className = "ygg-slider";
    var lb = mk("span", "", "🎚 Lautstärke (" + sl.value + "%)");
    sl.oninput = function() {
      localStorage.setItem("yg_vol", String(Number(sl.value) / 100));
      lb.textContent = "🎚 Lautstärke (" + sl.value + "%)";
      syncAudio();
    };
    vr.append(lb, sl);
    top.appendChild(vr);
  };
})();


// === FRIEND-COLLAPSE-AND-MANIFEST-EN-2027 ===
(function() {
  // 1. Freundesliste garantiert ein-/ausklappbar machen (auch nach Login!)
  function wireFriendToggle() {
    var fl = $("friend-list");
    if (!fl) return;
    var head = $("fl-toggle-head");
    if (!head) {
      head = mk("div");
      head.id = "fl-toggle-head";
      head.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:6px 4px;margin-top:4px;border-bottom:1px solid rgba(255,255,255,0.08);cursor:pointer;font-size:11.5px;font-weight:700;color:#ffe082;user-select:none;";
      var t = mk("span", "", (curLang === "en") ? "👥 FRIENDS LIST" : "👥 FREUNDESLISTE");
      var a = mk("span", "", "▾");
      a.id = "fl-toggle-arrow";
      head.append(t, a);
      fl.parentNode.insertBefore(head, fl);
    }
    var isOpen = localStorage.getItem("yg_fl_open") !== "false";
    function applyFl() {
      fl.style.setProperty("display", isOpen ? "flex" : "none", "important");
      var ar = $("fl-toggle-arrow");
      if (ar) ar.textContent = isOpen ? "▾" : "▸";
    }
    applyFl();
    head.onclick = function() {
      isOpen = !isOpen;
      localStorage.setItem("yg_fl_open", String(isOpen));
      applyFl();
    };
  }
  wireFriendToggle();
  var origLoadFriends = loadFriends;
  loadFriends = async function() {
    await origLoadFriends();
    wireFriendToggle();
  };

  // 2. Manifest-Inhalte (Hero, News, Patchnotes, Roadmap) komplett DE <-> EN übersetzen
  var EN_DICT = [
    ["VORAB-CHRONIK", "PRE-LAUNCH CHRONICLE"],
    ["CHRONIK", "CHRONICLE"],
    ["DIE KATAKOMBEN VON WURZELHEIM", "THE CATACOMBS OF ROOTHEIM"],
    ["Verkürze die Wartezeit bis zur großen 3D-Demo von Yggdrasil.", "Bridge the wait until the major 3D demo of Yggdrasil."],
    ["Meistere alle 7 Akte!", "Master all 7 acts!"],
    ["Vorab-Mini-Game: Wartezeit überbrücken", "Pre-Launch Mini-Game: Bridge the Wait"],
    ["Die Katakomben von Wurzelheim ist unsere Zwischenlösung bis zur UE5-Demo.", "The Catacombs of Rootheim is our playable bridge until the UE5 demo."],
    ["Spiele jetzt alle 7 Akte.", "Play all 7 acts right now."],
    ["Völker-Chronik: Die Umbra", "Realm Chronicle: The Umbra"],
    ["Meister der Schattenklinge und der perfekten Parade.", "Masters of the shadowblade and the perfect parry."],
    ["Aus dem Dämmermoor.", "From the Duskfen."],
    ["Schmiedekunst & Runen-Segen", "Blacksmithing & Rune Blessings"],
    ["Sammle Erz und Äther-Splitter in den Ruinen.", "Gather ore and aether shards in the ruins."],
    ["Schalte 6 Runentalente frei.", "Unlock 6 rune talents."],
    ["Ruhmeshalle 2.0 & Top 3 Bestzeiten", "Hall of Fame 2.0 & Top 3 Best Times"],
    ["Offizielle 3D-Demo (UE5)", "Official 3D Demo (UE5)"],
    ["3D-Schwertkampf & Hit-to-Learn", "3D Sword Combat & Hit-to-Learn"],
    ["In Arbeit", "In Progress"],
    ["Geplant", "Planned"],
    ["NEU", "NEW"],
    ["Dez", "Dec"],
    ["Okt", "Oct"],
    ["Mär", "Mar"],
    ["Mai", "May"],
    ["Lesen", "Read"]
  ];

  function translateTextToEn(str) {
    if (!str || typeof str !== "string") return str;
    var out = str;
    for (var i = 0; i < EN_DICT.length; i++) {
      out = out.split(EN_DICT[i][0]).join(EN_DICT[i][1]);
    }
    return out;
  }

  function translateManifestDom(en) {
    if (!en) return;
    ["hero-tag", "hero-title", "hero-desc"].forEach(function(id) {
      var el = $(id);
      if (el) el.textContent = translateTextToEn(el.textContent);
    });
    document.querySelectorAll("#news-list .news-card h3, #news-list .news-card p, #news-list .news-card small").forEach(function(el) {
      el.textContent = translateTextToEn(el.textContent);
    });
    document.querySelectorAll("#quick-list .feed-item, #done-list .feed-item, #plan-list .feed-item").forEach(function(row) {
      row.childNodes.forEach(function(n) {
        if (n.nodeType === 3) n.nodeValue = translateTextToEn(n.nodeValue);
        else if (n.textContent) n.textContent = translateTextToEn(n.textContent);
      });
    });
  }

  // Überschreibt loadLiveManifest so, dass bei EN direkt manifest_en.json (falls vorhanden) oder die übersetzte manifest.json geladen wird
  var baseLoadManifest = loadLiveManifest;
  loadLiveManifest = async function() {
    if (curLang === "en") {
      try {
        var enUrl = GH_URL.replace("manifest.json", "manifest_en.json") + "?t=" + Date.now();
        var rEn = await fetch(enUrl);
        if (rEn.ok) {
          var dEn = await rEn.json();
          latestVer = dEn.latestVersion || "1.2.1";
          activeDownloadUrl = dEn.downloadUrl || "";
          $("ver-text").textContent = "Chronicle v" + latestVer + " • Europe";
          if (dEn.hero) {
            $("hero-tag").textContent = dEn.hero.tag;
            $("hero-title").textContent = dEn.hero.title;
            $("hero-desc").textContent = dEn.hero.desc;
            $("hero-btn").onclick = function() { showModal(dEn.hero.title, dEn.hero.date, dEn.hero.fullArticle); };
          }
          var nl = $("news-list"); nl.replaceChildren();
          (dEn.announcements || []).slice(0, 3).forEach(function(n) {
            var c = mk("div", "news-card"), top = mk("div");
            top.append(mk("h3", "", n.title), mk("p", "", n.summary));
            c.append(top, mk("small", "", "◆ " + n.date + " • Read"));
            c.onclick = function() { showModal(n.title, n.date, n.fullArticle); };
            nl.appendChild(c);
          });
          $("quick-list").replaceChildren(); $("done-list").replaceChildren(); $("plan-list").replaceChildren();
          (dEn.completedUpdates || []).forEach(function(p) { (p.changes || []).forEach(function(c) {
            var r1 = mk("div", "feed-item"); r1.append(mk("b", "", "[" + c.type + "]"), document.createTextNode(c.text)); $("quick-list").appendChild(r1);
            var r2 = mk("div", "feed-item"); r2.append(mk("b", "", "[" + c.type + "]"), document.createTextNode(c.text)); $("done-list").appendChild(r2);
          }); });
          (dEn.upcomingUpdates || []).forEach(function(u) {
            var r = mk("div", "feed-item"); r.append(mk("b", "", "[" + u.status + "]"), document.createTextNode(u.title + " – " + u.desc)); $("plan-list").appendChild(r);
          });
          await refreshPatchState();
          if (typeof applyFullLanguage === "function") applyFullLanguage("en");
          return;
        }
      } catch (e) {}
    }
    await baseLoadManifest();
    if (curLang === "en") {
      translateManifestDom(true);
      if (typeof applyFullLanguage === "function") applyFullLanguage("en");
    }
  };

  // Beim Umschalten von DE <-> EN in den Einstellungen sofort neu laden & übersetzen
  var prevSet2 = renderSettings;
  renderSettings = function() {
    var beforeLang = curLang;
    prevSet2();
    if (beforeLang !== curLang) {
      loadLiveManifest();
    }
  };

  if (curLang === "en") {
    setTimeout(function() { loadLiveManifest(); }, 250);
  }
})();


// === CLEAN-SIDEBAR-AND-EN-SYNC ===
(function() {
  var sbEl = document.querySelector("aside.sidebar");
  var tBtn = $("btn-toggle-sidebar");
  if (sbEl && !tBtn) {
    tBtn = mk("button", "", "❯");
    tBtn.id = "btn-toggle-sidebar";
    sbEl.appendChild(tBtn);
  }
  if (sbEl && tBtn) {
    var col = localStorage.getItem("yg_sb_collapsed") === "true";
    function updateSb() {
      sbEl.classList.toggle("collapsed", col);
      tBtn.textContent = col ? "❮" : "❯";
    }
    updateSb();
    tBtn.onclick = function(e) {
      e.stopPropagation();
      col = !col;
      localStorage.setItem("yg_sb_collapsed", String(col));
      updateSb();
    };
  }

  document.addEventListener("click", function(e) {
    var b = e.target.closest("#m-body button");
    if (!b) return;
    var label = (b.textContent || "").trim();
    if (label === "EN" || label === "DE") {
      setTimeout(function() {
        if (typeof applyFullLanguage === "function") applyFullLanguage(curLang);
        loadLiveManifest();
      }, 20);
    }
  });
})();


// === FINAL-BG-AND-SIDEBAR-JS-2027 ===
(function() {
  // 1. Sidebar-Toggle-Pfeil garantiert anhängen
  var sb = document.querySelector("aside.sidebar");
  if (sb) {
    var btn = $("btn-toggle-sidebar");
    if (!btn) {
      btn = mk("button", "", "❯");
      btn.id = "btn-toggle-sidebar";
      sb.appendChild(btn);
    }
    var col = localStorage.getItem("yg_sb_collapsed") === "true";
    function sync() {
      sb.classList.toggle("collapsed", col);
      btn.textContent = col ? "❮" : "❯";
    }
    sync();
    btn.onclick = function(e) {
      e.stopPropagation();
      col = !col;
      localStorage.setItem("yg_sb_collapsed", String(col));
      sync();
    };
  }

  // 2. Ungültige Platzhalter-URLs für heroBackground abfangen, damit bg.jpg sichtbar bleibt
  var stg = document.querySelector(".stage");
  if (stg && stg.style.backgroundImage && stg.style.backgroundImage.indexOf("githubusercontent.com'") !== -1) {
    stg.style.backgroundImage = "";
  }

  // 3. Footer & "Lesen" bei Englisch sauber umschalten
  if (curLang === "en") {
    if ($("ver-text")) $("ver-text").textContent = $("ver-text").textContent.replace("Chronik", "Chronicle").replace("Europa", "Europe");
    if ($("patch-label") && $("patch-label").textContent.indexOf("synchronisiert") !== -1) $("patch-label").textContent = "All files synchronized";
    if ($("btn-play") && $("btn-play").textContent === "SPIELEN") $("btn-play").textContent = "PLAY";
    document.querySelectorAll(".news-card small").forEach(function(s) {
      s.textContent = s.textContent.replace("Lesen", "Read");
    });
  }
})();


// === HARD-FIX-JS-BINDINGS ===
(function() {
  var btn = $("btn-toggle-sidebar");
  var sb = document.querySelector(".sidebar");
  if (btn && sb) {
    var col = localStorage.getItem("yg_sb_collapsed") === "true";
    function applyCol() {
      sb.classList.toggle("collapsed", col);
      btn.textContent = col ? "❮" : "❯";
    }
    applyCol();
    btn.onclick = function(e) { e.stopPropagation(); col = !col; localStorage.setItem("yg_sb_collapsed", String(col)); applyCol(); };
  }

  var origLoad = loadLiveManifest;
  loadLiveManifest = async function() {
    await origLoad();
    if (curLang === "en") {
      if ($("ver-text")) $("ver-text").textContent = $("ver-text").textContent.replace("Chronik", "Chronicle").replace("Europa", "Europe");
      if ($("patch-label") && $("patch-label").textContent.indexOf("synchronisiert") !== -1) $("patch-label").textContent = "All files synchronized";
      if ($("btn-play") && $("btn-play").textContent === "SPIELEN") $("btn-play").textContent = "PLAY";
      document.querySelectorAll(".news-card small").forEach(function(s) { s.textContent = s.textContent.replace("Lesen", "Read"); });
      var tr = $("top-runs-list");
      if (tr && tr.textContent.indexOf("Noch keine Rekorde") !== -1) tr.innerHTML = '<small style="color:#64748b;">No records yet.</small>';
    }
  };
  if (curLang === "en") setTimeout(function() { loadLiveManifest(); }, 150);
})();


// === GUARANTEED-SIDEBAR-AND-BG-2027 ===
(function() {
  // 1. Zentraler Klick-Listener für den Einklapp-Pfeil (lässt sich von nichts überschreiben)
  document.addEventListener("click", function(e) {
    var btn = e.target.closest("#btn-toggle-sidebar");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var sb = document.querySelector(".sidebar");
    if (!sb) return;
    var nextCol = !sb.classList.contains("collapsed");
    sb.classList.toggle("collapsed", nextCol);
    btn.textContent = nextCol ? "❮" : "❯";
    localStorage.setItem("yg_sb_collapsed", String(nextCol));
  }, true);

  // 2. Hintergrundbild direkt auf .stage erzwingen (ignoriert kaputte heroBackground-Links)
  function forceBgImage() {
    var stg = document.querySelector(".stage");
    if (!stg) return;
    var cur = stg.style.backgroundImage || "";
    if (!cur || cur.indexOf("githubusercontent.com'") !== -1 || cur.indexOf("assets/bg.jpg") === -1) {
      stg.style.setProperty("background-image", "linear-gradient(90deg, rgba(6,8,12,0.75) 0%, rgba(6,8,12,0.12) 55%, rgba(6,8,12,0.65) 100%), url('./assets/bg.jpg')", "important");
      stg.style.setProperty("background-size", "cover", "important");
      stg.style.setProperty("background-position", "center", "important");
    }
  }
  forceBgImage();
  setInterval(forceBgImage, 800);
})();
