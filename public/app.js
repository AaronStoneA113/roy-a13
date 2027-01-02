(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)').matches;
  const isHorizontal = () => window.innerWidth > 1024 && !prefersReduced && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

  // 1. Preloader -> Welcome Screen -> First Page choreography
  const preloader = document.getElementById('preloader');
  const welcomeScreen = document.getElementById('welcomeScreen');
  const pctEl = document.getElementById('preloaderPct');
  const fillEl = document.getElementById('preloaderFill');
  let welcomeDismissed = false;

  function playWelcomeEntrance() {
    if (prefersReduced || typeof gsap === 'undefined') return;
    gsap.from('.hero-copy .line', {
      yPercent: 110,
      opacity: 0,
      duration: 0.72,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });
    gsap.from('.hero-copy .eyebrow, .hero-lead, .hero-actions, .telemetry-strip, .scroll-cue', {
      y: 20,
      opacity: 0,
      duration: 0.6,
      stagger: 0.05,
      ease: 'power2.out',
      clearProps: 'transform,opacity'
    });
    gsap.from('.hero-portrait', {
      y: 28,
      scale: 0.96,
      opacity: 0,
      duration: 0.75,
      delay: 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });

    if (typeof anime !== 'undefined') {
      anime({
        targets: '.brand-mark path',
        strokeDashoffset: [anime.setDashoffset, 0],
        easing: 'cubicBezier(0.22, 1, 0.36, 1)',
        duration: 900,
        delay: anime.stagger(70)
      });

      document.querySelectorAll('.telemetry-val').forEach((el) => {
        const raw = el.textContent.trim();
        const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
        if (!match) return;
        const target = parseFloat(match[1]);
        const suffix = match[2];
        const isFloat = match[1].includes('.');
        const pad = !isFloat && match[1].startsWith('0') && match[1].length > 1;
        const state = { val: 0 };
        anime({
          targets: state,
          val: target,
          duration: 950,
          delay: 180,
          easing: 'cubicBezier(0.22, 1, 0.36, 1)',
          update: () => {
            const num = isFloat
              ? state.val.toFixed(2)
              : pad
                ? String(Math.round(state.val)).padStart(2, '0')
                : String(Math.round(state.val));
            el.textContent = `${num}${suffix}`;
          }
        });
      });
    }
  }

  function dismissWelcome(immediate = false) {
    if (welcomeDismissed) return;
    welcomeDismissed = true;
    window.scrollTo(0, 0);
    document.body.classList.remove('is-welcome');
    if (welcomeScreen) welcomeScreen.classList.add('dismissed');
    playWelcomeEntrance();

    const unlock = () => {
      window.scrollTo(0, 0);
      document.body.classList.remove('is-loading');
      if (typeof lenis !== 'undefined' && lenis) lenis.start();
    };

    if (immediate || prefersReduced) {
      unlock();
    } else {
      setTimeout(unlock, 850);
    }
  }

  function finishPreloader() {
    if (preloader) preloader.classList.add('done');
    if (!welcomeScreen || prefersReduced) {
      dismissWelcome(true);
    } else {
      if (typeof lenis !== 'undefined' && lenis) lenis.stop();
    }
  }

  if (welcomeScreen) {
    const royEl = welcomeScreen.querySelector('.roy-glitch');
    const royTurb = document.getElementById('royGlitchTurb');
    let glitchTimer = null;
    if (royEl && royTurb && !prefersReduced) {
      royEl.addEventListener('pointerenter', () => {
        clearInterval(glitchTimer);
        let seed = 1;
        glitchTimer = setInterval(() => {
          seed = (seed % 40) + 1;
          royTurb.setAttribute('seed', String(seed));
          royTurb.setAttribute('baseFrequency', `0.002 ${(0.28 + Math.random() * 0.34).toFixed(2)}`);
        }, 55);
      });
      royEl.addEventListener('pointerleave', () => clearInterval(glitchTimer));
    }

    welcomeScreen.addEventListener('click', () => dismissWelcome(false));
    welcomeScreen.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (Math.abs(e.deltaY) > 4 || Math.abs(e.deltaX) > 4) dismissWelcome(false);
    }, { passive: false, capture: true });
    welcomeScreen.addEventListener('touchmove', (e) => {
      e.preventDefault();
      dismissWelcome(false);
    }, { passive: false, capture: true });
    welcomeScreen.addEventListener('keydown', (e) => {
      if (['Enter', ' ', 'ArrowDown', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        dismissWelcome(false);
      }
    });
  }

  if (prefersReduced || !preloader) {
    finishPreloader();
  } else {
    let pct = 0;
    const stepTimer = setInterval(() => {
      pct = Math.min(100, pct + Math.floor(Math.random() * 18) + 12);
      if (pctEl) pctEl.textContent = `${String(pct).padStart(3, '0')}%`;
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (pct >= 100) {
        clearInterval(stepTimer);
        setTimeout(finishPreloader, 150);
      }
    }, 50);
  }

  // 2. Smooth Scroll (Lenis) + Horizontal Track (Desktop > 1024px)
  let lenis = null;
  if (!prefersReduced && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  const scrollBar = document.getElementById('scrollBar');
  window.addEventListener('scroll', () => {
    if (!scrollBar) return;
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    scrollBar.style.width = `${Math.min(100, (window.scrollY / max) * 100)}%`;
  }, { passive: true });

  const hStage = document.getElementById('hStage');
  const hTrack = document.getElementById('hTrack');
  const panels = Array.from(document.querySelectorAll('.h-panel'));
  const panelBodies = panels.map((p) => p.querySelector('.h-panel-body'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  let hTween = null;
  let lastActiveIdx = -1;

  function scrambleText(el) {
    if (!el || prefersReduced) return;
    const finalText = el.dataset.text || el.textContent;
    const chars = '0123456789ABCDEF/#_<>+';
    let frame = 0;
    const total = 14;
    clearInterval(el._scrambleTimer);
    el._scrambleTimer = setInterval(() => {
      const revealCount = Math.floor((frame / total) * finalText.length);
      el.textContent = finalText
        .split('')
        .map((ch, idx) => (idx < revealCount || ch === ' ' ? ch : chars[Math.floor(Math.random() * chars.length)]))
        .join('');
      frame++;
      if (frame > total) {
        clearInterval(el._scrambleTimer);
        el.textContent = finalText;
      }
    }, 28);
  }

  function setActiveNav(idx) {
    navLinks.forEach((a) => a.classList.toggle('active', Number(a.dataset.panel) === idx));
    railDots.forEach((d) => d.classList.toggle('active', Number(d.dataset.panel) === idx));
    document.body.classList.toggle('on-hero-slide', idx === 0);
    document.body.classList.toggle('on-footer-slide', idx === panels.length - 1);
    if (idx !== lastActiveIdx) {
      lastActiveIdx = idx;
      const target = panels[idx]?.querySelector('.scramble-target');
      if (target) scrambleText(target);
    }
  }
  document.body.classList.add('on-hero-slide');

  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    if (isHorizontal() && hStage && hTrack && panels.length > 1) {
      const skewTargets = gsap.utils.toArray('.h-panel:not(#tools) .tool-card, .tools-carousel, .feature-split, .mini-card');
      hTween = gsap.to(hTrack, {
        x: () => -(hTrack.scrollWidth - window.innerWidth),
        ease: 'none',
        scrollTrigger: {
          trigger: hStage,
          start: 'top top',
          pin: true,
          scrub: 0.22,
          end: () => `+=${Math.max(1000, hTrack.scrollWidth - window.innerWidth)}`,
          invalidateOnRefresh: true,
          snap: {
            snapTo: (value) => {
              const n = panels.length - 1;
              const scaled = value * n;
              const base = Math.floor(scaled);
              const frac = scaled - base;
              // Snap cleanly, favoring quick settle when >60% into next or prev page
              const target = frac >= 0.6 ? Math.min(n, base + 1) : (frac <= 0.4 ? base : Math.round(scaled));
              return target / n;
            },
            duration: { min: 0.1, max: 0.3 },
            delay: 0.03,
            ease: 'power3.out'
          },
          onUpdate: (self) => {
            const floatIdx = self.progress * (panels.length - 1);
            const activeIdx = Math.round(floatIdx);
            setActiveNav(activeIdx);

            // Strong fade in/out + scale curve across slides
            panelBodies.forEach((body, i) => {
              if (!body) return;
              const dist = Math.abs(floatIdx - i);
              const op = Math.max(0.05, 1 - dist * 1.25);
              const sc = 1 - Math.min(0.08, dist * 0.075);
              const ty = Math.min(22, dist * 20);
              body.style.opacity = op.toFixed(3);
              body.style.transform = `scale(${sc.toFixed(4)}) translateY(${ty.toFixed(1)}px)`;
            });

            // Kinetic velocity skew on cards while gliding fast
            const skew = gsap.utils.clamp(-4.5, 4.5, self.getVelocity() / 420);
            gsap.to(skewTargets, { skewX: -skew, duration: 0.14, overwrite: 'auto' });
          },
          onScrubComplete: () => {
            gsap.to(skewTargets, { skewX: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
          }
        }
      });
    } else if (!prefersReduced) {
      // Vertical scroll-in/out for mobile, foldables & tablets
      gsap.utils.toArray('.scroll-io').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 24, scale: 0.985, opacity: 0.14 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.55,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              end: 'bottom 8%',
              toggleActions: 'play reverse play reverse'
            }
          }
        );
      });

      if (navLinks.length && 'IntersectionObserver' in window) {
        const spy = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveNav(Number(entry.target.dataset.panelIdx));
          });
        }, { rootMargin: '-40% 0px -50% 0px' });
        panels.forEach((p) => spy.observe(p));
      }
    }

    const marqueeTrack = document.getElementById('marqueeTrack');
    if (marqueeTrack) {
      ScrollTrigger.create({
        onUpdate: (self) => {
          const skew = gsap.utils.clamp(-5, 5, self.getVelocity() / 450);
          gsap.to(marqueeTrack, { skewX: skew, duration: 0.25, overwrite: true });
        }
      });
    }

    window.addEventListener('load', () => ScrollTrigger.refresh());
  }

  function goToPanel(idx, dur = 0.42) {
    const targetPanel = panels[idx];
    if (!targetPanel) return;
    if (hTween && hTween.scrollTrigger && isHorizontal()) {
      const st = hTween.scrollTrigger;
      const y = st.start + (idx / Math.max(1, panels.length - 1)) * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, { duration: dur });
      else window.scrollTo(0, y);
    } else {
      if (lenis) lenis.scrollTo(targetPanel, { offset: -60, duration: dur });
      else targetPanel.scrollIntoView();
    }
  }

  document.querySelectorAll('.nav-jump').forEach((link) => {
    link.addEventListener('click', (e) => {
      const pIdx = Number(link.dataset.panel);
      if (!Number.isNaN(pIdx)) {
        e.preventDefault();
        goToPanel(pIdx);
      }
    });
  });

  // 3. Custom Desktop Cursor Ring + Hover Label
  const cursorRing = document.getElementById('cursorRing');
  if (cursorRing && canHover && window.innerWidth > 1024 && !prefersReduced) {
    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    let tx = cx;
    let ty = cy;
    let cursorVisible = false;

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!cursorVisible) {
        cursorVisible = true;
        cursorRing.classList.add('active');
      }
      const tagged = e.target.closest('[data-cursor]');
      if (tagged) {
        cursorRing.textContent = tagged.dataset.cursor;
        cursorRing.classList.add('has-label');
      } else {
        cursorRing.textContent = '';
        cursorRing.classList.remove('has-label');
      }
    }, { passive: true });

    const renderCursor = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursorRing.style.left = `${cx}px`;
      cursorRing.style.top = `${cy}px`;
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);
  }

  // 4. Magnetic buttons + Spotlight cards + Live IST clock
  if (canHover && !prefersReduced) {
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  document.querySelectorAll('.spotlight-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      if (canHover && !prefersReduced && card.classList.contains('tilt-card')) {
        const rx = ((y / rect.height) - 0.5) * -4;
        const ry = ((x / rect.width) - 0.5) * 4;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
      }
    });
    card.addEventListener('pointerleave', () => {
      if (card.classList.contains('tilt-card')) card.style.transform = '';
    });
  });

  // Liquid SVG displacement ripple on project screenshot hover
  const rippleDisp = document.getElementById('rippleDisp');
  const rippleTurb = document.getElementById('rippleTurb');
  if (canHover && !prefersReduced && rippleDisp && rippleTurb && typeof gsap !== 'undefined') {
    document.querySelectorAll('.preview-trigger').forEach((shot) => {
      shot.addEventListener('pointerenter', () => {
        document.querySelectorAll('.preview-trigger.is-rippling').forEach((el) => el.classList.remove('is-rippling'));
        shot.classList.add('is-rippling');
        gsap.fromTo(rippleDisp, { attr: { scale: 18 } }, { attr: { scale: 0 }, duration: 0.55, ease: 'power2.out', overwrite: true, onComplete: () => shot.classList.remove('is-rippling') });
        gsap.fromTo(rippleTurb, { attr: { baseFrequency: '0.024 0.04' } }, { attr: { baseFrequency: '0.012 0.02' }, duration: 0.55, ease: 'power2.out', overwrite: true });
      });
    });
  }

  const clockEl = document.getElementById('istClock');
  function updateClock() {
    if (!clockEl) return;
    try {
      const ist = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date());
      clockEl.textContent = `ASSAM, IN · ${ist} IST`;
    } catch {
      clockEl.textContent = 'ASSAM, IN';
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

  // Copy Email button
  const copyBtn = document.getElementById('copyEmailBtn');
  if (copyBtn) {
    const rawEmail = copyBtn.dataset.email || 'abhishekroy.1599@gmail.com';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(rawEmail);
        copyBtn.textContent = `Copied: ${rawEmail}`;
        setTimeout(() => { copyBtn.textContent = rawEmail; }, 1800);
      } catch {
        window.location.href = `mailto:${rawEmail}`;
      }
    });
  }

  // 5. Shared Modal Scroll Lock
  const backdrop = document.getElementById('paletteBackdrop');
  const lbBackdrop = document.getElementById('lightboxBackdrop');
  const bcardBackdrop = document.getElementById('bcardBackdrop');
  const termBackdrop = document.getElementById('termBackdrop');

  function lockBackgroundScroll() {
    document.body.classList.add('modal-open');
    if (lenis) lenis.stop();
  }

  function unlockIfNoneOpen() {
    const anyOpen = [backdrop, lbBackdrop, bcardBackdrop, termBackdrop].some((el) => el?.classList.contains('open'));
    if (!anyOpen) {
      document.body.classList.remove('modal-open');
      if (lenis) lenis.start();
    }
  }

  // 6. Tool Proof-Sheet Lightbox
  const lbTitle = document.getElementById('lightboxTitle');
  const lbTag = document.getElementById('lightboxTag');
  const lbImg = document.getElementById('lightboxImg');
  const lbDesc = document.getElementById('lightboxDesc');
  const lbActions = document.getElementById('lightboxActions');
  const lbCloseBtn = document.getElementById('lightboxCloseBtn');

  function closeLightbox() {
    lbBackdrop?.classList.remove('open');
    unlockIfNoneOpen();
  }

  const toolsTrack = document.getElementById('toolsTrack');
  const toolsCarousel = document.getElementById('toolsCarousel');
  if (toolsTrack && !toolsTrack.dataset.cloned) {
    toolsTrack.dataset.cloned = '1';
    const baseCards = Array.from(toolsTrack.children);
    baseCards.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('a, button, [tabindex]').forEach((el) => el.setAttribute('tabindex', '-1'));
      toolsTrack.appendChild(clone);
    });

    if (!prefersReduced) {
      let offsetX = 0;
      let lastTs = 0;
      let paused = false;
      let dragging = false;
      let dragStartX = 0;
      let dragMoved = false;
      const speedPxPerSec = 28;
      const gapPx = 18;

      function shiftTools(deltaX) {
        offsetX += deltaX;
        let first = toolsTrack.firstElementChild;
        while (first) {
          const step = first.getBoundingClientRect().width + gapPx;
          if (step <= 0 || -offsetX < step) break;
          offsetX += step;
          toolsTrack.appendChild(first);
          first = toolsTrack.firstElementChild;
        }
        let last = toolsTrack.lastElementChild;
        while (last && offsetX > 0) {
          const step = last.getBoundingClientRect().width + gapPx;
          if (step <= 0) break;
          offsetX -= step;
          toolsTrack.insertBefore(last, toolsTrack.firstElementChild);
          last = toolsTrack.lastElementChild;
        }
        toolsTrack.style.transform = `translate3d(${offsetX}px, 0, 0)`;
      }

      toolsCarousel?.addEventListener('mouseenter', () => { paused = true; });
      toolsCarousel?.addEventListener('mouseleave', () => {
        paused = false;
        dragging = false;
      });
      toolsCarousel?.addEventListener('focusin', () => { paused = true; });
      toolsCarousel?.addEventListener('focusout', () => { paused = false; });

      toolsCarousel?.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
          e.preventDefault();
          shiftTools(-(e.deltaX || e.deltaY) * 1.4);
        }
      }, { passive: false });

      toolsCarousel?.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        dragMoved = false;
        dragStartX = e.clientX;
      });
      window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 6) dragMoved = true;
        if (dragMoved) {
          dragStartX = e.clientX;
          shiftTools(dx);
        }
      });
      window.addEventListener('pointerup', () => { dragging = false; });
      window.addEventListener('pointercancel', () => { dragging = false; });
      toolsCarousel?.addEventListener('click', (e) => {
        if (dragMoved) {
          e.preventDefault();
          e.stopPropagation();
          dragMoved = false;
        }
      }, true);

      function tickTools(ts) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min((ts - lastTs) / 1000, 0.05);
        lastTs = ts;

        if (!paused && !dragging) {
          shiftTools(-speedPxPerSec * dt);
        }
        requestAnimationFrame(tickTools);
      }
      requestAnimationFrame(tickTools);
    }
  }

  document.querySelectorAll('.preview-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (!lbBackdrop) return;
      lbTitle.textContent = trigger.dataset.title || '';
      lbTag.textContent = trigger.dataset.tag || '';
      lbDesc.textContent = trigger.dataset.desc || '';
      lbImg.src = trigger.dataset.img || '';
      lbImg.alt = trigger.dataset.title || '';
      lbActions.innerHTML = '';
      if (trigger.dataset.live) {
        const a = document.createElement('a');
        a.href = trigger.dataset.live;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'btn btn-sm btn-primary';
        a.textContent = 'Launch Site';
        lbActions.appendChild(a);
      }
      if (trigger.dataset.src) {
        const a = document.createElement('a');
        a.href = trigger.dataset.src;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'btn btn-sm';
        a.textContent = 'View Source';
        lbActions.appendChild(a);
      }
      lbBackdrop.classList.add('open');
      lockBackgroundScroll();
    });
  });

  lbCloseBtn?.addEventListener('click', closeLightbox);
  lbBackdrop?.addEventListener('click', (e) => {
    if (e.target === lbBackdrop) closeLightbox();
  });

  // 7. Business Card Modal (both portraits)
  const bcardEl = document.getElementById('bcardEl');
  const bcardAvatar = document.getElementById('bcardAvatar');
  const bcardCloseBtn = document.getElementById('bcardCloseBtn');
  const bcardCopyEmailBtn = document.getElementById('bcardCopyEmailBtn');
  const downloadVcfBtn = document.getElementById('downloadVcfBtn');

  function openBusinessCard(avatarSrc = 'assets/portrait-hero.jpg') {
    if (!bcardBackdrop) return;
    if (bcardAvatar) bcardAvatar.src = avatarSrc;
    bcardBackdrop.classList.add('open');
    lockBackgroundScroll();
  }

  function closeBusinessCard() {
    bcardBackdrop?.classList.remove('open');
    if (bcardEl) bcardEl.style.transform = '';
    unlockIfNoneOpen();
  }

  document.querySelectorAll('.portrait-trigger').forEach((card) => {
    const triggerOpen = () => openBusinessCard(card.dataset.avatar || 'assets/portrait-hero.jpg');
    card.addEventListener('click', triggerOpen);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerOpen();
      }
    });
  });

  bcardCloseBtn?.addEventListener('click', closeBusinessCard);
  bcardBackdrop?.addEventListener('click', (e) => {
    if (e.target === bcardBackdrop) closeBusinessCard();
  });

  if (canHover && !prefersReduced && bcardEl) {
    bcardEl.addEventListener('pointermove', (e) => {
      const r = bcardEl.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      bcardEl.style.setProperty('--cx', `${x}px`);
      bcardEl.style.setProperty('--cy', `${y}px`);
      const rx = ((y / r.height) - 0.5) * -5;
      const ry = ((x / r.width) - 0.5) * 5;
      bcardEl.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
    bcardEl.addEventListener('pointerleave', () => {
      bcardEl.style.transform = '';
    });
  }

  bcardCopyEmailBtn?.addEventListener('click', async () => {
    const email = 'abhishekroy.1599@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      bcardCopyEmailBtn.textContent = 'Copied!';
      setTimeout(() => { bcardCopyEmailBtn.textContent = 'Copy Email'; }, 1600);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });

  downloadVcfBtn?.addEventListener('click', () => {
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Roy;Abhishek;;;',
      'FN:Abhishek Roy',
      'TITLE:Full-Stack & Offline Web Tools Developer',
      'EMAIL;TYPE=INTERNET:abhishekroy.1599@gmail.com',
      'TEL;TYPE=CELL:+918761947775',
      'URL:https://roy-a13.pages.dev',
      'ADR;TYPE=HOME:;;Assam;;India',
      'NOTE:GitHub @AaronStoneA113 | X @ARoy_A13 | IG @roy_a13',
      'END:VCARD'
    ].join('\r\n');
    const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Abhishek_Roy.vcf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // 8. Interactive Developer Terminal (>_)
  const termBody = document.getElementById('termBody');
  const termInput = document.getElementById('termInput');
  const openTermBtn = document.getElementById('openTermBtn');
  const termCloseBtn = document.getElementById('termCloseBtn');

  function openTerminal() {
    if (!termBackdrop) return;
    termBackdrop.classList.add('open');
    lockBackgroundScroll();
    setTimeout(() => termInput?.focus(), 20);
  }

  function closeTerminal() {
    termBackdrop?.classList.remove('open');
    unlockIfNoneOpen();
  }

  function appendTerm(text, isCmd = false) {
    if (!termBody) return;
    const div = document.createElement('div');
    div.className = 'term-line' + (isCmd ? ' term-cmd' : '');
    div.textContent = text;
    termBody.appendChild(div);
    termBody.scrollTop = termBody.scrollHeight;
  }

  function runTermCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    appendTerm(`> ${raw}`, true);
    if (cmd === 'clear') {
      termBody.innerHTML = '';
      return;
    }
    if (cmd === 'help') {
      appendTerm('Commands: whoami, tools, skills, clients, socials, open <section|tool|card|resume>, clear');
    } else if (cmd === 'whoami') {
      appendTerm('Abhishek Roy - B.Tech IT (NEHU, 8.05 CGPA), MSME Java Cert (2021), Assam, India.');
    } else if (cmd === 'tools') {
      appendTerm('1. Précis       -> https://precis.pages.dev\n2. OnlyPassport -> https://onlypassport.pages.dev\n3. OnlyFormPrep -> https://onlyformprep.pages.dev\n4. OnlyExif     -> https://onlyexif.pages.dev\n5. OnlyFrame    -> https://onlyframe.pages.dev\n6. OnlyUPI      -> https://onlyupi.pages.dev\n7. ChartDeck    -> https://chartdeck.pages.dev\n8. TokenBook    -> https://tokenbook.pages.dev\n9. KinetikLab   -> https://kinetiklab.pages.dev\n10. ToolChest   -> https://toolchest.pages.dev');
    } else if (cmd === 'skills') {
      appendTerm('Java, Python, JS, TS, Dart, C/C++, SQL | React, Vite, Flutter | Node, Flask, Postgres, MySQL, MongoDB | Docker, k3s, Helm');
    } else if (cmd === 'clients') {
      appendTerm('Freelance / Independent (Apr 2025-Present): Gurukul Group of Education Wing (gurukulgroup.in).\nSmart Digital Edge (Dec 2023-Mar 2025): WTD Company, OEP Architecture.');
    } else if (cmd === 'socials') {
      appendTerm('GitHub: @AaronStoneA113 | X: @ARoy_A13 | IG: @roy_a13 | Email: abhishekroy.1599@gmail.com');
    } else if (cmd.startsWith('open ')) {
      const target = cmd.slice(5).trim();
      const map = { home: 0, welcome: 0, tools: 1, software: 2, clients: 3, stack: 4, background: 4 };
      if (target in map) {
        closeTerminal();
        goToPanel(map[target]);
      } else if (target === 'card') {
        closeTerminal();
        openBusinessCard('assets/portrait-hero.jpg');
      } else if (target === 'resume') {
        window.location.href = 'resume.html';
      } else if (target === 'precis') {
        window.open('https://precis.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'onlypassport') {
        window.open('https://onlypassport.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'onlyformprep') {
        window.open('https://onlyformprep.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'onlyexif') {
        window.open('https://onlyexif.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'onlyframe') {
        window.open('https://onlyframe.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'onlyupi') {
        window.open('https://onlyupi.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'chartdeck') {
        window.open('https://chartdeck.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'tokenbook') {
        window.open('https://tokenbook.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'kinetiklab') {
        window.open('https://kinetiklab.pages.dev/', '_blank', 'noopener,noreferrer');
      } else if (target === 'toolchest') {
        window.open('https://toolchest.pages.dev/', '_blank', 'noopener,noreferrer');
      } else {
        appendTerm(`Unknown target "${target}". Try: tools, software, clients, stack, card, resume, precis, onlypassport, onlyframe.`);
      }
    } else {
      appendTerm(`Command not found: ${cmd}. Type "help".`);
    }
  }

  openTermBtn?.addEventListener('click', openTerminal);
  termCloseBtn?.addEventListener('click', closeTerminal);
  termBackdrop?.addEventListener('click', (e) => {
    if (e.target === termBackdrop) closeTerminal();
  });
  termInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      runTermCommand(termInput.value);
      termInput.value = '';
    }
  });

  // 9. Command Palette
  const commands = [
    { label: '00 // Welcome (Slide 1)', tag: 'Slide', action: () => goToPanel(0) },
    { label: '01 // Offline Tools Hub (Slide 2)', tag: 'Slide', action: () => goToPanel(1) },
    { label: '02 // Software & Systems (Slide 3)', tag: 'Slide', action: () => goToPanel(2) },
    { label: '03 // Client Work (Slide 4)', tag: 'Slide', action: () => goToPanel(3) },
    { label: '04 // Background & Socials (Slide 5)', tag: 'Slide', action: () => goToPanel(4) },
    { label: 'Launch Précis', tag: 'Tool', action: () => window.open('https://precis.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch OnlyPassport', tag: 'Tool', action: () => window.open('https://onlypassport.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch OnlyFormPrep', tag: 'Tool', action: () => window.open('https://onlyformprep.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch OnlyExif', tag: 'Tool', action: () => window.open('https://onlyexif.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch OnlyFrame', tag: 'Tool', action: () => window.open('https://onlyframe.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch OnlyUPI', tag: 'Tool', action: () => window.open('https://onlyupi.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch ChartDeck', tag: 'Tool', action: () => window.open('https://chartdeck.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch TokenBook', tag: 'App', action: () => window.open('https://tokenbook.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Launch KinetikLab', tag: 'App', action: () => window.open('https://kinetiklab.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Open ToolChest Directory', tag: 'Hub', action: () => window.open('https://toolchest.pages.dev/', '_blank', 'noopener,noreferrer') },
    { label: 'Open Developer Terminal', tag: 'CLI', action: openTerminal },
    { label: 'Open Business Card', tag: 'Contact', action: () => openBusinessCard('assets/portrait-hero.jpg') },
    { label: 'Open Resume (HTML)', tag: 'Resume', action: () => { window.location.href = 'resume.html'; } },
    { label: 'Download Resume (PDF)', tag: 'PDF', action: () => { window.location.href = 'Abhishek_Roy_Resume.pdf'; } },
    { label: 'Instagram (@roy_a13)', tag: 'Social', action: () => window.open('https://instagram.com/roy_a13', '_blank', 'noopener,noreferrer') },
    { label: 'X / Twitter (@ARoy_A13)', tag: 'Social', action: () => window.open('https://x.com/ARoy_A13', '_blank', 'noopener,noreferrer') },
    { label: 'GitHub (@AaronStoneA113)', tag: 'Code', action: () => window.open('https://github.com/AaronStoneA113', '_blank', 'noopener,noreferrer') },
    { label: 'Copy Email Address', tag: 'Contact', action: () => navigator.clipboard?.writeText('abhishekroy.1599@gmail.com') }
  ];

  const input = document.getElementById('paletteInput');
  const list = document.getElementById('paletteList');
  const openBtn = document.getElementById('openPaletteBtn');

  function renderList(filter = '') {
    const q = filter.trim().toLowerCase();
    const matches = commands.filter((c) => c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q));
    list.innerHTML = '';
    matches.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-item' + (idx === 0 ? ' active' : '');
      btn.innerHTML = `<span>${item.label}</span><span class="mono">${item.tag}</span>`;
      btn.addEventListener('click', () => {
        closePalette();
        item.action();
      });
      list.appendChild(btn);
    });
  }

  function openPalette() {
    backdrop.classList.add('open');
    lockBackgroundScroll();
    input.value = '';
    renderList('');
    setTimeout(() => input.focus(), 20);
  }

  function closePalette() {
    backdrop.classList.remove('open');
    unlockIfNoneOpen();
  }

  openBtn?.addEventListener('click', openPalette);
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) closePalette();
  });
  input?.addEventListener('input', (e) => renderList(e.target.value));
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = list.querySelector('.palette-item');
      if (first) first.click();
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop.classList.contains('open')) closePalette();
      else openPalette();
    } else if (e.key === '`' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      if (termBackdrop?.classList.contains('open')) closeTerminal();
      else openTerminal();
    } else if (e.key === 'Escape') {
      if (backdrop.classList.contains('open')) closePalette();
      if (lbBackdrop?.classList.contains('open')) closeLightbox();
      if (bcardBackdrop?.classList.contains('open')) closeBusinessCard();
      if (termBackdrop?.classList.contains('open')) closeTerminal();
    }
  });

  // Split-word smooth reveal on headings
  if (!prefersReduced) {
    document.querySelectorAll('.section-title').forEach((heading) => {
      if (heading.dataset.splitDone) return;
      heading.dataset.splitDone = '1';
      const words = heading.textContent.trim().split(/\s+/);
      heading.innerHTML = words
        .map((w, i) => `<span class="word-mask"><span class="word-inner" style="transition-delay:${i * 45}ms">${w}</span></span>`)
        .join(' ');
    });
    const titleObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add('is-revealed');
        });
      },
      { threshold: 0.2 }
    );
    document.querySelectorAll('.section-title').forEach((el) => titleObserver.observe(el));
  }

  // Smooth wheel navigation: normal single-step glide, rapid advance on fast scroll
  let wheelLockUntil = 0;
  let lastWheelAt = 0;
  window.addEventListener('wheel', (e) => {
    if (!isHorizontal()) return;
    if (document.body.classList.contains('is-welcome')) return;
    if (lbBackdrop?.classList.contains('open') || bcardBackdrop?.classList.contains('open') || termBackdrop?.classList.contains('open') || backdrop?.classList.contains('open')) return;
    if (Math.abs(e.deltaY) < 8) return;
    e.preventDefault();
    const now = performance.now();
    const isFast = Math.abs(e.deltaY) >= 80 || (now - lastWheelAt < 170);
    lastWheelAt = now;
    if (now < wheelLockUntil && !isFast) return;
    if (now < wheelLockUntil && isFast && now - wheelLockUntil < -280) return;

    const activeDot = document.querySelector('.rail-dot.active');
    const cur = activeDot ? Number(activeDot.dataset.panel) : 0;
    const next = e.deltaY > 0 ? Math.min(panels.length - 1, cur + 1) : Math.max(0, cur - 1);
    if (next !== cur) {
      goToPanel(next, isFast ? 0.22 : 0.42);
    }
    wheelLockUntil = now + (isFast ? 180 : 320);
  }, { passive: false, capture: true });
})();

(() => {
  const btn = document.getElementById("smokeBtn");
  const pop = document.getElementById("smokePopover");
  const closeBtn = document.getElementById("smokeCloseBtn");
  if (!btn || !pop) return;
  const setOpen = (o) => { pop.hidden = !o; btn.setAttribute("aria-expanded", String(o)); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(pop.hidden); });
  closeBtn?.addEventListener("click", () => setOpen(false));
  document.addEventListener("click", (e) => { if (!pop.hidden && !e.target.closest(".smoke-wrap")) setOpen(false); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) setOpen(false); });
})();
