/* Voyager Systems chat helper: Voy. Self-contained, no dependencies. */
(function () {
  "use strict";

  /* Maintenance mode: every page redirects to maintenance.html, except the owner's two preview URLs: ?preview=1 shows the homepage, ?preview=2 shows v2.html. To bring the site back online, remove this block and commit. */
  var vsPath = window.location.pathname, vsSearch = window.location.search;
  var vsP1 = /[?&]preview=1(&|$)/.test(vsSearch);
  var vsP2 = /[?&]preview=2(&|$)/.test(vsSearch);
  var vsOnV2 = /\/v2\.html$/.test(vsPath);
  if (!/maintenance\.html$/.test(vsPath)) {
    if (vsP2 && !vsOnV2) { window.location.replace("/v2.html?preview=2"); return; }
    if (!vsP1 && !(vsP2 && vsOnV2)) { window.location.replace("/maintenance.html"); return; }
  }

  var BOT_NAME = "Voy";

  var CSS = [
    "#vexa-chat-launcher{position:fixed;bottom:22px;right:22px;z-index:99998;display:flex;align-items:center;gap:9px;",
    "background:#141412;color:#ece7de;border:1px solid rgba(236,231,222,0.26);border-radius:3px;",
    "padding:12px 18px;cursor:pointer;font-family:'Inter','Segoe UI',Arial,sans-serif;font-size:14px;font-weight:500;",
    "letter-spacing:0.02em;transition:border-color .2s ease,background .2s ease;}",
    "#vexa-chat-launcher:hover{border-color:#3fb56f;background:#181816;}",
    "#vexa-chat-launcher .vexa-chat-v{width:24px;height:24px;flex:none;background-color:currentColor;",
    "-webkit-mask:url(logo-1.svg) center/contain no-repeat;mask:url(logo-1.svg) center/contain no-repeat;}",
    "#vexa-chat-launcher .vexa-chat-dot{position:absolute;top:-4px;right:-4px;width:11px;height:11px;border-radius:50%;",
    "background:#3fb56f;border:2px solid #0d0d0b;display:none;}",
    "#vexa-chat-launcher.vexa-chat-unread .vexa-chat-dot{display:block;}",
    "#vexa-chat-panel{position:fixed;bottom:92px;right:22px;z-index:99999;width:384px;max-width:calc(100vw - 32px);",
    "height:520px;max-height:calc(100vh - 130px);display:none;flex-direction:column;overflow:hidden;",
    "background:#111110;border:1px solid rgba(236,231,222,0.26);border-radius:3px;",
    "font-family:'Inter','Segoe UI',Arial,sans-serif;color:#ece7de;}",
    "#vexa-chat-panel.vexa-chat-open{display:flex;}",
    "#vexa-chat-panel .vexa-chat-head{display:flex;align-items:center;gap:11px;padding:14px 16px;",
    "border-bottom:1px solid rgba(236,231,222,0.13);background:#141412;}",
    "#vexa-chat-panel .vexa-chat-head .vexa-chat-v{width:30px;height:30px;flex:none;background-color:currentColor;",
    "-webkit-mask:url(logo-1.svg) center/contain no-repeat;mask:url(logo-1.svg) center/contain no-repeat;}",
    "#vexa-chat-panel .vexa-chat-head .vexa-chat-title{font-family:'Fraunces',Georgia,serif;font-size:17px;font-weight:600;line-height:1.2;}",
    "#vexa-chat-panel .vexa-chat-head .vexa-chat-sub{font-size:12px;color:#a29b8f;margin-top:2px;}",
    "#vexa-chat-close{margin-left:auto;background:none;border:none;color:#a29b8f;font-size:22px;line-height:1;cursor:pointer;padding:4px 6px;}",
    "#vexa-chat-close:hover{color:#ece7de;}",
    "#vexa-chat-body{flex:1;overflow-y:auto;padding:16px 14px 10px;display:flex;flex-direction:column;gap:10px;}",
    ".vexa-chat-msg{max-width:86%;padding:10px 13px;border-radius:3px;font-size:14px;line-height:1.55;white-space:pre-wrap;word-wrap:break-word;}",
    ".vexa-chat-msg.vexa-chat-bot{align-self:flex-start;background:#141412;border:1px solid rgba(236,231,222,0.13);}",
    ".vexa-chat-msg.vexa-chat-user{align-self:flex-end;background:#3fb56f;color:#12110f;font-weight:500;}",
    ".vexa-chat-msg a{color:#3fb56f;text-decoration:underline;}",
    ".vexa-chat-msg.vexa-chat-user a{color:#12110f;}",
    "#vexa-chat-chips{display:flex;flex-wrap:wrap;gap:7px;padding:4px 14px 10px;}",
    "#vexa-chat-chips button{background:none;border:1px solid rgba(236,231,222,0.26);border-radius:3px;color:#ece7de;",
    "font-family:inherit;font-size:12.5px;padding:6px 11px;cursor:pointer;transition:border-color .15s ease,color .15s ease;}",
    "#vexa-chat-chips button:hover{border-color:#3fb56f;color:#3fb56f;}",
    "#vexa-chat-inputrow{display:flex;gap:8px;padding:12px 14px;border-top:1px solid rgba(236,231,222,0.13);background:#141412;}",
    "#vexa-chat-input{flex:1;background:#0d0d0b;border:1px solid rgba(236,231,222,0.13);border-radius:3px;color:#ece7de;",
    "font-family:inherit;font-size:14px;padding:10px 12px;outline:none;}",
    "#vexa-chat-input:focus{border-color:rgba(236,231,222,0.4);}",
    "#vexa-chat-input::placeholder{color:#a29b8f;}",
    "#vexa-chat-send{background:#3fb56f;border:none;border-radius:3px;color:#12110f;font-family:inherit;font-weight:600;",
    "font-size:14px;padding:10px 16px;cursor:pointer;}",
    "#vexa-chat-send:hover{background:#54c983;}",
    "@media (max-width:480px){#vexa-chat-panel{right:0;bottom:0;width:100vw;max-width:100vw;height:78vh;max-height:78vh;",
    "border-radius:0;border-left:none;border-right:none;border-bottom:none;}#vexa-chat-launcher{bottom:16px;right:16px;}}"
  ].join("\n");

  var INTENTS = [
    {
      keys: ["hello", "hi", "hey", "salam", "salaam", "good morning", "good evening", "yo"],
      minLen: true,
      answer: "Hey, I'm " + BOT_NAME + ", the Voyager Systems assistant. I can help with products, prices, payments, refunds and getting your purchase. What do you need?"
    },
    {
      keys: ["what is vexa", "about vexa", "who are you guys", "who are you", "what do you do", "about the company", "what is this site", "about"],
      answer: "Voyager Systems builds execution systems and professional training, built on discipline, ethics and real skill development. The full story is on The Voyager Systems Standard page: <a href=\"about.html\">about.html</a>"
    },
    {
      keys: ["high-ticket closer", "high ticket", "closer blueprint", "closing", "sales training", "flagship", "the blueprint"],
      answer: "The High-Ticket Closer Blueprint is our flagship: a complete training system for beginners entering professional sales, with a 90-day plan. Price was $197, digital PDF. This is an outdated edition and access is closed, so it is not available to buy."
    },
    {
      keys: ["ai income machine", "income machine", "make money with ai", "ai tools", "$25", "25 dollars"],
      answer: "The AI Income Machine is the 2024 no-BS blueprint (an outdated edition): a step-by-step system for getting started with free AI tools, built for beginners with no experience and no startup capital. Price was $25. This is an outdated edition and access is closed, so it is not available to buy.\n\nHeads up: income figures are illustrative examples, not guarantees. See the <a href=\"disclaimer.html\">Earnings Disclaimer</a>."
    },
    {
      keys: ["execution vault", "the vault", "2026 vault", "$499", "499"],
      answer: "The 2024 AI Execution Vault was $499 with a single-entity internal use license. This is an outdated edition and access is closed, so it is not available to buy."
    },
    {
      keys: ["product", "what do you sell", "what do you offer", "courses", "course", "offer", "catalog", "buy something", "what can i buy"],
      answer: "Three products, all outdated editions with access closed (not available to buy right now):\n\n1. High-Ticket Closer Blueprint - $197 (flagship sales training)\n2. AI Income Machine - $25 (AI side-income system for beginners)\n3. 2024 AI Execution Vault - $499\n\nSee them on <a href=\"products.html\">products.html</a>."
    },
    {
      keys: ["price", "cost", "how much", "pricing", "expensive", "cheap"],
      answer: "Listed prices (all three are outdated editions and access is closed, so none can be bought right now):\n\n- High-Ticket Closer Blueprint: $197\n- AI Income Machine: $25\n- 2024 AI Execution Vault: $499"
    },
    {
      keys: ["how do i pay", "how to pay", "payment method", "payment methods", "credit card", "debit card", "paypal", "checkout", "how to buy", "how do i buy", "purchase", "where do i buy", "buy now"],
      answer: "All three products are outdated editions and access is closed, so there is nothing to buy right now. Past purchases were handled by a third-party payment processor. Questions? Leave a message on the <a href=\"contact.html\">Contact page</a>."
    },
    {
      keys: ["payment problem", "payment failed", "declined", "card declined", "charged twice", "double charged", "payment issue", "cant pay", "can't pay", "cannot pay", "wont accept my card", "won't accept", "payment not working", "error at checkout", "trouble paying", "money taken"],
      answer: "Payments were processed by a third-party payment processor, not by Voyager Systems directly. First check your inbox for the payment receipt: it confirms whether the charge went through.\n\nIf something is still wrong, leave us a message on the <a href=\"contact.html\">Contact page</a>: tell us which product it was (Blueprint, AI Income Machine or Vault), what happened at checkout, and the email you used. We will get back to you."
    },
    {
      keys: ["refund", "money back", "cancel my order", "get my money", "return"],
      answer: "These are digital products with instant access, so all sales are final and non-refundable: by purchasing you request immediate access and waive the right of withdrawal.\n\nIf you believe there is an exceptional case, leave a message on the <a href=\"contact.html\">Contact page</a> with the product name and the email you purchased with, and we will look at it."
    },
    {
      keys: ["access code", "login", "log in", "sign in", "members area", "member area", "members", "cant login", "can't log in", "code not working", "lost my code", "password"],
      answer: "Your purchase is delivered instantly to the email you used at checkout, no separate login is needed. Check the purchase confirmation email (and the spam folder).\n\nMissing it? Leave a message on the <a href=\"contact.html\">Contact page</a> with the product name and purchase email and we will sort it out."
    },
    {
      keys: ["didnt receive", "didn't receive", "did not receive", "no email", "where is my product", "download", "delivery", "never got", "didnt get", "didn't get", "access my purchase", "get my purchase"],
      answer: "Your purchase confirmation email carries your access details. Check spam and promotions folders too.\n\nStill nothing? Message us on the <a href=\"contact.html\">Contact page</a>: product name, purchase email, and roughly when you bought it. We will get back to you."
    },
    {
      keys: ["guarantee", "will i make money", "income claim", "results", "does it work", "scam", "legit", "trust", "real"],
      answer: "Fair question. No income is guaranteed: every figure on this site is an illustrative example, not a promise, and the full <a href=\"disclaimer.html\">Earnings Disclaimer</a> says exactly that.\n\nOn trust: past payments were handled by a third-party payment processor, our terms are in the open on the <a href=\"privacy.html\">Privacy Policy</a>, and the thinking behind Voyager Systems is on <a href=\"about.html\">The Voyager Systems Standard</a>."
    },
    {
      keys: ["affiliate", "promote", "partner", "commission", "jv"],
      answer: "For partnership or affiliate questions, leave a message on the <a href=\"contact.html\">Contact page</a> and we will get back to you."
    },
    {
      keys: ["privacy", "my data", "cookies", "cookie", "gdpr", "personal information"],
      answer: "Everything about data handling is in the <a href=\"privacy.html\">Privacy Policy</a>. Short version: this site uses cookies for analytics only, and only with your consent. Past purchase data was processed by a third-party payment processor under its own privacy policy."
    },
    {
      keys: ["contact", "talk to a human", "real person", "support", "help me", "email you", "reach you", "customer service", "speak to someone"],
      answer: "You can reach the team directly through the <a href=\"contact.html\">Contact page</a>: leave your name, email and what it is about (include the product name if it is about an order or payment). We respond clearly and directly."
    },
    {
      keys: ["thank", "thanks", "thx", "great", "cool", "awesome", "perfect"],
      answer: "Anytime. If anything else comes up, products, payments, access, I'm right here."
    },
    {
      keys: ["bye", "goodbye", "see you", "later"],
      answer: "Take care. I'll be here if you need anything else."
    }
  ];

  var FALLBACK = "That one is outside what I can answer. Best move: leave us a message on the <a href=\"contact.html\">Contact page</a> and we will get back to you. If it is about a payment or an order, mention which product it is (Blueprint, AI Income Machine or Vault) and the email you bought with: payments were processed by a third-party payment processor, so those details help us trace it fast.";

  var CHIPS = [
    "Products & prices",
    "How do I pay?",
    "Refund policy",
    "I didn't get my purchase",
    "Talk to a human"
  ];

  var GREETING = "Hey, I'm " + BOT_NAME + ", the Voyager Systems assistant. Ask me anything about our products, prices, payments, refunds or getting your purchase. If I can't answer, I'll point you to a human.";

  function norm(s) {
    return (" " + s.toLowerCase().replace(/[^a-z0-9$\s]/g, " ").replace(/\s+/g, " ") + " ");
  }

  function findAnswer(input) {
    var t = norm(input);
    if (!t.trim()) return null;
    var best = null, bestScore = 0;
    for (var i = 0; i < INTENTS.length; i++) {
      var score = 0;
      for (var k = 0; k < INTENTS[i].keys.length; k++) {
        var key = norm(INTENTS[i].keys[k]).trim();
        if (key && t.indexOf(" " + key + " ") !== -1) score += key.length;
      }
      if (score > bestScore) { bestScore = score; best = INTENTS[i]; }
    }
    if (best && bestScore >= 3) return best.answer;
    return FALLBACK;
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function init() {
    if (document.getElementById("vexa-chat-panel")) return;

    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    var launcher = el("button", "", "Voy");
    launcher.id = "vexa-chat-launcher";
    launcher.setAttribute("aria-label", "Chat with Voy, the Voyager Systems assistant");
    launcher.innerHTML = "<span class=\"vexa-chat-v\" aria-hidden=\"true\"></span><span>Chat with Voy</span><span class=\"vexa-chat-dot\"></span>";

    var panel = el("div");
    panel.id = "vexa-chat-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Voy, Voyager Systems assistant");

    var head = el("div", "vexa-chat-head");
    head.innerHTML = "<div class=\"vexa-chat-v\" aria-hidden=\"true\"></div><div><div class=\"vexa-chat-title\">Voy</div><div class=\"vexa-chat-sub\">Voyager Systems assistant &middot; replies instantly</div></div>";
    var closeBtn = el("button", "", "&times;");
    closeBtn.id = "vexa-chat-close";
    closeBtn.setAttribute("aria-label", "Close chat");
    head.appendChild(closeBtn);

    var body = el("div");
    body.id = "vexa-chat-body";

    var chips = el("div");
    chips.id = "vexa-chat-chips";

    var inputRow = el("div");
    inputRow.id = "vexa-chat-inputrow";
    var input = el("input");
    input.id = "vexa-chat-input";
    input.type = "text";
    input.placeholder = "Type your question...";
    input.setAttribute("aria-label", "Type your question");
    input.autocomplete = "off";
    var sendBtn = el("button", "", "Send");
    sendBtn.id = "vexa-chat-send";
    inputRow.appendChild(input);
    inputRow.appendChild(sendBtn);

    panel.appendChild(head);
    panel.appendChild(body);
    panel.appendChild(chips);
    panel.appendChild(inputRow);
    document.body.appendChild(panel);
    document.body.appendChild(launcher);

    function scrollBody() { body.scrollTop = body.scrollHeight; }

    function addMsg(html, who) {
      var m = el("div", "vexa-chat-msg " + (who === "user" ? "vexa-chat-user" : "vexa-chat-bot"), html);
      body.appendChild(m);
      scrollBody();
      return m;
    }

    function esc(s) {
      return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function renderChips() {
      chips.innerHTML = "";
      CHIPS.forEach(function (c) {
        var b = el("button", "", esc(c));
        b.addEventListener("click", function () { ask(c); });
        chips.appendChild(b);
      });
    }

    function ask(text) {
      addMsg(esc(text), "user");
      var thinking = addMsg("...", "bot");
      setTimeout(function () {
        thinking.innerHTML = findAnswer(text);
        scrollBody();
      }, 350);
    }

    function open() {
      panel.classList.add("vexa-chat-open");
      launcher.classList.remove("vexa-chat-unread");
      if (!body.children.length) {
        addMsg(GREETING, "bot");
        renderChips();
      }
      setTimeout(function () { input.focus(); }, 100);
    }

    function close() { panel.classList.remove("vexa-chat-open"); }

    launcher.addEventListener("click", function () {
      if (panel.classList.contains("vexa-chat-open")) close(); else open();
    });
    closeBtn.addEventListener("click", close);
    sendBtn.addEventListener("click", function () {
      var v = input.value.trim();
      if (!v) return;
      input.value = "";
      ask(v);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var v = input.value.trim();
    if (!v) return;
        input.value = "";
        ask(v);
      }
    });

    var popped = false;
    try { popped = sessionStorage.getItem("vexaChatPopped") === "1"; } catch (e) {}
    if (!popped) {
      try { sessionStorage.setItem("vexaChatPopped", "1"); } catch (e) {}
      setTimeout(open, 1800);
    } else {
      launcher.classList.add("vexa-chat-unread");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

var c=document.createElement("script");c.src="copy-protection.js";document.body.appendChild(c);
var p=document.createElement("script");p.src="site-polish.js";document.body.appendChild(p);
var a=document.createElement("script");a.src="a11y-menu.js";document.body.appendChild(a);
