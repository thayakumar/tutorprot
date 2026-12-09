(() => {
  const root = document.querySelector('#site');
  const preview = location.hash === '#editor-preview' && window.parent !== window;
  const node = (tag, cls, value) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (value) element.textContent = value;
    return element;
  };
  function add(parent, tag, cls, value) {
    if (!value) return;
    const element = node(tag, cls, value);
    parent.append(element);
    return element;
  }
  function link(parent, label, href, cls) {
    if (!label || !href) return;
    const a = node('a', cls, label);
    a.href = href;
    if (href.startsWith('https://wa.me/')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    parent.append(a);
    return a;
  }
  function makeImage(source, alt, lazy = false) {
    if (!source || !/^(https?:\/\/|\.\.?\/|[\w-]|data:image\/(?:png|jpeg|webp|gif|avif);base64,)/i.test(source)) return;
    const img = node('img');
    img.src = source;
    img.alt = alt || '';
    if (lazy) {
      img.loading = 'lazy';
      img.decoding = 'async';
    }
    return img;
  }
  function addLevels(card, value) {
    if (!value) return;
    for (const row of value.split('\n')) {
      const colon = row.indexOf(':');
      const title = colon < 0 ? '' : row.slice(0, colon).trim();
      const labels = row.slice(colon + 1).split(',').map(label => label.trim()).filter(Boolean);
      if (!labels.length) continue;
      const group = node('div', 'level-group');
      add(group, 'p', 'level-title', title);
      const chips = node('ul', 'level-chips');
      chips.setAttribute('role', 'list');
      for (const label of labels) add(chips, 'li', 'level-chip', label);
      group.append(chips);
      card.append(group);
    }
  }
  function addTestimonials(area, grid) {
    const viewport = node('div', 'testimonial-viewport');
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'region');
    viewport.setAttribute('aria-label', 'Testimonials');
    const track = node('div', 'testimonial-track');
    track.append(grid);
    if (grid.childElementCount > 1) {
      const duplicate = grid.cloneNode(true);
      duplicate.classList.add('testimonial-copy');
      duplicate.setAttribute('aria-hidden', 'true');
      duplicate.inert = true;
      track.append(duplicate);
      viewport.classList.add('has-loop');
      const pause = node('button', 'testimonial-toggle', 'Pause scrolling');
      pause.type = 'button';
      pause.addEventListener('click', () => {
        const paused = viewport.classList.toggle('is-paused');
        pause.textContent = paused ? 'Resume scrolling' : 'Pause scrolling';
      });
      area.append(pause);
    }
    viewport.append(track);
    area.append(viewport);
  }
  function render(data) {
    root.replaceChildren();
    document.title = data.title || 'Portfolio';
    document.documentElement.lang = data.language || 'en';
    const meta = document.querySelector('meta[name="description"]') || node('meta');
    meta.name = 'description';
    meta.content = data.description || '';
    document.head.append(meta);
    for (const key of ['board', 'deep', 'ink', 'lime', 'pink', 'paper']) {
      document.documentElement.style.setProperty('--' + key, data.theme?.[key] || '');
    }
    for (const [key, property] of [['displayFont', '--display'], ['handFont', '--hand'], ['bodyFont', '--body']]) {
      const value = data.theme?.[key]?.replace(/[^\p{L}\d -]/gu, '');
      document.documentElement.style.setProperty(property, value ? JSON.stringify(value) : '');
    }
    const sections = data.sections || [];
    const digits = (data.phone || '').replace(/\D/g, '');
    const whatsapp = /^\d{7,15}$/.test(digits) ? 'https://wa.me/' + digits + (data.message ? '?text=' + encodeURIComponent(data.message) : '') : '';
    const header = node('header', 'header');
    if (data.brand || data.brandNote || data.brandMark) {
      const brand = node('a', 'brand');
      brand.href = '#site';
      add(brand, 'span', 'brand-mark', data.brandMark)?.setAttribute('aria-hidden', 'true');
      if (!data.brand && !data.brandNote) brand.setAttribute('aria-label', 'Home');
      const names = node('span');
      add(names, 'b', '', data.brand);
      add(names, 'small', '', data.brandNote);
      brand.append(names);
      header.append(brand);
    }
    const nav = node('nav');
    nav.setAttribute('aria-label', 'Main navigation');
    link(nav, data.homeLabel, '#site');
    for (const section of sections) {
      if (section.id) link(nav, section.nav, '#' + encodeURIComponent(section.id));
    }
    link(nav, data.contactLabel, whatsapp, 'nav-contact');
    if (nav.childElementCount) {
      nav.id = 'main-navigation';
      const toggle = node('button', 'nav-toggle', data.menuLabel || 'Menu');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', nav.id);
      function setMenu(open) {
        toggle.setAttribute('aria-expanded', String(open));
        nav.classList.toggle('is-open', open);
      }
      toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
      nav.addEventListener('click', event => {
        if (event.target.closest('a')) setMenu(false);
      });
      header.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
          setMenu(false);
          toggle.focus();
        }
      });
      header.append(toggle, nav);
    }
    if (header.childElementCount) root.append(header);
    const main = node('main');
    let hasHeading = false;
    for (const section of sections) {
      const type = ['hero', 'cards', 'cta'].includes(section.type) ? section.type : 'text';
      const area = node('section', 'section ' + type);
      if (section.id) area.id = section.id;
      const styles = ['features', 'tiles', 'checklist', 'timeline', 'steps', 'gallery', 'worksheet', 'report', 'career-timeline', 'education', 'testimonials', 'testimonial-media'];
      const defaultStyles = { approach: 'features', subjects: 'tiles', benefits: 'checklist', lesson: 'timeline', 'first-lesson': 'steps' };
      const presentation = section.presentation ?? defaultStyles[section.id];
      if (styles.includes(presentation)) area.className += ' ' + presentation;
      const copy = node('div', 'copy');
      add(copy, 'p', 'eyebrow', section.label);
      const title = section.badge ? node('div', 'section-title') : copy;
      if (section.heading) {
        add(title, hasHeading ? 'h2' : 'h1', '', section.heading);
        hasHeading = true;
      }
      if (section.badge) {
        add(title, 'p', 'section-badge', section.badge);
        copy.append(title);
      }
      add(copy, 'p', 'highlight', section.highlight);
      add(copy, 'p', 'body', section.body);
      const actions = node('div', 'actions');
      link(actions, section.action, whatsapp, 'button');
      if (sections.some(item => item.id && item.id === section.target)) {
        link(actions, section.secondary, '#' + encodeURIComponent(section.target), 'secondary');
      }
      if (actions.childElementCount) copy.append(actions);
      if (copy.childElementCount) area.append(copy);
      const img = makeImage(section.image, section.imageAlt);
      if (img) {
        const picture = node('figure', 'portrait');
        picture.append(img);
        add(picture, 'figcaption', 'note', section.note);
        area.append(picture);
      } else {
        add(area, 'p', 'note', section.note);
      }
      if (section.cards?.length || presentation === 'gallery') {
        const ordered = ['timeline', 'steps', 'career-timeline'].includes(presentation);
        const grid = node(ordered ? 'ol' : 'ul', 'cards-grid');
        grid.setAttribute('role', 'list');
        for (const card of section.cards || []) {
          const item = node('li', card.featuredLabel ? 'paper featured-card' : 'paper');
          if (/^#[\da-f]{6}$/i.test(card.color || '')) item.style.setProperty('--card', card.color);
          const photo = makeImage(card.image, card.imageAlt, true);
          if (presentation === 'gallery' && !photo) continue;
          if (presentation === 'education' && (photo || card.metric)) {
            const credential = node('div', 'credential-header');
            if (photo) {
              const logo = node('div', 'credential-logo');
              logo.append(photo);
              credential.append(logo);
            }
            if (card.metric) {
              const grade = node('p', 'credential-grade');
              add(grade, 'span', '', card.metricLabel);
              add(grade, 'strong', '', card.metric);
              credential.append(grade);
            }
            item.append(credential);
          } else if (photo && !card.featuredLabel) {
            photo.className = 'card-photo';
            item.append(photo);
          }
          if (presentation === 'testimonial-media' && /^(https:\/\/|\.\.?(?:\/))[\s\S]+/i.test(card.video || '')) {
            const video = node('video', 'card-photo');
            video.src = card.video;
            video.controls = true;
            video.playsInline = true;
            video.preload = 'none';
            video.setAttribute('aria-label', card.heading || 'Video testimonial');
            item.append(video);
          }
          add(item, 'p', 'featured-label', card.featuredLabel);
          add(item, 'span', 'symbol', card.symbol);
          add(item, 'p', 'credential-period', card.period);
          add(item, hasHeading ? 'h3' : 'h2', '', card.heading);
          add(item, 'p', '', card.body);
          addLevels(item, card.levels);
          const entries = (card.items || '').split('\n').map(value => value.trim()).filter(Boolean);
          if (entries.length) {
            const list = node('ul', 'card-list');
            for (const entry of entries) add(list, 'li', '', entry);
            item.append(list);
          }
          if (card.answer) {
            const details = node('details', 'answer');
            add(details, 'summary', '', section.answerLabel || 'Reveal answer');
            add(details, 'p', '', card.answer);
            item.append(details);
          }
          if (photo && card.featuredLabel && presentation !== 'education') {
            photo.className = 'featured-photo';
            item.append(photo);
          }
          if (item.childElementCount) grid.append(item);
        }
        if (grid.childElementCount && presentation === 'testimonials') addTestimonials(area, grid);
        else if (grid.childElementCount) area.append(grid);
        else if (presentation === 'gallery') add(area, 'p', 'gallery-status', section.emptyMessage);
      }
      if (/^https:\/\//i.test(section.resourceUrl || '')) {
        const resource = link(area, section.resourceLabel, section.resourceUrl, 'section-resource secondary');
        if (resource) {
          resource.target = '_blank';
          resource.rel = 'noopener noreferrer';
        }
      }
      if (area.childElementCount) main.append(area);
    }
    root.append(main);
    if (data.footer) add(root, 'footer', 'footer', data.footer);
  }
  if (preview) {
    window.addEventListener('message', event => {
      if (event.source === window.parent && event.data?.type === 'portfolio-content') render(event.data.content);
    });
  } else {
    fetch('./assets/content.json').then(response => {
      if (!response.ok) throw Error('Content unavailable');
      return response.json();
    }).then(data => {
      render(data);
      if (location.hash) {
        let id;
        try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
        const aliases = new Map([['experience-intro', 'teaching-roles'], ['profile-intro', 'education']]);
        const target = document.getElementById(id) || document.getElementById(aliases.get(id));
        target?.scrollIntoView();
      }
    }).catch(() => {
      root.textContent = 'The portfolio could not load. Please refresh or open it through a web server.';
    });
  }
})();
