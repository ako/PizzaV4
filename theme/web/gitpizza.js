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

  /* A message under a field belongs to that field for a screen reader too (US-284). */
  var messageCount = 0;
  function linkMessages() {
    document.querySelectorAll(".field input, .field textarea").forEach(function (input) {
      var message = input.closest(".field").querySelector(".field-error");
      if (message && !message.id) message.id = "field-message-" + (messageCount += 1);
      if (message && input.getAttribute("aria-describedby") !== message.id) {
        input.setAttribute("aria-describedby", message.id);
        input.setAttribute("aria-invalid", "true");
      } else if (!message && /^field-message-/.test(input.getAttribute("aria-describedby"))) {
        input.removeAttribute("aria-describedby");
        input.removeAttribute("aria-invalid");
      }
    });
  }
  /* The list of the platform between a tab list and its tabs means nothing to a screen reader. */
  function plainLists() {
    document.querySelectorAll("[role=tablist] :is(ul, li):not([role])").forEach(function (element) {
      element.setAttribute("role", "none");
      element.removeAttribute("tabindex");
    });
  }
  new MutationObserver(plainLists).observe(document.documentElement, { childList: true, subtree: true });
  new MutationObserver(linkMessages).observe(document.documentElement, { childList: true, subtree: true });

  /* A message in the summary of a form leads to its field. */
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest(".error-link");
    if (!link) return;
    event.preventDefault();
    var name = link.getAttribute("href").slice(1);
    var label = Array.from(document.querySelectorAll(".field label")).find(function (one) { return one.textContent.trim().indexOf(name) === 0; });
    var input = label && label.closest(".field").querySelector("input");
    if (input) input.focus();
  });

  /* The size of the cart is remembered between visits. When a visit starts with an empty cart that was not
     empty before, the session has expired (TXT-ERR-20, BR-ERR-11). */
  var isCartKnown = false;
  function watchCart() {
    var button = document.querySelector(".header-tools .icon-btn[aria-label^='Cart']");
    if (!button) return;
    var count = Number(button.getAttribute("aria-label").match(/\d+/));
    if (!isCartKnown && count === 0 && Number(localStorage.getItem("gp-cart")) > 0) {
      toast("Your session expired. Your manifest was cleared.", "info");
    }
    isCartKnown = true;
    var isPaid = /^\/p\/(confirmed|track)\//.test(currentPath()); // the header of a paid order may still show the old number
    if (Number(localStorage.getItem("gp-cart")) !== count) localStorage.setItem("gp-cart", isPaid ? 0 : count);
  }
  setInterval(watchCart, 1000);

  /* While the client starts, the address of a page is still behind the #. */
  function currentPath() {
    return location.hash.indexOf("#/") === 0 ? "/p" + location.hash.slice(1) : location.pathname;
  }

  /* ERR-20261105-184233-7F3A: time of the error and four random characters (BR-ERR-02). */
  function newIncidentId() {
    var stamp = new Date().toLocaleString("sv-SE", { timeZone: "America/Los_Angeles" }).replace(/[-:]/g, "").replace(" ", "-");
    var random = crypto.getRandomValues(new Uint16Array(1))[0].toString(16).toUpperCase().padStart(4, "0");
    return "ERR-" + stamp + "-" + random;
  }
  function showFailure() {
    if (currentPath().indexOf("/p/error/") === 0) return;
    sessionStorage.setItem("gp-failed-page", currentPath());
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
          close.click();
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

  window.gitPizza = { toast: toast, reportRefresh: reportRefresh, firstPath: currentPath(), firstLength: history.length };
})();
