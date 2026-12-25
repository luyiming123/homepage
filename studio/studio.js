const $ = selector => document.querySelector(selector);
const frame = $('iframe');
const editor = $('#editor');
const pages = {
  profile: 'Profile', interests: 'Interests', notes: 'Notes', publications: 'Publications',
  projects: 'Projects', contact: 'Contact', order: 'Layout',
};
let content, revision, lastSaved, busy = false, active = 'profile';
let previewVersion = 0, previewTimer, noticeTimer, jump = true;

function element(parent, tag, text = '', css = '') {
  const el = document.createElement(tag);
  el.className = css;
  if (text) el.textContent = text;
  parent.append(el);
  return el;
}

function button(parent, text, fn, title = '') {
  const el = element(parent, 'button', text);
  el.type = 'button';
  el.title = title;
  el.onclick = fn;
  return el;
}

function notice(message, error = false, deployment = false) {
  clearTimeout(noticeTimer);
  $('#notice').hidden = false;
  $('#notice').classList.toggle('error', error);
  $('#notice span').textContent = message;
  $('#notice a').hidden = !deployment;
  if (!error) noticeTimer = setTimeout(() => $('#notice').hidden = true, 6500);
}
$('#notice button').onclick = () => $('#notice').hidden = true;

async function request(action, data) {
  const res = await fetch('/api/' + action, data === undefined ? {} : {
    method: 'POST', headers: { 'X-Studio': '1' },
    body: data instanceof File ? data : JSON.stringify(data),
  });
  const result = await res.json();
  if (result.revision) revision = result.revision;
  if (result.error) throw Error(result.error);
  return result;
}

function dirty() {
  return content && JSON.stringify(content) !== lastSaved;
}

function status() {
  if (!busy) $('#status').textContent = dirty() ? 'Unsaved changes' : 'Saved locally';
}

async function save(publish) {
  if (!content || busy) return;
  busy = true;
  $('#save').disabled = $('#publish').disabled = true;
  editor.inert = $('#tabs').inert = true;
  $('#status').textContent = publish ? 'Building & publishing…' : 'Saving…';
  $('#notice').hidden = true;
  const previous = revision;
  try {
    const result = await request(publish ? 'publish' : 'save', { content, revision });
    lastSaved = JSON.stringify(content);
    notice(result.message, false, publish);
  } catch (error) {
    if (previous !== revision) lastSaved = JSON.stringify(content);
    notice(error.message, true);
  } finally {
    busy = false;
    $('#save').disabled = $('#publish').disabled = false;
    editor.inert = $('#tabs').inert = false;
    status();
  }
}

$('#save').onclick = () => save(false);
$('#publish').onclick = () => save(true);
editor.onsubmit = event => event.preventDefault();
window.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    save(false);
  }
});
window.addEventListener('beforeunload', event => {
  if (dirty() || busy) {
    event.preventDefault();
    event.returnValue = '';
  }
});

// Use the actual Astro markup. Keep the frame alive so typing never resets scroll.
function preview() {
  const version = ++previewVersion;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(async () => {
    $('#preview-status').textContent = 'Updating…';
    try {
      const { html } = await request('preview', { content });
      if (version !== previewVersion) return;
      const doc = frame.contentDocument;
      const page = new DOMParser().parseFromString(html, 'text/html').querySelector('.page');
      if (!page) throw Error('No preview available.');
      page.querySelectorAll('script').forEach(el => el.remove());
      const scroll = doc.scrollingElement.scrollTop;
      for (const btn of doc.querySelectorAll('[aria-expanded=true]')) {
        const id = btn.getAttribute('aria-controls');
        const box = page.querySelector('#' + CSS.escape(id));
        if (box) toggle(box, page.querySelector('[aria-controls="' + CSS.escape(id) + '"]'));
      }
      doc.body.replaceChildren(doc.importNode(page, true));
      doc.scrollingElement.scrollTop = scroll;
      if (jump) scrollToActive();
      $('#preview-status').textContent = '';
    } catch (error) {
      if (version === previewVersion) $('#preview-status').textContent = 'Preview unavailable';
      console.error(error);
    }
  }, 150);
}

function toggle(box, btn) {
  box.hidden = !box.hidden;
  btn.setAttribute('aria-expanded', String(!box.hidden));
  btn.textContent = box.hidden ? 'summary' : 'hide summary';
}

function scrollToActive() {
  const doc = frame.contentDocument;
  const section = doc.getElementById(active);
  if (section) {
    doc.scrollingElement.scrollTop = section.offsetTop - (doc.querySelector('.site-header')?.offsetHeight || 0) - 12;
  } else {
    doc.scrollingElement.scrollTop = 0;
  }
  jump = false;
}

function device(mobile) {
  frame.classList.toggle('mobile', mobile);
  $('#desktop').setAttribute('aria-pressed', String(!mobile));
  $('#mobile').setAttribute('aria-pressed', String(mobile));
  scrollToActive();
}
$('#desktop').onclick = () => device(false);
$('#mobile').onclick = () => device(true);

function changed(redraw = false) {
  if (redraw) render();
  status();
  preview();
}

function field(parent, object, key, label, type = 'text', rows = 3) {
  const wrap = element(parent, 'label', label);
  const input = element(wrap, type === 'area' ? 'textarea' : 'input');
  if (type === 'area') input.rows = rows;
  else input.type = type === 'topics' ? 'text' : type;
  input.value = type === 'topics' ? object[key].join(', ') : object[key];
  input.oninput = () => {
    const raw = input.value;
    object[key] = type === 'topics' ? raw.split(',').map(t => t.trim()).filter(Boolean)
      : type === 'number' ? Number(raw) : raw;
    changed();
  };
}

function tools(row, list, i, removable = true) {
  const actions = element(row, 'div', '', 'tools');
  function move(to) {
    list.splice(to, 0, list.splice(i, 1)[0]);
    changed(true);
  }
  button(actions, '↑', () => move(i - 1), 'Move up').disabled = i === 0;
  button(actions, '↓', () => move(i + 1), 'Move down').disabled = i === list.length - 1;
  if (removable) button(actions, '×', () => {
    if (confirm('Remove this item?')) {
      list.splice(i, 1);
      changed(true);
    }
  }, 'Remove');
}

function collection(parent, list, title, create, fields) {
  list.forEach((item, i) => {
    const card = element(parent, 'div', '', 'card');
    const row = element(card, 'div', '', 'row');
    element(row, 'h3', title + ' ' + (i + 1));
    tools(row, list, i);
    fields(card, item, i);
  });
  button(parent, '+ Add ' + title.toLowerCase(), () => {
    list.push(create());
    const top = parent.getBoundingClientRect().top;
    jump = true;
    changed(true);
    if (parent === editor) editor.scrollTop = editor.scrollHeight;
    else editor.scrollTop += Math.max(0, top - editor.getBoundingClientRect().top);
  });
}

function links(parent, item) {
  collection(parent, item.links, 'Link', () => ({ label: '', href: '' }), (card, link) => {
    field(card, link, 'label', 'Label');
    field(card, link, 'href', 'URL', 'url');
  });
}

function asset(profile, cv) {
  const key = cv ? 'cvUrl' : 'avatarPath';
  const row = element(editor, 'div', '', 'asset');
  if (!cv) element(row, 'img').src = '/homepage/' + profile.avatarPath;
  const file = element(row, 'input');
  file.type = 'file';
  file.hidden = true;
  file.accept = cv ? 'application/pdf' : 'image/jpeg,image/png,image/webp';
  button(row, cv ? (profile.cvUrl ? 'Replace CV' : 'Upload CV (PDF)') : 'Change photo', () => file.click());
  if (cv && profile.cvUrl) button(row, 'Remove CV', () => { profile.cvUrl = ''; changed(true); });
  file.onchange = async () => {
    const selected = file.files[0];
    if (!selected) return;
    if (selected.size > 16 * 1024 * 1024) return notice('Maximum file size is 16 MB.', true);
    busy = true;
    $('#save').disabled = $('#publish').disabled = true;
    $('#status').textContent = 'Uploading…';
    try {
      const { path } = await request('upload', selected);
      if (cv !== path.endsWith('.pdf')) throw Error('Unexpected file type.');
      profile[key] = path;
      changed(true);
    } catch (error) { notice(error.message, true); }
    finally {
      busy = false;
      $('#save').disabled = $('#publish').disabled = false;
      status();
    }
  };
}

function render() {
  editor.replaceChildren();
  for (const tab of $('#tabs').children) tab.setAttribute('aria-pressed', String(tab.dataset.key === active));
  element(editor, 'h2', active === 'order' ? 'Section order' : pages[active]);
  const p = content.profile;
  const pair = () => element(editor, 'div', '', 'group');
  const hint = text => element(editor, 'p', text, 'hint');
  const entry = () => ({ id: 'entry-' + crypto.randomUUID(), title: '', links: [] });
  switch (active) {
    case 'profile': {
      asset(p, false);
      const names = pair();
      field(names, p, 'nameEn', 'Name');
      field(names, p, 'nameCn', 'Chinese name');
      field(editor, p, 'role', 'Role');
      field(editor, p, 'affiliation', 'Affiliation');
      collection(editor, p.bioParagraphs, 'Paragraph', () => '', (card, _, i) =>
        field(card, p.bioParagraphs, i, 'Biography', 'area', 4));
      element(editor, 'hr');
      field(editor, p, 'avatarCaption', 'Photo caption');
      field(editor, p, 'avatarAlt', 'Photo alt text');
      asset(p, true);
      hint('Uploaded photos and CVs will be public after publishing. Previously published files remain accessible.');
      field(editor, p, 'metaDescription', 'Search description', 'area');
      break;
    }
    case 'contact':
      field(editor, p, 'email', 'Email', 'email');
      field(editor, p, 'githubHandle', 'GitHub username');
      field(editor, p, 'githubUrl', 'GitHub URL', 'url');
      field(editor, p, 'blogDisplay', 'Blog label');
      field(editor, p, 'blogUrl', 'Blog URL', 'url');
      field(editor, p, 'sourceUrl', 'Source URL', 'url');
      field(editor, p.license, 'name', 'License');
      field(editor, p.license, 'url', 'License URL', 'url');
      break;
    case 'interests':
      field(editor, content, 'interestsIntro', 'Overview', 'area', 4);
      collection(editor, content.interestTopics, 'Topic', () => ({ title: '', description: '' }), (card, t) => {
        field(card, t, 'title', 'Topic');
        field(card, t, 'description', 'Description', 'area');
      });
      break;
    case 'notes': {
      const label = element(editor, 'label');
      const sync = element(label, 'input');
      sync.type = 'checkbox';
      sync.checked = content.syncBlog;
      label.append('Sync recent posts from the blog');
      sync.onchange = () => { content.syncBlog = sync.checked; changed(true); };
      hint(content.syncBlog ? 'Shows up to five posts, newest first. Use a matching blog URL to customize an entry. Turn off sync to show only your own list.' : 'Only the notes below appear on your homepage.');
      collection(editor, content.notes, 'Note', () => ({ ...entry(), date: '', category: '', summary: '', topics: [] }), (card, n) => {
        field(card, n, 'title', 'Title');
        field(card, n, 'date', 'Date');
        field(card, n, 'category', 'Category');
        field(card, n, 'topics', 'Topics, separated by commas', 'topics');
        field(card, n, 'summary', 'Summary', 'area', 5);
        links(card, n);
      });
      break;
    }
    case 'publications':
      collection(editor, content.publications, 'Publication', () => ({
        ...entry(), authors: p.nameEn, venue: '', year: new Date().getFullYear(), note: '', summary: '',
      }), (card, pub) => {
        field(card, pub, 'title', 'Title');
        field(card, pub, 'authors', 'Authors');
        field(card, pub, 'venue', 'Venue');
        field(card, pub, 'year', 'Year', 'number');
        field(card, pub, 'note', 'Note');
        field(card, pub, 'summary', 'Summary', 'area');
        links(card, pub);
      });
      break;
    case 'projects':
      hint('The Projects section appears when you add your first project.');
      collection(editor, content.projects, 'Project', () => ({ ...entry(), period: '', description: '' }), (card, project) => {
        field(card, project, 'title', 'Title');
        field(card, project, 'period', 'Period');
        field(card, project, 'description', 'Description', 'area');
        links(card, project);
      });
      break;
    case 'order': {
      hint('Drag sections or use the arrows to reorder the page and navigation together.');
      let from;
      content.order.forEach((key, i) => {
        const row = element(editor, 'div', '', 'row sort');
        row.draggable = true;
        row.ondragstart = e => { from = i; e.dataTransfer.setData('text/plain', key); row.classList.add('dragged'); };
        row.ondragend = () => { from = undefined; row.classList.remove('dragged'); };
        row.ondragover = e => e.preventDefault();
        row.ondrop = e => {
          e.preventDefault();
          if (from === undefined) return;
          content.order.splice(i, 0, content.order.splice(from, 1)[0]);
          changed(true);
        };
        element(row, 'h3', '⠿  ' + pages[key] + (key === 'projects' && !content.projects.length ? ' (empty)' : ''));
        tools(row, content.order, i, false);
      });
    }
  }
}

async function start() {
  const doc = frame.contentDocument;
  doc.open();
  doc.write('<!doctype html><html lang="en"><head></head><body id="top"></body></html>');
  doc.close();
  const sheet = element(doc.head, 'link');
  sheet.rel = 'stylesheet';
  sheet.href = '/academic.css';
  element(doc.head, 'style', '* { animation: none !important; scroll-behavior: auto !important }');
  doc.onclick = event => {
    const link = event.target.closest('a');
    if (link) {
      event.preventDefault();
      const href = link.getAttribute('href');
      if (href === '#top') doc.scrollingElement.scrollTop = 0;
      else if (href.startsWith('#')) doc.getElementById(href.slice(1))?.scrollIntoView();
    }
    const btn = event.target.closest('.summary-toggle');
    if (btn) toggle(doc.getElementById(btn.getAttribute('aria-controls')), btn);
  };
  const state = await request('content');
  content = state.content;
  lastSaved = JSON.stringify(content);
  for (const [key, title] of Object.entries(pages)) {
    const tab = button($('#tabs'), title, () => {
      active = key;
      render();
      editor.scrollTop = 0;
      scrollToActive();
    });
    tab.dataset.key = key;
  }
  render();
  changed();
  $('#save').disabled = $('#publish').disabled = false;
}
start().catch(error => notice(error.message, true));
