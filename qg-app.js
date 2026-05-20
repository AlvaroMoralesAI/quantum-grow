/* ═══════════════════════════════════════════════
   Quantum Grow — App Logic
   ═══════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ─── Hero video: native loop + parallax ─── */
  function setupHeroVideo() {
    const video = document.getElementById('hero-video');
    const poster = document.getElementById('hero-poster');
    if (!video) return;

    // Ensure autoplay attrs are set programmatically too (some mobile browsers)
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.autoplay = true;

    const tryPlay = () => video.play().catch(() => {});

    // Fade poster out once video is actually playing frames
    const onPlaying = () => {
      if (poster) poster.classList.add('hidden');
    };
    video.addEventListener('playing', onPlaying);
    video.addEventListener('loadeddata', () => {
      tryPlay();
      // If already past first frame, hide poster
      if (video.readyState >= 2) {
        setTimeout(() => poster && poster.classList.add('hidden'), 200);
      }
    });

    tryPlay();

    // Parallax on mousemove — applied to video element directly
    let tX = 0, tY = 0, cX = 0, cY = 0;
    const STR = 18, LERP = 0.06;

    const heroSection = document.getElementById('hero');
    const handleMove = (e) => {
      const r = heroSection.getBoundingClientRect();
      // Only react when mouse is over the hero area
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      tX = ((e.clientX - cx) / cx) * STR;
      tY = ((e.clientY - cy) / cy) * STR;
    };
    window.addEventListener('mousemove', handleMove, { passive: true });

    function tick() {
      cX += (tX - cX) * LERP;
      cY += (tY - cY) * LERP;
      video.style.transform =
        'translate(calc(-50% + ' + cX.toFixed(2) + 'px), calc(-50% + ' + cY.toFixed(2) + 'px)) scale(1.06)';
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ─── Navbar scroll ─── */
  function setupNavbar() {
    const nav = document.getElementById('navbar');
    if (!nav) return;
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      requestAnimationFrame(() => {
        nav.classList.toggle('scrolled', window.scrollY > 40);
        ticking = false;
      });
      ticking = true;
    }, { passive: true });
  }

  /* ─── Scroll reveal ─── */
  function setupRevealObserver() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const root = entry.target;
        root.classList.add('is-visible');
        const kids = root.querySelectorAll('.reveal');
        kids.forEach((kid, i) => {
          kid.style.transitionDelay = i * 80 + 'ms';
          requestAnimationFrame(() => kid.classList.add('is-visible'));
        });
        observer.unobserve(root);
      });
    }, { threshold: 0.15 });

    document.querySelectorAll('[data-reveal-root]').forEach((el) => observer.observe(el));
  }

  /* ─── Testimonial Deck (shuffle) ─── */
  function setupTestimonialDeck() {
    const deck = document.getElementById('testimonial-deck');
    if (!deck) return;
    const cards = Array.from(deck.querySelectorAll('.t-card'));
    if (cards.length < 2) return;

    /* positions[i] = slot of cards[i] (0=front, 1=middle, 2=back) */
    let positions = cards.map((_, i) => i % 3);
    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let dragCard = null;
    const SHUFFLE_THRESHOLD = 90;

    const counter = document.getElementById('t-counter-num');

    function applyPositions() {
      cards.forEach((card, i) => {
        const slot = positions[i];
        card.dataset.slot = slot === 0 ? 'front' : slot === 1 ? 'middle' : 'back';
        card.style.transform = '';
      });
      if (counter) {
        const frontI = positions.indexOf(0);
        counter.textContent = String(frontI + 1).padStart(2, '0');
      }
    }

    function shuffle() {
      /* Front card → back: each position decreases by 1 (mod 3), so 0→2, 1→0, 2→1 */
      positions = positions.map((p) => (p + 2) % 3);
      applyPositions();
    }

    function getFrontCard() {
      const i = positions.indexOf(0);
      return cards[i];
    }

    /* Drag interaction (pointer events) */
    deck.addEventListener('pointerdown', (e) => {
      const card = e.target.closest('.t-card');
      if (!card || card.dataset.slot !== 'front') return;
      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      dragCard = card;
      card.style.transition = 'none';
      try { card.setPointerCapture(e.pointerId); } catch (_) {}
    });

    deck.addEventListener('pointermove', (e) => {
      if (!dragging || dragCard !== e.target.closest('.t-card') && e.pointerId !== pointerId) return;
      if (!dragging || !dragCard) return;
      const dx = e.clientX - startX;
      const rot = -3.5 + dx * 0.04;
      dragCard.style.transform = 'translate(' + dx + 'px, 0) rotate(' + rot + 'deg)';
    });

    function endDrag(e) {
      if (!dragging || !dragCard) return;
      const dx = e.clientX - startX;
      dragging = false;
      dragCard.style.transition = '';
      const card = dragCard;
      dragCard = null;

      if (Math.abs(dx) > SHUFFLE_THRESHOLD) {
        /* Send the front card off-screen, then shuffle */
        const flyX = dx > 0 ? window.innerWidth : -window.innerWidth;
        card.style.transition = 'transform .35s cubic-bezier(.4,0,.2,1), opacity .35s ease';
        card.style.transform = 'translate(' + flyX + 'px, 0) rotate(' + (dx > 0 ? 18 : -18) + 'deg)';
        card.style.opacity = '0';
        setTimeout(() => {
          card.style.opacity = '';
          card.style.transition = '';
          shuffle();
        }, 320);
      } else if (Math.abs(dx) < 6) {
        /* Treat as click → shuffle */
        shuffle();
      } else {
        /* Snap back */
        card.style.transform = '';
      }
    }

    deck.addEventListener('pointerup', endDrag);
    deck.addEventListener('pointercancel', endDrag);
    deck.addEventListener('pointerleave', (e) => {
      if (dragging && dragCard) endDrag(e);
    });

    /* Click fallback (for non-pointer browsers) */
    deck.addEventListener('click', (e) => {
      if (dragging) return;
      const card = e.target.closest('.t-card');
      if (card && card.dataset.slot === 'front') {
        /* Already handled by pointerup click case in modern browsers; this is fallback */
      }
    });

    /* Auto-rotate every 8s (paused if user has interacted) */
    let autoTimer = setInterval(shuffle, 8000);
    let interacted = false;
    deck.addEventListener('pointerdown', () => {
      if (!interacted) {
        interacted = true;
        clearInterval(autoTimer);
      }
    }, { once: true });

    applyPositions();
  }

  /* ─── Pricing Toggle ─── */
  function setupPricingToggle() {
    const toggle = document.getElementById('pricing-toggle');
    const cards = document.getElementById('pricing-cards');
    if (!toggle || !cards) return;

    const buttons = toggle.querySelectorAll('.pt-btn');

    function setBilling(billing) {
      if (toggle.dataset.billing === billing) return;
      toggle.dataset.billing = billing;
      cards.dataset.billing = billing;

      const nums = cards.querySelectorAll('.pp-num[data-monthly]');
      const notes = cards.querySelectorAll('.pp-billing-note[data-monthly]');

      nums.forEach((el) => {
        const val = el.dataset[billing];
        if (!val) return;
        el.classList.add('is-swap');
        setTimeout(() => {
          el.textContent = val;
          el.classList.remove('is-swap');
        }, 200);
      });

      notes.forEach((el) => {
        const val = el.dataset[billing];
        if (!val) return;
        el.classList.add('is-swap');
        setTimeout(() => {
          el.textContent = val;
          el.classList.remove('is-swap');
        }, 200);
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => setBilling(btn.dataset.billing));
    });
  }

  /* ─── Smooth anchor scroll ─── */
  function setupAnchorScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ─── Init ─── */
  function init() {
    setupHeroVideo();
    setupNavbar();
    setupRevealObserver();
    setupTestimonialDeck();
    setupPricingToggle();
    setupAnchorScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
