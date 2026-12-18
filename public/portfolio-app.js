(() => {
  'use strict';
  const data = window.PORTFOLIO;
  const list = document.querySelector('#project-list');
  const title = document.querySelector('#project-title');
  const canvas = document.querySelector('#canvas');
  const dialog = document.querySelector('#workflow-dialog');
  const dialogCanvas = document.querySelector('#dialog-canvas');
  const expand = document.querySelector('#expand');
  const ns = 'http://www.w3.org/2000/svg';
  let active;
  let version = 0;
  let dialogVersion = 0;
  let component;
  const sameOriginAsset = (path, ext) => {
    if (typeof path !== 'string' || !path || path.startsWith('/') || path.includes('..')) return null;
    try {
      const url = new URL(path, document.baseURI);
      return url.origin === location.origin && ext.test(url.pathname) ? url.href : null;
    } catch { return null; }
  };
  function https(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url : null;
    } catch { return null; }
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  const graph = () => {
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 330 92');
    svg.setAttribute('aria-hidden','true');
    const use = document.createElementNS(ns,'use');
    use.setAttribute('href','#graph');
    svg.append(use);
    return svg;
  };
  function placeholder(target, project, message) {
    target.replaceChildren(el('i','canvas-bar'),graph());
    const image = sameOriginAsset(project.image, /\.(avif|webp|png|jpe?g)$/i);
    if (image) {
      const img = el('img','preview-image');
      img.alt = project.title ? project.title + ' preview' : 'Workflow ' + project.id + ' preview';
      img.src = image;
      img.addEventListener('error', () => img.remove(), {once:true});
      target.append(img);
    }
    if (!image || message !== 'Workflow not added yet') target.append(el('span','placeholder',message));
  }
  function loadComponent() {
    if (customElements.get('n8n-demo')) return Promise.resolve();
    if (!component) component = new Promise((resolve,reject) => {
      const script = el('script');
      script.type = 'module';
      script.src = 'https://cdn.jsdelivr.net/npm/@n8n_io/n8n-demo-component/n8n-demo.bundled.js';
      const timeout = setTimeout(() => { script.remove(); reject(new Error('Preview component timed out')); }, 9000);
      script.addEventListener('error', () => {clearTimeout(timeout);reject(new Error('Preview component unavailable'));},{once:true});
      customElements.whenDefined('n8n-demo').then(() => {clearTimeout(timeout);resolve();});
      document.head.append(script);
    }).catch(error => { component = null; throw error; });
    return component;
  }
  async function render(target,project,stillCurrent) {
    const url = sameOriginAsset(project.json, /\/workflows\/[^/]+\.json$/i);
    placeholder(target,project,url ? 'Loading workflow…' : 'Workflow not added yet');
    if (!url) return;
    if (location.protocol === 'file:') {
      placeholder(target,project,'Use a local server to load the workflow.');
      return;
    }
    try {
      const response = await fetch(url,{signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw new Error('Workflow unavailable');
      const json = await response.json();
      if (!json || !Array.isArray(json.nodes) || !json.connections || typeof json.connections !== 'object') throw new Error('Invalid workflow');
      if (!stillCurrent()) return;
      await loadComponent();
      if (!stillCurrent()) return;
      const demo = el('n8n-demo');
      demo.setAttribute('workflow',JSON.stringify(json));
      demo.setAttribute('theme','dark');
      demo.setAttribute('frame','false');
      demo.setAttribute('clicktointeract','true');
      demo.setAttribute('collapseformobile','false');
      target.replaceChildren(demo);
    } catch {
      if (stillCurrent()) placeholder(target,project,'Workflow preview is unavailable.');
    }
  }
  function setTitle(node,project) {
    node.textContent = project.id;
    if (project.title) node.append(el('small',null,project.title));
  }
  function select(project, fromClick = false) {
    const previous = active;
    active = project;
    const token = ++version;
    setTitle(title,project);
    const buttons = [];
    let followFocus;
    for (const other of data.projects) {
      if (other === active) continue;
      const button = el('button','project-card framed');
      button.type = 'button';
      button.dataset.project = other.id;
      button.setAttribute('aria-controls','project-viewer');
      button.setAttribute('aria-label','View workflow ' + other.id + (other.title ? ': ' + other.title : ''));
      const label = el('span','project-number');
      setTitle(label,other);
      const thumb = el('span','mini-canvas');
      thumb.setAttribute('aria-hidden','true');
      thumb.append(el('i','canvas-bar'),graph());
      const image = sameOriginAsset(other.image, /\.(avif|webp|png|jpe?g)$/i);
      if (image) {
        const img = el('img','preview-image'); img.alt=''; img.src=image;
        img.addEventListener('error',() => img.remove(),{once:true});
        thumb.append(img);
      }
      button.append(label,thumb);
      button.addEventListener('click',() => select(other,true));
      buttons.push(button);
      if (other === previous) followFocus = button;
    }
    list.replaceChildren(...buttons);
    if (fromClick) followFocus?.focus({preventScroll:true});
    document.querySelector('#project-status').textContent = 'Showing workflow ' + project.id;
    render(canvas,project,() => version === token);
  }
  for(const name of ['linkedin']) {
    const field = document.querySelector('[data-contact="'+name+'"]');
    const value = data.contacts[name];
    const url = name === 'email' ? null : https(value);
    const email = name === 'email' && /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(value);
    const allowed = name === 'linkedin' ? /^(?:[\w-]+\.)?linkedin\.com$/i : /^(?:(?:www|m)\.)?youtube\.com$|^youtu\.be$/i;
    if (!email && (!url || !allowed.test(url.hostname))) continue;
    const link = el('a',null,email ? value : name === 'linkedin' ? 'LinkedIn profile' : 'YouTube channel');
    link.href = email ? 'mailto:'+value : url.href;
    if (!email) { link.target='_blank'; link.rel='noopener noreferrer'; }
    const arrow = el('span',null,'↗'); arrow.setAttribute('aria-hidden','true'); link.append(arrow);
    field.replaceChildren(link);
  }
  expand.addEventListener('click',() => {
    const token=++dialogVersion;
    document.querySelector('#dialog-title').textContent = active.title || 'Workflow ' + active.id;
    const url = https(active.publicUrl);
    const prior = dialog.querySelector('.public-link');
    prior?.remove();
    if (url) {
      const link = el('a','public-link','Open public workflow ↗');
      link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
      dialog.append(link);
    }
    dialog.showModal();
    if (window.showPortfolioWorkflow?.(dialogCanvas,active.id)) return;
    render(dialogCanvas,active,() => dialog.open && dialogVersion===token);
  });
  document.querySelector('#close-preview').addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => {
    ++dialogVersion;
    dialogCanvas.replaceChildren();
    expand.focus();
  });
  select(data.projects[0]);
})();
