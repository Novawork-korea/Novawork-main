/* The complete studies and both views are visible before enhancement. */
(() => {
  'use strict';
  const studies = Array.from(document.querySelectorAll('#caseDisplay .caseStudy'));
  if (studies.length) {
    const links = Array.from(document.querySelectorAll('#cases a'));
    // On small screens the illustration comes after the text. Wait for the
    // illustration itself, not the top of the page, before playing the rows.
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(entries => {
          for (const item of entries) {
            if (!item.isIntersecting) continue;
            item.target.classList.remove('awaiting-view');
            observer.unobserve(item.target);
          }
        }, {threshold: 0.08})
      : null;
    const select = hash => {
      // The old design-studies link opens the first design example.
      const fragment = hash === '#design-studies' ? '#order-demo' : hash;
      const current = studies.find(item => '#' + item.id === fragment) || studies[0];
      links.forEach(link => {
        if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      studies.forEach(item => {
        const exhibit = item.querySelector('.exhibit');
        if (observer && item === current && !item.hasAttribute('data-current')) {
          exhibit.classList.add('awaiting-view');
          observer.observe(exhibit);
        } else if (observer && item !== current) {
          observer.unobserve(exhibit);
        }
        item.toggleAttribute('data-current', item === current);
        item.hidden = item !== current;
      });
    };
    // Reveal the target before native fragment navigation. No scroll interception.
    links.forEach(link => link.addEventListener('click', event => {
      if (!event.defaultPrevented && event.button === 0 &&
          !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        select(link.hash);
      }
    }));
    const sync = () => select(location.hash);
    window.addEventListener('hashchange', sync);
    window.addEventListener('pageshow', sync);
    sync();
  }

  const lens = document.querySelector('.lens');
  if (lens) {
    const buttons = Array.from(lens.querySelectorAll('button[data-role]'));
    const panels = Array.from(lens.querySelectorAll('#roleBoard .panel'));
    const copies = Array.from(lens.querySelectorAll('.roleCopy'));
    const switchRole = index => {
      panels.forEach((panel, i) => { panel.hidden = i !== index; });
      copies.forEach((copy, i) => {
        copy.hidden = i !== index;
        if (copy.hidden) {
          copy.querySelector('h2').removeAttribute('id');
          copy.querySelector('p').removeAttribute('id');
        }
      });
      copies[index].querySelector('h2').id = 'roleTitle';
      copies[index].querySelector('p').id = 'roleDesc';
      buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));
    };
    switchRole(0);
    lens.querySelector('.choices').hidden = false;
    buttons.forEach((btn, index) => btn.addEventListener('click', () => switchRole(index)));
  }
})();
