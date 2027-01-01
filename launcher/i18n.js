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

  window.addEventListener("DOMContentLoaded", function() { setTimeout(function() { set(getLang()); }, 150); });
  return { set: set, reload: function() { return set(getLang()); } };
})();