/* ==========================================================================
   DLS Automation — Controlador Web Multipágina v2.4.1
   Cortina de Barrido GPU con Logo Plateado + Hero Video Sincronizado + Form
   ========================================================================== */
(function () {
  "use strict";

  // Limpia cualquier preferencia heredada del modo oscuro en navegadores previos
  try {
    localStorage.removeItem("dls_theme");
  } catch (e) {}

  // Endpoint opcional para envío real en GitHub Pages (compatible con Formspree o Web3Forms).
  // Ejemplo Formspree: "https://formspree.io/f/tu_codigo"
  // Mientras esté vacío (""), el formulario valida localmente y confirma la recepción sin recargar.
  var FORM_ENDPOINT = "";

  var root = document.documentElement;
  var prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function safePlay(video) {
    if (!video) return;
    try {
      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {});
      }
    } catch (e) {}
  }

  function safePause(video) {
    if (!video) return;
    try {
      video.pause();
    } catch (e) {}
  }

  // --------------------------------------------------------------------------
  // 1. MENÚ MÓVIL ACCESIBLE
  // --------------------------------------------------------------------------
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");

  function closeMobileNav() {
    if (mainNav && navToggle) {
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      var isOpen = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    var navLinks = mainNav.querySelectorAll("a");
    for (var i = 0; i < navLinks.length; i++) {
      navLinks[i].addEventListener("click", closeMobileNav);
    }
  }

  // --------------------------------------------------------------------------
  // 2. CORTINA DE BARRIDO DETERMINÍSTICA GPU CON LOGO PLATEADO (100 % CONSISTENTE)
  // --------------------------------------------------------------------------
  var wipe = document.getElementById("pageWipe");
  var wipeTimer = null;
  var safetyTimer = null;
  var isNavigating = false;

  function clearWipeTimers() {
    if (wipeTimer) {
      clearTimeout(wipeTimer);
      wipeTimer = null;
    }
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  }

  function resetWipe() {
    clearWipeTimers();
    isNavigating = false;
    root.classList.remove("wipe-active");
    if (wipe) {
      wipe.classList.remove("wipe-prep-in", "wipe-cover", "wipe-reveal");
    }
    try {
      sessionStorage.removeItem("dls_wipe_in");
    } catch (e) {}
  }

  function alignInitialHashNow() {
    if (!window.location.hash || window.location.hash.length < 2) return;
    var target = null;
    try {
      target = document.querySelector(window.location.hash);
    } catch (e) {
      return;
    }
    if (!target) return;
    try {
      target.scrollIntoView({ behavior: "instant", block: "start" });
    } catch (e) {
      target.scrollIntoView(true);
    }
  }

  // Fase 2 (Entrada): si <head> marcó wipe-active, la cortina ya cubre el 100 % desde el fotograma 0.
  // Esperamos a que el DOM y el primer pintado se estabilicen antes de deslizarla (0% -> 100%, 380ms)
  // para evitar caída de fotogramas durante la decodificación inicial.
  function runEntryReveal() {
    try {
      sessionStorage.removeItem("dls_wipe_in");
    } catch (e) {}

    if (!wipe || prefersReducedMotion) {
      resetWipe();
      return;
    }

    alignInitialHashNow();

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!root.classList.contains("wipe-active")) return;

        // Breve respiro de 45ms tras el primer pintado para vaciar la cola de decodificación inicial
        wipeTimer = setTimeout(function () {
          if (!root.classList.contains("wipe-active")) return;

          var done = false;
          function finishReveal() {
            if (done) return;
            done = true;
            wipe.removeEventListener("transitionend", onRevealEnd);
            resetWipe();
          }
          function onRevealEnd(ev) {
            if (ev.target === wipe && ev.propertyName === "transform") {
              finishReveal();
            }
          }

          wipe.addEventListener("transitionend", onRevealEnd);
          wipe.classList.add("wipe-reveal");
          root.classList.remove("wipe-active");
          wipeTimer = setTimeout(finishReveal, 460);
        }, 45);
      });
    });
  }

  if (root.classList.contains("wipe-active")) {
    if (prefersReducedMotion || !wipe) {
      resetWipe();
    } else {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", runEntryReveal, { once: true });
      } else {
        runEntryReveal();
      }
      // Seguro global para impedir que la cortina quede fija ante cualquier interrupción
      safetyTimer = setTimeout(function () {
        if (root.classList.contains("wipe-active")) {
          resetWipe();
        }
      }, 1300);
    }
  }

  // Blindaje BFCache / Atrás-Adelante del navegador
  window.addEventListener("pageshow", function (ev) {
    isNavigating = false;
    if (
      ev.persisted ||
      (wipe && (wipe.classList.contains("wipe-cover") || wipe.classList.contains("wipe-prep-in")))
    ) {
      resetWipe();
    }
  });

  function isInternalPageLink(anchor) {
    var raw = anchor.getAttribute("href");
    if (!raw || raw.charAt(0) === "#") return false;
    if (/^(mailto:|tel:|javascript:)/i.test(raw)) return false;
    if (anchor.hasAttribute("download")) return false;
    var target = anchor.getAttribute("target");
    if (target && target !== "_self") return false;

    try {
      var dest = new URL(raw, window.location.href);
      var curr = new URL(window.location.href);
      if (dest.protocol !== curr.protocol) return false;
      if (dest.protocol !== "file:" && dest.origin !== curr.origin) return false;
      if (dest.pathname === curr.pathname && dest.hash) return false;
      if (!/\.html$/i.test(dest.pathname) && dest.pathname !== "/") return false;
      return true;
    } catch (e) {
      return false;
    }
  }

  // Fase 1 (Salida): intercepta clics a otras páginas .html y desliza cortina (-100% -> 0%, 320ms)
  document.addEventListener("click", function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) {
      return;
    }
    var anchor = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!anchor || !isInternalPageLink(anchor)) return;

    var destHref = anchor.href;
    // Evitar recarga innecesaria si se pulsa el enlace de la misma página activa sin hash
    try {
      var dUrl = new URL(destHref, window.location.href);
      var cUrl = new URL(window.location.href);
      if (dUrl.pathname === cUrl.pathname && !dUrl.hash) {
        ev.preventDefault();
        closeMobileNav();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
        return;
      }
    } catch (e) {}

    closeMobileNav();

    // Si el usuario prefiere movimiento reducido, navegación directa sin barrido
    if (prefersReducedMotion || !wipe) {
      return;
    }

    ev.preventDefault();
    if (isNavigating) return;
    isNavigating = true;
    clearWipeTimers();

    // Pausar cualquier video activo antes de deslizar la cortina para liberar 100 % el decodificador GPU
    var playingVids = document.querySelectorAll("video");
    for (var pv = 0; pv < playingVids.length; pv++) {
      safePause(playingVids[pv]);
    }

    // Anclar al borde izquierdo (-100%) sin transición, forzar reflow y lanzar barrido GPU (320ms)
    root.classList.remove("wipe-active");
    wipe.classList.remove("wipe-cover", "wipe-reveal");
    wipe.classList.add("wipe-prep-in");
    void wipe.offsetWidth;

    var navigated = false;
    function commitNavigation() {
      if (navigated) return;
      navigated = true;
      wipe.removeEventListener("transitionend", onCoverEnd);
      try {
        sessionStorage.setItem("dls_wipe_in", "1");
      } catch (e) {}
      window.location.href = destHref;
    }

    function onCoverEnd(evEnd) {
      if (evEnd.target === wipe && evEnd.propertyName === "transform") {
        commitNavigation();
      }
    }

    requestAnimationFrame(function () {
      wipe.addEventListener("transitionend", onCoverEnd);
      wipe.classList.remove("wipe-prep-in");
      wipe.classList.add("wipe-cover");
      // Respaldo de seguridad a 380ms para no bloquear nunca la navegación
      wipeTimer = setTimeout(commitNavigation, 380);
    });
  });

  // --------------------------------------------------------------------------
  // 2B. PAUSA AUTOMÁTICA DE ANIMACIONES DE CABECERA CUANDO ESTÁN FUERA DE PANTALLA
  // --------------------------------------------------------------------------
  var heroInView = true;
  (function initOffscreenPause() {
    if (!("IntersectionObserver" in window)) return;
    var targets = document.querySelectorAll(".hero-carousel, .page-hero");
    if (!targets.length) return;

    var obs = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var el = entries[i].target;
          var visible = entries[i].isIntersecting;
          el.classList.toggle("is-offscreen", !visible);
          if (el.id === "heroCarousel") {
            heroInView = visible;
            el.dispatchEvent(new CustomEvent("dls:herovisibility", { detail: { visible: visible } }));
          }
        }
      },
      { threshold: 0.05 }
    );

    for (var t = 0; t < targets.length; t++) {
      obs.observe(targets[t]);
    }
  })();

  // --------------------------------------------------------------------------
  // 3. HERO CARRUSEL FULL-BLEED (reproducción fluida sin tirones + sincronización exacta)
  // --------------------------------------------------------------------------
  (function initHeroCarousel() {
    var carousel = document.getElementById("heroCarousel");
    if (!carousel) return;

    var slides = carousel.querySelectorAll(".hero-slide");
    var progBtns = carousel.querySelectorAll(".hero-prog-btn");
    var pauseBtn = document.getElementById("heroPauseBtn");
    if (!slides.length) return;

    var current = 0;
    var paused = prefersReducedMotion;
    var timer = null;
    var slideStartedAt = 0;
    var remainingMs = 0;
    var activeEndedVideo = null;
    var activeEndedHandler = null;
    var activePlayHandler = null;
    var playWaitTimer = null;
    var parkTimers = [];

    // Precarga escalonada: Slide 3 pasa a preload="auto" tras window.load para no competir con Slide 2
    window.addEventListener("load", function () {
      var vids = carousel.querySelectorAll(".hero-video");
      for (var i = 0; i < vids.length; i++) {
        if (vids[i].getAttribute("preload") !== "auto") {
          vids[i].setAttribute("preload", "auto");
        }
      }
    });

    function getSlideDurationMs(idx) {
      var slide = slides[idx];
      var vid = slide ? slide.querySelector(".hero-video") : null;
      if (vid && isFinite(vid.duration) && vid.duration > 0.5) {
        return Math.round(vid.duration * 1000);
      }
      var attr = slide ? parseInt(slide.getAttribute("data-duration"), 10) : NaN;
      return !isNaN(attr) && attr > 500 ? attr : 5000;
    }

    function detachVideoListeners() {
      if (playWaitTimer) {
        clearTimeout(playWaitTimer);
        playWaitTimer = null;
      }
      if (activeEndedVideo && activeEndedHandler) {
        activeEndedVideo.removeEventListener("ended", activeEndedHandler);
      }
      if (activeEndedVideo && activePlayHandler) {
        activeEndedVideo.removeEventListener("playing", activePlayHandler);
      }
      activeEndedVideo = null;
      activeEndedHandler = null;
      activePlayHandler = null;
    }

    function clearSlideTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function clearParkTimers() {
      for (var i = 0; i < parkTimers.length; i++) {
        clearTimeout(parkTimers[i]);
      }
      parkTimers = [];
    }

    function restartProgressBar(idx, durationMs, holdPaused) {
      for (var i = 0; i < progBtns.length; i++) {
        var btn = progBtns[i];
        var fill = btn.querySelector(".hero-prog-fill");
        btn.classList.remove("is-active");
        btn.setAttribute("aria-selected", "false");
        if (fill) {
          fill.style.animation = "none";
          fill.style.animationPlayState = "";
          void fill.offsetWidth;
          fill.style.animation = "";
        }
      }
      if (progBtns[idx]) {
        progBtns[idx].style.setProperty("--slide-duration", durationMs + "ms");
        progBtns[idx].classList.add("is-active");
        progBtns[idx].setAttribute("aria-selected", "true");
        var activeFill = progBtns[idx].querySelector(".hero-prog-fill");
        if (activeFill && holdPaused) {
          activeFill.style.animationPlayState = "paused";
        }
      }
    }

    function releaseProgressBar(idx) {
      if (!progBtns[idx]) return;
      var activeFill = progBtns[idx].querySelector(".hero-prog-fill");
      if (activeFill) {
        activeFill.style.animationPlayState = "";
      }
    }

    function scheduleAdvance(delayMs, hasVideo) {
      clearSlideTimer();
      if (paused || document.hidden || !heroInView) return;
      slideStartedAt = Date.now();
      remainingMs = Math.max(120, delayMs);
      var safeDelay = hasVideo ? remainingMs + 450 : remainingMs;
      timer = setTimeout(function () {
        goTo(current + 1);
      }, safeDelay);
    }

    function pauseAndParkInactiveVideos(activeIdx) {
      clearParkTimers();
      for (var i = 0; i < slides.length; i++) {
        if (i === activeIdx) continue;
        var vid = slides[i].querySelector(".hero-video");
        if (vid) {
          safePause(vid);
          // Rebobinar a t=0 una vez completado el fade-out (700ms) para que el próximo ingreso sea instantáneo
          (function (v) {
            var pt = setTimeout(function () {
              if (v.paused && v.currentTime > 0.05) {
                try {
                  v.currentTime = 0;
                } catch (e) {}
              }
            }, 700);
            parkTimers.push(pt);
          })(vid);
        }
      }
    }

    function goTo(index) {
      clearSlideTimer();
      detachVideoListeners();

      current = (index + slides.length) % slides.length;
      for (var i = 0; i < slides.length; i++) {
        var active = i === current;
        slides[i].classList.toggle("is-active", active);
        slides[i].setAttribute("aria-hidden", String(!active));
      }

      pauseAndParkInactiveVideos(current);

      var activeSlide = slides[current];
      var activeVid = activeSlide.querySelector(".hero-video");
      var durationMs = getSlideDurationMs(current);
      remainingMs = durationMs;

      if (activeVid) {
        if (activeVid.ended || activeVid.currentTime > 0.15) {
          try {
            activeVid.currentTime = 0;
          } catch (e) {}
        }

        var expectedSlide = current;
        activeEndedVideo = activeVid;
        activeEndedHandler = function () {
          if (current === expectedSlide && !paused && !document.hidden && heroInView) {
            goTo(current + 1);
          }
        };
        activeVid.addEventListener("ended", activeEndedHandler);

        var shouldPlay = !paused && !prefersReducedMotion && !document.hidden && heroInView;
        var isReadyNow = activeVid.readyState >= 3;

        if (!shouldPlay) {
          restartProgressBar(current, durationMs, false);
          safePause(activeVid);
          return;
        }

        if (isReadyNow) {
          restartProgressBar(current, durationMs, false);
          safePlay(activeVid);
          scheduleAdvance(durationMs, true);
        } else {
          // Si el video aún está decodificando su primer fotograma, esperamos `playing` antes de correr la barra
          restartProgressBar(current, durationMs, true);
          var started = false;
          function startSync() {
            if (started || current !== expectedSlide) return;
            started = true;
            if (playWaitTimer) {
              clearTimeout(playWaitTimer);
              playWaitTimer = null;
            }
            var exactDur = getSlideDurationMs(expectedSlide);
            remainingMs = exactDur;
            if (progBtns[expectedSlide]) {
              progBtns[expectedSlide].style.setProperty("--slide-duration", exactDur + "ms");
            }
            releaseProgressBar(expectedSlide);
            scheduleAdvance(exactDur, true);
          }
          activePlayHandler = startSync;
          activeVid.addEventListener("playing", activePlayHandler, { once: true });
          safePlay(activeVid);
          playWaitTimer = setTimeout(startSync, 1400);
        }
      } else {
        restartProgressBar(current, durationMs, false);
        scheduleAdvance(durationMs, false);
      }
    }

    function setPaused(state) {
      var nextPaused = Boolean(state);
      if (nextPaused === paused) return;
      paused = nextPaused;
      carousel.classList.toggle("is-paused", paused);
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", String(paused));
        pauseBtn.setAttribute(
          "aria-label",
          paused ? "Reanudar carrusel" : "Pausar carrusel"
        );
      }

      var activeVid = slides[current].querySelector(".hero-video");

      if (paused) {
        clearSlideTimer();
        if (activeVid && isFinite(activeVid.duration) && activeVid.duration > 0) {
          remainingMs = Math.max(120, Math.round((activeVid.duration - activeVid.currentTime) * 1000));
        } else if (slideStartedAt) {
          remainingMs = Math.max(120, remainingMs - (Date.now() - slideStartedAt));
        }
        if (activeVid) safePause(activeVid);
      } else {
        if (activeVid) {
          if (activeVid.ended) {
            goTo(current + 1);
            return;
          }
          if (!prefersReducedMotion && !document.hidden && heroInView) {
            safePlay(activeVid);
          }
        }
        scheduleAdvance(remainingMs || getSlideDurationMs(current), Boolean(activeVid));
      }
    }

    for (var b = 0; b < progBtns.length; b++) {
      (function (idx) {
        progBtns[idx].addEventListener("click", function () {
          goTo(idx);
        });
      })(b);
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        setPaused(!paused);
      });
    }

    function syncRuntimeState() {
      var activeVid = slides[current].querySelector(".hero-video");
      if (document.hidden || !heroInView) {
        clearSlideTimer();
        if (activeVid) safePause(activeVid);
        carousel.classList.add("is-paused");
      } else {
        carousel.classList.toggle("is-paused", paused);
        if (!paused) {
          if (activeVid && !prefersReducedMotion) {
            safePlay(activeVid);
          }
          scheduleAdvance(remainingMs || getSlideDurationMs(current), Boolean(activeVid));
        }
      }
    }

    document.addEventListener("visibilitychange", syncRuntimeState);
    carousel.addEventListener("dls:herovisibility", syncRuntimeState);

    carousel.classList.toggle("is-paused", paused);
    if (pauseBtn) {
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.setAttribute("aria-label", paused ? "Reanudar carrusel" : "Pausar carrusel");
    }
    goTo(0);
  })();

  // --------------------------------------------------------------------------
  // 4. SCROLL SUAVE PARA ANCLAS LOCALES Y ALINEACIÓN DE HASH ENTRE PÁGINAS
  // --------------------------------------------------------------------------
  alignInitialHashNow();
  window.addEventListener("load", function () {
    requestAnimationFrame(alignInitialHashNow);
  });

  var localAnchors = document.querySelectorAll('a[href^="#"]');
  var msgInput = document.getElementById("mensaje");

  for (var j = 0; j < localAnchors.length; j++) {
    localAnchors[j].addEventListener("click", function (ev) {
      var targetId = this.getAttribute("href");
      if (!targetId || targetId === "#") return;
      var targetEl = document.querySelector(targetId);
      if (targetEl) {
        ev.preventDefault();
        var scrollBehavior = prefersReducedMotion ? "auto" : "smooth";
        targetEl.scrollIntoView({ behavior: scrollBehavior, block: "start" });

        var topic = this.getAttribute("data-topic");
        if (topic && msgInput) {
          msgInput.value = "Solicitud de evaluación — " + topic + ": ";
          msgInput.focus({ preventScroll: true });
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // 5. TRANSICIONES DISCRETAS DE SCROLL (IntersectionObserver)
  // --------------------------------------------------------------------------
  (function initScrollReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length || prefersReducedMotion || !("IntersectionObserver" in window)) return;

    var vh = window.innerHeight || 900;
    for (var k = 0; k < items.length; k++) {
      if (items[k].getBoundingClientRect().top < vh * 0.96) {
        items[k].classList.add("is-visible");
      }
    }

    root.classList.add("js-reveal");

    var revealObs = new IntersectionObserver(
      function (entries) {
        for (var e = 0; e < entries.length; e++) {
          if (entries[e].isIntersecting) {
            entries[e].target.classList.add("is-visible");
            revealObs.unobserve(entries[e].target);
          }
        }
      },
      { threshold: 0.04, rootMargin: "0px 0px -12px 0px" }
    );

    for (var m = 0; m < items.length; m++) {
      if (!items[m].classList.contains("is-visible")) {
        revealObs.observe(items[m]);
      }
    }
  })();

  // --------------------------------------------------------------------------
  // 6. VALIDACIÓN DEL FORMULARIO #contacto (4 CAMPOS + ENDPOINT GITHUB PAGES)
  // --------------------------------------------------------------------------
  var form = document.getElementById("contactForm");
  var feedback = document.getElementById("formFeedback");

  if (form && feedback) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var nombre = document.getElementById("nombre").value.trim();
      var empresa = document.getElementById("empresa").value.trim();
      var correo = document.getElementById("correo").value.trim();
      var mensaje = document.getElementById("mensaje").value.trim();
      var submitBtn = form.querySelector('button[type="submit"]');
      var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!nombre || !empresa || !correo || !mensaje) {
        feedback.className = "form-feedback err";
        feedback.textContent = "Por favor, complete todos los campos obligatorios.";
        return;
      }

      if (!emailRegex.test(correo)) {
        feedback.className = "form-feedback err";
        feedback.textContent = "Ingrese una dirección de correo electrónico válida.";
        return;
      }

      if (mensaje.length < 10) {
        feedback.className = "form-feedback err";
        feedback.textContent = "Incluya un mensaje breve de al menos 10 caracteres.";
        return;
      }

      if (FORM_ENDPOINT) {
        if (submitBtn) submitBtn.disabled = true;
        fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { "Accept": "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: nombre,
            empresa: empresa,
            correo: correo,
            mensaje: mensaje,
            pagina: document.title
          })
        })
          .then(function (res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
            feedback.className = "form-feedback ok";
            feedback.textContent =
              "Gracias por su consulta. Hemos recibido su mensaje y nuestro equipo de ingeniería se pondrá en contacto a la brevedad.";
            form.reset();
          })
          .catch(function () {
            feedback.className = "form-feedback err";
            feedback.textContent =
              "No fue posible enviar el formulario en este momento. Escríbanos directamente a ingenieria@dlsautomation.do.";
          })
          .finally(function () {
            if (submitBtn) submitBtn.disabled = false;
          });
      } else {
        feedback.className = "form-feedback ok";
        feedback.textContent =
          "Gracias por su consulta. Hemos recibido su mensaje y nuestro equipo de ingeniería se pondrá en contacto a la brevedad.";
        form.reset();
      }
    });
  }
})();
