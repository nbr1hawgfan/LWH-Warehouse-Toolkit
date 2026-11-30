/* BARCODE SHEET (v1.104.0) — many bay/location labels on one 8.5x11 sheet.
   Paste a list (one per line, straight from Excel) or build a range (MOTO01 → MOTO15),
   pick 1D barcode, QR or both, pick how many per sheet, print. Temporary bay tags,
   location labels, anything that needs a stack of scannable codes. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k, d) { try { const v = localStorage.getItem('lwh_cs_' + k); return v == null ? d : v; } catch (e) { return d; } },
                  set(k, v) { try { localStorage.setItem('lwh_cs_' + k, v); } catch (e) {} } };
  // cols x rows on a letter page (0.35in margins → 7.8in x 10.3in usable)
  const LAYOUTS = {
    '1':  { c: 1, r: 1, name: '1 per sheet (full page)' },
    '2':  { c: 1, r: 2, name: '2 per sheet (half page)' },
    '4':  { c: 2, r: 2, name: '4 per sheet' },
    '6':  { c: 2, r: 3, name: '6 per sheet' },
    '8':  { c: 2, r: 4, name: '8 per sheet' },
    '10': { c: 2, r: 5, name: '10 per sheet' },
    '12': { c: 3, r: 4, name: '12 per sheet' },
    '30': { c: 3, r: 10, name: '30 per sheet (Avery 5160 size)' },
  };

  function lines(t) { return String(t || '').split(/[\r\n,\t]+/).map(s => s.trim()).filter(Boolean); }

  // MOTO01 → MOTO15, MR201 → MR232, A-01 → A-20. Keeps the prefix and the zero padding of the start value.
  function range(a, b) {
    const ma = String(a || '').trim().match(/^(.*?)(\d+)(\D*)$/), mb = String(b || '').trim().match(/^(.*?)(\d+)(\D*)$/);
    if (!ma || !mb) throw new Error('Start and end must end in a number, like MOTO01 and MOTO15.');
    if (ma[1].toUpperCase() !== mb[1].toUpperCase()) throw new Error('Start and end need the same letters in front (' + ma[1] + ' vs ' + mb[1] + ').');
    const s = +ma[2], e = +mb[2], pad = ma[2].length, step = s <= e ? 1 : -1;
    if (Math.abs(e - s) > 2000) throw new Error('That is more than 2,000 labels. Make it a smaller range.');
    const out = [];
    for (let n = s; step > 0 ? n <= e : n >= e; n += step) out.push(ma[1] + String(n).padStart(pad, '0') + ma[3]);
    return out;
  }

  function render() {
    const vals = lines($('csList').value), lay = LAYOUTS[$('csLayout').value] || LAYOUTS['6'];
    const type = $('csType').value, copies = Math.max(1, Math.min(20, +$('csCopies').value || 1)), sub = $('csSub').value.trim();
    store.set('list', $('csList').value); store.set('layout', $('csLayout').value); store.set('type', type); store.set('sub', sub);
    const out = $('csOut'); out.innerHTML = '';
    if (!vals.length) { $('csCount').textContent = 'Paste or build a list first.'; return; }
    const all = []; vals.forEach(v => { for (let i = 0; i < copies; i++) all.push(v); });
    const per = lay.c * lay.r, pages = Math.ceil(all.length / per);
    const small = per >= 30, mid = per >= 10 && !small;
    for (let p = 0; p < pages; p++) {
      const pg = document.createElement('div');
      pg.className = 'cs-page' + (small ? ' cs-small' : mid ? ' cs-mid' : '');
      pg.style.gridTemplateColumns = `repeat(${lay.c},1fr)`; pg.style.gridTemplateRows = `repeat(${lay.r},1fr)`;
      pg.innerHTML = all.slice(p * per, p * per + per).map(v => {
        const one = type === 'qr' ? `<div class="cs-qr" data-v="${esc(v)}"></div>`
          : type === 'bar' ? `<svg class="cs-bar" data-v="${esc(v)}"></svg>`
          : `<div class="cs-both"><svg class="cs-bar" data-v="${esc(v)}"></svg><div class="cs-qr" data-v="${esc(v)}"></div></div>`;
        return `<div class="cs-cell cs-t-${type}"><div class="cs-text">${esc(v)}</div>${one}${sub ? `<div class="cs-sub">${esc(sub)}</div>` : ''}</div>`;
      }).join('');
      out.appendChild(pg);
    }
    // draw the codes, then scale each to its cell
    out.querySelectorAll('svg.cs-bar').forEach(svg => {
      LWHBarcode.make(svg, svg.dataset.v, { height: 100, width: 3 });
      const w = parseFloat(svg.getAttribute('width')), h = parseFloat(svg.getAttribute('height'));
      if (w && h) { svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.removeAttribute('width'); svg.removeAttribute('height'); svg.style.removeProperty('width'); svg.style.removeProperty('height'); }
    });
    out.querySelectorAll('.cs-qr').forEach(q => { LWHQR.make(q, q.dataset.v, 300); });
    requestAnimationFrame(() => fitText(out));
    setPage();
    $('csCount').textContent = `${all.length} label${all.length === 1 ? '' : 's'} on ${pages} sheet${pages === 1 ? '' : 's'}`;
  }

  // biggest font that fits each label's text on one line
  function fitText(root) {
    root.querySelectorAll('.cs-text').forEach(el => {
      const cell = el.parentElement, maxW = cell.clientWidth * 0.94, maxH = cell.clientHeight * 0.32;
      let lo = 8, hi = 260;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; el.style.fontSize = mid + 'px'; (el.scrollWidth <= maxW && el.offsetHeight <= maxH) ? lo = mid : hi = mid; }
      el.style.fontSize = lo + 'px';
    });
  }

  // letter, portrait, small margin — cleared automatically when you leave this screen
  function setPage() {
    let st = document.getElementById('dynamicPageSize');
    if (!st) { st = document.createElement('style'); st.id = 'dynamicPageSize'; document.head.appendChild(st); }
    st.textContent = '@media print{@page{size:8.5in 11in;margin:0.35in}}';
  }

  function init() {
    if (!$('codeSheet')) return;
    $('csLayout').innerHTML = Object.keys(LAYOUTS).map(k => `<option value="${k}">${LAYOUTS[k].name}</option>`).join('');
    $('csList').value = store.get('list', ''); $('csLayout').value = store.get('layout', '6'); $('csType').value = store.get('type', 'both'); $('csSub').value = store.get('sub', '');
    $('csRangeAdd').onclick = () => {
      try { const r = range($('csFrom').value, $('csTo').value); const cur = lines($('csList').value); $('csList').value = cur.concat(r).join('\n'); render(); LWHUI.toast(`Added ${r.length}`); }
      catch (e) { LWHUI.toast(e.message); }
    };
    $('csMake').onclick = render;
    $('csClear').onclick = () => { $('csList').value = ''; $('csOut').innerHTML = ''; $('csCount').textContent = ''; store.set('list', ''); };
    $('csPrint').onclick = () => { if (!$('csOut').children.length) render(); setPage(); setTimeout(() => window.print(), 60); };
    ['csLayout', 'csType', 'csCopies'].forEach(id => $(id).addEventListener('change', () => { if ($('csOut').children.length) render(); }));
  }
  window.LWHCodeSheet = { render, range };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
