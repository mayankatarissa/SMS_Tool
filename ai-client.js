/* Shared AI helper for every module. Calls Gemini directly from the browser. */
(function () {
  'use strict';

  // Demo configuration. The Gemini key is NOT stored in source code. Whoever runs the
  // demo pastes their own Google AI Studio key once; it is kept only in that browser's
  // localStorage (key 'smt_geminiKey', which "Reset demo data" does not clear).
  // A browser-held key is still visible to that browser's user: a production build must
  // call the AI through a backend instead.
  const KEY_STORE = 'smt_geminiKey';
  const getKey = () => { try { return (localStorage.getItem(KEY_STORE) || '').trim(); } catch { return ''; } };
  function setKey(value) {
    try { value ? localStorage.setItem(KEY_STORE, String(value).trim()) : localStorage.removeItem(KEY_STORE); } catch { /* storage unavailable */ }
  }
  function askForKey() {
    const v = window.prompt('AI features need a Google AI Studio (Gemini) API key.\nPaste it here. It is saved only in this browser.', getKey());
    if (v !== null) setKey(v);
    refreshKeyButton();
    return getKey();
  }
  const GEMINI_MODEL = 'gemini-3.5-flash-lite';
  const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';

  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const USAGE_KEY = 'erp_aiUsage';
  function track(feature, ok, usage) {
    try {
      const u = JSON.parse(localStorage.getItem(USAGE_KEY) || '{}');
      u.requests = (u.requests || 0) + 1;
      if (!ok) u.failures = (u.failures || 0) + 1;
      if (usage) {
        u.inputTokens = (u.inputTokens || 0) + (usage.promptTokenCount || 0);
        u.outputTokens = (u.outputTokens || 0) + (usage.candidatesTokenCount || 0);
      }
      u.byFeature = u.byFeature || {};
      const f = u.byFeature[feature] = u.byFeature[feature] || { requests: 0, failures: 0 };
      f.requests++; if (!ok) f.failures++;
      u.lastUsed = new Date().toISOString();
      localStorage.setItem(USAGE_KEY, JSON.stringify(u));
    } catch { /* storage unavailable */ }
  }

  class AIError extends Error {
    constructor(message, code, retryable) { super(message); this.code = code; this.retryable = !!retryable; }
  }

  function parseJson(text) {
    let s = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try { return JSON.parse(s); } catch { /* try to locate an object */ }
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch { /* fallthrough */ } }
    return null;
  }

  function toContents(input) {
    const history = Array.isArray(input) ? input : [{ role: 'user', content: String(input ?? '') }];
    const contents = history.map(item => ({
      role: item.role === 'assistant' || item.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(item.content ?? item.text ?? '') }]
    })).filter(item => item.parts[0].text.trim());
    return contents.length ? contents : [{ role: 'user', parts: [{ text: 'Please help.' }] }];
  }

  async function request(opts) {
    opts = opts || {};
    const feature = opts.feature || 'general';
    const apiKey = getKey() || askForKey();
    if (!apiKey) {
      throw new AIError('No AI key set. Use "AI key" in the sidebar to add a Gemini API key.', 'not_configured', false);
    }
    const url = API_BASE + encodeURIComponent(GEMINI_MODEL) + ':generateContent?key=' + encodeURIComponent(apiKey);
    const generationConfig = { maxOutputTokens: Number(opts.maxOutputTokens) || 2048, temperature: 0.7 };
    if (opts.json) generationConfig.responseMimeType = 'application/json';
    const payload = {
      contents: toContents(opts.input),
      generationConfig
    };
    // Optional attachments (images or PDFs) as base64: [{mimeType, data}]. Added to the last user turn.
    if (Array.isArray(opts.files) && opts.files.length) {
      const last = [...payload.contents].reverse().find(c => c.role === 'user') || payload.contents[payload.contents.length - 1];
      opts.files.slice(0, 4).forEach(f => { if (f && f.data && f.mimeType) last.parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } }); });
    }
    if (opts.instructions) payload.systemInstruction = { parts: [{ text: String(opts.instructions) }] };

    let response, body;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: opts.signal
      });
      body = await response.json().catch(() => null);
    } catch (e) {
      if (e && e.name === 'AbortError') throw new AIError('Request cancelled.', 'cancelled', false);
      track(feature, false);
      throw new AIError('Could not connect to Gemini. Open the project through a local static server (for example VS Code Live Server) and check your internet connection.', 'network', true);
    }

    if (!response.ok) {
      track(feature, false, body?.usageMetadata);
      const apiMessage = body?.error?.message || 'Gemini rejected the request.';
      let message = apiMessage;
      if (response.status === 400) message = 'Gemini rejected the request. Check the model name and request settings. ' + apiMessage;
      else if (response.status === 401 || response.status === 403) message = 'Gemini API key is invalid or does not have permission. ' + apiMessage;
      else if (response.status === 404) message = 'Gemini model was not found. Check GEMINI_MODEL in ai-client.js. ' + apiMessage;
      else if (response.status === 429) message = 'Gemini free-tier quota or rate limit reached. Try again later or check your Google AI Studio quota. ' + apiMessage;
      else if (response.status >= 500) message = 'Gemini is temporarily unavailable. Try again shortly. ' + apiMessage;
      throw new AIError(message, 'gemini_http_' + response.status, response.status === 429 || response.status >= 500);
    }

    const text = (body?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!text) {
      track(feature, false, body?.usageMetadata);
      const reason = body?.candidates?.[0]?.finishReason;
      throw new AIError(reason ? 'Gemini returned no text (finish reason: ' + reason + '). Try again.' : 'Gemini returned an empty response. Try again.', 'empty_response', true);
    }
    track(feature, true, body?.usageMetadata);
    const usage = body?.usageMetadata || null;
    let data = null;
    if (opts.json) {
      data = parseJson(text);
      if (data === null) throw new AIError('The AI response could not be read as JSON. Please retry.', 'bad_json', true);
    }
    return { text, data, model: GEMINI_MODEL, usage };
  }

  async function status() {
    return { ok: true, configured: !!getKey(), provider: 'Gemini', model: GEMINI_MODEL, mode: 'frontend' };
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      try {
        const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
      } catch { return false; }
    }
  }

  const loadingHTML = msg => `<div class="ai-loading" role="status"><span class="ai-spinner" aria-hidden="true"></span><span>${esc(msg || 'AI is working…')}</span></div>`;
  const errorHTML = (err, retryAttr) => `<div class="ai-error" role="alert"><b>AI request failed</b><p>${esc(err && err.message || err)}</p>${(!err || err.retryable !== false) && retryAttr ? `<button type="button" class="btn sm" ${retryAttr}>Retry</button>` : ''}</div>`;
  const badge = '<span class="ai-badge" title="Generated by AI. Review before use.">AI-generated</span>';

  function md(src) {
    const inline = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
    const lines = String(src || '').replace(/\r/g, '').split('\n'); const out = []; let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
      const h = l.match(/^(#{1,4})\s+(.*)/); if (h) { out.push(`<h5>${inline(h[2])}</h5>`); i++; continue; }
      if (/^\s*[-*•]\s+/.test(l)) { const it = []; while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) it.push(`<li>${inline(lines[i++].replace(/^\s*[-*•]\s+/, ''))}</li>`); out.push(`<ul>${it.join('')}</ul>`); continue; }
      if (/^\s*\d+[.)]\s+/.test(l)) { const it = []; while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) it.push(`<li>${inline(lines[i++].replace(/^\s*\d+[.)]\s+/, ''))}</li>`); out.push(`<ol>${it.join('')}</ol>`); continue; }
      if (/^\s*\|.*\|\s*$/.test(l)) {
        const rows = []; while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
        const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        const body = rows.filter(r => !/^\s*\|?[\s:|-]+\|?\s*$/.test(r)).map((r, k) => `<tr>${cells(r).map(c => k ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`).join('')}</tr>`);
        out.push(`<table class="ai-md-table">${body.join('')}</table>`); continue;
      }
      if (!l.trim()) { i++; continue; }
      const para = []; while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\s*[-*•]\s|\s*\d+[.)]\s|\s*\|)/.test(lines[i])) para.push(inline(lines[i++]));
      out.push(`<p>${para.join('<br>')}</p>`);
    }
    return out.join('');
  }

  const renderHooks = [];
  function onRender(fn) {
    renderHooks.push(fn);
    if (document.readyState === 'loading' && !onRender.domHooked) {
      onRender.domHooked = true;
      document.addEventListener('DOMContentLoaded', () => renderHooks.forEach(h => { try { h(); } catch (e) { console.warn('AI mount failed'); } }));
    }
    if (onRender.installed || typeof window.render !== 'function') return;
    onRender.installed = true;
    const orig = window.render;
    window.render = function () { const r = orig.apply(this, arguments); renderHooks.forEach(h => { try { h(); } catch (e) { console.warn('AI mount failed'); } }); return r; };
  }

  function refreshKeyButton() {
    const btn = document.getElementById('aiKeyBtn');
    if (btn) btn.textContent = getKey() ? 'AI key: set (change)' : 'AI key: add';
  }
  function wireKeyButton() {
    const btn = document.getElementById('aiKeyBtn');
    if (!btn || btn.dataset.wired) return;
    btn.dataset.wired = '1';
    refreshKeyButton();
    btn.addEventListener('click', () => askForKey());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireKeyButton); else wireKeyButton();

  window.AI = { request, status, setKey, askForKey, hasKey: () => !!getKey(), copy, parseJson, esc, loadingHTML, errorHTML, badge, AIError, md, onRender };
})();
