(function () {
  "use strict";

  var THEME_KEY = "intro-theme";
  var page = document.querySelector(".page");
  var mobileBar = document.querySelector(".mobile-bar");
  var nav = document.getElementById("siteNav");
  var navToggle = document.getElementById("navToggle");
  var navBackdrop = document.getElementById("navBackdrop");
  var themeToggles = document.querySelectorAll(".js-theme-toggle");
  var toTop = document.getElementById("toTop");
  var navLinks = nav ? nav.querySelectorAll('a[href^="#"]') : [];
  var sections = document.querySelectorAll("main section.section[id]");

  var reduceMotionMq = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false, addEventListener: function () {}, addListener: function () {} };
  var floatReduced = reduceMotionMq.matches;

  var lastScrollY = window.scrollY;
  var scrollImpulse = 0;
  var floatStates = new WeakMap();
  var floatRafId = 0;
  var floatLoopRunning = false;

  sections.forEach(function (sec) {
    floatStates.set(sec, { y: 0, vy: 0 });
  });

  function getFloatEl(sec) {
    return sec.querySelector(".section__float");
  }

  function resetFloatTransforms() {
    sections.forEach(function (sec) {
      var el = getFloatEl(sec);
      if (el) el.style.transform = "";
      var st = floatStates.get(sec);
      if (st) {
        st.y = 0;
        st.vy = 0;
      }
    });
    scrollImpulse = 0;
    lastScrollY = window.scrollY;
  }

  function stepScrollFloat() {
    if (floatReduced) {
      floatLoopRunning = false;
      floatRafId = 0;
      return;
    }

    var impulseDecay = 0.88;
    scrollImpulse *= impulseDecay;

    var needFrame = Math.abs(scrollImpulse) > 0.018;
    var stiffness = 0.2;
    var velDamp = 0.82;
    var maxOff = 34;

    sections.forEach(function (sec, index) {
      var el = getFloatEl(sec);
      if (!el) return;
      var st = floatStates.get(sec);
      if (!st) return;

      var gain = 0.38 + index * 0.055;
      var target = scrollImpulse * gain;
      if (target > maxOff) target = maxOff;
      if (target < -maxOff) target = -maxOff;

      st.vy = st.vy * velDamp + (target - st.y) * stiffness;
      st.y += st.vy;

      if (Math.abs(st.y) < 0.04 && Math.abs(st.vy) < 0.04 && Math.abs(target) < 0.5) {
        st.y = 0;
        st.vy = 0;
        el.style.transform = "";
      } else {
        el.style.transform = "translate3d(0," + st.y.toFixed(2) + "px,0)";
        needFrame = true;
      }
    });

    if (needFrame) {
      floatRafId = requestAnimationFrame(stepScrollFloat);
    } else {
      floatLoopRunning = false;
      floatRafId = 0;
    }
  }

  function kickScrollFloat() {
    if (floatReduced) return;
    if (!floatLoopRunning) {
      floatLoopRunning = true;
      floatRafId = requestAnimationFrame(stepScrollFloat);
    }
  }

  function onScrollImpulse() {
    if (floatReduced) return;
    var y = window.scrollY;
    var dy = y - lastScrollY;
    lastScrollY = y;
    scrollImpulse += dy * 0.58;
    if (scrollImpulse > 52) scrollImpulse = 52;
    if (scrollImpulse < -52) scrollImpulse = -52;
    kickScrollFloat();
  }

  function onReduceMotionChange() {
    floatReduced = reduceMotionMq.matches;
    if (floatReduced) {
      if (floatRafId) cancelAnimationFrame(floatRafId);
      floatRafId = 0;
      floatLoopRunning = false;
      resetFloatTransforms();
    } else {
      lastScrollY = window.scrollY;
      kickScrollFloat();
    }
  }

  if (reduceMotionMq.addEventListener) {
    reduceMotionMq.addEventListener("change", onReduceMotionChange);
  } else if (reduceMotionMq.addListener) {
    reduceMotionMq.addListener(onReduceMotionChange);
  }

  function getStoredTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (e) {
      return null;
    }
  }

  function setStoredTheme(value) {
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch (e) {
      /* ignore */
    }
  }

  function applyTheme(theme) {
    if (theme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  function initTheme() {
    var stored = getStoredTheme();
    if (stored === "light") {
      applyTheme("light");
    } else {
      applyTheme("dark");
    }
  }

  function toggleTheme() {
    var isLight = document.documentElement.getAttribute("data-theme") === "light";
    var next = isLight ? "dark" : "light";
    applyTheme(next);
    setStoredTheme(next);
  }

  function closeNav() {
    if (page) page.classList.remove("is-nav-open");
    if (mobileBar) mobileBar.classList.remove("is-nav-open");
    document.body.classList.remove("is-nav-open");
    if (navBackdrop) navBackdrop.setAttribute("hidden", "");
    if (navToggle) {
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "메뉴 열기");
    }
  }

  function openNav() {
    if (page) page.classList.add("is-nav-open");
    if (mobileBar) mobileBar.classList.add("is-nav-open");
    document.body.classList.add("is-nav-open");
    if (navBackdrop) navBackdrop.removeAttribute("hidden");
    if (navToggle) {
      navToggle.setAttribute("aria-expanded", "true");
      navToggle.setAttribute("aria-label", "메뉴 닫기");
    }
  }

  function toggleNav() {
    if (page && page.classList.contains("is-nav-open")) {
      closeNav();
    } else {
      openNav();
    }
  }

  function scrollOffset() {
    return window.innerWidth < 1024 ? 72 : 96;
  }

  function scrollToHash(hash, behavior) {
    if (!hash || hash === "#") return;
    var el = document.querySelector(hash);
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.scrollY - scrollOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: behavior || "smooth" });
  }

  function onNavLinkClick(e) {
    var href = e.currentTarget.getAttribute("href");
    if (!href || href.charAt(0) !== "#") return;
    e.preventDefault();
    scrollToHash(href);
    closeNav();
    history.pushState(null, "", href);
  }

  function updateActiveNav() {
    var y = window.scrollY + scrollOffset() + 24;
    var current = "";
    sections.forEach(function (section) {
      var id = section.id;
      if (!id) return;
      var top = section.getBoundingClientRect().top + window.scrollY;
      if (y >= top) current = "#" + id;
    });
    navLinks.forEach(function (link) {
      var href = link.getAttribute("href");
      link.classList.toggle("is-active", href === current);
    });
  }

  function onScroll() {
    updateActiveNav();
    onScrollImpulse();
    if (toTop) {
      toTop.classList.toggle("is-visible", window.scrollY > 420);
    }
  }

  function initReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  initTheme();
  initReveal();
  updateActiveNav();
  lastScrollY = window.scrollY;
  if (!floatReduced) {
    kickScrollFloat();
  }

  themeToggles.forEach(function (btn) {
    btn.addEventListener("click", toggleTheme);
  });

  if (navToggle && nav) {
    navToggle.addEventListener("click", toggleNav);
  }

  if (navBackdrop) {
    navBackdrop.addEventListener("click", closeNav);
  }

  navLinks.forEach(function (link) {
    link.addEventListener("click", onNavLinkClick);
  });

  window.addEventListener("scroll", onScroll, { passive: true });

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  window.addEventListener("hashchange", function () {
    scrollToHash(window.location.hash);
  });

  if (window.location.hash) {
    requestAnimationFrame(function () {
      scrollToHash(window.location.hash, "auto");
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeNav();
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth >= 1024) closeNav();
    lastScrollY = window.scrollY;
    if (!floatReduced) {
      kickScrollFloat();
    }
  });
})();
