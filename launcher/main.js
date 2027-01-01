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
const r = await fetch(GH_URL + "?t=" + Date.now());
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

// === SOUND-AND-SIDEBAR-2027 ===
(function() {
  var audioCtx = null;
  var soundEnabled = localStorage.getItem("yg_sfx") !== "false";

  function playRuneTone(freq, dur, type, vol) {
    if (!soundEnabled) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, audioCtx.currentTime + dur);

      gain.gain.setValueAtTime(vol || 0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }

  function updateMuteBtn() {
    var mb = $("btn-mute");
    if (!mb) return;
    mb.textContent = soundEnabled ? "🔊" : "🔇";
    mb.title = soundEnabled ? "Ton ausschalten" : "Ton einschalten";
    mb.classList.remove("sound-on", "sound-off");
    mb.classList.add(soundEnabled ? "sound-on" : "sound-off");
  }
  updateMuteBtn();

  if ($("btn-mute")) {
    $("btn-mute").onclick = function() {
      soundEnabled = !soundEnabled;
      localStorage.setItem("yg_sfx", String(soundEnabled));
      updateMuteBtn();
      if (soundEnabled) playRuneTone(528, 0.18, "triangle", 0.08);
    };
  }

  // Sanfte Runen-Klicks auf allen Buttons & Tabs
  document.addEventListener("click", function(e) {
    var b = e.target.closest("button, .news-card, .friend-row");
    if (!b || b.id === "btn-mute") return;
    if (b.id === "btn-play") {
      playRuneTone(330, 0.28, "triangle", 0.09);
      setTimeout(function() { playRuneTone(495, 0.35, "sine", 0.08); }, 90);
    } else {
      playRuneTone(440, 0.11, "sine", 0.045);
    }
  });

  // Einklappbare rechte Profil-Seitenleiste
  var sbEl = document.querySelector("aside.sidebar");
  if (sbEl && !$("btn-toggle-sidebar")) {
    var tBtn = mk("button", "", "❯");
    tBtn.id = "btn-toggle-sidebar";
    tBtn.title = "Seitenleiste ein-/ausklappen";
    sbEl.appendChild(tBtn);

    var collapsed = localStorage.getItem("yg_sb_collapsed") === "true";
    function applySbState() {
      if (collapsed) {
        sbEl.classList.add("collapsed");
        tBtn.textContent = "❮";
        tBtn.style.left = "0px";
      } else {
        sbEl.classList.remove("collapsed");
        tBtn.textContent = "❯";
        tBtn.style.left = "-13px";
      }
    }
    applySbState();

    tBtn.onclick = function() {
      collapsed = !collapsed;
      localStorage.setItem("yg_sb_collapsed", String(collapsed));
      applySbState();
      playRuneTone(collapsed ? 360 : 480, 0.14, "sine", 0.05);
    };
  }
})();



}

rn
rn
// === ORCHESTRAL-BOSS-BGM-AND-SWITCHES-2027 ===
(function() {
  var actCtx = null;
  var masterGain = null;
  var reverbNode = null;
  var isPlaying = false;
  var step = 0;

  function getVol() {
    var s = localStorage.getItem("yg_vol");
    return s !== null ? Math.max(0, Math.min(1, parseFloat(s))) : 0.65;
  }
  function isMusicOn() {
    return localStorage.getItem("yg_bgm") !== "false" && localStorage.getItem("yg_sfx") !== "false" && getVol() > 0.01;
  }

  function buildHallReverb(ctx) {
    var len = Math.floor(ctx.sampleRate * 1.6);
    var imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = imp.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
      }
    }
    var conv = ctx.createConvolver();
    conv.buffer = imp;
    return conv;
  }

  function playTaiko(now, accent) {
    var osc = actCtx.createOscillator();
    var gain = actCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(accent ? 145 : 102, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (accent ? 0.34 : 0.20));
    gain.gain.setValueAtTime(accent ? 0.72 : 0.40, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (accent ? 0.36 : 0.22));
    osc.connect(gain);
    gain.connect(masterGain);
    if (reverbNode && accent) gain.connect(reverbNode);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  function playAnvilHit(now, bright) {
    var len = Math.floor(actCtx.sampleRate * 0.10);
    var buf = actCtx.createBuffer(1, len, actCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (actCtx.sampleRate * 0.024));
    }
    var src = actCtx.createBufferSource();
    src.buffer = buf;
    var flt = actCtx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(bright ? 3400 : 1900, now);
    var gain = actCtx.createGain();
    gain.gain.setValueAtTime(bright ? 0.20 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(masterGain);
    if (reverbNode) gain.connect(reverbNode);
    src.start(now);
  }

  function playSpiccatoString(now, freq) {
    var osc1 = actCtx.createOscillator();
    var osc2 = actCtx.createOscillator();
    var flt = actCtx.createBiquadFilter();
    var gain = actCtx.createGain();
    osc1.type = "sawtooth";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.005, now);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(980, now);
    flt.frequency.exponentialRampToValueAtTime(240, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
    osc1.connect(flt); osc2.connect(flt);
    flt.connect(gain); gain.connect(masterGain);
    osc1.start(now); osc2.start(now);
    osc1.stop(now + 0.21); osc2.stop(now + 0.21);
  }

  function playEpicHorn(now, freq, dur) {
    var osc1 = actCtx.createOscillator();
    var osc2 = actCtx.createOscillator();
    var osc3 = actCtx.createOscillator();
    var flt = actCtx.createBiquadFilter();
    var gain = actCtx.createGain();
    osc1.type = "sawtooth";
    osc2.type = "sawtooth";
    osc3.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 0.996, now);
    osc3.frequency.setValueAtTime(freq * 0.5, now);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(420, now);
    flt.frequency.linearRampToValueAtTime(1850, now + 0.16);
    flt.frequency.exponentialRampToValueAtTime(750, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc1.connect(flt); osc2.connect(flt); osc3.connect(flt);
    flt.connect(gain); gain.connect(masterGain);
    if (reverbNode) gain.connect(reverbNode);
    osc1.start(now); osc2.start(now); osc3.start(now);
    osc1.stop(now + dur + 0.04); osc2.stop(now + dur + 0.04); osc3.stop(now + dur + 0.04);
  }

  window.startYggMusic = function() {
    if (!isMusicOn()) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!actCtx) {
        actCtx = new Ctx();
        masterGain = actCtx.createGain();
        masterGain.gain.setValueAtTime(getVol() * 0.75, actCtx.currentTime);
        masterGain.connect(actCtx.destination);

        reverbNode = buildHallReverb(actCtx);
        var revGain = actCtx.createGain();
        revGain.gain.setValueAtTime(0.36, actCtx.currentTime);
        reverbNode.connect(revGain);
        revGain.connect(masterGain);
      }
      if (actCtx.state === "suspended") actCtx.resume();
      if (masterGain) masterGain.gain.setTargetAtTime(getVol() * 0.75, actCtx.currentTime, 0.1);

      if (isPlaying) return;
      isPlaying = true;

      var bassSeq = new Array(
        73.42, 73.42, 73.42, 87.31, 73.42, 73.42, 98.00, 87.31,
        58.27, 58.27, 58.27, 73.42, 65.41, 65.41, 82.41, 73.42,
        73.42, 73.42, 87.31, 98.00, 110.00, 98.00, 87.31, 73.42,
        65.41, 65.41, 73.42, 82.41, 87.31, 82.41, 73.42, 65.41
      );
      var hornSeq = new Array(
        293.66, 0, 0, 349.23, 440.00, 0, 523.25, 493.88,
        466.16, 0, 0, 440.00, 392.00, 0, 329.63, 0,
        293.66, 0, 349.23, 0, 440.00, 0, 587.33, 523.25,
        493.88, 0, 440.00, 0, 392.00, 349.23, 329.63, 0
      );

      setInterval(function() {
        if (!actCtx || !isMusicOn() || actCtx.state !== "running") return;
        var now = actCtx.currentTime;
        var idx = step % 32;
        if (idx % 2 === 0 || idx === 15 || idx === 29 || idx === 31) playTaiko(now, idx % 4 === 0);
        if (idx % 2 === 1 || idx === 14 || idx === 30) playAnvilHit(now, idx % 4 === 3);
        playSpiccatoString(now, bassSeq[idx]);
        if (hornSeq[idx] > 0) playEpicHorn(now, hornSeq[idx], 0.56);
        step++;
      }, 215);
    } catch (e) {}
  };

  window.stopYggMusic = function() {
    if (actCtx && masterGain) {
      masterGain.gain.setTargetAtTime(0.0001, actCtx.currentTime, 0.08);
    }
  };

  window.setLauncherVolume = function(val01) {
    var v = Math.max(0, Math.min(1, Number(val01)));
    localStorage.setItem("yg_vol", String(v));
    if (v > 0.01 && localStorage.getItem("yg_sfx") === "false") localStorage.setItem("yg_sfx", "true");
    if (isMusicOn()) window.startYggMusic();
    else window.stopYggMusic();
  };

  // Starte Musik beim ersten Klick anywhere im Launcher
  document.addEventListener("pointerdown", function() {
    if (isMusicOn()) window.startYggMusic();
  });

  // Synchronisiere mit dem Lautsprecher-Button oben rechts
  var mb = $("btn-mute");
  if (mb) {
    var prevClick = mb.onclick;
    mb.onclick = function(ev) {
      if (prevClick) prevClick.call(this, ev);
      if (isMusicOn()) window.startYggMusic();
      else window.stopYggMusic();
    };
  }

  // Hilfsfunktion für schöne Ein/Aus-Schalter in den Einstellungen
  function mkSwitch(lbl, sub, state, onToggle) {
    var row = mk("div");
    row.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.08);";
    var txt = mk("div");
    var h = mk("div", "", lbl); h.style.cssText = "color:#f8fafc;font-weight:700;font-size:12.5px;";
    var s = mk("div", "", sub); s.style.cssText = "color:#94a3b8;font-size:11px;margin-top:2px;";
    txt.append(h, s);

    var sw = mk("button");
    sw.style.cssText = "width:44px;height:24px;border-radius:99px;border:1px solid rgba(255,255,255,0.25);cursor:pointer;position:relative;transition:0.2s;background:" + (state ? "#e5b84b" : "#1e293b") + ";";
    var knob = mk("span");
    knob.style.cssText = "position:absolute;top:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:0.2s;left:" + (state ? "22px" : "2px") + ";";
    sw.appendChild(knob);
    sw.onclick = function() { onToggle(!state); };
    row.append(txt, sw);
    return row;
  }

  // Einstellungen -> Tab "Audio & Effekte" um Ein/Aus-Schalter & Lautstärke-Regler erweitern
  var prevSettings = renderSettings;
  renderSettings = function() {
    prevSettings();
    if (settingsTab === "audio") {
      var body = $("m-body");
      var paneTop = body ? body.querySelector("div > div:nth-child(2) > div") : null;
      if (paneTop) {
        paneTop.replaceChildren();
        var de = curLang !== "en";

        // 1. Schalter: Hintergrundmusik An/Aus
        var bgmOn = localStorage.getItem("yg_bgm") !== "false";
        paneTop.appendChild(mkSwitch(
          de ? "🎵 Hintergrundmusik" : "🎵 Background Music",
          de ? "Episches Dark-Fantasy-Orchester im Launcher" : "Epic dark-fantasy orchestral soundtrack",
          bgmOn,
          function(next) {
            localStorage.setItem("yg_bgm", String(next));
            if (next) {
              localStorage.setItem("yg_sfx", "true");
              window.startYggMusic();
            } else {
              window.stopYggMusic();
            }
            renderSettings();
          }
        ));

        // 2. Schalter: UI-Klick-Soundeffekte An/Aus
        var sfxOn = localStorage.getItem("yg_sfx") !== "false";
paneTop.appendChild(mkSwitch(
de ? "🔔 UI-Runenklänge" : "🔔 UI Rune Sound Effects",
de ? "Akustisches Feedback bei Klicks & Spielstart" : "Acoustic feedback on clicks & launch",
sfxOn,
function(next) {
localStorage.setItem("yg_sfx", String(next));
if (!next) window.stopYggMusic();
else if (localStorage.getItem("yg_bgm") !== "false") window.startYggMusic();
renderSettings();
}
));
// 3. Stufenloser Lautstärke-Regler
var row = mk("div");
row.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.08);";
var lbl = mk("span", "", de ? "🎚 Gesamtlautstärke" : "🎚 Master Volume");
lbl.style.cssText = "color:#f8fafc;font-weight:700;font-size:12.5px;";
var ctrl = mk("div");
ctrl.style.cssText = "display:flex;align-items:center;gap:10px;";
var pct = mk("span", "", Math.round(getVol() * 100) + "%");
pct.style.cssText = "color:#ffe082;font-weight:800;font-size:12px;min-width:38px;text-align:right;";
var slider = document.createElement("input");
slider.type = "range";
slider.min = "0";
slider.max = "100";
slider.value = String(Math.round(getVol() * 100));
slider.className = "ygg-slider";
slider.oninput = function() {
pct.textContent = slider.value + "%";
window.setLauncherVolume(Number(slider.value) / 100);
};
ctrl.append(slider, pct);
row.append(lbl, ctrl);
paneTop.appendChild(row);
}
}
};
// Subtile Weltenbaum-Goldpartikel auf .stage
var stage = document.querySelector(".stage");
if (stage && !$("ygg-particles")) {
var cvs = document.createElement("canvas");
cvs.id = "ygg-particles";
stage.prepend(cvs);
var pCtx = cvs.getContext("2d");
var pts = new Array();
for (var p = 0; p < 28; p++) {
pts.push({
x: Math.random() * 1000,
y: Math.random() * 600,
r: 1 + Math.random() * 2.1,
vx: (Math.random() - 0.5) * 0.25,
vy: -0.15 - Math.random() * 0.35,
a: 0.25 + Math.random() * 0.55
});
}
function animParticles() {
if (cvs.width !== stage.clientWidth || cvs.height !== stage.clientHeight) {
cvs.width = stage.clientWidth;
cvs.height = stage.clientHeight;
}
pCtx.clearRect(0, 0, cvs.width, cvs.height);
for (var i = 0; i < pts.length; i++) {
var pt = pts[i];
pt.x += pt.vx;
pt.y += pt.vy;
if (pt.y < -10) { pt.y = cvs.height + 10; pt.x = Math.random() * cvs.width; }
if (pt.x < -10) pt.x = cvs.width + 10;
if (pt.x > cvs.width + 10) pt.x = -10;
pCtx.beginPath();
pCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
pCtx.fillStyle = "rgba(255, 224, 130, " + pt.a + ")";
pCtx.fill();
}
requestAnimationFrame(animParticles);
}
requestAnimationFrame(animParticles);
}
})();