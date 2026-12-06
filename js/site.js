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


  /* Video posters load as a clip nears the screen, not with the page */
  var posters = document.querySelectorAll("video[data-poster]");
  var setPoster = function (v) {
    v.poster = v.getAttribute("data-poster");
    v.removeAttribute("data-poster");
  };
  if ("IntersectionObserver" in window) {
    var po = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          setPoster(e.target);
          po.unobserve(e.target);
        });
      },
      { rootMargin: "800px 0px" }
    );
    posters.forEach(function (v) {
      po.observe(v);
    });
  } else posters.forEach(setPoster);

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
