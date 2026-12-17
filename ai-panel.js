/* Reusable AI insight panel (vanilla JS). Used by the "insight" style steps.
 * Each module supplies: where it appears, filters, a deterministic facts() function, a system prompt.
 * The panel handles mounting after every app render, loading/error/retry, edit, copy and regenerate.
 * Results are memory-only; nothing in school records is changed. Load after ai-client.js. */
(function () {
  'use strict';
  const esc = AI.esc;

  /**
   * AIPanel.create({
   *   id, feature, title, intro, button, busy, maxTokens,
   *   when():bool, anchor(view):Element|null,
   *   controls:[{key,label,type?:'select'|'date',options?:(S)=>[[value,label]],default?}],
   *   facts(S):{ rows:number, payload:object, used:string, scopeLabel:string, before?:string, empty?:string, restore?(text):string },
   *   system(f):string, scopeKey?():string, json?:bool, toText?(data,f):string (json mode), note?:string, onScopeChange?(S)
   * })
   */
  function create(cfg) {
    const S = { busy: false, error: null, result: null, editing: false };
    (cfg.controls || []).forEach(c => { S[c.key] = c.default ?? ''; });
    const host = () => document.getElementById(cfg.id);
    const key = 'data-ap-' + cfg.id;
    let lastFacts = null;

    async function generate() {
      if (S.busy) return; sync();
      const f = cfg.facts(S); if (!f.rows) return;
      S.busy = true; S.error = null; const key0 = cfg.scopeKey ? String(cfg.scopeKey()) : ''; draw();
      try {
        const r = await AI.request({ feature: cfg.feature, json: !!cfg.json, maxOutputTokens: cfg.maxTokens || 4500, instructions: cfg.system(f), input: JSON.stringify(f.payload) });
        // json mode: the module validates the AI's structured answer against real records and renders the text itself
        let text = cfg.json ? String(cfg.toText(r.data, f) || '').trim() : r.text.trim();
        if (!text) throw new AI.AIError('The AI response had no usable content. Please retry.', 'empty', true);
        if (f.restore) text = f.restore(text);
        if (cfg.scopeKey && String(cfg.scopeKey()) !== key0) { S.busy = false; return draw(); } // owner changed while waiting: discard
        S.result = { text, at: new Date().toLocaleString(), used: f.used, scope: f.scopeLabel }; S.editing = false;
      } catch (e) { if (!cfg.scopeKey || String(cfg.scopeKey()) === key0) S.error = e; }
      S.busy = false; draw();
    }

    // When scopeKey() changes (for example the parent selects another child) drop any result so records never mix.
    function sync() { if (!cfg.scopeKey) return; const k = String(cfg.scopeKey()); if (S._k !== undefined && S._k !== k) { S.result = null; S.error = null; S.editing = false; S.busy = false; (cfg.controls || []).forEach(c => { if (c.resetOnScope) S[c.key] = c.default ?? ''; }); } S._k = k; }

    function draw() {
      const h = host(); if (!h) return; sync();
      const f = lastFacts = cfg.facts(S), r = S.result;
      const ctl = (cfg.controls || []).map(c => c.type === 'date'
        ? `<label>${esc(c.label)}<input type="date" ${key}="set:${c.key}" value="${esc(S[c.key])}"></label>`
        : `<label>${esc(c.label)}<select ${key}="set:${c.key}">${c.options(S).map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(S[c.key]) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`).join('');
      h.innerHTML = `<div class="ai-head"><div><h2>${esc(cfg.title)}</h2><p class="muted">${esc(cfg.intro)}</p></div></div>
        ${ctl ? `<div class="ai-ctl">${ctl}</div>` : ''}
        <p class="muted"><b>Records that will be used:</b> ${esc(f.used)}</p>
        ${f.before || ''}
        ${f.rows ? `<div><button type="button" class="btn" ${key}="go" ${S.busy ? 'disabled' : ''}>${esc(r ? 'Regenerate' : cfg.button)}</button></div>` : `<div class="empty">${esc(f.empty || 'There are no records for this selection, so there is nothing to analyse.')}</div>`}
        ${S.busy ? AI.loadingHTML(cfg.busy || 'Analysing records…') : ''}${S.error ? AI.errorHTML(S.error, `${key}="go"`) : ''}
        ${r && !S.busy ? `<div class="air-result"><div class="ai-head"><span class="muted">Generated ${esc(r.at)} · ${esc(r.scope)}</span>${AI.badge}</div>
          ${S.editing ? `<textarea class="ai-edit" rows="18" ${key}="text">${esc(r.text)}</textarea><button type="button" class="btn sm" ${key}="done">Done editing</button>` : `<div class="ai-bub">${AI.md(r.text)}</div><div class="ai-actions"><button type="button" class="btn sm alt" ${key}="copy">Copy</button><button type="button" class="btn sm alt" ${key}="edit">Edit</button></div>`}
          <p class="muted ai-note">${esc(cfg.note || 'AI-generated from the records shown above and may contain mistakes. Review before using. No records were changed.')}</p></div>` : ''}`;
    }

    function mount() {
      const view = document.getElementById('view');
      if (!view || typeof state === 'undefined' || !cfg.when()) return;
      if (!document.getElementById(cfg.id)) {
        const anchor = cfg.anchor(view); if (!anchor) return;
        const c = document.createElement('div'); c.className = 'card'; c.id = cfg.id; anchor.after(c);
      }
      draw();
    }

    const inHost = e => host()?.contains(e.target);
    document.addEventListener('click', async e => {
      if (!inHost(e)) return; const b = e.target.closest(`[${key}]`); if (!b) return; e.stopPropagation();
      const a = b.getAttribute(key);
      if (a === 'go') return generate();
      if (a === 'copy' && S.result) return toast(await AI.copy(S.result.text) ? 'Copied' : 'Copy failed. Select the text manually.');
      if (a === 'edit') { S.editing = true; return draw(); }
      if (a === 'done') { S.editing = false; return draw(); }
    }, true);
    document.addEventListener('change', e => {
      if (!inHost(e)) return; const a = e.target.getAttribute?.(key); if (!a || !a.startsWith('set:')) return; e.stopPropagation();
      S[a.slice(4)] = e.target.value; S.result = null; S.error = null; if (cfg.onScopeChange) cfg.onScopeChange(S); draw();
    }, true);
    document.addEventListener('input', e => {
      if (!inHost(e)) return; e.stopPropagation(); if (e.target.getAttribute?.(key) === 'text' && S.result) S.result.text = e.target.value;
    }, true);

    AI.onRender(mount); mount();
    return { S, draw, mount };
  }

  // Small deterministic helpers shared by modules
  const num = n => Number(n) || 0;
  const r1 = n => Math.round(n * 10) / 10;
  const pct = (a, b) => b ? r1(a / b * 100) : null;
  const sum = a => a.reduce((x, y) => x + num(y), 0);
  const ymd = d => String(d || '').slice(0, 10);
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  /** Replace tokens (S1, S2...) with real names locally after the AI responds. */
  const tokenizer = (prefix) => { const m = new Map(); return { token: id => { const k = String(id); if (!m.has(k)) m.set(k, prefix + (m.size + 1)); return m.get(k); }, restore: (text, nameOf) => { let t = text; m.forEach((tok, id) => { const n = nameOf(id); if (n) t = t.replace(new RegExp('\\b' + tok + '\\b', 'g'), n); }); return t; }, map: m }; };

  /** Curriculum exactly as Academic Management shows it (same fallback list when nothing is stored). */
  const curriculum = () => { try { return store.get('academicCurriculum', [{ id: 1, subject: 'English', outcome: 'Reading fluency and written expression' }, { id: 2, subject: 'Mathematics', outcome: 'Number sense and problem solving' }, { id: 3, subject: 'Science', outcome: 'Inquiry, observation and evidence' }, { id: 4, subject: 'Social Studies', outcome: 'Community and civic awareness' }]) || []; } catch { return []; } };

  window.AIPanel = { curriculum, create, num, r1, pct, sum, ymd, daysBetween, tokenizer };
})();
