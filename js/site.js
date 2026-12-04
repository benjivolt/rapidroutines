/* RapidRoutines marketing site: header, menu, scroll reveals and the product animations. */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";

  /* Header border once the page scrolls, and the mobile menu */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  var menuBtn = document.querySelector(".menu-btn");
  var menu = document.getElementById("mobile-menu");
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  /* Reveal on scroll. Anything with data-play also starts its animation when seen. */
  var players = {};
  function play(el) {
    var name = el.getAttribute("data-play");
    if (name && players[name] && !el.__played) {
      el.__played = true;
      players[name](el);
    }
  }
  var targets = document.querySelectorAll(".reveal, [data-play]");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          play(e.target);
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.15 }
    );
    targets.forEach(function (t) {
      io.observe(t);
    });
  } else {
    targets.forEach(function (t) {
      t.classList.add("in");
    });
    window.addEventListener("load", function () {
      targets.forEach(play);
    });
  }

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  var ease = function (t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  var mix = function (a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };

  /* Count up numbers: <strong data-count="30">0</strong> */
  players.count = function (root) {
    root.querySelectorAll("[data-count]").forEach(function (n) {
      var end = Number(n.getAttribute("data-count"));
      var start = performance.now();
      var dur = 1200;
      (function tick(now) {
        var t = Math.min(1, (now - start) / dur);
        n.textContent = Math.round(end * ease(t));
        if (t < 1) requestAnimationFrame(tick);
      })(start);
    });
  };

  /* The phone: a push-up set counted the way RepBot counts it.
     Joint positions come from the dashboard's pose diagrams (top and bottom of a rep). */
  var TOP = { head: [122.5, -63.8], shoulder: [110.5, -58.8], elbow: [110, -30.8], wrist: [110.5, -4.8], hip: [66.3, -40], knee: [29.5, -24.4], ankle: [-5.5, -9.5], toe: [0, 0] };
  var LOW = { head: [128.9, -37.3], shoulder: [116.2, -34.6], elbow: [91.1, -22.1], wrist: [110.5, -4.8], hip: [69.2, -24.6], knee: [30.1, -16.3], ankle: [-7.1, -8.4], toe: [0, 0] };
  var BONES = [
    ["shoulder", "elbow"],
    ["elbow", "wrist"],
    ["shoulder", "hip"],
    ["hip", "knee"],
    ["knee", "ankle"],
    ["ankle", "toe"],
  ];
  var CUES = ["Full depth", "Body in one line", "Elbows at 45°", "Steady tempo", "Full lockout"];
  var SCORES = [92, 95, 90, 96, 94, 97, 93, 95, 91, 96, 94, 98, 95, 93, 96];

  players.phone = function (root) {
    var svg = root.querySelector("svg.figure");
    var countEl = root.querySelector("[data-reps]");
    var scoreEl = root.querySelector("[data-score]");
    var ring = root.querySelector("[data-ring]");
    var bar = root.querySelector("[data-progress]");
    var cue = root.querySelector(".cue");
    var cueText = cue && cue.querySelector("span");
    var repBars = root.querySelectorAll(".reps i");
    var target = 15;
    if (!svg) return;

    el("line", { x1: -40, x2: 170, y1: 1.5, y2: 1.5, stroke: "rgba(237,237,237,0.12)", "stroke-width": 0.8 }, svg);
    var under = el("g", { stroke: "rgba(0,0,0,0.5)", "stroke-width": 5, "stroke-linecap": "round" }, svg);
    var over = el("g", { stroke: "#5aaee3", "stroke-width": 2.2, "stroke-linecap": "round" }, svg);
    var lines = BONES.map(function () {
      return [el("line", {}, under), el("line", {}, over)];
    });
    var head = el("circle", { r: 7.5, fill: "none", stroke: "#5aaee3", "stroke-width": 2.2 }, svg);
    var dots = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"].map(function () {
      return el("circle", { r: 2.4, fill: "#ededed" }, svg);
    });

    function draw(t) {
      var j = {};
      for (var k in TOP) j[k] = mix(TOP[k], LOW[k], t);
      BONES.forEach(function (b, i) {
        lines[i].forEach(function (l) {
          l.setAttribute("x1", j[b[0]][0]);
          l.setAttribute("y1", j[b[0]][1]);
          l.setAttribute("x2", j[b[1]][0]);
          l.setAttribute("y2", j[b[1]][1]);
        });
      });
      head.setAttribute("cx", j.head[0]);
      head.setAttribute("cy", j.head[1]);
      ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"].forEach(function (k, i) {
        dots[i].setAttribute("cx", j[k][0]);
        dots[i].setAttribute("cy", j[k][1]);
      });
    }

    var reps = 0;
    function setRep(n) {
      reps = n;
      countEl.textContent = n;
      if (bar) bar.style.width = (n / target) * 100 + "%";
      repBars.forEach(function (b, i) {
        b.classList.toggle("on", i < n);
        b.classList.toggle("last", i === n - 1);
      });
      if (n > 0) {
        var s = SCORES[(n - 1) % SCORES.length];
        scoreEl.textContent = s;
        if (ring) ring.style.strokeDashoffset = String(1 - s / 100);
      }
    }
    repBars.forEach(function (b, i) {
      b.style.height = 40 + ((SCORES[i] - 88) / 10) * 60 + "%";
    });

    if (reduce) {
      draw(0);
      setRep(12);
      return;
    }

    var period = 1900;
    var start = performance.now();
    var lastCycle = 0;
    var visible = true;
    var cueTimer = null;
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible) requestAnimationFrame(frame);
    }).observe(root);

    function frame(now) {
      var phase = ((now - start) % period) / period;
      var cycle = Math.floor((now - start) / period);
      // Down for 45% of the rep, a short pause, then up.
      var t = phase < 0.45 ? ease(phase / 0.45) : phase < 0.55 ? 1 : 1 - ease((phase - 0.55) / 0.45);
      draw(t);
      if (cycle !== lastCycle) {
        lastCycle = cycle;
        var next = reps >= target ? 0 : reps + 1;
        setRep(next);
        if (next && next % 3 === 0 && cue) {
          cueText.textContent = CUES[(next / 3 - 1) % CUES.length];
          cue.classList.add("show");
          clearTimeout(cueTimer);
          cueTimer = setTimeout(function () {
            cue.classList.remove("show");
          }, 1400);
        }
      }
      if (visible) requestAnimationFrame(frame);
    }
    setRep(0);
    requestAnimationFrame(frame);
  };

  /* Small looped figures for the step cards: two key poses blended back and forth. */
  var POSE_SETS = {
    squat: [
      { head: [0, -139], shoulder: [0, -126], elbow: [14, -101.8], wrist: [36.5, -88.8], hip: [0, -78], knee: [0, -38], ankle: [0, 0], toe: [11, 0] },
      { head: [15.8, -87.2], shoulder: [7.8, -76.9], elbow: [35.8, -77.9], wrist: [61.7, -78.8], hip: [-21.8, -39.1], knee: [17.8, -33.6], ankle: [0, 0], toe: [11, 0] },
    ],
  };
  players.figure = function (root) {
    var svg = root.querySelector("svg");
    var set = POSE_SETS[root.getAttribute("data-pose")] || POSE_SETS.squat;
    var g = el("g", { stroke: "#77777d", "stroke-width": 2.2, "stroke-linecap": "round" }, svg);
    var work = el("g", { stroke: "#4a9fd4", "stroke-width": 2.2, "stroke-linecap": "round" }, svg);
    var bones = [
      ["shoulder", "elbow", g],
      ["elbow", "wrist", g],
      ["shoulder", "hip", g],
      ["hip", "knee", work],
      ["knee", "ankle", g],
      ["ankle", "toe", g],
    ].map(function (b) {
      return [b[0], b[1], el("line", {}, b[2])];
    });
    var head = el("circle", { r: 7.5, fill: "none", stroke: "#77777d", "stroke-width": 2.2 }, svg);
    var dots = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"].map(function (k) {
      return [k, el("circle", { r: 2.4, fill: "#ededed" }, svg)];
    });
    function draw(t) {
      var j = {};
      for (var k in set[0]) j[k] = mix(set[0][k], set[1][k], t);
      bones.forEach(function (b) {
        b[2].setAttribute("x1", j[b[0]][0]);
        b[2].setAttribute("y1", j[b[0]][1]);
        b[2].setAttribute("x2", j[b[1]][0]);
        b[2].setAttribute("y2", j[b[1]][1]);
      });
      head.setAttribute("cx", j.head[0]);
      head.setAttribute("cy", j.head[1]);
      dots.forEach(function (d) {
        d[1].setAttribute("cx", j[d[0]][0]);
        d[1].setAttribute("cy", j[d[0]][1]);
      });
    }
    if (reduce) return draw(1);
    var start = performance.now();
    (function frame(now) {
      var p = ((now - start) % 2600) / 2600;
      draw(ease(p < 0.5 ? p * 2 : 2 - p * 2));
      requestAnimationFrame(frame);
    })(start);
  };

  /* Hold timer ring counting to its target */
  players.hold = function (root) {
    var ring = root.querySelector("[data-ring]");
    var label = root.querySelector("[data-time]");
    var target = 45;
    if (reduce) {
      label.textContent = "0:45";
      ring.style.strokeDashoffset = "0";
      return;
    }
    var start = performance.now();
    (function frame(now) {
      var s = ((now - start) / 1000) * 6 % (target + 8);
      var held = Math.min(target, s);
      ring.style.strokeDashoffset = String(1 - held / target);
      label.textContent = "0:" + String(Math.floor(held)).padStart(2, "0");
      ring.style.stroke = held >= target ? "#4cc38a" : "#4a9fd4";
      requestAnimationFrame(frame);
    })(start);
  };

  /* Bars grow one after another */
  players.bars = function (root) {
    root.querySelectorAll("[data-h], [data-w]").forEach(function (b, i) {
      var prop = b.hasAttribute("data-h") ? "height" : "width";
      b.style.transition = prop + " .8s cubic-bezier(0.22,1,0.36,1) " + i * 0.06 + "s";
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          b.style[prop] = b.getAttribute(prop === "height" ? "data-h" : "data-w");
        });
      });
    });
  };

  /* Chat lines appear in turn */
  players.chat = function (root) {
    root.querySelectorAll("[data-step]").forEach(function (m, i) {
      m.style.transition = "opacity .5s cubic-bezier(0.22,1,0.36,1), transform .5s cubic-bezier(0.22,1,0.36,1)";
      m.style.transitionDelay = i * 0.45 + "s";
      requestAnimationFrame(function () {
        m.style.opacity = "1";
        m.style.transform = "none";
      });
    });
  };

  /* Week strip checks fill in */
  players.week = function (root) {
    root.querySelectorAll("[data-done]").forEach(function (d, i) {
      setTimeout(function () {
        d.classList.add("done");
      }, 300 + i * 350);
    });
  };

  /* Testimonial clips: muted loops that play only while on screen, with a pause button.
     With reduced motion they wait for a press instead of starting by themselves. */
  players.clip = function (root) {
    var video = root.querySelector("video");
    var btn = root.querySelector(".clip-toggle");
    if (!video || !btn) return;
    var userPaused = reduce;
    var onScreen = false;
    btn.hidden = false;
    function sync() {
      var paused = userPaused || !onScreen;
      btn.classList.toggle("paused", userPaused);
      btn.setAttribute("aria-label", userPaused ? "Play video" : "Pause video");
      if (paused) video.pause();
      else {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
    }
    btn.addEventListener("click", function () {
      userPaused = !userPaused;
      sync();
    });
    new IntersectionObserver(
      function (e) {
        onScreen = e[0].isIntersecting;
        sync();
      },
      { threshold: 0.35 }
    ).observe(root);
    sync();
  };

  /* Contact form: posts JSON to /api/contact */
  var form = document.getElementById("contactForm");
  if (form) {
    var status = document.getElementById("contactFormStatus");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = form.querySelector("button[type=submit]");
      var data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        message: form.elements.message.value.trim(),
      };
      status.className = "status";
      if (!data.name || !data.email || !data.message) {
        status.textContent = "Fill in your name, email and message";
        status.classList.add("err");
        return;
      }
      btn.disabled = true;
      status.textContent = "Sending";
      fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) {
          return r.json().catch(function () {
            return {};
          }).then(function (body) {
            if (!r.ok) throw new Error(body.message || "Could not send your message");
            return body;
          });
        })
        .then(function () {
          form.reset();
          status.textContent = "Thanks, your message is on its way";
          status.classList.add("ok");
        })
        .catch(function (err) {
          status.textContent = err.message + ". You can also email support@rapidroutines.org";
          status.classList.add("err");
        })
        .finally(function () {
          btn.disabled = false;
        });
    });
  }
})();
