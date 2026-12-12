/*
 * status.claude.com 風の「全体の状態バナー」を差し込む。
 * Upptime が描画した各サイトの行（section.live-status article）の状態から、
 * 全体の状態を決める。外部へのアクセスはしない。
 * Upptime のDOMが変わって行が見つからないときは、何もしない。
 */
(function () {
  var TEXT = {
    up: ["すべてのシステムは正常に稼働しています", "公式サイトを通常どおりご覧いただけます。"],
    degraded: ["一部のシステムでパフォーマンスが低下しています", "公式サイトが見づらい場合があります。"],
    down: ["公式サイトで障害が発生しています", "公式サイトに接続できない状態です。復旧までお待ちください。"],
  };

  function overall(articles) {
    var state = "up";
    articles.forEach(function (a) {
      if (a.classList.contains("down")) state = "down";
      else if (a.classList.contains("degraded") && state !== "down") state = "degraded";
    });
    return state;
  }

  function render() {
    var section = document.querySelector("section.live-status");
    if (!section) return;
    var articles = section.querySelectorAll("article");
    if (!articles.length) return;
    var state = overall(articles);
    var banner = document.querySelector(".sp-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "sp-banner";
      banner.setAttribute("role", "status");
      var title = document.createElement("span");
      var sub = document.createElement("small");
      title.appendChild(document.createTextNode(""));
      title.appendChild(sub);
      banner.appendChild(title);
      var anchor = section.previousElementSibling || section;
      anchor.parentNode.insertBefore(banner, anchor);
    }
    if (banner.dataset.state === state) return;
    banner.dataset.state = state;
    var span = banner.firstChild;
    span.firstChild.nodeValue = TEXT[state][0];
    span.lastChild.textContent = TEXT[state][1];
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
