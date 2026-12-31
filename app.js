const GH_URL = "https://" + ["raw", "githubusercontent", "com"].join(".") + "/endstalker/yggdrasil-live/main/manifest.json";
const SB_URL = "https://" + ["svnmdduonphycxoruvpj", "supabase", "co"].join(".");
const SB_KEY = "sb_publishable_jS25zocKi_VsCPgYD2fjAQ_owZXNtmQ";
const sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;

const $ = id => document.getElementById(id);
const mk = (tag, cls, txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
};

let user = null;
let chatId = null;
let unreadFrom = new Set();
const AVATARS = {};

function makeAvatars() {
  const cfg = {
    sylvari: ["#10b981", "#042f2e", "#064e3b", "#6ee7b7", "hood"],
    ignis:   ["#ea580c", "#270c02", "#431407", "#fdba74", "knight"],
    undinen: ["#0284c7", "#082f49", "#0c4a6e", "#bae6fd", "mage"],
    umbra:   ["#7e22ce", "#1e0536", "#3b0764", "#e9d5ff", "mask"]
  };
  Object.entries(cfg).forEach(([k, [c1, c2, hood, eye, type]]) => {
    const c = mk("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 44, 8, 64, 64, 64);
    gr.addColorStop(0, c1);
    gr.addColorStop(1, c2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);

    g.fillStyle = hood;
    g.strokeStyle = "#e5b84b";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(22, 128);
    g.quadraticCurveTo(64, 72, 106, 128);
    g.fill();
    g.stroke();

    g.beginPath();
    if (type === "hood" || type === "mage") {
      g.moveTo(64, 20);
      g.quadraticCurveTo(96, 38, 90, 78);
      g.lineTo(64, 88);
      g.lineTo(38, 78);
      g.quadraticCurveTo(32, 38, 64, 20);
    } else {
      g.moveTo(38, 44);
      g.quadraticCurveTo(64, 20, 90, 44);
      g.lineTo(86, 78);
      g.lineTo(64, 92);
      g.lineTo(42, 78);
    }
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = "#06080c";
    g.beginPath();
    g.ellipse(64, 58, 18, 21, 0, 0, Math.PI * 2);
    g.fill();

    if (type === "knight") {
      g.strokeStyle = "#e5b84b";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(64, 34);
      g.lineTo(64, 84);
      g.moveTo(44, 56);
      g.lineTo(84, 56);
      g.stroke();
    } else if (type === "mage") {
      g.fillStyle = "#ffe082";
      g.beginPath();
      g.moveTo(64, 26);
      g.lineTo(69, 35);
      g.lineTo(64, 44);
      g.lineTo(59, 35);
      g.fill();
    }

    g.fillStyle = eye;
    g.beginPath();
    g.moveTo(49, 53);
    g.lineTo(59, 56);
    g.lineTo(50, 58);
    g.moveTo(79, 53);
    g.lineTo(69, 56);
    g.lineTo(78, 58);
    g.fill();
    AVATARS[k] = c.toDataURL();
  });
}

function setAv(key) {
  const k = key || localStorage.getItem("yg_av") || "sylvari";
  localStorage.setItem("yg_av", k);
  $("my-avatar").style.backgroundImage = "url('" + AVATARS[k] + "')";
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
$("all-updates-btn").onclick = () => document.querySelector('[data-tab="patchschmiede"]').click();

document.querySelectorAll(".r-btn").forEach(b => b.onclick = () => {
  document.querySelectorAll(".r-btn").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  document.body.className = "theme-" + b.dataset.realm;
});

$("toggle-friends").onclick = () => $("sidebar").classList.toggle("collapsed");
$("win-min").onclick = () => window.__TAURI__ && window.__TAURI__.window.getCurrentWindow().minimize();
$("win-close").onclick = () => window.__TAURI__ && window.__TAURI__.window.getCurrentWindow().close();

$("btn-settings").onclick = () => {
  const region = localStorage.getItem("yg_region") || "Europa (Frankfurt)";
  showModal(
    "LAUNCHER-EINSTELLUNGEN",
    "SYSTEM • AUTO-UPDATER AKTIV",
    "Installationspfad: C:\\Spiele\\ProjektYggdrasil\\Yggdrasil.exe\nAktive Region: " + region + "\nWeb-Sync: Verbunden mit GitHub & Supabase."
  );
};

$("st-trigger").onclick = e => {
  e.stopPropagation();
  $("st-menu").classList.toggle("hidden");
};
document.addEventListener("click", () => $("st-menu").classList.add("hidden"));
document.querySelectorAll(".st-opt").forEach(o => o.onclick = async () => {
  const v = o.dataset.v;
  const l = o.dataset.l;
  $("st-trigger").className = "st-btn " + v;
  $("st-label").textContent = l;
  $("my-dot").className = "s-dot " + v;
  document.querySelectorAll(".st-opt").forEach(x => x.classList.remove("active"));
  o.classList.add("active");
  if (user && sb) await sb.from("profiles").update({ status: v, activity: l }).eq("id", user.id);
});

const fallback = {
  latestVersion: "0.1.2",
  hero: {
    tag: "LIVE-EVENT • CHRONIK 0.1.2",
    title: "DIE KATAKOMBEN VON WURZELHEIM",
    desc: "Entzünde deine Fackel, schmiede deinen ersten zerbeulten Harnisch und stelle dich dem Knochenweber.",
    date: "31. Dez 2026",
    fullArticle: "Ab sofort können Abenteurer im Startdorf Wurzelheim den ersten düsteren Dungeon betreten. Achte auf deine Fackel-Reichweite und sammle Erze für deine erste Rüstung!"
  },
  announcements: [
    { date: "31. Dez 2026", title: "Das Handwerk ruft: Lederrüstungssets live!", summary: "Lederverarbeiter können ab sofort Rüstungs-Kits herstellen (+5 Rüstung).", fullArticle: "Das Einfache Lederrüstungsset gewährt dauerhaft +5 Rüstung auf jedes Rüstungsteil." },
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

async function loadNews() {
  let d = fallback;
  try {
    const r = await fetch(GH_URL + "?t=" + Date.now());
    if (r.ok) d = await r.json();
  } catch (e) {}

  $("ver-text").textContent = "Chronik v" + d.latestVersion + " • Europa";
  $("hero-tag").textContent = d.hero.tag;
  $("hero-title").textContent = d.hero.title;
  $("hero-desc").textContent = d.hero.desc;
  $("hero-btn").onclick = () => showModal(d.hero.title, d.hero.date, d.hero.fullArticle);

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

  // Animierte Spielstart-Sequenz
  let launching = false;
  $("play-btn").onclick = async () => {
    if (launching) return;
    launching = true;
    const btn = $("play-btn");
    const lbl = $("prog-label");
    const pct = $("prog-pct");
    const fill = $("prog-fill");

    btn.style.opacity = "0.7";
    lbl.style.color = "#ffe082";
    lbl.textContent = "✦ Prüfe Spiel-Dateien des Weltenbaums...";
    fill.style.width = "35%";
    pct.textContent = "35%";

    if (user && sb) {
      await sb.from("profiles").update({ status: "online", activity: "In Yggdrasil" }).eq("id", user.id);
      $("st-label").textContent = "In Yggdrasil";
    }

    setTimeout(() => {
      lbl.textContent = "✦ Beschwöre Welt von Yggdrasil...";
      fill.style.width = "80%";
      pct.textContent = "80%";
    }, 650);

    setTimeout(() => {
      lbl.textContent = "✦ Bereit! (Unreal Engine Client wird verknüpft)";
      fill.style.width = "100%";
      pct.textContent = "100%";
      btn.style.opacity = "1";
      launching = false;
    }, 1500);
  };
}

function showModal(t, d, b) {
  $("m-title").textContent = t;
  $("m-date").textContent = d;
  $("m-body").textContent = b;
  $("modal").classList.remove("hidden");
}
$("modal-close").onclick = () => $("modal").classList.add("hidden");

$("btn-register").onclick = async () => {
  const name = $("reg-name").value.trim();
  const email = $("auth-email").value.trim();
  const pass = $("auth-pass").value.trim();
  if (!sb || !name || !email || pass.length < 6) return ($("auth-msg").textContent = "Name, E-Mail & Passwort (min. 6 Zeichen) nötig.");
  $("auth-msg").style.color = "#ffe082";
  $("auth-msg").textContent = "Erstelle Konto...";
  const { data, error } = await sb.auth.signUp({ email, password: pass });
  if (error) {
    $("auth-msg").style.color = "#f87171";
    return ($("auth-msg").textContent = error.message);
  }
  if (data.user) {
    const { error: pe } = await sb.from("profiles").insert({ id: data.user.id, username: name, status: "online", activity: "Online" });
    if (pe) {
Use code with caution.
$("auth-msg").style.color = "#f87171";
return ($("auth-msg").textContent = pe.message);
}
user = data.user;
openSocial();
}
};
$("btn-login").onclick = async () => {
const email = $("auth-email").value.trim();
const pass = $("auth-pass").value.trim();
if (!sb || !email || !pass) return ($("auth-msg").textContent = "E-Mail & Passwort eingeben.");
$("auth-msg").style.color = "#ffe082";
$("auth-msg").textContent = "Verbinde...";
const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
if (error) {
$("auth-msg").style.color = "#f87171";
return ($("auth-msg").textContent = error.message);
}
user = data.user;
await sb.from("profiles").update({ status: "online", activity: "Online" }).eq("id", user.id);
openSocial();
};
$("btn-logout").onclick = async () => {
if (user && sb) {
await sb.from("profiles").update({ status: "offline", activity: "Offline" }).eq("id", user.id);
await sb.auth.signOut();
}
user = chatId = null;
unreadFrom.clear();
$("chat-box").classList.add("hidden");
$("social-box").classList.add("hidden");
$("auth-box").classList.remove("hidden");
$("online-count").textContent = "0";
};
async function openSocial() {
$("auth-msg").textContent = "";
$("auth-box").classList.add("hidden");
$("social-box").classList.remove("hidden");
setAv();
const { data: p } = await sb.from("profiles").select("*").eq("id", user.id).single();
if (p) $("my-name").textContent = p.username;
loadFriends();
const ch = sb.channel("yggdrasil_live");
ch.on("postgres_changes", { event: "", schema: "public", table: "profiles" }, () => loadFriends());
ch.on("postgres_changes", { event: "", schema: "public", table: "friendships" }, () => loadFriends());
ch.on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, payload => {
if (payload.new.receiver_id === user.id) {
if (chatId === payload.new.sender_id) {
loadChat();
} else {
unreadFrom.add(payload.new.sender_id);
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
$("online-count").textContent = "0";
list.appendChild(mk("div", "empty-f", "Noch keine Freunde hinzugefügt. Gib oben einen Spielernamen ein."));
return;
}
const ids = links.map(l => l.user_id === user.id ? l.friend_id : l.user_id);
const { data: profs } = await sb.from("profiles").select("*").in("id", ids);
if (!profs) return;
const on = profs.filter(p => p.status !== "offline");
const off = profs.filter(p => p.status === "offline");
$("online-count").textContent = on.length;
const keys = ["sylvari", "ignis", "undinen", "umbra"];
const renderGroup = (lbl, arr, isOff) => {
if (!arr.length) return;
list.appendChild(mk("div", "f-grp", lbl + " (" + arr.length + ")"));
arr.forEach((p, i) => {
const card = mk("div", "f-card" + (isOff ? " off" : ""));
const left = mk("div", "f-left");
const avBox = mk("div", "f-av-box");
const av = mk("div", "f-av");
av.style.backgroundImage = "url('" + AVATARS[keys[i % 4]] + "')";
const dot = mk("span", "f-dot " + p.status);
avBox.append(av, dot);
const info = mk("div", "f-info");
const hasUnread = unreadFrom.has(p.id);
const nameTxt = hasUnread ? p.username + "  ● NEU" : p.username;
const nm = mk("div", "f-name", nameTxt);
if (hasUnread) nm.style.color = "#ffe082";
info.append(nm, mk("div", "f-act", p.activity));
left.append(avBox, info);
const acts = mk("div", "f-acts");
const chatBtn = mk("button", "f-btn", "💬");
chatBtn.onclick = e => {
e.stopPropagation();
chatId = p.id;
unreadFrom.delete(p.id);
$("chat-title").textContent = "💬 " + p.username;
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
renderGroup("Online", on, false);
renderGroup("Offline", off, true);
}
$("btn-add-friend").onclick = async () => {
const n = $("friend-input").value.trim();
if (!n || !user) return;
const { data: t } = await sb.from("profiles").select("id, username").ilike("username", n).single();
if (!t) {
$("friend-msg").style.color = "#f87171";
return ($("friend-msg").textContent = "Spieler nicht gefunden.");
}
if (t.id === user.id) {
$("friend-msg").style.color = "#f87171";
return ($("friend-msg").textContent = "Du kannst dich nicht selbst adden.");
}
const { error } = await sb.from("friendships").insert({ user_id: user.id, friend_id: t.id });
$("friend-msg").style.color = error ? "#f59e0b" : "#34d399";
$("friend-msg").textContent = error ? "Bereits hinzugefügt." : t.username + " hinzugefügt!";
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
$("chat-send").onclick = async () => {
const t = $("chat-input").value.trim();
if (!t || !chatId || !user) return;
$("chat-input").value = "";
await sb.from("messages").insert({ sender_id: user.id, receiver_id: chatId, content: t });
loadChat();
};
$("chat-input").onkeypress = e => e.key === "Enter" && $("chat-send").click();
$("chat-close").onclick = () => {
chatId = null;
$("chat-box").classList.add("hidden");
};
const cvs = $("particles");
const ctx = cvs.getContext("2d");
const pts = Array.from({ length: 40 }, () => ({
x: Math.random() * 1280,
y: Math.random() * 720,
r: Math.random() * 2 + 0.5,
s: Math.random() * 0.4 + 0.1
}));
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
