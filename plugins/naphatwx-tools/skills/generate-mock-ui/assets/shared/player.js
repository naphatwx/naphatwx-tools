// Mock-only auto play, copied unchanged into every mock: plays AUTOPLAY[id] (shared/autoplay-scripts.js) inside a
// screen with a cursor, captions and green / red checks; a step that does not hold stops the run. Step types and the
// postMessage protocol: "Auto play" in README.md. Every screen page ends with Player.initPage().

var Player = (function () {
    const RESUME = (window.FakeApi ? FakeApi.STORE : 'naphatwx:mock:' + location.pathname) + ':autoplay-resume';
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const P = { id: null, speed: 1, paused: false, stopped: false, errors: [], highlights: [] };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    async function wait(ms) { let left = ms / P.speed; while (left > 0) { if (P.stopped) return; if (!P.paused) left -= 50; await sleep(50); } }
    const post = msg => { try { if (window.parent !== window) window.parent.postMessage(msg, '*'); } catch { /* no parent */ } };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // ---- overlay: cursor, ripple, caption bar, highlights, banner (mock-only look: pink, like the mock panel)
    let layer, cursor, bar, banner;
    function ensureLayer() {
        if (layer && document.body.contains(layer)) return;
        layer = document.createElement('div');
        layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:900;font-family:ui-sans-serif,system-ui,sans-serif';
        layer.innerHTML = `
          <div data-ap-highlights></div>
          <svg data-ap-cursor width="26" height="26" viewBox="0 0 24 24" style="position:fixed;left:50%;top:60%;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))"><path d="M4 2l16 9-7 2-3 7z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>
          <div data-ap-bar style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);max-width:min(900px,92vw);padding:12px 22px;border-radius:12px;background:rgba(17,24,39,.94);color:#fff;font-size:19px;line-height:1.4;border:2px dashed #ec4899;display:none"></div>
          <div data-ap-banner style="position:fixed;left:50%;top:18px;transform:translateX(-50%);max-width:min(980px,94vw);padding:14px 22px;border-radius:12px;color:#fff;font-size:18px;line-height:1.45;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.4);display:none"></div>`;
        document.body.appendChild(layer);
        cursor = layer.querySelector('[data-ap-cursor]'); bar = layer.querySelector('[data-ap-bar]'); banner = layer.querySelector('[data-ap-banner]');
    }
    function caption(text) { ensureLayer(); bar.style.display = 'block'; bar.textContent = text; }
    function showBanner(ok, text) { ensureLayer(); banner.style.display = 'block'; banner.style.background = ok ? 'rgba(5,150,105,.95)' : 'rgba(220,38,38,.95)'; banner.textContent = text; }
    async function glide(el) {
        ensureLayer();
        const r = el.getBoundingClientRect();
        const x = r.left + Math.min(r.width / 2, 40), y = r.top + Math.min(r.height / 2, 16);
        const ms = 550 / P.speed;
        cursor.style.transition = reduced() ? 'none' : `left ${ms}ms cubic-bezier(.22,1,.36,1), top ${ms}ms cubic-bezier(.22,1,.36,1)`;
        cursor.style.left = x + 'px'; cursor.style.top = y + 'px';
        if (!reduced()) await wait(600);
        return { x, y };
    }
    function ripple({ x, y }) {
        if (reduced()) return;
        const d = document.createElement('div');
        d.style.cssText = `position:fixed;left:${x - 18}px;top:${y - 18}px;width:36px;height:36px;border-radius:50%;border:3px solid #ec4899;opacity:.9;transform:scale(.3);transition:transform .45s ease-out,opacity .45s ease-out`;
        layer.appendChild(d);
        requestAnimationFrame(() => { d.style.transform = 'scale(1.4)'; d.style.opacity = '0'; });
        setTimeout(() => d.remove(), 600);
    }
    function drawHighlights() {
        if (!layer) return;
        layer.querySelector('[data-ap-highlights]').innerHTML = P.highlights.map(h => {
            const el = find(h.target);
            if (!el) return '';
            const r = el.getBoundingClientRect(), col = h.ok ? '#10b981' : '#ef4444';
            return `<div style="position:fixed;left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:3px solid ${col};border-radius:8px;box-shadow:0 0 0 4px ${col}33"></div>
              <div style="position:fixed;left:${r.left - 4}px;top:${Math.max(2, r.top - 26)}px;max-width:420px;padding:2px 8px;border-radius:6px;background:${col};color:#fff;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h.ok ? '✓' : '✗'} ${esc(h.label)}</div>`;
        }).join('');
    }
    setInterval(() => { if (P.highlights.length) drawHighlights(); }, 250); // follow scrolls and re-renders

    // ---- targets
    const find = target => { const all = document.querySelectorAll(`[data-mock="${CSS.escape(target)}"]`); return all.length ? all[all.length - 1] : null; };
    async function resolve(target, timeout = 5000) {
        const end = Date.now() + timeout;
        for (;;) { const el = find(target); if (el) return el; if (Date.now() > end || P.stopped) return null; await sleep(100); }
    }
    const control = el => el.matches('input,button,select,textarea') ? el : el.querySelector('input,button,select,textarea') || el;
    const isDisabled = el => { const c = control(el); return !!c.disabled || c.getAttribute('aria-disabled') === 'true' || el.getAttribute('aria-disabled') === 'true'; };
    function checkOf(step, el) {
        if (step.absent) return el ? ['is present'] : [];
        if (!el) return ['not found'];
        const why = [], text = el.textContent.replace(/\s+/g, ' ');
        [].concat(step.text || []).forEach(t => { if (!text.includes(t)) why.push(`no "${t}"`); });
        [].concat(step.notText || []).forEach(t => { if (text.includes(t)) why.push(`contains "${t}"`); });
        if (step.checked !== undefined && control(el).checked !== step.checked) why.push(`checked is ${control(el).checked}`);
        if (step.disabled !== undefined && isDisabled(el) !== step.disabled) why.push(`disabled is ${isDisabled(el)}`);
        return why;
    }

    class NotAsExpected extends Error {}
    function fail(step, i, detail) { P.errors.push(`step ${i + 1} (${step.caption}): ${detail}`); throw new NotAsExpected(step.caption); }

    async function doStep(step, i) {
        if (step.do === 'wait') return wait(step.ms || 800);
        if (step.do === 'await') { if (!await resolve(step.target)) fail(step, i, `"${step.target}" did not appear`); return; }
        if (step.do === 'expect') {
            let el, why;
            const end = Date.now() + (step.absent ? 1200 : 5000);
            for (;;) { el = find(step.target); why = checkOf(step, el); if (!why.length || Date.now() > end || P.stopped) break; await sleep(120); }
            if (el) { el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); await wait(250); }
            if (!step.absent || why.length) { P.highlights.push({ target: step.target, label: step.caption, ok: !why.length }); drawHighlights(); }
            if (why.length) fail(step, i, `${step.target}: ${why.join(', ')}`);
            return;
        }
        const el = await resolve(step.target);
        if (!el) fail(step, i, `"${step.target}" not found`);
        // an action changes the screen, so old highlights would point at stale elements; a disabled control changes nothing
        if (step.do !== 'hover' && step.do !== 'scroll' && !isDisabled(el)) { P.highlights = []; drawHighlights(); }
        el.scrollIntoView({ block: 'nearest' });
        const at = await glide(el);
        if (step.do === 'hover') { el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); return; }
        if (step.do === 'scroll') { el.scrollIntoView({ block: 'center' }); return; }
        if (step.do === 'click') {
            ripple(at);
            const link = el.closest('a[href]');
            if (link) {
                try { sessionStorage.setItem(RESUME, JSON.stringify({ id: P.id, next: i + 1, speed: P.speed, errors: P.errors, at: Date.now() })); } catch { /* storage blocked: the run ends here */ }
                await wait(300);
                link.click();
                await sleep(10000); // the page unloads
                return;
            }
            el.click();
            return;
        }
        if (step.do === 'select') { ripple(at); const s = control(el); s.value = step.value; s.dispatchEvent(new Event('change', { bubbles: true })); return; }
        if (step.do === 'type') {
            for (let k = 1; k <= step.text.length; k++) {
                const input = control(find(step.target) || el);
                input.focus(); input.value = step.text.slice(0, k); input.dispatchEvent(new Event('input', { bubbles: true }));
                await wait(90);
            }
        }
    }

    async function run(id, from = 0) {
        const steps = (window.AUTOPLAY || {})[id];
        if (!steps) { P.errors = [`no AUTOPLAY entry for ${id} in shared/autoplay-scripts.js`]; showBanner(false, `✗ Not as expected: ${P.errors[0]}`); post({ mock: 'done', id, ok: false, errors: P.errors.slice() }); return; }
        P.id = id; P.stopped = false; P.paused = false;
        if (from === 0) { P.errors = []; P.highlights = []; }
        ensureLayer(); banner.style.display = 'none';
        let failedAt = null;
        try {
            for (let i = from; i < steps.length; i++) {
                if (P.stopped) break;
                while (P.paused && !P.stopped) await sleep(80);
                caption(`Step ${i + 1}/${steps.length} · ${steps[i].caption}`);
                post({ mock: 'step', id, n: i + 1, N: steps.length, caption: steps[i].caption });
                await doStep(steps[i], i);
                await wait(steps[i].ms || (steps[i].do === 'expect' ? 900 : 700));
            }
        } catch (err) {
            if (!(err instanceof NotAsExpected)) P.errors.push(String(err && err.message || err));
            failedAt = err.message;
        }
        const sc = (window.SCENARIOS || []).find(s => s.id === id);
        const ok = !P.errors.length && !P.stopped;
        if (!P.stopped || failedAt) {
            showBanner(ok, ok ? `✓ Expected: ${sc && sc.expect ? sc.expect[0] : id}` : `✗ Not as expected: ${failedAt || P.errors[0]}`);
            caption(ok ? `Done · ${steps.length} steps` : `Stopped: ${P.errors[0]}`);
        }
        window.__autoplayResult = { id, ok, stopped: P.stopped, errors: P.errors.slice() };
        post({ mock: 'done', id, ok, stopped: P.stopped, errors: P.errors.slice() });
    }

    function onMessage(e) {
        const m = e.data || {};
        if (m.mock === 'play') {
            try { if (window.FakeApi) FakeApi.reset(); sessionStorage.removeItem(RESUME); } catch { /* storage blocked */ }
            const q = new URLSearchParams(location.search);
            q.set('autoplay', '1'); q.set('speed', String(m.speed || 1)); q.set('sc', m.id);
            location.replace(`${location.pathname}?${q}`);
        }
        if (m.mock === 'pause') P.paused = true;
        if (m.mock === 'resume') P.paused = false;
        if (m.mock === 'stop') P.stopped = true;
        if (m.mock === 'speed') P.speed = m.speed || 1;
    }

    /** Call last on every screen page: resumes a script that followed a link, or starts one from ?autoplay=1. */
    function initPage() {
        addEventListener('message', onMessage);
        const params = new URLSearchParams(location.search), sc = params.get('sc');
        let resume = null;
        try { resume = JSON.parse(sessionStorage.getItem(RESUME)); sessionStorage.removeItem(RESUME); } catch { /* none */ }
        post({ mock: 'ready' });
        if (resume && Date.now() - resume.at < 15000) {
            P.speed = resume.speed; P.errors = resume.errors || [];
            setTimeout(() => run(resume.id, resume.next), 400);
            return;
        }
        if (params.get('autoplay') && sc) {
            P.speed = +(params.get('speed') || 1);
            // drop autoplay from the address, so a later reload does not replay by itself
            params.delete('autoplay'); history.replaceState(null, '', `${location.pathname}?${params}`);
            setTimeout(() => run(sc), 300);
        }
    }
    return { initPage, run, state: P };
})();
