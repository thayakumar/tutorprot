(() => {
  const root = document.querySelector('#site');
  const pageKey = document.body?.dataset.page;
  const pageLinks = { profile: './profile.html', experience: './experience.html' };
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
  function render(data) {
    root.replaceChildren();
    const page = pageKey ? data.pages?.[pageKey] : data;
    document.title = page?.title || 'Portfolio';
    document.documentElement.lang = data.language || 'en';
    const meta = document.querySelector('meta[name="description"]') || node('meta');
    meta.name = 'description';
    meta.content = page?.description || '';
    document.head.append(meta);
    for (const key of ['board', 'deep', 'ink', 'lime', 'pink', 'paper']) {
      document.documentElement.style.setProperty('--' + key, data.theme?.[key] || '');
    }
    for (const [key, property] of [['displayFont', '--display'], ['handFont', '--hand'], ['bodyFont', '--body']]) {
      const value = data.theme?.[key]?.replace(/[^\p{L}\d -]/gu, '');
      document.documentElement.style.setProperty(property, value ? JSON.stringify(value) : '');
    }
    const sections = page?.sections || [];
    const digits = (data.phone || '').replace(/\D/g, '');
    const whatsapp = /^\d{7,15}$/.test(digits) ? 'https://wa.me/' + digits + (data.message ? '?text=' + encodeURIComponent(data.message) : '') : '';
    const header = node('header', 'header');
    if (data.brand || data.brandNote || data.brandMark) {
      const brand = node('a', 'brand');
      brand.href = './';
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
    const home = link(nav, data.homeLabel, './', 'page-link');
    if (!pageKey) home?.setAttribute('aria-current', 'page');
    for (const [key, href] of Object.entries(pageLinks)) {
      const pageLink = link(nav, data.pages?.[key]?.nav, href, 'page-link');
      if (key === pageKey) pageLink?.setAttribute('aria-current', 'page');
    }
    const navigationPages = [
      [undefined, './', data.sections],
      ...Object.entries(pageLinks).map(([key, href]) => [key, href, data.pages?.[key]?.sections])
    ];
    for (const [key, href, entries] of navigationPages) {
      for (const section of entries || []) {
        if (!section.id) continue;
        const item = link(nav, section.nav, href + '#' + encodeURIComponent(section.id));
        if (preview && item) {
          if (key === pageKey) item.href = '#' + encodeURIComponent(section.id);
          else item.addEventListener('click', event => event.preventDefault());
        }
      }
    }
    if (preview) {
      for (const pageLink of header.querySelectorAll('.brand')) {
        pageLink.addEventListener('click', event => event.preventDefault());
      }
      for (const pageLink of nav.querySelectorAll('.page-link')) {
        pageLink.addEventListener('click', event => event.preventDefault());
      }
    }
    link(nav, data.contactLabel, whatsapp, 'nav-contact');
    if (nav.childElementCount) header.append(nav);
    if (header.childElementCount) root.append(header);
    const main = node('main');
    let hasHeading = false;
    for (const section of sections) {
      const type = ['hero', 'cards', 'cta'].includes(section.type) ? section.type : 'text';
      const area = node('section', 'section ' + type);
      if (section.id) area.id = section.id;
      const styles = ['features', 'tiles', 'checklist', 'timeline', 'steps', 'gallery'];
      const defaultStyles = { approach: 'features', subjects: 'tiles', benefits: 'checklist', lesson: 'timeline', 'first-lesson': 'steps' };
      const presentation = section.presentation ?? defaultStyles[section.id];
      if (styles.includes(presentation)) area.className += ' ' + presentation;
      const copy = node('div', 'copy');
      add(copy, 'p', 'eyebrow', section.label);
      if (section.heading) {
        add(copy, hasHeading ? 'h2' : 'h1', '', section.heading);
        hasHeading = true;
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
        const ordered = presentation === 'timeline' || presentation === 'steps';
        const grid = node(ordered ? 'ol' : 'ul', 'cards-grid');
        grid.setAttribute('role', 'list');
        for (const card of section.cards || []) {
          const item = node('li', 'paper');
          if (/^#[\da-f]{6}$/i.test(card.color || '')) item.style.setProperty('--card', card.color);
          const photo = makeImage(card.image, card.imageAlt, true);
          if (presentation === 'gallery' && !photo) continue;
          if (photo) {
            photo.className = 'card-photo';
            item.append(photo);
          }
          add(item, 'span', 'symbol', card.symbol);
          add(item, hasHeading ? 'h3' : 'h2', '', card.heading);
          add(item, 'p', '', card.body);
          if (item.childElementCount) grid.append(item);
        }
        if (grid.childElementCount) area.append(grid);
        else if (presentation === 'gallery') add(area, 'p', 'gallery-status', section.emptyMessage);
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
    }).then(render).catch(() => {
      root.textContent = 'The portfolio could not load. Please refresh or open it through a web server.';
    });
  }
})();
