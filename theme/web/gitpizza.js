// Browser behaviour that belongs to every page: titles, scrolling, short messages, the connection notice and unexpected errors.
(function () {
  "use strict";

  /* The Mendix client writes "<app title> - <page title>"; the design asks for the page title alone (TXT-GEN-23). */
  new MutationObserver(function () {
    if (document.title.indexOf("Git Pizza MxDev - ") === 0) document.title = document.title.slice(18);
  }).observe(document.querySelector("title"), { childList: true, characterData: true, subtree: true });

  /* The client focuses the first link of a new page, which would pop up the skip link. Let go of it, and
     keep the start of the page as the place where the first Tab begins. */
  var isTabbing = false;
  document.addEventListener("keydown", function (event) { isTabbing = event.key === "Tab"; }, true);
  document.addEventListener("focusin", function (event) {
    if (!isTabbing && event.target.matches(".skip-link, .err-logo")) {
      event.target.blur();
      getSelection().collapse(document.body, 0);
    }
    isTabbing = false;
  });

  /* Another page starts at its top, also when the previous one was scrolled down. */
  var pushState = history.pushState;
  history.pushState = function () {
    var from = location.pathname;
    pushState.apply(history, arguments);
    if (location.pathname !== from) window.scrollTo({ top: 0, behavior: "instant" });
  };

  function icon(name, size) {
    var glyph = document.createElement("span");
    glyph.className = "ms " + size;
    glyph.setAttribute("aria-hidden", "true");
    glyph.textContent = name;
    return glyph;
  }

  /* A short message at the top right. Kind: success, info, warn or error (BR-ERR-08). */
  function toast(message, kind, linkText) {
    var box = document.querySelector(".toasts");
    if (!box) {
      box = document.createElement("div");
      box.className = "toasts";
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    if (!message) return;
    var card = document.createElement("div");
    card.className = "toast " + (kind && kind !== "success" ? kind : "");
    card.setAttribute("role", kind === "error" ? "alert" : "status");
    var text = document.createElement("span");
    text.textContent = message;
    card.append(icon({ error: "error", info: "info", warn: "warning" }[kind] || "check_circle", "md"), text);
    if (linkText) {
      var link = document.createElement("a");
      link.href = "#";
      link.textContent = linkText;
      link.onclick = function (event) {
        event.preventDefault();
        card.remove();
        var cart = document.querySelector(".header-tools .icon-btn");
        if (cart) cart.click();
      };
      card.appendChild(link);
    }
    var close = document.createElement("button");
    close.type = "button";
    close.className = "toast-x";
    close.setAttribute("aria-label", "Close notification");
    close.appendChild(icon("close", "sm"));
    close.onclick = function () { card.remove(); };
    card.appendChild(close);
    box.appendChild(card);
    while (box.children.length > 3) box.firstChild.remove();
    if (kind !== "error") setTimeout(function () { card.remove(); }, kind === "warn" || linkText ? 6000 : 4000);
  }

  /* Live pages report every refresh. Two failures in a row show the notice; the next success takes it away (US-287). */
  var failures = 0;
  function reportRefresh(isOk) {
    var notice = document.getElementById("connection-lost");
    failures = isOk ? 0 : failures + 1;
    if (isOk && notice) {
      notice.remove();
      toast("Connection restored. Live updates resumed.", "success");
    }
    if (!isOk && failures >= 2 && !notice) {
      notice = document.createElement("div");
      notice.id = "connection-lost";
      notice.className = "connection-lost";
      notice.setAttribute("role", "alert");
      notice.innerHTML = "<strong>CONNECTION_LOST //</strong> Live updates paused. Reconnecting…";
      document.body.prepend(notice);
    }
  }

  /* ERR-20261105-184233-7F3A: time of the error and four random characters (BR-ERR-02). */
  function newIncidentId() {
    var stamp = new Date().toLocaleString("sv-SE", { timeZone: "America/Los_Angeles" }).replace(/[-:]/g, "").replace(" ", "-");
    var random = crypto.getRandomValues(new Uint16Array(1))[0].toString(16).toUpperCase().padStart(4, "0");
    return "ERR-" + stamp + "-" + random;
  }
  function showFailure() {
    if (location.pathname.indexOf("/p/error/") === 0) return;
    sessionStorage.setItem("gp-failed-page", location.pathname);
    location.assign("/p/error/" + newIncidentId());
  }

  /* The dialog of the platform never shows: no connection gives a message, anything else the error page (US-282, US-289). */
  var isUnreachable = false;
  var send = window.fetch;
  window.fetch = function () {
    return send.apply(window, arguments).then(function (response) {
      isUnreachable = false;
      return response;
    }, function (error) {
      isUnreachable = true;
      throw error;
    });
  };
  new MutationObserver(function (changes) {
    changes.forEach(function (change) {
      change.addedNodes.forEach(function (node) {
        var close = node.nodeType === 1 && node.querySelector && node.querySelector(".mx-dialog-close");
        if (!close) return;
        if (isUnreachable || !navigator.onLine) {
          close.click();
          toast("Could not reach the server. Check your connection and try again.", "error");
        } else {
          showFailure();
        }
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* Error pages: falling code, the status strip and the rest of the decorative trace. */
  var snippets = ["git checkout menu", "oven.bake({ temp: 850 })", "const dough = await ferment(48)", "npm install toppings", "git pull origin crust",
    "while (hungry) { order(); }", "SELECT * FROM pizzas", "404: CRUST_NOT_FOUND", "git revert MX-1025"];
  setInterval(function () {
    var rain = document.querySelector(".code-rain");
    if (!rain || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var drop = document.createElement("span");
    var seconds = 6 + Math.random() * 8;
    drop.textContent = snippets[Math.floor(Math.random() * snippets.length)];
    drop.style.left = Math.random() * 100 + "%";
    drop.style.animationDuration = seconds + "s";
    rain.appendChild(drop);
    setTimeout(function () { drop.remove(); }, seconds * 1000);
  }, 900);
  document.addEventListener("click", function (event) {
    var more = event.target.closest && event.target.closest(".trace .more");
    if (more) more.closest(".trace").classList.remove("collapsed");
  });

  window.gitPizza = { toast: toast, reportRefresh: reportRefresh, firstPath: location.pathname, firstLength: history.length };
})();
