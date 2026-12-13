/*
 * status.shudoseitokai.com の見た目を足すスクリプト（Upptime の scripts で読み込む）
 *   1. 公式サイトと同じ形のヘッダー（スマホではメニューボタン）
 *   2. 全体の状態バナー
 *   3. 各サイトの90日の稼働バー（data/daily.json）
 * Upptime のDOMが変わって見つからないときは何もしない。
 */
/*
 * 古い Service Worker とキャッシュを外す。
 * Upptime のページはブラウザに古い画面やデータを残すことがあり、
 * 「エラーが発生しました」のまま直らない原因になる。ページを開くたびに外しておく。
 * ステータスページはオフラインで使う必要がないので、外しても困らない。
 */
(function () {
  if (!("serviceWorker" in navigator)) return;
  function cleanup() {
    try {
      navigator.serviceWorker
        .getRegistrations()
        .then(function (registrations) {
          registrations.forEach(function (registration) {
            registration.unregister();
          });
        })
        .catch(function () {});
      if (window.caches && caches.keys) {
        caches
          .keys()
          .then(function (keys) {
            keys.forEach(function (key) {
              caches.delete(key);
            });
          })
          .catch(function () {});
      }
    } catch (e) {}
  }
  if (document.readyState === "complete") setTimeout(cleanup, 1000);
  else window.addEventListener("load", function () { setTimeout(cleanup, 1000); });
})();

(function () {
  var DAILY_URL = "https://raw.githubusercontent.com/Shudo-Seitokai/sitestatus/master/data/daily.json";

  var STATE_TEXT = {
    up: ["すべてのシステムは正常に稼働中", "通常どおりご覧いただけます。"],
    degraded: ["一部のシステムで性能が低下中", "見づらい場合があります。"],
    down: ["公式サイトで障害が発生中", "復旧までお待ちください。"],
  };

  /* ---------- 1. ヘッダー ---------- */
  var OPEN_ICON = '<svg class="common-header__menu-icon common-header__menu-icon--open" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14"/></svg>';
  var CLOSE_ICON = '<svg class="common-header__menu-icon common-header__menu-icon--close" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>';

  function buildHeader() {
    if (document.querySelector(".common-header") || !document.body) return;
    var onTop = location.pathname === "/" || location.pathname === "";
    var header = document.createElement("header");
    header.className = "common-header";
    header.innerHTML =
      '<div class="common-header__inner">' +
      '<a class="common-header__brand" href="/" aria-label="稼働状況 ホーム">' +
      '<img class="common-header__logo" src="/favicon.svg" alt="" width="40" height="40">' +
      '<span class="common-header__brand-text"><small class="common-header__school">修道中学校・<wbr>修道高等学校</small><strong class="common-header__name">生徒会 稼働状況</strong></span>' +
      "</a>" +
      '<button class="common-header__menu-button" type="button" aria-expanded="false" aria-controls="common-navigation">' +
      OPEN_ICON + CLOSE_ICON + "メニュー</button>" +
      '<div class="common-header__navigation" id="common-navigation">' +
      '<nav class="common-header__nav" aria-label="メインナビゲーション">' +
      '<a class="common-header__nav-link" href="/"' + (onTop ? ' aria-current="page"' : "") + ">稼働状況</a>" +
      '<a class="common-header__nav-link" href="https://shudoseitokai.com">公式サイト</a>' +
      '<a class="common-header__nav-link" href="https://github.com/Shudo-Seitokai/sitestatus">GitHub</a>' +
      "</nav></div></div>";
    document.body.insertBefore(header, document.body.firstChild);
    document.documentElement.classList.add("sp-has-header");

    var button = header.querySelector(".common-header__menu-button");
    var navigation = header.querySelector(".common-header__navigation");
    function close() {
      button.setAttribute("aria-expanded", "false");
      navigation.removeAttribute("data-open");
    }
    button.addEventListener("click", function () {
      var open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open));
      if (open) navigation.removeAttribute("data-open");
      else navigation.setAttribute("data-open", "");
    });
    navigation.addEventListener("click", function (event) {
      if (event.target.closest("a")) close();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
  }


  /* ---------- フッター（公式サイトと同じ © 表記） ---------- */
  function buildFooter() {
    if (document.querySelector(".common-footer") || !document.body) return;
    var footer = document.createElement("footer");
    footer.className = "common-footer";
    footer.innerHTML =
      '<div class="common-footer__inner">' +
      '<small class="common-footer__copyright">&copy; 修道中学校・修道高等学校 生徒会</small>' +
      '<nav class="common-footer__nav" aria-label="フッターナビゲーション">' +
      '<a class="common-footer__nav-link" href="https://shudoseitokai.com/">公式サイト</a>' +
      '<a class="common-footer__nav-link" href="https://shudoseitokai.com/site-policy/">サイト運営方針</a>' +
      "</nav></div>";
    document.body.appendChild(footer);
  }

  /* ---------- 2. 全体の状態バナー ---------- */
  function overall(articles) {
    var state = "up";
    articles.forEach(function (a) {
      if (a.classList.contains("down")) state = "down";
      else if (a.classList.contains("degraded") && state !== "down") state = "degraded";
    });
    return state;
  }

  function renderBanner(section, articles) {
    var state = overall(articles);
    var banner = document.querySelector(".sp-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "sp-banner";
      banner.setAttribute("role", "status");
      var box = document.createElement("span");
      box.appendChild(document.createTextNode(""));
      box.appendChild(document.createElement("small"));
      banner.appendChild(box);
      var anchor = section.previousElementSibling || section;
      anchor.parentNode.insertBefore(banner, anchor);
    }
    if (banner.dataset.state === state) return;
    banner.dataset.state = state;
    var span = banner.firstChild;
    span.firstChild.nodeValue = STATE_TEXT[state][0];
    span.lastChild.textContent = STATE_TEXT[state][1];
  }

  /* ---------- 3. 90日バー ---------- */
  var daily = null;
  var dailyRequested = false;

  function loadDaily() {
    if (dailyRequested) return;
    dailyRequested = true;
    fetch(DAILY_URL, { cache: "no-cache" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        daily = data;
        schedule();
      })
      .catch(function () {});
  }

  function dayState(down) {
    if (down === null) return "none";
    if (down === 0) return "up";
    return down < 60 ? "partial" : "major";
  }

  function dayTitle(day) {
    var m = day.d.slice(5).split("-");
    var label = Number(m[0]) + "月" + Number(m[1]) + "日 ";
    if (day.down === null) return label + "データなし";
    if (day.down === 0) return label + "停止なし";
    return label + "停止 " + day.down + "分";
  }

  function renderBars(articles) {
    if (!daily || !daily.sites) return;
    articles.forEach(function (article) {
      if (article.querySelector(".sp-bars")) return;
      var heading = article.querySelector("h4");
      if (!heading) return;
      var text = heading.textContent || "";
      var name = Object.keys(daily.sites).filter(function (n) {
        return text.indexOf(n) !== -1;
      })[0];
      if (!name) return;
      var days = daily.sites[name];
      var counted = days.filter(function (d) {
        return d.down !== null;
      });
      var total = counted.reduce(function (sum, d) {
        return sum + d.down;
      }, 0);
      var uptime = counted.length ? Math.max(0, 100 - (total / (counted.length * 1440)) * 100) : null;

      var wrap = document.createElement("div");
      wrap.className = "sp-bars";
      var track = document.createElement("div");
      track.className = "sp-bars__track";
      days.forEach(function (day) {
        var bar = document.createElement("div");
        bar.className = "sp-bars__day";
        bar.dataset.state = dayState(day.down);
        bar.title = dayTitle(day);
        track.appendChild(bar);
      });
      var legend = document.createElement("div");
      legend.className = "sp-bars__legend";
      var left = document.createElement("span");
      left.textContent = days.length + "日前";
      var rule = document.createElement("span");
      rule.className = "sp-bars__rule";
      var mid = document.createElement("span");
      mid.textContent = uptime === null ? "データなし" : "稼働率 " + uptime.toFixed(2) + "%";
      var rule2 = document.createElement("span");
      rule2.className = "sp-bars__rule";
      var right = document.createElement("span");
      right.textContent = "今日";
      [left, rule, mid, rule2, right].forEach(function (el) {
        legend.appendChild(el);
      });
      wrap.appendChild(track);
      wrap.appendChild(legend);
      article.appendChild(wrap);
    });
  }


  /* ---------- Upptime標準の状態表示を隠す ---------- */
  var NATIVE = ["すべてのシステムは正常に稼働", "パフォーマンスの低下", "完全な停止", "部分的な停止"];

  function hideNativeSummary() {
    var scope = document.querySelector("main") || document.body;
    var nodes = scope.querySelectorAll("article, section, div, p, h2, h3");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest(".sp-banner, .common-header, section.live-status") || el.classList.contains("sp-hide")) continue;
      var text = (el.textContent || "").trim();
      if (text.length > 40) continue;
      var hit = NATIVE.some(function (t) {
        return text.indexOf(t) !== -1;
      });
      if (!hit) continue;
      var target = el;
      for (var up = 0; up < 3; up++) {
        var parent = target.parentElement;
        if (!parent || parent === scope || (parent.textContent || "").trim().length > 40) break;
        target = parent;
      }
      target.classList.add("sp-hide");
    }
  }

  /* ---------- 予定メンテナンスの枠に印を付ける（余白調整用） ---------- */
  function markMaintenance() {
    var heads = document.querySelectorAll("h2");
    for (var i = 0; i < heads.length; i++) {
      if ((heads[i].textContent || "").indexOf("メンテナンス") === -1) continue;
      var el = heads[i].nextElementSibling;
      while (el && el.tagName === "ARTICLE") {
        el.classList.add("sp-maint");
        el = el.nextElementSibling;
      }
    }
  }

  /* ---------- 実行 ---------- */
  function render() {
    buildHeader();
    buildFooter();
    markMaintenance();
    var section = document.querySelector("section.live-status");
    if (!section) return;
    var articles = section.querySelectorAll("article");
    if (!articles.length) return;
    renderBanner(section, articles);
    hideNativeSummary();
    loadDaily();
    renderBars(articles);
  }

  var timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      render();
    }, 50);
  }

  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  schedule();
})();
