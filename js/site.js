/* RapidRoutines marketing site: header, menu, scroll reveals and the product animations. */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
