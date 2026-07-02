const toggle = document.getElementById('enabledToggle');
const input = document.getElementById('keywordInput');
const addBtn = document.getElementById('addBtn');
const listEl = document.getElementById('keywordList');
const STORAGE_KEY = 'config';

function getDefault() {
  return { enabled: true, keywords: [] };
}

function withState(fn) {
  chrome.storage.local.get([STORAGE_KEY], result => {
    fn({ ...getDefault(), ...result[STORAGE_KEY] });
  });
}

function renderList(keywords) {
  if (keywords.length === 0) {
    listEl.innerHTML = '<div class="empty">暂无关键词</div>';
    return;
  }
  listEl.innerHTML = keywords.map(kw => `
    <div class="keyword-item">
      <span>${escapeHtml(kw)}</span>
      <button data-keyword="${escapeHtml(kw)}">✕</button>
    </div>
  `).join('');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function saveAndSync(data) {
  chrome.storage.local.set({ [STORAGE_KEY]: data });
}

function loadState() {
  withState(data => {
    toggle.checked = data.enabled;
    renderList(data.keywords);
  });
}

toggle.addEventListener('change', () => {
  withState(data => {
    data.enabled = toggle.checked;
    saveAndSync(data);
  });
});

function addKeyword() {
  const kw = input.value.trim();
  if (!kw) return;

  withState(data => {
    if (data.keywords.includes(kw)) return;
    data.keywords.push(kw);
    saveAndSync(data);
    input.value = '';
    renderList(data.keywords);
  });
}

function removeKeyword(kw) {
  withState(data => {
    data.keywords = data.keywords.filter(k => k !== kw);
    saveAndSync(data);
    renderList(data.keywords);
  });
}

addBtn.addEventListener('click', addKeyword);
input.addEventListener('keydown', e => { if (e.key === 'Enter') addKeyword(); });

listEl.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (btn && btn.dataset.keyword) {
    removeKeyword(btn.dataset.keyword);
  }
});

loadState();
