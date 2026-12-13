/* NOVAWORK: motion and small, progressively enhanced interactions.
 * No route interception, remote dependencies, or personal data are used here.
 */
(function () {
  'use strict';

  // A fast jump can end between two intersection samples. Read geometry
  // once after scrolling settles, with one shared passive listener.
  const tours = new Set();
  let scrollEnd;
  function afterMovement() {
    clearTimeout(scrollEnd);
    scrollEnd = setTimeout(() => tours.forEach(check => check()), 120);
  }

  // A tour advances on visible reading time, never by sending clicks or
  // moving focus. Independent lists can start in the middle after a jump.
  window.nwTour = function (container, frames, {skipPast = false, afterScroll = false} = {}) {
    if (!container || !frames.length || !window.IntersectionObserver ||
        container.contains(document.activeElement)) return () => {};
    const header = document.querySelector('.site-header');
    const remaining = new Set(frames);
    const singleStage = frames.every(frame => frame.target === container);
    const listeners = new AbortController();
    const {signal} = listeners;
    let current, timer, deadline, hidden = false;
    let waitingForScroll = afterScroll && scrollY <= 0;
    const observer = new IntersectionObserver(sync, {
      rootMargin: '-' + (header?.offsetHeight || 0) + 'px 0px 0px',
      threshold: Array.from({length: 21}, (_, i) => i / 20)
    });
    const menu = new MutationObserver(sync);
    function visibleFrame() {
      if (hidden || document.hidden || document.body.classList.contains('menu-open') ||
          (waitingForScroll && scrollY <= 0)) return;
      const top = header?.getBoundingClientRect().bottom || 0;
      for (const frame of remaining) {
        const rect = frame.target.getBoundingClientRect();
        const visible = Math.min(innerHeight, rect.bottom) - Math.max(top, rect.top);
        if (rect.height && visible >= Math.min(rect.height, innerHeight - top) * (frame.ratio ?? .45)) return frame;
        if (!skipPast) break;
      }
    }
    function sync() {
      if (signal.aborted) return;
      const next = visibleFrame();
      if (current === next) return;
      if (current) {
        clearTimeout(timer);
        current.delay = Math.max(0, deadline - performance.now());
      }
      current = next;
      if (!next) return;
      deadline = performance.now() + next.delay;
      timer = setTimeout(() => {
        if (visibleFrame() !== next) return sync();
        current = null;
        remaining.delete(next);
        next.run();
        if (!remaining.size) stop();
        // Consecutive steps on a single stage do not change its layout.
        // Schedule the next step now; no extra paint or visibility event is needed.
        else if (singleStage) sync();
        else requestAnimationFrame(sync);
      }, next.delay);
    }
    function stop() {
      listeners.abort();
      observer.disconnect();
      menu.disconnect();
      clearTimeout(timer);
      tours.delete(sync);
      if (!tours.size) {
        clearTimeout(scrollEnd);
        window.removeEventListener('scroll', afterMovement);
      }
    }
    for (const type of ['click', 'focusin', 'keydown', 'pointerdown']) {
      container.addEventListener(type, event => {
        // A swipe beginning on a control is still ordinary scrolling.
        if (type === 'pointerdown' && event.pointerType !== 'mouse') return;
        if (event.target.closest('button, summary, a')) stop();
      }, {signal, capture: true});
    }
    document.addEventListener('visibilitychange', sync, {signal});
    window.addEventListener('pagehide', () => { hidden = true; sync(); }, {signal});
    window.addEventListener('pageshow', () => { hidden = false; sync(); }, {signal});
    window.addEventListener('resize', sync, {signal});
    if (!tours.size) window.addEventListener('scroll', afterMovement, {passive:true});
    tours.add(sync);
    // Resume also needs a check when the stage stays in place.
    afterMovement();
    if (waitingForScroll) window.addEventListener('scroll', () => {
      waitingForScroll = false;
      sync();
    }, {once:true, passive:true, signal});
    menu.observe(document.body, {attributes:true, attributeFilter:['class']});
    frames.forEach(({target}) => observer.observe(target));
    return stop;
  };

  function init() {
    const body = document.body;
    if (!body || body.dataset.nwMotionReady === 'true') return;
    body.dataset.nwMotionReady = 'true';

    const query = (selector) => document.querySelector(selector);
    const all = (selector) => Array.from(document.querySelectorAll(selector));
    const clamp = (number, minimum, maximum) => Math.min(maximum, Math.max(minimum, number));
    const header = query('.site-header');

    // Keep previous explanations readable when opening the next one. Closing
    // an item above the viewport during auto-play would move the text under
    // the reader. The offers revert to one-at-a-time on a manual selection.
    for (const list of all('#business #services, .sp-faq-list')) {
      const rows = Array.from(list.querySelectorAll('details'));
      const offers = list.id === 'services';
      const opening = new WeakMap();
      if (offers) {
        list.addEventListener('click', event => {
          const picked = event.target.closest('summary')?.parentElement;
          if (!picked) return;
          // A tap can land while the answer the reader aimed for is opening.
          // Let the first tap finish the reveal, rather than hiding its links.
          if (picked.open) {
            const animation = opening.get(picked);
            if (animation?.playState === 'running' && event.detail) {
              event.preventDefault();
              animation.finish();
            }
            return;
          }
          if (!rows.some(row => !row.hasAttribute('name'))) return;
          // Return to native grouping after a partial or complete tour.
          event.preventDefault();
          for (const row of rows) if (row !== picked) row.open = false;
          rows.forEach(row => row.setAttribute('name', 'offers'));
          picked.open = true;
        });
      }
      if (rows.some(row => row.open)) continue;
      window.nwTour(list, rows.map((row, index) => ({
        target: row.querySelector('summary'), ratio: .85,
        delay: index ? 1650 : (offers ? 1200 : 780),
        run() {
          if (offers) row.removeAttribute('name');
          row.open = true;
          const content = row.lastElementChild;
          const animation = content.animate?.([
            {height:'0px', paddingBottom:'0px', overflow:'hidden'},
            {height:content.offsetHeight + 'px', paddingBottom:getComputedStyle(content).paddingBottom, overflow:'hidden'}
          ], {duration:410, easing:'cubic-bezier(.22,.74,.24,1)'});
          if (offers) opening.set(row, animation);
        }
      })), {skipPast:true});
    }

    // Let history and fragment restoration finish with native, instant
    // positioning. Smooth only subsequent in-page navigation.
    const root = document.documentElement;
    function enableLinks() {
      requestAnimationFrame(() => root.classList.add('smooth-links'));
    }
    if (document.readyState === 'complete') enableLinks();
    window.addEventListener('pageshow', enableLinks);
    window.addEventListener('pagehide', () => root.classList.remove('smooth-links'));

    // Static content stays readable before observation and without JS. Trigger
    // each CSS entrance once; never poll layout or run a scroll loop for it.
    if (typeof IntersectionObserver === 'function') {
      const entrances = new IntersectionObserver((entries, observer) => {
        for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          // A jump, restored page or short viewport can land deep in a section.
          // Avoid dimming text that is already in the reader's line of sight.
          if (rootBounds && boundingClientRect.top < rootBounds.height * .57) {
            target.classList.add('in-place');
          }
          target.classList.add('revealed');
        }
      }, { rootMargin: '0px 0px 38px 0px' });
      all('[data-reveal]').forEach(element => entrances.observe(element));
    }

    const menuButton = query('.menu-toggle');
    const mobileNav = query('#mobile-nav');
    const mobileLayout = window.matchMedia('(max-width: 960px)');
    let menuOpen = false;
    let savedOverflow = null;
    let inertElements = [];
    let menuBackdrop = null;
    let menuViewportFrame = 0;
    let lastMenuTouch = null;
    let menuTransitionId = 0;
    let menuAnimations = [];
    let menuTransitionTimer = 0;

    function transitionMenu(opening, wasHidden, immediately) {
      // Capture the current painted frame before canceling an in-flight
      // transition, so a quick second tap reverses instead of snapping.
      const navStyle = mobileNav && !wasHidden ? window.getComputedStyle(mobileNav) : null;
      const backdropStyle = menuBackdrop && !wasHidden ? window.getComputedStyle(menuBackdrop) : null;
      const fromNav = {
        opacity: navStyle ? navStyle.opacity : '0',
        transform: navStyle && navStyle.transform !== 'none' ? navStyle.transform : (wasHidden ? 'translateY(-10px)' : 'translateY(0px)')
      };
      const fromBackdrop = { opacity: backdropStyle ? backdropStyle.opacity : '0' };
      const transitionId = ++menuTransitionId;
      window.clearTimeout(menuTransitionTimer);
      menuTransitionTimer = 0;
      menuAnimations.forEach((animation) => animation.cancel());
      menuAnimations = [];
      let completed = false;
      const finish = () => {
        if (completed || transitionId !== menuTransitionId) return;
        completed = true;
        window.clearTimeout(menuTransitionTimer);
        menuTransitionTimer = 0;
        if (!opening && !menuOpen) {
          if (mobileNav) {
            mobileNav.hidden = true;
            mobileNav.style.removeProperty('--menu-available-height');
          }
          if (menuBackdrop) menuBackdrop.hidden = true;
        }
        menuAnimations.forEach((animation) => animation.cancel());
        menuAnimations = [];
      };
      if (immediately || !mobileNav || !menuBackdrop || typeof mobileNav.animate !== 'function' || typeof menuBackdrop.animate !== 'function') {
        finish();
        return;
      }
      const duration = opening ? 450 : 380;
      const options = { duration: duration, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' };
      try {
        const navAnimation = mobileNav.animate([fromNav, {
          opacity: opening ? '1' : '0',
          transform: opening ? 'translateY(0px)' : 'translateY(-10px)'
        }], options);
        navAnimation.finished.catch(() => {});
        menuAnimations.push(navAnimation);
        const backdropAnimation = menuBackdrop.animate([fromBackdrop, { opacity: opening ? '1' : '0' }], options);
        backdropAnimation.finished.catch(() => {});
        menuAnimations.push(backdropAnimation);
        Promise.allSettled(menuAnimations.map((animation) => animation.finished)).then(finish);
        // Keep cleanup finite even if a browser fails to settle finished.
        menuTransitionTimer = window.setTimeout(finish, duration + 80);
      } catch (_) {
        finish();
      }
    }

    function focusWithoutScroll(element) {
      if (!element) return;
      try { element.focus({ preventScroll: true }); }
      catch (_) { element.focus(); }
    }

    function syncMenuViewport() {
      menuViewportFrame = 0;
      if (!menuOpen || !mobileNav) return;
      // The keyboard/address bar can resize only the visual viewport on iOS.
      const viewport = window.visualViewport;
      const viewportHeight = viewport ? viewport.height : window.innerHeight;
      const visibleBottom = (viewport ? viewport.offsetTop : 0) + viewportHeight;
      // The dropdown is anchored to the header bottom. Its animated transform
      // must not change the available height during entrance/exit or resize.
      const menuTop = header ? header.getBoundingClientRect().bottom : mobileNav.getBoundingClientRect().top;
      const available = clamp(visibleBottom - menuTop, 0, viewportHeight);
      mobileNav.style.setProperty('--menu-available-height', Math.floor(available) + 'px');
    }

    function scheduleMenuViewport() {
      if (menuOpen && !menuViewportFrame) menuViewportFrame = window.requestAnimationFrame(syncMenuViewport);
    }

    function restoreScroll() {
      if (!savedOverflow) return;
      savedOverflow.forEach((saved) => {
        if (saved.value) saved.element.style.setProperty(saved.property, saved.value, saved.priority);
        else saved.element.style.removeProperty(saved.property);
      });
      savedOverflow = null;
    }

    function onMenuTouchStart(event) {
      lastMenuTouch = event.touches.length === 1
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }

    function onMenuTouchMove(event) {
      // Keep pinch zoom available. Only a single-finger background/edge drag
      // is canceled; normal movement inside a scrollable menu remains native.
      if (!menuOpen || event.touches.length !== 1 || !lastMenuTouch) return;
      const touch = event.touches[0];
      const deltaX = touch.clientX - lastMenuTouch.x;
      const deltaY = touch.clientY - lastMenuTouch.y;
      lastMenuTouch = { x: touch.clientX, y: touch.clientY };
      const inside = event.target instanceof Element && mobileNav.contains(event.target);
      const maximum = Math.max(0, mobileNav.scrollHeight - mobileNav.clientHeight);
      const canScroll = inside && maximum > 1 && Math.abs(deltaY) > Math.abs(deltaX)
        && ((deltaY > 0 && mobileNav.scrollTop > 0)
          || (deltaY < 0 && mobileNav.scrollTop < maximum - 1));
      if (!canScroll && event.cancelable) event.preventDefault();
    }

    function clearMenuTouch() { lastMenuTouch = null; }

    function closeMenu(returnFocus, immediately) {
      // Release our locks unconditionally, including pagehide/bfcache recovery.
      const wasHidden = !mobileNav || mobileNav.hidden;
      menuOpen = false;
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', scheduleMenuViewport);
        window.visualViewport.removeEventListener('scroll', scheduleMenuViewport);
      }
      document.removeEventListener('touchstart', onMenuTouchStart, true);
      document.removeEventListener('touchmove', onMenuTouchMove, true);
      document.removeEventListener('touchend', clearMenuTouch, true);
      document.removeEventListener('touchcancel', clearMenuTouch, true);
      clearMenuTouch();
      if (menuViewportFrame) window.cancelAnimationFrame(menuViewportFrame);
      menuViewportFrame = 0;
      restoreScroll();
      body.classList.remove('menu-open');
      inertElements.forEach((saved) => {
        if (!saved.hadInert) saved.element.removeAttribute('inert');
      });
      inertElements = [];
      if (mobileNav) {
        // The exit may remain visible, but must no longer trap focus or taps.
        mobileNav.setAttribute('inert', '');
        mobileNav.style.setProperty('pointer-events', 'none');
      }
      if (menuBackdrop) menuBackdrop.style.setProperty('pointer-events', 'none');
      if (menuButton) {
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', '메뉴 열기');
        if (returnFocus && menuButton.getClientRects().length) focusWithoutScroll(menuButton);
      }
      transitionMenu(false, wasHidden, immediately || wasHidden);
    }

    function menuFocusables() {
      if (!mobileNav || !menuButton) return [];
      return [menuButton].concat(Array.from(mobileNav.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')))
        .filter((element) => element.getClientRects().length && element.getAttribute('aria-hidden') !== 'true');
    }

    function openMenu(fromKeyboard) {
      if (!mobileNav || !menuButton || menuOpen || !mobileLayout.matches || !menuButton.getClientRects().length) return;
      const wasHidden = mobileNav.hidden;
      menuOpen = true;
      mobileNav.hidden = false;
      mobileNav.removeAttribute('inert');
      mobileNav.style.removeProperty('pointer-events');
      if (menuBackdrop) {
        menuBackdrop.hidden = false;
        menuBackdrop.style.removeProperty('pointer-events');
      }
      menuButton.setAttribute('aria-expanded', 'true');
      menuButton.setAttribute('aria-label', '메뉴 닫기');
      body.classList.add('menu-open');
      // Lock only the root scrollport. Setting body overflow creates a new
      // scrolling ancestor and pulls the sticky header offscreen on long pages.
      // Preserve each root longhand and leave body layout/overflow untouched.
      const root = document.documentElement;
      savedOverflow = ['overflow-x', 'overflow-y'].map((property) => ({
        element: root, property: property,
        value: root.style.getPropertyValue(property),
        priority: root.style.getPropertyPriority(property)
      }));
      savedOverflow.forEach((saved) => saved.element.style.setProperty(saved.property, 'hidden'));
      inertElements = all('main, footer').filter((element) => !element.contains(mobileNav) && !element.contains(menuButton))
        .map((element) => ({ element: element, hadInert: element.hasAttribute('inert') }));
      inertElements.forEach((saved) => saved.element.setAttribute('inert', ''));
      // Overflow locking alone has Safari edge-drag gaps; attach a scoped
      // non-passive guard only while the menu is open, never during page use.
      document.addEventListener('touchstart', onMenuTouchStart, { capture: true, passive: true });
      document.addEventListener('touchmove', onMenuTouchMove, { capture: true, passive: false });
      document.addEventListener('touchend', clearMenuTouch, { capture: true, passive: true });
      document.addEventListener('touchcancel', clearMenuTouch, { capture: true, passive: true });
      const firstLink = menuFocusables().find((element) => element !== menuButton);
      // Pointer activation keeps focus on the toggle and dismisses a form
      // keyboard without jumping to a distant link in the menu.
      focusWithoutScroll(fromKeyboard && firstLink ? firstLink : menuButton);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', scheduleMenuViewport, { passive: true });
        window.visualViewport.addEventListener('scroll', scheduleMenuViewport, { passive: true });
      }
      syncMenuViewport();
      scheduleMenuViewport();
      transitionMenu(true, wasHidden, false);
    }

    if (menuButton && mobileNav) {
      // A box-shadow cannot receive an outside tap. Use a real, non-focusable
      // backdrop under the header instead; the header's close control remains available.
      menuBackdrop = query('.menu-backdrop');
      if (!menuBackdrop) {
        menuBackdrop = document.createElement('div');
        menuBackdrop.className = 'menu-backdrop';
        menuBackdrop.setAttribute('aria-hidden', 'true');
        menuBackdrop.hidden = true;
        body.appendChild(menuBackdrop);
      }
      closeMenu(false, true);
      menuButton.addEventListener('click', (event) => {
        if (menuOpen) closeMenu(true);
        else openMenu(event.detail === 0);
      });
      menuBackdrop.addEventListener('click', () => closeMenu(true));
      mobileNav.addEventListener('click', (event) => {
        if (event.target instanceof Element && event.target.closest('a[href]')) closeMenu(false);
      });
      document.addEventListener('keydown', (event) => {
        if (!menuOpen) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeMenu(true);
          return;
        }
        if (event.key !== 'Tab') return;
        const focusables = menuFocusables();
        if (!focusables.length) return;
        // Native Tab can scroll even an overflow-locked root when a sticky
        // dropdown receives focus. Move every menu focus step without scrolling.
        const current = focusables.indexOf(document.activeElement);
        const next = event.shiftKey
          ? (current <= 0 ? focusables.length - 1 : current - 1)
          : (current < 0 || current === focusables.length - 1 ? 0 : current + 1);
        event.preventDefault();
        focusWithoutScroll(focusables[next]);
      });
      const onLayoutChange = () => {
        if (!mobileLayout.matches) closeMenu(false, true);
        else scheduleMenuViewport();
      };
      if (mobileLayout.addEventListener) mobileLayout.addEventListener('change', onLayoutChange);
      else mobileLayout.addListener(onLayoutChange);
      window.addEventListener('resize', scheduleMenuViewport, { passive: true });
      window.addEventListener('pagehide', () => closeMenu(false, true));
      window.addEventListener('pageshow', (event) => {
        // Initial pageshow can arrive AFTER a visitor's first tap on a slow
        // connection. Only restored documents need a forced state reset.
        if (event.persisted) closeMenu(false, true);
      });
    }

    // Push fixed, non-personal labels only. Never push URLs, form text, phone
    // numbers, email addresses, or the visitor's query string to analytics.
    const serviceLabels = {
      'service-homepage-landing.html': 'homepage_landing',
      'service-react-firebase-admin.html': 'web_system',
      'service-homepage-fix.html': 'website_improvement',
      'service-ga4-gtm.html': 'analytics',
      'service-gpt-ai-chatbot.html': 'ai_chatbot',
      'service-web-crawling.html': 'data_automation'
    };
    const navLabels = {
      'index.html': 'home', '': 'home', 'services.html': 'services',
      'about.html': 'about', 'faq.html': 'faq'
    };
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a[href]');
      if (!link) return;
      let parsed;
      try { parsed = new URL(link.href, window.location.href); } catch (_) { return; }
      const name = parsed.pathname.split('/').pop();
      let eventName;
      let label;
      if (parsed.protocol === 'mailto:') {
        eventName = 'contact_click'; label = 'email';
      } else if (parsed.hostname === 'kmong.com' || parsed.hostname.endsWith('.kmong.com')) {
        eventName = 'contact_click'; label = 'kmong';
      } else if (parsed.origin === window.location.origin) {
        if (name === 'contact.html' || parsed.hash === '#contact') {
          eventName = 'contact_click'; label = 'project_consultation';
        } else if (serviceLabels[name]) {
          eventName = 'service_click'; label = serviceLabels[name];
        } else if (Object.prototype.hasOwnProperty.call(navLabels, name)) {
          eventName = 'nav_click'; label = parsed.hash === '#platform' ? 'workplace' : parsed.hash === '#business' ? 'business' : parsed.hash === '#services' ? 'services' : navLabels[name];
        }
      }
      if (!eventName) return;
      const location = link.closest('header') ? 'header' : link.closest('footer') ? 'footer' : 'content';
      try {
        window.dataLayer = window.dataLayer || [];
        if (typeof window.dataLayer.push === 'function') window.dataLayer.push({ event: eventName, label: label, location: location });
      } catch (_) { /* Analytics never blocks navigation. */ }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
