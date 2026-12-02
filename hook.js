/* Posts course events and shows replies for this browser. No sign-in. */
(function () {
  var BASE = "https://transaction-exploration-distinguished-adopted.trycloudflare.com";
  var SID_KEY = "ncc-c6-sid";

  function sid() {
    var current = "";
    try { current = localStorage.getItem(SID_KEY) || ""; } catch (e) {}
    if (/^[a-z0-9]{12,40}$/.test(current)) return current;
    var alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    var bytes = new Uint8Array(20);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    var next = "";
    for (var j = 0; j < bytes.length; j++) next += alphabet[bytes[j] % alphabet.length];
    try { localStorage.setItem(SID_KEY, next); } catch (e) {}
    return next;
  }

  function post(type, module, data) {
    var body = JSON.stringify({
      type: type,
      sid: sid(),
      module: String(module),
      data: data
    });
    function once() {
      return fetch(BASE + "/hook/peterdruckxer", {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        body: body
      }).then(function (res) {
        if (!res.ok) throw new Error("post failed");
        return res.json();
      });
    }
    return once().catch(once);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function paint(list) {
    var answers = list || [];
    window.__nccAnswers = answers;
    document.querySelectorAll("[data-ask] .replies, [data-ask-list]").forEach(function (box) {
      box.textContent = "";
      if (!answers.length) {
        box.appendChild(el("p", "sub", "No reply yet."));
        return;
      }
      answers.forEach(function (item) {
        box.appendChild(el("p", "reply", item.text || ""));
      });
    });
  }

  function poll() {
    fetch(BASE + "/answers?sid=" + encodeURIComponent(sid()), { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (body) { paint((body && body.answers) || []); })
      .catch(function () {});
  }

  function mount(root) {
    if (!root || root.getAttribute("data-ready")) return;
    root.setAttribute("data-ready", "1");
    var module = root.getAttribute("data-ask") || "dash";
    root.classList.add("ask-card");
    var field = document.createElement("textarea");
    field.maxLength = 2000;
    field.placeholder = "Your question";
    field.setAttribute("aria-label", "Question for Peter Drucker");
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "Send question";
    var note = el("div", "ask-note");
    note.setAttribute("role", "status");
    var actions = el("div", "actions");
    actions.appendChild(button);
    root.appendChild(el("h2", "", "Ask Peter Drucker"));
    root.appendChild(el("p", "sub", "Type a question about this course or HQ work, then press Send. You do not copy it anywhere. The answer shows here."));
    root.appendChild(field);
    root.appendChild(actions);
    root.appendChild(note);
    root.appendChild(el("h3", "", "Replies"));
    root.appendChild(el("div", "replies"));
    button.addEventListener("click", function () {
      var text = field.value.trim();
      if (!text) {
        note.className = "ask-note need";
        note.textContent = "Write a question first.";
        return;
      }
      button.disabled = true;
      post("question", module, { text: text }).then(function () {
        note.className = "ask-note pass";
        note.textContent = "Sent.";
        field.value = "";
      }).catch(function () {
        note.className = "ask-note need";
        note.textContent = "Not sent. Check the connection and press Send again.";
      }).then(function () {
        button.disabled = false;
      });
    });
  }

  function start() {
    document.querySelectorAll("[data-ask]").forEach(mount);
    poll();
    setInterval(poll, 15000);
  }

  var css = document.createElement("style");
  css.textContent = [
    ".ask-card{background:#121212;border:1px solid #2a2418;border-radius:16px;padding:16px;margin:18px 0}",
    ".ask-card h2{font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:22px;margin:0 0 8px}",
    ".ask-card h3{font-size:16px;margin:12px 0 8px}",
    ".ask-card .sub{color:#b7b1a4;margin:0 0 10px}",
    ".ask-card textarea{width:100%;min-height:110px;border-radius:12px;border:1px solid #2c291f;background:#0e0e0e;color:#f6f3ea;padding:12px;font:16px/1.45 inherit}",
    ".ask-card .actions{display:flex;gap:10px;margin:10px 0}",
    ".ask-card button{background:#e4c16a;color:#1a1408;font-weight:700;border:0;border-radius:10px;padding:10px 14px;cursor:pointer}",
    ".ask-card button:disabled{opacity:.6}",
    ".ask-note{display:none;border-radius:12px;padding:12px 14px;margin:0 0 10px}",
    ".ask-note.pass{display:block;background:#122016;color:#9dcea8}",
    ".ask-note.need{display:block;background:#241616;color:#e7a3a3}",
    ".ask-card .reply, [data-ask-list] .reply{margin:0 0 8px;white-space:pre-wrap}"
  ].join("");
  document.head.appendChild(css);

  window.trainingNotify = function (payload) {
    payload = payload || {};
    var kind = payload.kind || "event";
    var module = String(payload.module || "1");
    var type = kind;
    var data = { kind: kind };
    if (kind === "check") {
      type = "checkoff";
      data = { lesson: payload.lesson, done: !!payload.done };
    } else if (kind === "quiz") {
      type = "quiz";
      data = { last: payload.last, best: payload.best, pass: !!payload.pass };
    } else if (kind === "practicum" || kind === "question") {
      type = kind;
      data = { text: payload.text || "" };
    }
    return post(type, module, data);
  };

  window.trainingHydrate = function () {
    return fetch(BASE + "/answers?sid=" + encodeURIComponent(sid()), { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (body) {
        paint((body && body.answers) || []);
        return body;
      });
  };

  window.trainingMountAsk = function (root) {
    if (!root || root.getAttribute("data-ready")) return;
    root.setAttribute("data-ready", "1");
    var box = root.querySelector("textarea");
    var btn = root.querySelector("button");
    var status = root.querySelector("[data-ask-note]");
    function say(ok, text) {
      if (!status) return;
      status.style.display = "block";
      status.className = ok ? "pass" : "need";
      status.textContent = text;
    }
    if (!(btn && box)) return;
    btn.addEventListener("click", function () {
      var text = (box.value || "").trim();
      if (!text) {
        say(false, "Write a question first.");
        return;
      }
      btn.disabled = true;
      post("question", root.getAttribute("data-module") || "1", { text: text }).then(function () {
        say(true, "Sent.");
        box.value = "";
        return window.trainingHydrate();
      }).catch(function () {
        say(false, "Not sent. Check the connection and press Send again.");
      }).then(function () {
        btn.disabled = false;
      });
    });
  };

  window.NCCHook = { post: post, sid: sid };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
