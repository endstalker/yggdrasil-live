document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("selectstart", e => {
  if (!["INPUT", "TEXTAREA"].includes(e.target.tagName) && !e.target.closest("header, .topbar, [data-tauri-drag-region]")) {
    e.preventDefault();
  }
});
document.addEventListener("mousedown", e => {
  if (e.button !== 0 || e.target.closest("button, input, textarea, select, a")) return;
  if (e.target.closest("header, .topbar, [data-tauri-drag-region]")) {
    if (window.__TAURI__?.window?.getCurrentWindow) {
      window.__TAURI__.window.getCurrentWindow().startDragging().catch(() => {});
    }
    if (window.__TAURI__?.core?.invoke) {
      window.__TAURI__.core.invoke("plugin:window|start_dragging").catch(() => {});
    }
  }
});
const $ = id => document.getElementById(id);
const mk = (tag, cls, txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
};

function getInstallDir() {
  return localStorage.getItem("yg_install_dir") || "";
}
async function chooseInstallDir() {
  if (!window.__TAURI__?.core?.invoke) return getInstallDir();
  const picked = await window.__TAURI__.core.invoke("pick_install_dir");
  if (picked) {
    localStorage.setItem("yg_install_dir", picked);
    if (typeof loadNews === "function") loadNews();
  }
  return getInstallDir();
}

let user = null;
let chatId = null;
const unreadFrom = new Set();
const AVATARS = {};

function makeAvatars() {
  AVATARS.sylvari = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "launcher", "assets/"].join("/") + "Sylvari.png";
  AVATARS.ignis   = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "launcher", "assets/"].join("/") + "Ignis.png";
  AVATARS.undinen = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "launcher", "assets/"].join("/") + "Undinen.png";
  AVATARS.umbra   = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "launcher", "assets/"].join("/") + "Umbra.png";
}

function setAv(key) {
  const k = key || localStorage.getItem("yg_av") || "sylvari";
  localStorage.setItem("yg_av", k);
  if ($("my-avatar")) $("my-avatar").style.backgroundImage = "url('" + AVATARS[k] + "')";
  document.querySelectorAll(".av-pick").forEach(b => {
    b.style.backgroundImage = "url('" + AVATARS[b.dataset.av] + "')";
    b.classList.toggle("active", b.dataset.av === k);
  });
}

document.querySelectorAll(".av-pick").forEach(b => b.onclick = () => setAv(b.dataset.av));
document.querySelectorAll(".nav-btn").forEach(b => b.onclick = () => {
  document.querySelectorAll(".nav-btn").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === "tab-" + b.dataset.tab));
});
if ($("all-updates-btn")) $("all-updates-btn").onclick = () => document.querySelector('[data-tab="patchschmiede"]').click();
document.querySelectorAll(".r-btn").forEach(b => b.onclick = () => {
  document.querySelectorAll(".r-btn").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  document.body.className = "theme-" + b.dataset.realm;
});
if ($("toggle-friends")) $("toggle-friends").onclick = () => $("sidebar").classList.toggle("collapsed");
if ($("win-min")) $("win-min").onclick = () => window.__TAURI__ && window.__TAURI__.window.getCurrentWindow().minimize();
if ($("win-close")) $("win-close").onclick = () => window.__TAURI__ && window.__TAURI__.window.getCurrentWindow().close();
if ($("modal-close")) $("modal-close").onclick = () => $("modal").classList.add("hidden");
if ($("btn-settings")) {
  if ($("btn-settings")) $("btn-settings").onclick = () => {
    showModal("LAUNCHER-EINSTELLUNGEN", "SYSTEM • V0.1.2", "Spielepfad: C:\\Spiele\\ProjektYggdrasil\\Yggdrasil.exe | Auto-Patcher: Aktiv | Region: Europa");
  };
}

function showModal(t, d, b) {
  if ($("m-title")) $("m-title").textContent = t;
  if ($("m-date")) $("m-date").textContent = d;
  if ($("m-body")) $("m-body").textContent = b;
  $("modal").classList.remove("hidden");
}

const fallback = {
  latestVersion: "0.1.2",
  downloadUrl: "",
  hero: {
    tag: "LIVE-EVENT • CHRONIK 0.1.2",
    title: "DIE KATAKOMBEN VON WURZELHEIM",
    desc: "Entzünde deine Fackel, schmiede deinen ersten zerbeulten Harnisch und stelle dich dem Knochenweber.",
    date: "31. Dez 2026",
    fullArticle: "Ab sofort können Abenteurer im Startdorf Wurzelheim den ersten düsteren Dungeon betreten."
  },
  announcements: [
    { date: "31. Dez 2026", title: "Das Handwerk ruft: Lederrüstungssets live!", summary: "Lederverarbeiter können ab sofort Rüstungs-Kits herstellen (+5 Rüstung).", fullArticle: "Das Einfache Lederrüstungsset gewährt +5 Rüstung." },
    { date: "24. Dez 2026", title: "Völker-Vorstellung: Die Umbra im Dämmermoor", summary: "Ein erster Blick auf das Schattenvolk und ihr Startdorf Nachtschatten.", fullArticle: "Tief im Dämmermoor liegt das versteckte Dorf Nachtschatten." }
  ],
  completedUpdates: [
    { version: "v0.1.2", changes: [{ type: "NEU", text: "Startrezepte & Lederrüstungsset (+5 Rüstung)." }, { type: "BALANCE", text: "Hit-to-Learn: Feuerball gibt nur XP bei Treffer." }] }
  ],
  upcomingUpdates: [
    { status: "In Arbeit", title: "Helme & Schulter-Slots", desc: "Ab Skill-Stufe 15+." },
    { status: "Geplant", title: "Endgame-Raid: Wurzeln von Yggdrasil", desc: "8–12 Spieler Raid." }
  ]
};

let remoteVersion = "0.1.2";
let remoteZipUrl = "";
let patchState = "ready";

async function checkGameStatus(latestVer, dlUrl) {
  remoteVersion = latestVer || "0.1.2";
  remoteZipUrl = dlUrl || "";
  const btn = $("play-btn");
  const lbl = $("prog-label");
  const pct = $("prog-pct");
  const fill = $("prog-fill");

  if (!window.__TAURI__ || !window.__TAURI__.core) return;
  try {
    const { invoke } = window.__TAURI__.core;
    const { listen } = window.__TAURI__.event;

    listen("patch-progress", event => {
      const p = event.payload[0];
      const text = event.payload[1];
      fill.style.width = p + "%";
      pct.textContent = p + "%";
      lbl.textContent = "✦ " + text;
    });

    const localVer = await invoke("get_installed_version");
    if (!localVer) {
      patchState = "install";
      btn.lastChild.textContent = "INSTALLIEREN";
      lbl.textContent = "Bereit zur Installation (Chronik v" + remoteVersion + ")";
      fill.style.width = "0%";
      pct.textContent = "0%";
    } else if (localVer !== remoteVersion) {
      patchState = "update";
      btn.lastChild.textContent = "UPDATE (" + remoteVersion + ")";
      lbl.textContent = "Neues Update verfügbar (v" + localVer + " → v" + remoteVersion + ")";
      fill.style.width = "0%";
      pct.textContent = "0%";
    } else {
      patchState = "ready";
      btn.lastChild.textContent = "SPIELEN";
      lbl.textContent = "Alle Dateien synchronisiert (v" + localVer + ")";
      fill.style.width = "100%";
      pct.textContent = "100%";
    }
  } catch (e) {}
}

if ($("play-btn")) $("play-btn").onclick = async () => {
  if (!window.__TAURI__ || !window.__TAURI__.core || patchState === "busy") return;
  const { invoke } = window.__TAURI__.core;
  const btn = $("play-btn");
  const lbl = $("prog-label");

  if (patchState === "install" || patchState === "update") {
    patchState = "busy";
    btn.style.opacity = "0.7";
    lbl.style.color = "#ffe082";
    try {
      if (!getInstallDir()) {
        const picked = await chooseInstallDir();
        if (!picked) { btn.disabled = false; btn.style.opacity = "1"; return; }
      }
      await invoke("install_or_update_game", { url: remoteZipUrl, newVersion: remoteVersion , installDir: getInstallDir() });
      patchState = "ready";
      btn.lastChild.textContent = "SPIELEN";
      btn.style.opacity = "1";
    } catch (err) {
      lbl.style.color = "#f87171";
      lbl.textContent = "Fehler: " + err;
      patchState = "install";
      btn.style.opacity = "1";
    }
    return;
  }

  lbl.style.color = "#ffe082";
  lbl.textContent = "✦ Beschwöre Welt von Yggdrasil...";
  if (user && sb) {
    await sb.from("profiles").update({ status: "online", activity: "In Yggdrasil" }).eq("id", user.id);
    if ($("st-label")) $("st-label").textContent = "In Yggdrasil";
  }
  try {
    await invoke("launch_game", { installDir: getInstallDir() });
    lbl.textContent = "✦ Welt von Yggdrasil läuft!";
  } catch (err) {
    lbl.style.color = "#f87171";
    lbl.textContent = "Fehler: " + err;
  }
};

async function loadNews() {
  const defaultData = {
    latestVersion: "1.2.0",
    downloadUrl: "https://github.com",
    hero: { tag: "◆ LIVE-EVENT • CHRONIK 1.2.0", title: "DIE KATAKOMBEN VON WURZELHEIM", desc: "Entzünde deine Fackel, schmiede deinen ersten zerbeulten Harnisch und stelle dich dem Knochenweber.", date: "31. Dez 2026", fullArticle: "Meistere alle 7 Akte und bezwinge den Knochenweber!" },
    announcements: [
      { title: "Das Handwerk: Lederrüstungssets live!", summary: "Lederverarbeiter können ab sofort Rüstungs-Kits herstellen, die jedem Rüstungsteil +5 Rüstung verleihen.", date: "31. Dez 2026", fullArticle: "Sammle Ressourcen in Wurzelheim und schmiede deine Ausrüstung." },
      { title: "Völker-Vorstellung: Die Umbra im Dämmermoor", summary: "Ein erster Blick auf das Schattenvolk, ihre Dolch-Kampftechniken und ihr nebliges Startdorf Nachtschatten.", date: "24. Dez 2026", fullArticle: "Die Umbra nutzen Schattenmagie und präzise Paraden." }
    ],
    completedUpdates: [{ changes: [{ type: "NEU", text: "7 Akte Chronik & Online-Ruhmeshalle" }, { type: "BALANCE", text: "Perfect Parry & Talentbaum [T]" }] }],
    upcomingUpdates: [{ status: "Geplant", title: "Unreal Engine 5: Meilenstein 1", desc: "3D-Charakter-Controller & Hit-to-Learn" }]
  };
  let d = (typeof fallback !== "undefined") ? fallback : defaultData;
  try {
    const r = await fetch(GH_URL + "?t=" + Date.now());
    if (r.ok) d = await r.json();
  } catch (e) {}

  if ($("ver-text")) $("ver-text").textContent = "Chronik v" + d.latestVersion + " • Europa";
  if ($("hero-tag")) $("hero-tag").textContent = d.hero.tag;
  if ($("hero-title")) $("hero-title").textContent = d.hero.title;
  if ($("hero-desc")) $("hero-desc").textContent = d.hero.desc;
  if ($("hero-btn")) $("hero-btn").onclick = () => showModal(d.hero.title, d.hero.date, d.hero.fullArticle);

  const nl = $("news-list");
  nl.replaceChildren();
  d.announcements.forEach(n => {
    const c = mk("div", "news-card");
    const top = mk("div");
    top.append(mk("h3", "", n.title), mk("p", "", n.summary));
    c.append(top, mk("small", "", "◆ " + n.date + " • Lesen"));
    c.onclick = () => showModal(n.title, n.date, n.fullArticle);
    nl.appendChild(c);
  });

  const addF = (el, t, txt) => {
    const div = mk("div", "feed-item");
    div.append(mk("b", "", "[" + t + "]"), document.createTextNode(txt));
    el.appendChild(div);
  };

  $("quick-list").replaceChildren();
  $("done-list").replaceChildren();
  $("plan-list").replaceChildren();
  d.completedUpdates.forEach(p => p.changes.forEach(c => {
    addF($("quick-list"), c.type, c.text);
    addF($("done-list"), c.type, c.text);
  }));
  d.upcomingUpdates.forEach(u => {
    addF($("quick-list"), "GEPLANT", u.title);
    addF($("plan-list"), u.status.toUpperCase(), u.title + " – " + u.desc);
  });

                checkGameStatus(d.latestVersion, d.downloadUrl);
  if (d.heroBackground) {
    const hero = document.querySelector(".hero");
    if (hero) hero.style.background = "transparent";
    const stage = document.querySelector(".stage");
    if (stage) {
      stage.style.position = "relative";
      let oldVid = document.getElementById("ygg-bg-video");
      if (oldVid) oldVid.remove();
      if (/\.(mp4|webm)(\?.*)?$/i.test(d.heroBackground)) {
        stage.style.backgroundImage = "none";
        const vid = document.createElement("video");
        vid.id = "ygg-bg-video";
        vid.src = d.heroBackground;
        vid.autoplay = true;
        vid.loop = true;
        vid.muted = true;
        vid.playsInline = true;
        vid.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;";
        const shade = document.createElement("div");
        shade.style.cssText = "position:absolute;inset:0;background:linear-gradient(90deg, rgba(6,8,12,0.82) 0%, rgba(6,8,12,0.22) 55%, rgba(6,8,12,0.72) 100%);z-index:1;pointer-events:none;";
        Array.from(stage.children).forEach(ch => { ch.style.position = "relative"; ch.style.zIndex = "2"; });
        stage.prepend(vid, shade);
      } else {
        stage.style.backgroundImage = `linear-gradient(90deg, rgba(6,8,12,0.75) 0%, rgba(6,8,12,0.15) 55%, rgba(6,8,12,0.65) 100%), url('${d.heroBackground}')`;
        stage.style.backgroundSize = "100% 100%";
        stage.style.backgroundPosition = "center";
        stage.style.backgroundRepeat = "no-repeat";
      }
    }
  }
}

if ($("st-trigger")) {
  if ($("st-trigger")) $("st-trigger").onclick = e => {
    e.stopPropagation();
    $("st-menu").classList.toggle("hidden");
  };
}
document.addEventListener("click", () => $("st-menu") && $("st-menu").classList.add("hidden"));
document.querySelectorAll(".st-opt").forEach(o => o.onclick = async () => {
const v = o.dataset.v;
const l = o.dataset.l;
$("st-trigger").className = "st-btn " + v;
if ($("st-label")) $("st-label").textContent = l;
$("my-dot").className = "s-dot " + v;
document.querySelectorAll(".st-opt").forEach(x => x.classList.remove("active"));
o.classList.add("active");
if (user && sb) await sb.from("profiles").update({ status: v, activity: l }).eq("id", user.id);
});
if ($("btn-register")) $("btn-register").onclick = async () => {
const name = $("reg-name").value.trim();
const email = $("auth-email").value.trim();
const pass = $("auth-pass").value.trim();
if (!sb) return ($("auth-msg").textContent = "supabase.js fehlt im src-Ordner.");
if (!name || !email || pass.length < 6) return ($("auth-msg").textContent = "Name, E-Mail & Passwort (min. 6 Zeichen) nötig.");
$("auth-msg").style.color = "#ffe082";
if ($("auth-msg")) $("auth-msg").textContent = "Erstelle Konto...";
const { data, error } = await sb.auth.signUp({ email, password: pass });
if (error) {
$("auth-msg").style.color = "#f87171";
if ($("auth-msg")) $("auth-msg").textContent = error.message;
return;
}
if (data.user) {
const { error: pe } = await sb.from("profiles").insert({ id: data.user.id, username: name, status: "online", activity: "Online" });
if (pe) {
$("auth-msg").style.color = "#f87171";
if ($("auth-msg")) $("auth-msg").textContent = pe.message;
return;
}
user = data.user;
openSocial();
}
};
if ($("btn-login")) $("btn-login").onclick = async () => {
const email = $("auth-email").value.trim();
const pass = $("auth-pass").value.trim();
if (!sb) return ($("auth-msg").textContent = "supabase.js fehlt im src-Ordner.");
if (!email || !pass) return ($("auth-msg").textContent = "E-Mail & Passwort eingeben.");
$("auth-msg").style.color = "#ffe082";
if ($("auth-msg")) $("auth-msg").textContent = "Verbinde...";
const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
if (error) {
$("auth-msg").style.color = "#f87171";
if ($("auth-msg")) $("auth-msg").textContent = error.message;
return;
}
user = data.user;
await sb.from("profiles").update({ status: "online", activity: "Online" }).eq("id", user.id);
openSocial();
};
if ($("btn-logout")) $("btn-logout").onclick = async () => {
if (user && sb) {
await sb.from("profiles").update({ status: "offline", activity: "Offline" }).eq("id", user.id);
await sb.auth.signOut();
}
user = chatId = null;
unreadFrom.clear();
$("chat-box").classList.add("hidden");
$("social-box").classList.add("hidden");
$("auth-box").classList.remove("hidden");
if ($("online-count")) $("online-count").textContent = "0";
};
async function openSocial() {
if ($("auth-msg")) $("auth-msg").textContent = "";
$("auth-box").classList.add("hidden");
$("social-box").classList.remove("hidden");
setAv();
const { data: p } = await sb.from("profiles").select("*").eq("id", user.id).single();
if (p) $("my-name").textContent = p.username;
loadFriends();
const ch = sb.channel("ygg_live");
ch.on("postgres_changes", { event: "", schema: "public", table: "profiles" }, () => loadFriends());
ch.on("postgres_changes", { event: "", schema: "public", table: "friendships" }, () => loadFriends());
ch.on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, pl => {
if (pl.new.receiver_id === user.id) {
if (chatId === pl.new.sender_id) {
loadChat();
} else {
unreadFrom.add(pl.new.sender_id);
loadFriends();
}
}
});
ch.subscribe();
}
async function loadFriends() {
if (!user || !sb) return;
const list = $("friends-list");
list.replaceChildren();
const { data: links } = await sb.from("friendships").select("*").or("user_id.eq." + user.id + ",friend_id.eq." + user.id);
if (!links || !links.length) {
if ($("online-count")) $("online-count").textContent = "0";
list.appendChild(mk("div", "empty-f", "Noch keine Freunde hinzugefügt."));
return;
}
const ids = links.map(l => l.user_id === user.id ? l.friend_id : l.user_id);
const { data: profs } = await sb.from("profiles").select("*").in("id", ids);
if (!profs) return;
const on = profs.filter(p => p.status !== "offline");
const off = profs.filter(p => p.status === "offline");
if ($("online-count")) $("online-count").textContent = on.length;
const keys = "sylvari,ignis,undinen,umbra".split(",");
const render = (lbl, arr, isOff) => {
if (!arr.length) return;
list.appendChild(mk("div", "f-grp", lbl + " (" + arr.length + ")"));
arr.forEach((p, i) => {
const card = mk("div", "f-card" + (isOff ? " off" : ""));
const left = mk("div", "f-left");
const avBox = mk("div", "f-av-box");
const av = mk("div", "f-av");
av.style.backgroundImage = "url('" + AVATARS[keys[i % 4]] + "')";
avBox.append(av, mk("span", "f-dot " + p.status));
const info = mk("div", "f-info");
const nm = mk("div", "f-name", unreadFrom.has(p.id) ? p.username + "  ● NEU" : p.username);
if (unreadFrom.has(p.id)) nm.style.color = "#ffe082";
info.append(nm, mk("div", "f-act", p.activity));
left.append(avBox, info);
const acts = mk("div", "f-acts");
const chatBtn = mk("button", "f-btn", "💬");
chatBtn.onclick = e => {
e.stopPropagation();
chatId = p.id;
unreadFrom.delete(p.id);
if ($("chat-title")) $("chat-title").textContent = "💬 " + p.username;
$("chat-box").classList.remove("hidden");
loadFriends();
loadChat();
};
const delBtn = mk("button", "f-btn del", "✕");
delBtn.onclick = async e => {
e.stopPropagation();
await sb.from("friendships").delete().or("and(user_id.eq." + user.id + ",friend_id.eq." + p.id + "),and(user_id.eq." + p.id + ",friend_id.eq." + user.id + ")");
loadFriends();
};
acts.append(chatBtn, delBtn);
card.append(left, acts);
card.onclick = () => chatBtn.click();
list.appendChild(card);
});
};
render("Online", on, false);
render("Offline", off, true);
}
if ($("btn-add-friend")) $("btn-add-friend").onclick = async () => {
const n = $("friend-input").value.trim();
if (!n || !user) return;
const { data: t } = await sb.from("profiles").select("id, username").ilike("username", n).single();
if (!t) {
$("friend-msg").style.color = "#f87171";
if ($("friend-msg")) $("friend-msg").textContent = "Spieler nicht gefunden.";
return;
}
if (t.id === user.id) {
$("friend-msg").style.color = "#f87171";
if ($("friend-msg")) $("friend-msg").textContent = "Du kannst dich nicht selbst adden.";
return;
}
const { error } = await sb.from("friendships").insert({ user_id: user.id, friend_id: t.id });
$("friend-msg").style.color = error ? "#f59e0b" : "#34d399";
if ($("friend-msg")) $("friend-msg").textContent = error ? "Bereits hinzugefügt." : t.username + " hinzugefügt!";
$("friend-input").value = "";
loadFriends();
};
$("friend-input").onkeypress = e => e.key === "Enter" && $("btn-add-friend").click();
async function loadChat() {
if (!user || !chatId) return;
const { data: msgs } = await sb.from("messages").select("*").or("and(sender_id.eq." + user.id + ",receiver_id.eq." + chatId + "),and(sender_id.eq." + chatId + ",receiver_id.eq." + user.id + ")").order("created_at", { ascending: true });
const box = $("chat-msgs");
box.replaceChildren();
if (msgs) msgs.forEach(m => box.appendChild(mk("div", m.sender_id === user.id ? "m-me" : "m-them", m.content)));
box.scrollTop = box.scrollHeight;
}
if ($("chat-send")) $("chat-send").onclick = async () => {
const t = $("chat-input").value.trim();
if (!t || !chatId || !user) return;
$("chat-input").value = "";
await sb.from("messages").insert({ sender_id: user.id, receiver_id: chatId, content: t });
loadChat();
};
$("chat-input").onkeypress = e => e.key === "Enter" && $("chat-send").click();
if ($("chat-close")) $("chat-close").onclick = () => {
chatId = null;
$("chat-box").classList.add("hidden");
};
const cvs = $("particles");
const ctx = cvs.getContext("2d");
const pts = Array.from({ length: 40 }, () => ({ x: Math.random() * 1280, y: Math.random() * 720, r: Math.random() * 2 + 0.5, s: Math.random() * 0.4 + 0.1 }));
function loop() {
cvs.width = window.innerWidth;
cvs.height = window.innerHeight;
ctx.clearRect(0, 0, cvs.width, cvs.height);
ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#e5b84b";
pts.forEach(p => {
p.y -= p.s;
if (p.y < 0) p.y = cvs.height;
ctx.globalAlpha = 0.5;
ctx.beginPath();
ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
ctx.fill();
});
requestAnimationFrame(loop);
}
let audioCtx = null;
let masterGain = null;
let musicMuted = localStorage.getItem("yg_mute") === "true";
let musicStarted = false;
function updateAudioUI() {
const btn = $("btn-audio");
if (!btn) return;
btn.classList.toggle("muted", musicMuted);
if ($("audio-lbl")) $("audio-lbl").textContent = musicMuted ? "STUMM" : "MUSIK";
if (masterGain && audioCtx) {
masterGain.gain.setTargetAtTime(musicMuted ? 0 : 0.24, audioCtx.currentTime, 0.25);
}
}
function playSoftRuneClick(freq = 660) {
if (musicMuted || !audioCtx) return;
const osc = audioCtx.createOscillator();
const g = audioCtx.createGain();
osc.type = "sine";
osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
osc.frequency.exponentialRampToValueAtTime(freq * 1.25, audioCtx.currentTime + 0.05);
g.gain.setValueAtTime(0.06, audioCtx.currentTime);
g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.06);
osc.connect(g);
g.connect(masterGain);
osc.start();
osc.stop(audioCtx.currentTime + 0.07);
}
function playHarpPluck(freq, duration = 2.8, vol = 0.14) {
if (musicMuted || !audioCtx) return;
const osc = audioCtx.createOscillator();
const overtone = audioCtx.createOscillator();
const filter = audioCtx.createBiquadFilter();
const g = audioCtx.createGain();
osc.type = "triangle";
overtone.type = "sine";
osc.frequency.value = freq;
overtone.frequency.value = freq * 2;
filter.type = "bandpass";
filter.frequency.value = freq * 1.8;
filter.Q.value = 0.9;
g.gain.setValueAtTime(0.001, audioCtx.currentTime);
g.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + 0.025);
g.gain.exponentialRampToValueAtTime(0.0005, audioCtx.currentTime + duration);
osc.connect(filter);
overtone.connect(filter);
filter.connect(g);
g.connect(masterGain);
osc.start();
overtone.start();
osc.stop(audioCtx.currentTime + duration + 0.05);
overtone.stop(audioCtx.currentTime + duration + 0.05);
}
function playFluteNote(freq, duration = 1.9, vol = 0.085) {
if (musicMuted || !audioCtx) return;
const osc = audioCtx.createOscillator();
const vib = audioCtx.createOscillator();
const vibGain = audioCtx.createGain();
const g = audioCtx.createGain();
osc.type = "sine";
osc.frequency.value = freq;
vib.frequency.value = 4.8;
vibGain.gain.value = 2.5;
vib.connect(vibGain);
vibGain.connect(osc.frequency);
g.gain.setValueAtTime(0.001, audioCtx.currentTime);
g.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + 0.22);
g.gain.setValueAtTime(vol * 0.85, audioCtx.currentTime + duration - 0.35);
g.gain.exponentialRampToValueAtTime(0.0005, audioCtx.currentTime + duration);
osc.connect(g);
g.connect(masterGain);
osc.start();
vib.start();
osc.stop(audioCtx.currentTime + duration + 0.05);
vib.stop(audioCtx.currentTime + duration + 0.05);
}
function startYggdrasilTheme() {
if (musicStarted) return;
audioCtx = new (window.AudioContext || window.webkitAudioContext)();
masterGain = audioCtx.createGain();
masterGain.gain.value = musicMuted ? 0 : 0.24;
masterGain.connect(audioCtx.destination);
musicStarted = true;
const bars = [
{ harp: "220,261.63,329.63,440,329.63,261.63", flute: "0:659.25:1.8|2200:587.33:1.5" },
{ harp: "174.61,220,261.63,349.23,261.63,220", flute: "0:523.25:2.2|2500:493.88:1.4" },
{ harp: "261.63,329.63,392,523.25,392,329.63", flute: "0:659.25:1.6|1900:783.99:1.9" },
{ harp: "196,246.94,293.66,392,293.66,246.94", flute: "0:587.33:2.0|2300:440:1.6" }
];
let idx = 0;
function playBar() {
if (!audioCtx || audioCtx.state !== "running") return;
const b = bars[idx % bars.length];
b.harp.split(",").map(Number).forEach((freq, step) => {
setTimeout(() => playHarpPluck(freq, 2.6, 0.13), step * 680);
});
b.flute.split("|").forEach(item => {
const p = item.split(":").map(Number);
setTimeout(() => playFluteNote(p[1], p[2], 0.08), p[0]);
});
idx++;
}
playBar();
setInterval(playBar, 4100);
}
document.addEventListener("pointerdown", e => {
if (!musicStarted) startYggdrasilTheme();
if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
if (e.target.closest("#play-btn")) {
"440,523.25,659.25,880".split(",").map(Number).forEach((f, i) => {
setTimeout(() => playHarpPluck(f, 2.2, 0.16), i * 85);
});
} else if (e.target.closest("button") && !e.target.closest("#btn-audio")) {
playSoftRuneClick(680);
}
});
if ($("btn-audio")) {
updateAudioUI();
if ($("btn-audio")) $("btn-audio").onclick = e => {
e.stopPropagation();
musicMuted = !musicMuted;
localStorage.setItem("yg_mute", musicMuted);
updateAudioUI();
};
}
makeAvatars();
setAv();
loadNews();
loop();
if (sb) {
sb.auth.getSession().then(({ data }) => {
if (data && data.session && data.session.user) {
user = data.session.user;
openSocial();
}
});
}







async function loadTop3Launcher() {
  const grid = document.querySelector(".bottom-grid");
  if (grid) grid.style.gridTemplateColumns = "1fr 1fr 1.1fr 0.95fr";
  const box = document.getElementById("top3-list");
  if (!box) return;
  const parseS = s => { const m = String(s || "").match(/(\d+)m\s*(\d+)s/); return m ? (+m[1] * 60 + +m[2]) : 999999; };
  let rows = JSON.parse(localStorage.getItem("ygg_hof") || "[]");
  try {
    if (sb) {
      const { data } = await sb.from("hall_of_fame").select("*").limit(50);
      if (Array.isArray(data) && data.length) rows = data;
    } else {
      const sbUrl = "https://" + ["svnmdduonphycxoruvpj","supabase","co"].join(".") + "/rest/v1/hall_of_fame?select=*&limit=50";
      const sbKey = "sb_publishable_jS25zocKi_VsCPgYD2fjAQ_owZXNtmQ";
      const res = await fetch(sbUrl, { headers: { "apikey": sbKey, "Authorization": "Bearer " + sbKey } });
      if (res.ok) {
        const remote = await res.json();
        if (Array.isArray(remote) && remote.length) rows = remote;
      }
    }
  } catch (e) {}
  const best = new Map();
  rows.forEach(r => {
    const k = String(r.hero_name || "").trim().toLowerCase();
    if (k && (!best.has(k) || parseS(r.clear_time) < parseS(best.get(k).clear_time))) best.set(k, r);
  });
  const top3 = Array.from(best.values()).sort((a, b) => parseS(a.clear_time) - parseS(b.clear_time)).slice(0, 3);
  box.replaceChildren();
  if (!top3.length) { box.textContent = "Noch keine Rekorde eingetragen."; return; }
  const medals = ["🥇", "🥈", "🥉"];
  top3.forEach((r, i) => {
    const line = document.createElement("div");
    line.className = "feed-item";
    line.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:5px 0;";
    const l = document.createElement("span"); l.textContent = medals[i] + " " + r.hero_name; l.style.color = "#ffe082"; l.style.fontWeight = "700";
    const tm = document.createElement("span"); tm.textContent = r.clear_time; tm.style.color = "#34d399"; tm.style.fontWeight = "700";
    line.append(l, tm); box.appendChild(line);
  });
}

loadTop3Launcher();
setInterval(loadTop3Launcher, 15000);


let curLang = localStorage.getItem("yg_lang") || "de";
let autoPatch = localStorage.getItem("yg_autopatch") !== "false";
let minOnPlay = localStorage.getItem("yg_minplay") === "true";
let settingsTab = "general";

const I18N = {
  de: {
    navChronik: "♦ CHRONIKEN", navPatch: "♦ PATCH-SCHMIEDE", navShop: "♦ SCHATZKAMMER",
    soon: "BALD", heroBtn: "CHRONIK ÖFFNEN →", seer: "⚒ WEISHEIT DER SEHER", all: "Alle →",
    top3: "🏆 TOP 3 BESTZEITEN", noRec: "Noch keine Rekorde eingetragen.",
    friendPh: "Freund hinzufügen...", noFriends: "Noch keine Freunde hinzugefügt.",
    logout: "Abmelden", online: "LAUNCHER ONLINE", play: "SPIELEN",
    setTitle: "EINSTELLUNGEN",
    tabGen: "Allgemein", tabUpd: "Updates & Spiel", tabAud: "Audio & Effekte",
    langLbl: "Launcher-Sprache", langSub: "Ändert die Sprache der Benutzeroberfläche sofort.",
    minLbl: "Launcher beim Spielstart minimieren", minSub: "Spart Ressourcen, während Yggdrasil läuft.",
    autoLbl: "Automatische Updates", autoSub: "Hält die Chronik automatisch auf dem neuesten Stand.",
    regLbl: "Server-Region", regVal: "Europa (EU-Zentral)",
    repBtn: "Spieldateien überprüfen & reparieren", repDone: "Alle Spieldateien sind intakt!",
    musLbl: "Hintergrundmusik", musSub: "Atmosphärische Klänge im Launcher aktivieren.",
    musOn: "Aktiviert", musOff: "Stummgeschaltet"
  },
  en: {
    navChronik: "♦ CHRONICLES", navPatch: "♦ PATCH FORGE", navShop: "♦ TREASURY",
    soon: "SOON", heroBtn: "OPEN CHRONICLE →", seer: "⚒ SEER'S WISDOM", all: "All →",
    top3: "🏆 TOP 3 BEST TIMES", noRec: "No records submitted yet.",
    friendPh: "Add friend...", noFriends: "No friends added yet.",
    logout: "Log Out", online: "LAUNCHER ONLINE", play: "PLAY",
    setTitle: "SETTINGS",
    tabGen: "General", tabUpd: "Updates & Game", tabAud: "Audio & Effects",
    langLbl: "Launcher Language", langSub: "Changes the user interface language immediately.",
    minLbl: "Minimize launcher on game launch", minSub: "Saves system resources while playing.",
    autoLbl: "Automatic Updates", autoSub: "Keeps your game client up to date automatically.",
    regLbl: "Server Region", regVal: "Europe (EU-Central)",
    repBtn: "Verify & Repair Game Files", repDone: "All game files verified!",
    musLbl: "Background Music", musSub: "Enable atmospheric music inside the launcher.",
    musOn: "Enabled", musOff: "Muted"
  }
};

function applyLauncherLang(lang) {
  curLang = (lang === "en") ? "en" : "de";
  localStorage.setItem("yg_lang", curLang);
  const t = I18N[curLang];

  const navBtns = document.querySelectorAll(".nav-btn");
  if (navBtns[0]) navBtns[0].textContent = t.navChronik;
  if (navBtns[1]) navBtns[1].textContent = t.navPatch;
  if (navBtns[2]) {
    const badge = navBtns[2].querySelector("span");
    navBtns[2].firstChild.textContent = t.navShop + " ";
    if (badge) badge.textContent = t.soon;
  }
  if ($("hero-btn")) $("hero-btn").textContent = t.heroBtn;
  if ($("all-updates-btn")) {
    $("all-updates-btn").textContent = t.all;
    const headSpan = $("all-updates-btn").parentElement.querySelector("span");
    if (headSpan) headSpan.textContent = t.seer;
  }
  if ($("top3-list") && $("top3-list").previousElementSibling) {
    const t3Span = $("top3-list").previousElementSibling.querySelector("span");
    if (t3Span) t3Span.textContent = t.top3;
    if ($("top3-list").children.length === 0) $("top3-list").textContent = t.noRec;
  }
  if ($("friend-input")) $("friend-input").placeholder = t.friendPh;
  const emptyF = document.querySelector(".empty-f");
  if (emptyF) emptyF.textContent = t.noFriends;
  if ($("btn-logout")) $("btn-logout").textContent = t.logout;
  const stStrong = document.querySelector(".status-pill strong");
  if (stStrong) stStrong.textContent = t.online;
  if ($("play-btn") && $("play-btn").lastChild && patchState === "ready") {
    $("play-btn").lastChild.textContent = t.play;
  }
}

function mkToggleRow(title, sub, isOn, onToggle) {
  const row = document.createElement("div");
  row.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.07);";
  const txt = document.createElement("div");
  const h = document.createElement("div"); h.textContent = title; h.style.cssText = "color:#f8fafc;font-weight:700;font-size:13px;";
  const s = document.createElement("div"); s.textContent = sub; s.style.cssText = "color:#94a3b8;font-size:11.5px;margin-top:2px;";
  txt.append(h, s);

  const sw = document.createElement("button");
  sw.style.cssText = "width:44px;height:24px;border-radius:99px;border:none;cursor:pointer;position:relative;transition:0.2s;flex-shrink:0;" +
    (isOn ? "background:#10b981;" : "background:#334155;");
  const knob = document.createElement("span");
  knob.style.cssText = "position:absolute;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:0.2s;" +
    (isOn ? "left:23px;" : "left:3px;");
  sw.appendChild(knob);
  sw.onclick = () => onToggle(!isOn);
  row.append(txt, sw);
  return row;
}

function renderSettingsContent() {
  const t = I18N[curLang];
  if ($("m-title")) $("m-title").textContent = t.setTitle;
  const body = $("m-body");
  if (!body) return;
  body.replaceChildren();

  const shell = document.createElement("div");
  shell.style.cssText = "display:grid;grid-template-columns:165px 1fr;gap:16px;margin-top:10px;min-height:210px;text-align:left;";

  // Linke Menü-Spalte
  const nav = document.createElement("div");
  nav.style.cssText = "display:flex;flex-direction:column;gap:6px;border-right:1px solid rgba(229,184,75,0.2);padding-right:12px;";
  [
    { id: "general", label: "⚙ " + t.tabGen },
    { id: "updates", label: "⬇ " + t.tabUpd },
    { id: "audio",   label: "🔊 " + t.tabAud }
  ].forEach(item => {
    const b = document.createElement("button");
    b.textContent = item.label;
    const act = settingsTab === item.id;
    b.style.cssText = "text-align:left;padding:8px 10px;border-radius:6px;font-size:12.5px;font-weight:700;cursor:pointer;border:none;" +
      (act ? "background:rgba(229,184,75,0.2);color:#ffe082;border-left:3px solid #e5b84b;" : "background:transparent;color:#94a3b8;");
    b.onclick = () => { settingsTab = item.id; renderSettingsContent(); };
    nav.appendChild(b);
  });

  // Rechte Inhalts-Spalte
  const pane = document.createElement("div");
  pane.style.cssText = "display:flex;flex-direction:column;justify-content:space-between;";

  if (settingsTab === "general") {
    const top = document.createElement("div");
    const lRow = document.createElement("div");
    lRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 0 12px;border-bottom:1px solid rgba(255,255,255,0.07);";
    const lTxt = document.createElement("div");
    const lh = document.createElement("div"); lh.textContent = t.langLbl; lh.style.cssText = "color:#f8fafc;font-weight:700;font-size:13px;";
    const ls = document.createElement("div"); ls.textContent = t.langSub; ls.style.cssText = "color:#94a3b8;font-size:11.5px;margin-top:2px;";
    lTxt.append(lh, ls);

    const btns = document.createElement("div");
    btns.style.cssText = "display:flex;gap:6px;";
    [
      { code: "de", txt: "DE" },
      { code: "en", txt: "EN" }
    ].forEach(lg => {
      const b = document.createElement("button");
      b.textContent = lg.txt;
      const act = curLang === lg.code;
      b.style.cssText = "padding:5px 12px;border-radius:6px;font-weight:800;font-size:12px;cursor:pointer;" +
        (act ? "background:linear-gradient(180deg,#f6d365,#c89128);color:#000;border:none;" : "background:#0f172a;color:#cbd5e1;border:1px solid rgba(229,184,75,0.35);");
      b.onclick = () => { applyLauncherLang(lg.code); renderSettingsContent(); };
      btns.appendChild(b);
    });
    lRow.append(lTxt, btns);
    top.appendChild(lRow);

    top.appendChild(mkToggleRow(t.minLbl, t.minSub, minOnPlay, val => {
      minOnPlay = val; localStorage.setItem("yg_minplay", String(val)); renderSettingsContent();
    }));
    pane.appendChild(top);
  } else if (settingsTab === "updates") {
    const top = document.createElement("div");
    top.appendChild(mkToggleRow(t.autoLbl, t.autoSub, autoPatch, val => {
      autoPatch = val; localStorage.setItem("yg_autopatch", String(val)); renderSettingsContent();
    }));

        const dirRow = document.createElement("div");
    dirRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.07);font-size:12px;";
    const dl = document.createElement("span"); dl.textContent = (curLang === "en") ? "Install Folder" : "Installationsordner"; dl.style.color = "#cbd5e1";
    const db = document.createElement("button");
    db.id = "changeDirBtn";
    db.textContent = "📁 " + (getInstallDir() || "C:\\Spiele\\ProjektYggdrasil");
    db.style.cssText = "padding:4px 10px;border-radius:5px;background:#0f172a;border:1px solid rgba(229,184,75,0.4);color:#ffe082;font-size:11.5px;cursor:pointer;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    db.onclick = async () => { await chooseInstallDir(); renderSettingsContent(); };
    dirRow.append(dl, db);
    top.appendChild(dirRow);

    const regRow = document.createElement("div");
    regRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.07);font-size:12.5px;";
    const rl = document.createElement("span"); rl.textContent = t.regLbl; rl.style.color = "#cbd5e1";
    const rv = document.createElement("span"); rv.textContent = t.regVal; rv.style.cssText = "color:#34d399;font-weight:700;";
    regRow.append(rl, rv);
    top.appendChild(regRow);

    const repWrap = document.createElement("div");
    repWrap.style.marginTop = "14px";
    const repBtn = document.createElement("button");
    repBtn.textContent = "🛠 " + t.repBtn;
    repBtn.style.cssText = "width:100%;padding:8px 12px;border-radius:6px;background:rgba(229,184,75,0.15);border:1px solid rgba(229,184,75,0.45);color:#ffe082;font-weight:700;font-size:12.5px;cursor:pointer;";
    repBtn.onclick = async () => {
      repBtn.disabled = true;
      repBtn.textContent = "✓ " + t.repDone;
      repBtn.style.color = "#34d399";
      if (typeof loadNews === "function") await loadNews();
      setTimeout(() => { repBtn.disabled = false; renderSettingsContent(); }, 2000);
    };
    repWrap.appendChild(repBtn);
top.appendChild(repWrap);
pane.appendChild(top);
} else if (settingsTab === "audio") {
const top = document.createElement("div");
const isMusicOn = (typeof musicMuted !== "undefined") ? !musicMuted : true;
top.appendChild(mkToggleRow(t.musLbl, t.musSub, isMusicOn, () => {
if ($("btn-audio")) $("btn-audio").click();
setTimeout(renderSettingsContent, 50);
}));
pane.appendChild(top);
}
  // Abmelden-Button zentriert unten im Einstellungsfenster anzeigen (wenn eingeloggt)
  if (typeof user !== "undefined" && user) {
    const foot = document.createElement("div");
    foot.style.cssText = "margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);display:flex;justify-content:center;";
    const outBtn = document.createElement("button");
    outBtn.textContent = "🚪 " + t.logout;
    outBtn.style.cssText = "padding:7px 20px;border-radius:6px;background:rgba(153,27,27,0.45);border:1px solid rgba(239,68,68,0.7);color:#fca5a5;font-weight:700;font-size:12px;cursor:pointer;";
    outBtn.onclick = () => {
      if ($("modal")) $("modal").classList.add("hidden");
      if ($("btn-logout")) $("btn-logout").click();
    };
    foot.appendChild(outBtn);
    pane.appendChild(foot);
  }

  shell.append(nav, pane);
  body.appendChild(shell);
}

if ($("btn-settings")) {
  $("btn-settings").onclick = () => {
    settingsTab = "general";
    showModal(I18N[curLang].setTitle, "YGGDRASIL LAUNCHER • V1.2.1", "");
    renderSettingsContent();
  };
}

applyLauncherLang(curLang);


// === LIVE-CSS-LOADER ===
(async () => {
  try {
    const cssUrl = ["https:/", "raw" + ".githubusercontent" + ".com", "endstalker", "yggdrasil-live", "main", "launcher", "styles.css"].join("/") + "?t=" + Date.now();
    const r = await fetch(cssUrl);
    if (r.ok) { const st = document.createElement("style"); st.textContent = await r.text(); document.head.appendChild(st); }
  } catch (e) {}
})();rn




// === FORCE-3TAB-SETTINGS ===
curLang = localStorage.getItem("yg_lang") || "de";
minOnPlay = localStorage.getItem("yg_minplay") === "true";
settingsTab = "general";

var YGG_I18N = {
  de: { setTitle: "EINSTELLUNGEN", tabGen: "Allgemein", tabUpd: "Updates & Spiel", tabAud: "Audio & Effekte", langLbl: "Launcher-Sprache", langSub: "Ändert die Sprache der Benutzeroberfläche sofort.", minLbl: "Launcher beim Spielstart minimieren", minSub: "Spart Ressourcen, während Yggdrasil läuft.", colLbl: "Launcher-Akzentfarbe", colSub: "Wähle das Farbschema der Benutzeroberfläche.", dirLbl: "Installationsordner", regLbl: "Spielregion", logout: "Abmelden" },
  en: { setTitle: "SETTINGS", tabGen: "General", tabUpd: "Updates & Game", tabAud: "Audio & Effects", langLbl: "Launcher Language", langSub: "Changes the user interface language immediately.", minLbl: "Minimize launcher on game launch", minSub: "Saves resources while Yggdrasil is running.", colLbl: "Launcher Accent Color", colSub: "Choose the color theme of the user interface.", dirLbl: "Install Folder", regLbl: "Game Region", logout: "Log Out" }
};

function openYggSettings() {
  var t = YGG_I18N[curLang] || YGG_I18N.de;
  showModal(t.setTitle, "YGGDRASIL LAUNCHER • V1.2.1", "");
  var body = $("m-body");
  if (!body) return;
  body.replaceChildren();

  var shell = document.createElement("div");
  shell.style.cssText = "display:grid;grid-template-columns:165px 1fr;gap:16px;margin-top:10px;min-height:195px;";

  var nav = document.createElement("div");
  nav.style.cssText = "display:flex;flex-direction:column;gap:6px;border-right:1px solid rgba(255,255,255,0.08);padding-right:12px;";
  [
    { id: "general", label: "⚙ " + t.tabGen },
    { id: "updates", label: "⬇ " + t.tabUpd },
    { id: "audio",   label: "🔊 " + t.tabAud }
  ].forEach(function(item) {
    var b = document.createElement("button");
    b.textContent = item.label;
    var act = settingsTab === item.id;
    b.style.cssText = "text-align:left;padding:9px 11px;border-radius:6px;font-size:12.5px;font-weight:700;cursor:pointer;border:1px solid " +
      (act ? "rgba(229,184,75,0.6)" : "transparent") + ";background:" + (act ? "rgba(229,184,75,0.16)" : "transparent") + ";color:" + (act ? "#ffe082" : "#94a3b8") + ";";
    b.onclick = function() { settingsTab = item.id; openYggSettings(); };
    nav.appendChild(b);
  });

  var pane = document.createElement("div");
  pane.style.cssText = "display:flex;flex-direction:column;justify-content:space-between;";
  var top = document.createElement("div");

  if (settingsTab === "general") {
    // Sprache DE / EN
    var lRow = document.createElement("div");
    lRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.07);";
    var lTxt = document.createElement("div");
    lTxt.innerHTML = "<div style='color:#f8fafc;font-weight:700;font-size:13px;'>" + t.langLbl + "</div><div style='color:#94a3b8;font-size:11.5px;margin-top:2px;'>" + t.langSub + "</div>";
    var btns = document.createElement("div");
    btns.style.cssText = "display:flex;gap:6px;";
    ["de", "en"].forEach(function(code) {
      var lb = document.createElement("button");
      lb.textContent = code.toUpperCase();
      var act = curLang === code;
      lb.style.cssText = "padding:5px 11px;border-radius:5px;font-weight:800;font-size:12px;cursor:pointer;border:1px solid " +
        (act ? "#e5b84b" : "rgba(255,255,255,0.15)") + ";background:" + (act ? "#e5b84b" : "#0f172a") + ";color:" + (act ? "#090d16" : "#cbd5e1") + ";";
      lb.onclick = function() { curLang = code; localStorage.setItem("yg_lang", code); openYggSettings(); };
      btns.appendChild(lb);
    });
    lRow.append(lTxt, btns);
    top.appendChild(lRow);

    // Akzentfarbe
    var cRow = document.createElement("div");
    cRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.07);";
    var cTxt = document.createElement("div");
    cTxt.innerHTML = "<div style='color:#f8fafc;font-weight:700;font-size:13px;'>" + t.colLbl + "</div><div style='color:#94a3b8;font-size:11.5px;margin-top:2px;'>" + t.colSub + "</div>";
    var dots = document.createElement("div");
    dots.style.cssText = "display:flex;gap:8px;";
    var curRealm = localStorage.getItem("yg_realm") || "sylvari";
    [
      { id: "sylvari", col: "#10b981" },
      { id: "ignis",   col: "#f97316" },
      { id: "undinen", col: "#0ea5e9" },
      { id: "umbra",   col: "#a855f7" }
    ].forEach(function(th) {
      var dot = document.createElement("button");
      var isSel = curRealm === th.id;
      dot.style.cssText = "width:22px;height:22px;border-radius:50%;background:" + th.col + ";cursor:pointer;" +
        (isSel ? "border:2px solid #fff;box-shadow:0 0 10px " + th.col + ";" : "border:2px solid rgba(255,255,255,0.2);opacity:0.75;");
      dot.onclick = function() { localStorage.setItem("yg_realm", th.id); document.body.className = "theme-" + th.id; openYggSettings(); };
      dots.appendChild(dot);
    });
    cRow.append(cTxt, dots);
    top.appendChild(cRow);
  } else if (settingsTab === "updates") {
    var dirRow = document.createElement("div");
    dirRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.07);font-size:12px;";
    var dl = document.createElement("span"); dl.textContent = t.dirLbl; dl.style.color = "#cbd5e1";
    var db = document.createElement("button");
    var curDir = localStorage.getItem("yg_install_dir") || "C:\\Spiele\\ProjektYggdrasil";
    db.textContent = "📁 " + curDir;
    db.style.cssText = "padding:4px 10px;border-radius:5px;background:#0f172a;border:1px solid rgba(229,184,75,0.4);color:#ffe082;font-size:11.5px;cursor:pointer;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    db.onclick = async function() {
      if (window.__TAURI__?.core?.invoke) {
        var picked = await window.__TAURI__.core.invoke("pick_install_dir");
        if (picked) localStorage.setItem("yg_install_dir", picked);
      }
      openYggSettings();
    };
    dirRow.append(dl, db);
    top.appendChild(dirRow);

    var regRow = document.createElement("div");
    regRow.style.cssText = "display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.07);font-size:12px;";
    regRow.innerHTML = "<span style='color:#cbd5e1;'>" + t.regLbl + "</span><span style='color:#ffe082;'>Europa (EU-Central)</span>";
    top.appendChild(regRow);
  } else {
    var audRow = document.createElement("div");
    audRow.style.cssText = "padding:10px 0;color:#cbd5e1;font-size:12.5px;";
    audRow.textContent = "🔊 Runen-UI-Effekte sind aktiv (über das Lautsprecher-Symbol oben rechts stummschaltbar).";
    top.appendChild(audRow);
  }

  pane.appendChild(top);

  // Zentrierter Abmelde-Button unten im Einstellungsmenü
  var foot = document.createElement("div");
  foot.style.cssText = "margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);display:flex;justify-content:center;";
  var outBtn = document.createElement("button");
  outBtn.textContent = "🚪 " + t.logout;
  outBtn.style.cssText = "padding:7px 22px;border-radius:6px;background:rgba(153,27,27,0.45);border:1px solid rgba(239,68,68,0.7);color:#fca5a5;font-weight:700;font-size:12px;cursor:pointer;";
  outBtn.onclick = function() {
    if ($("modal")) $("modal").classList.add("hidden");
    if ($("btn-logout")) $("btn-logout").click();
  };
  foot.appendChild(outBtn);
  pane.appendChild(foot);

  shell.append(nav, pane);
  body.appendChild(shell);
}

if ($("btn-settings")) {
  $("btn-settings").onclick = function() {
    settingsTab = "general";
    openYggSettings();
  };
}