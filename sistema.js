/* Códex de Regras — sistema.html
   Renderiza todas as regras de content/sistema/sistema_data.js numa página só,
   com índice, busca por trecho, ficha rápida, calculadora de dano, simulador do
   dado crítico e tabelas filtráveis. */
(() => {
  'use strict';
  const D = window.TERMINAL_DATABASE;
  const codex = document.getElementById('cx-codex');
  if (!codex) return;
  if (!D) { codex.textContent = 'Não foi possível carregar as regras. Recarregue a página.'; return; }

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const fmt = n => Math.round(n).toLocaleString('pt-BR');
  const dec = n => n.toFixed(1).replace('.', ',');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Altura do cabeçalho fixo do site
  const siteHeader = $('.santioni-header');
  const syncHeader = () => { if (siteHeader) document.documentElement.style.setProperty('--site-h', siteHeader.offsetHeight + 'px'); };
  syncHeader();
  addEventListener('resize', syncHeader);

  const toastEl = $('#cx-toast');
  const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('is-on'), 1600); };

  // ---------- Montagem ----------
  const toc = $('#cx-toc');
  const index = [];
  let docCount = 0;

  // Guia do novato: as 6 etapas viram a seção 00, antes das regras
  const guide = (D.novatoGuide || []).map(g => ({
    id: 'guia-etapa-' + g.step,
    title: g.title,
    tag: `${g.tag} · ${g.badge}`,
    summary: g.objective,
    aliases: [g.shortLabel, 'novato', 'iniciante', 'comecar'],
    contentHtml: `<p class="cx-guide-lead">${esc(g.lead)}</p>` +
      g.bodyHtml.replace(/href="\?mode=arquivo&(?:amp;)?doc=([\w-]+)"/g, 'href="#$1" data-jump="$1"') +
      (g.docId && D.documents.some(d => d.id === g.docId) ? `<p class="cx-guide-more"><a href="#${g.docId}" data-jump="${g.docId}">Regra completa: ${esc(D.documents.find(d => d.id === g.docId).title)} →</a></p>` : '')
  }));
  const groups = D.categories.map((cat, ci) => [cat, D.documents.filter(d => d.categoryId === cat.id), String(ci + 1).padStart(2, '0')]);
  if (guide.length) groups.unshift([{ id: 'guia-do-novato', name: 'Começar a jogar', desc: 'Seis etapas para quem acabou de chegar: função na equipe, história, ficha, primeiras atividades, dados e moedas.', guide: true }, guide, '00']);

  groups.forEach(([cat, docs, n]) => {
    if (!docs.length) return;
    const sec = document.createElement('section');
    sec.className = 'cx-sec';
    sec.id = cat.id;
    sec.setAttribute('aria-labelledby', 'h-' + cat.id);
    sec.innerHTML = `<div class="cx-sec-head"><div class="cx-sec-seal" aria-hidden="true">${n}</div><div><h2 id="h-${cat.id}">${esc(cat.name)}</h2><p>${esc(cat.desc || '')}</p></div></div>`;

    const li = document.createElement('li');
    li.className = 'cx-toc-sec';
    li.dataset.sec = cat.id;
    li.innerHTML = `<a href="#${cat.id}"><span class="cx-toc-n">${n}</span>${esc(cat.name)}</a><ol class="cx-toc-docs"></ol>`;
    const tocDocs = $('.cx-toc-docs', li);

    docs.forEach(doc => {
      if (!cat.guide) docCount++;
      const art = document.createElement('article');
      art.className = 'cx-doc' + (cat.guide ? ' cx-guide' : '');
      art.id = doc.id;
      art.innerHTML = `${doc.tag ? `<p class="cx-guide-tag">${esc(doc.tag)}</p>` : ''}<div class="cx-doc-head"><h3 class="cx-doc-title">${esc(doc.title)}</h3><button class="cx-anchor" type="button" data-copy="${doc.id}" aria-label="Copiar link de ${esc(doc.title)}">#link</button></div>
        ${doc.summary ? `<p class="cx-summary"><b>${cat.guide ? 'OBJETIVO' : 'EM RESUMO'}</b>${esc(doc.summary)}</p>` : ''}
        <div class="cx-body">${doc.contentHtml || ''}</div>`;
      sec.appendChild(art);
      tocDocs.insertAdjacentHTML('beforeend', `<li><a href="#${doc.id}" data-doc="${doc.id}">${esc(doc.title)}</a></li>`);

      const body = $('.cx-body', art);
      $$('img', body).forEach(img => { img.loading = 'lazy'; });
      let cur = { id: doc.id, title: doc.title, text: doc.summary || '' };
      const chunks = [cur];
      [...body.children].forEach(el => {
        if (/^H[34]$/.test(el.tagName)) {
          const title = el.textContent.trim();
          el.id = `${doc.id}--${slug(title)}`;
          el.insertAdjacentHTML('beforeend', `<button class="cx-anchor" type="button" data-copy="${el.id}" aria-label="Copiar link desta seção">#</button>`);
          cur = { id: el.id, title, text: '' };
          chunks.push(cur);
        } else {
          cur.text += ' ' + el.textContent;
        }
      });
      chunks.forEach(c => index.push({
        id: c.id, cat: cat.name, docTitle: doc.title, title: c.title,
        text: c.text.replace(/\s+/g, ' ').trim(),
        n: norm(c.title + ' ' + c.text), nt: norm(c.title), na: norm((doc.aliases || []).join(' ') + ' ' + doc.title)
      }));
    });

    codex.appendChild(sec);
    toc.appendChild(li);
  });
  $$('[data-cx-count]').forEach(el => { el.textContent = docCount; });

  // ---------- Tabelas: rótulos para celular + filtro nas grandes ----------
  $$('.cx-body table').forEach(tbl => {
    const wrap = document.createElement('div');
    wrap.className = 'cx-tbl-wrap';
    tbl.parentNode.insertBefore(wrap, tbl);
    wrap.appendChild(tbl);
    const headRow = tbl.tHead ? tbl.tHead.rows[0] : (tbl.rows[0] && tbl.rows[0].querySelector('th') ? tbl.rows[0] : null);
    if (headRow && !tbl.tHead) headRow.classList.add('cx-head-row');
    const labels = headRow ? [...headRow.cells].map(c => c.textContent.trim()) : [];
    const bodyRows = [...tbl.rows].filter(r => r !== headRow && !(r.parentNode && r.parentNode.tagName === 'THEAD'));
    bodyRows.forEach(r => {
      const span = [...r.cells].reduce((s, c) => s + (c.colSpan || 1), 0);
      const off = Math.max(0, labels.length - span);
      if (off) r.classList.add('cx-sub-row');
      [...r.cells].forEach((c, i) => { if (labels[i + off]) c.dataset.label = labels[i + off]; });
    });
    if (bodyRows.length < 10) return;

    const isCost = /custo/i.test(labels.join(' '));
    const tools = document.createElement('div');
    tools.className = 'cx-tbl-tools';
    tools.innerHTML = `<input type="search" placeholder="Filtrar esta tabela (${bodyRows.length} linhas)…" aria-label="Filtrar tabela">` +
      (isCost ? '<button class="cx-chip" type="button" data-f="1 atributo" aria-pressed="false">1 atributo</button><button class="cx-chip" type="button" data-f="especia" aria-pressed="false">Especiais</button><button class="cx-chip" type="button" data-f="perfeito" aria-pressed="false">Perfeitos</button>' : '') +
      '<span class="cx-tbl-count" aria-live="polite"></span>';
    wrap.parentNode.insertBefore(tools, wrap);
    const inp = $('input', tools), count = $('.cx-tbl-count', tools);
    let chip = '';
    const apply = () => {
      const q = norm(inp.value).trim(); let shown = 0;
      bodyRows.forEach(r => { const t = norm(r.textContent); const ok = (!q || t.includes(q)) && (!chip || t.includes(chip)); r.classList.toggle('cx-hidden', !ok); if (ok) shown++; });
      count.textContent = (q || chip) ? `${shown} de ${bodyRows.length}` : '';
    };
    inp.addEventListener('input', apply);
    $$('.cx-chip', tools).forEach(b => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      $$('.cx-chip', tools).forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', String(on));
      chip = on ? norm(b.dataset.f) : '';
      apply();
    }));
  });

  // ---------- Calculadora de dano e simulador do dado crítico ----------
  const dmgBody = $('#calculo-de-dano .cx-body');
  if (dmgBody) {
    const h3s = $$('h3', dmgBody);
    const exampleH = h3s.find(h => /exemplo usando atk/i.test(h.textContent) && !/b[ôo]nus/i.test(h.textContent));
    const calc = document.createElement('div');
    calc.className = 'cx-tool';
    calc.id = 'calculadora-de-dano';
    calc.innerHTML = `<p class="cx-tool-title"><span>INTERATIVO</span>Calculadora de dano</p>
      <div class="cx-fields">
        <div class="cx-field"><label id="cx-base-l">Base do poder</label><div class="cx-seg" role="group" aria-labelledby="cx-base-l"><button type="button" data-m="1" data-s="ATK" aria-pressed="true">ATK</button><button type="button" data-m="0.6" data-s="DEF" aria-pressed="false">DEF</button><button type="button" data-m="0.4" data-s="HP" aria-pressed="false">HP</button></div></div>
        <div class="cx-field"><label for="cx-lv">Nível</label><input id="cx-lv" type="number" inputmode="numeric" min="1" max="20" value="7"></div>
        <div class="cx-field"><label for="cx-st" id="cx-st-l">ATK</label><input id="cx-st" type="number" inputmode="numeric" min="0" step="10" value="1000"></div>
        <div class="cx-field"><label for="cx-cr">Sucessos no crítico</label><input id="cx-cr" type="number" inputmode="numeric" min="0" max="120" value="3"></div>
        <div class="cx-field"><label for="cx-bc">Bônus dano crítico</label><input id="cx-bc" type="number" inputmode="numeric" min="0" max="60" value="0"></div>
        <div class="cx-field"><label for="cx-def">DEF do alvo</label><input id="cx-def" type="number" inputmode="numeric" min="0" step="10" value="0"></div>
      </div>
      <div class="cx-out"><div class="cx-steps" id="cx-steps" aria-live="polite"></div><div class="cx-big"><div class="cx-big-lbl">Dano final</div><div class="cx-big-val" id="cx-val">0</div><div class="cx-big-sub" id="cx-hp"></div></div></div>
      <p class="cx-hint">Com nível 7, 1000 de ATK e 3 sucessos, a conta dá 1.309, igual ao exemplo da regra. Preencha a DEF do alvo para ver quanto HP ele perde.</p>`;
    if (exampleH) dmgBody.insertBefore(calc, exampleH); else dmgBody.appendChild(calc);
    let mult = 1;
    const num = id => Math.max(0, +$(id).value || 0);
    const runCalc = () => {
      const lv = num('#cx-lv'), st = num('#cx-st'), cr = num('#cx-cr'), bc = num('#cx-bc'), def = num('#cx-def');
      const base = lv + st * mult, m = 1 + (cr + bc) / 10, fin = base * m;
      $('#cx-steps').innerHTML = `(${lv} + [${fmt(st)} × ${String(mult).replace('.', ',')}]) × (${dec(1 + cr / 10)}${bc ? ' + ' + dec(bc / 10) : ''})\n= ${fmt(base)} × <b>${dec(m)}</b>\n= <b>${fmt(fin)}</b>`;
      $('#cx-val').textContent = fmt(fin);
      $('#cx-hp').textContent = def ? `alvo perde ${fmt(Math.max(0, fin - def))} HP (− ${fmt(def)} DEF)` : '';
    };
    $$('.cx-seg button', calc).forEach(b => b.addEventListener('click', () => {
      $$('.cx-seg button', calc).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      mult = +b.dataset.m;
      $('#cx-st-l').textContent = b.dataset.s;
      runCalc();
    }));
    $$('input', calc).forEach(i => i.addEventListener('input', runCalc));
    runCalc();

    const bonusH = h3s.find(h => /b[ôo]nus de dano cr[ií]tico/i.test(h.textContent) && !/exemplo/i.test(h.textContent));
    const sim = document.createElement('div');
    sim.className = 'cx-tool';
    sim.id = 'simulador-de-critico';
    sim.innerHTML = `<p class="cx-tool-title"><span>INTERATIVO</span>Simulador do dado crítico</p>
      <div class="cx-fields">
        <div class="cx-field"><label for="cx-tx">Taxa crítica (%)</label><input id="cx-tx" type="number" inputmode="numeric" min="0" max="600" step="10" value="30"></div>
        <div class="cx-field"><label for="cx-dc">Dano crítico (%)</label><input id="cx-dc" type="number" inputmode="numeric" min="0" max="1200" step="10" value="50"></div>
        <div class="cx-field"><label for="cx-roll" class="cx-sr">Rolar</label><span class="cx-field-gap" aria-hidden="true">&nbsp;</span><button class="cx-btn" type="button" id="cx-roll">Rolar crítico</button></div>
      </div>
      <div class="cx-out"><div class="cx-steps" id="cx-sim-steps"></div><div class="cx-big"><div class="cx-big-lbl">Sucessos</div><div class="cx-big-val" id="cx-sim-val">—</div></div></div>
      <div class="cx-dice" id="cx-dice" aria-live="polite"></div>
      <p class="cx-hint">O resultado vai direto para o campo “Sucessos no crítico” da calculadora acima.</p>`;
    if (bonusH) dmgBody.insertBefore(sim, bonusH); else dmgBody.appendChild(sim);
    const simCfg = () => {
      const tx = num('#cx-tx'), dc = num('#cx-dc');
      const dice = Math.floor(dc / 10), dif = Math.max(1, 10 - Math.floor(tx / 10)), auto = tx >= 100;
      $('#cx-sim-steps').innerHTML = `Comando: <b>/roll ${dice}d10 t${dif}</b>\n` + (auto
        ? `Taxa de 100% ou mais: não precisa rolar, são <b>${dice} sucessos</b>.`
        : `${dice} dados (dano crítico ÷ 10) · dificuldade ${dif} (10 − taxa ÷ 10)`);
      return { dice, dif, auto };
    };
    $$('#cx-tx, #cx-dc').forEach(i => i.addEventListener('input', simCfg));
    $('#cx-roll').addEventListener('click', () => {
      const { dice, dif, auto } = simCfg();
      const box = $('#cx-dice');
      box.innerHTML = '';
      let ok = 0;
      for (let i = 0; i < Math.min(dice, 120); i++) {
        const v = auto ? 10 : 1 + Math.floor(Math.random() * 10);
        const hit = v >= dif;
        if (hit) ok++;
        const d = document.createElement('span');
        d.className = 'cx-die' + (hit ? ' is-hit' : '');
        d.style.animationDelay = Math.min(i * 40, 1200) + 'ms';
        d.textContent = v;
        box.appendChild(d);
      }
      $('#cx-sim-val').textContent = ok;
      const cr = $('#cx-cr'); cr.value = ok; cr.dispatchEvent(new Event('input'));
    });
    simCfg();
  }

  // ---------- Simulador de tentativa (etapa 05 do guia) ----------
  const tryMount = $('#novato-dice-simulator-mount');
  if (tryMount) {
    tryMount.className = 'cx-tool';
    tryMount.innerHTML = `<p class="cx-tool-title"><span>INTERATIVO</span>Teste uma disputa de dados</p>
      <div class="cx-fields">
        <div class="cx-field"><label for="cx-ta">Dados do atacante</label><input id="cx-ta" type="number" inputmode="numeric" min="1" max="60" value="10"></div>
        <div class="cx-field"><label for="cx-td">Dados do defensor</label><input id="cx-td" type="number" inputmode="numeric" min="1" max="60" value="10"></div>
        <div class="cx-field"><label for="cx-tt">Dificuldade</label><input id="cx-tt" type="number" inputmode="numeric" min="1" max="10" value="5"></div>
        <div class="cx-field"><span class="cx-field-gap" aria-hidden="true">&nbsp;</span><button class="cx-btn" type="button" id="cx-try">Rolar disputa</button></div>
      </div>
      <div class="cx-try-rows" id="cx-try-out" aria-live="polite"></div>`;
    const rollSet = (n, t) => Array.from({ length: Math.min(Math.max(1, n), 60) }, () => 1 + Math.floor(Math.random() * 10)).map(v => ({ v, hit: v >= t }));
    const row = (who, set) => `<div class="cx-try-row"><p class="cx-ref-row"><span>${who}</span><b>${set.filter(d => d.hit).length} sucessos</b></p><div class="cx-dice">${set.map((d, i) => `<span class="cx-die${d.hit ? ' is-hit' : ''}" style="animation-delay:${Math.min(i * 30, 900)}ms">${d.v}</span>`).join('')}</div></div>`;
    $('#cx-try').addEventListener('click', () => {
      const t = Math.min(10, Math.max(1, +$('#cx-tt').value || 5));
      const a = rollSet(+$('#cx-ta').value || 1, t), d = rollSet(+$('#cx-td').value || 1, t);
      const sa = a.filter(x => x.hit).length, sd = d.filter(x => x.hit).length;
      $('#cx-try-out').innerHTML = row(`Atacante · /roll ${a.length}d10 t${t}`, a) + row(`Defensor · /roll ${d.length}d10 t${t}`, d) +
        `<p class="cx-try-verdict ${sa > sd ? 'is-hit' : ''}">${sa > sd ? `Acertou: ${sa} contra ${sd}.` : sa === sd ? `Empate em ${sa}: o golpe falha.` : `Errou: ${sa} contra ${sd}.`}</p>`;
    });
  }

  // ---------- Tabela de eventos (como no documento) ----------
  const evBody = $('#sistema-de-eventos .cx-body');
  if (evBody) {
    const rows = [
      ['Narração', 'Curto, num único dia, conduzido por um narrador', [400, 500, 600], ['100', '200', '300']],
      ['Desafio', 'Turno único, DOCS à parte ou torneios', [600, 700, 800], ['—', '150', '300']],
      ['Mini-missão', 'Trama do narrador · de 1 a 2 semanas', [700, 800, 900], ['200', '300', '400']],
      ['Missão', 'Só Deuses e ADM · de 2 semanas a 1 mês', [1000, 1500, 2000], ['400', '600', '800']]
    ];
    const box = document.createElement('div');
    box.className = 'cx-tool';
    box.id = 'tabela-de-eventos';
    box.innerHTML = `<p class="cx-tool-title"><span>TABELA</span>Eventos e recompensas</p>
      <div class="cx-tbl-tools" style="margin-top:0" role="group" aria-label="Destacar variante"><button class="cx-chip" type="button" data-v="" aria-pressed="true">Todas</button><button class="cx-chip" type="button" data-v="cx-v" aria-pressed="false">Verde</button><button class="cx-chip" type="button" data-v="cx-a" aria-pressed="false">Amarela</button><button class="cx-chip" type="button" data-v="cx-r" aria-pressed="false">Vermelha</button></div>
      <div class="cx-tbl-wrap"><table class="cx-evt"><thead><tr><th>Evento</th><th>Formato</th><th>XP verde</th><th>XP amarela</th><th>XP vermelha</th><th>Gold (v · a · r)</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${r[0]}</td><td data-label="Formato">${r[1]}</td><td class="cx-v" data-label="XP verde">${fmt(r[2][0])}</td><td class="cx-a" data-label="XP amarela">${fmt(r[2][1])}</td><td class="cx-r" data-label="XP vermelha">${fmt(r[2][2])}</td><td data-label="Gold (v · a · r)">${r[3].join(' · ')}</td></tr>`).join('')}
      </tbody></table></div><p class="cx-hint">Resumo das variantes descritas logo abaixo. As recompensas são pedidas no Hub, em Solicitações.</p>`;
    evBody.prepend(box);
    $$('.cx-chip', box).forEach(b => b.addEventListener('click', () => {
      $$('.cx-chip', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const v = b.dataset.v;
      $$('td.cx-v, td.cx-a, td.cx-r', box).forEach(td => td.classList.toggle('is-dim', !!v && !td.classList.contains(v)));
    }));
  }

  // ---------- Checklist da primeira ficha ----------
  const steps = ['Entrar no Hub e criar a ficha', 'Escolher nome e filiação', 'Escolher ofício (classe)', 'Registrar o shape (photoplayer)', 'Escolher 3 individualidades', 'Distribuir 1 ponto de atributo (nível 1)', 'Pedir sua sala de rolador no Discord'];
  const KEY = 'mc-codex-checklist';
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { saved = []; }
  const list = $('#cx-checklist');
  list.innerHTML = steps.map((s, i) => `<li><label><input type="checkbox" data-i="${i}" ${saved.includes(i) ? 'checked' : ''}><span>${s}</span></label></li>`).join('');
  const progress = () => {
    const done = $$('input:checked', list).map(x => +x.dataset.i);
    try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* modo privado */ }
    $('#cx-start-progress').textContent = `${done.length} de ${steps.length}`;
  };
  list.addEventListener('change', progress);
  progress();

  // ---------- Navegação ----------
  const base = () => location.pathname + location.search.replace(/[?&](doc|cat|q|mode)=[^&]*/g, '').replace(/^&/, '?');
  let lastMarks = [];
  const clearMarks = () => { lastMarks.forEach(m => m.replaceWith(document.createTextNode(m.textContent))); lastMarks = []; };
  const highlight = (root, terms) => {
    clearMarks();
    if (!root || !terms.length) return;
    const re = new RegExp(terms.map(reEsc).join('|'), 'g');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const src = node.nodeValue, nn = norm(src);
      if (nn.length !== src.length) return;
      let m, last = 0, frag = null;
      re.lastIndex = 0;
      while ((m = re.exec(nn))) {
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(src.slice(last, m.index)));
        const mk = document.createElement('mark');
        mk.textContent = src.slice(m.index, m.index + m[0].length);
        frag.appendChild(mk);
        lastMarks.push(mk);
        last = m.index + m[0].length;
      }
      if (frag) { frag.appendChild(document.createTextNode(src.slice(last))); node.replaceWith(frag); }
    });
    setTimeout(clearMarks, 8000);
  };
  const go = (id, terms) => {
    const el = document.getElementById(id);
    if (!el) return false;
    closeSheets();
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    clearTimeout(go.t);
    go.t = setTimeout(() => {
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if (Math.abs(el.getBoundingClientRect().top - pad) > 8) el.scrollIntoView({ behavior: 'auto', block: 'start' });
    }, 1100);
    history.replaceState(null, '', base() + '#' + id);
    el.classList.remove('cx-flash'); void el.offsetWidth; el.classList.add('cx-flash');
    if (terms) highlight(el.closest('.cx-doc') || el, terms);
    return true;
  };

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-copy]');
    if (c) {
      const url = location.origin + base() + '#' + c.dataset.copy;
      history.replaceState(null, '', base() + '#' + c.dataset.copy);
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Link copiado'), () => toast('Copie o link na barra de endereço'));
      else toast('Copie o link na barra de endereço');
      return;
    }
    const j = e.target.closest('[data-jump]');
    if (j) { e.preventDefault(); go(j.dataset.jump); return; }
    const a = e.target.closest('#cx-toc a');
    if (a) { e.preventDefault(); go(a.getAttribute('href').slice(1)); }
  });

  // ---------- Busca ----------
  const STOP = new Set('a o e de da do das dos em no na nos nas um uma por para com que se ao os as como mais'.split(' '));
  const q = $('#cx-q'), res = $('#cx-results');
  let hits = [], sel = 0, terms = [];
  const renderSnippet = (text, ts) => {
    const nt = norm(text);
    let p = -1;
    for (const t of ts) { p = nt.search(new RegExp('(^|[^a-z0-9])' + reEsc(t))); if (p >= 0) break; }
    const start = Math.max(0, p - 50);
    const piece = text.slice(start, start + 160), np = norm(piece);
    let html = '', last = 0, m;
    const re = new RegExp(ts.map(reEsc).join('|'), 'g');
    if (np.length === piece.length) {
      while ((m = re.exec(np))) { html += esc(piece.slice(last, m.index)) + '<mark>' + esc(piece.slice(m.index, m.index + m[0].length)) + '</mark>'; last = m.index + m[0].length; }
    }
    return (start ? '…' : '') + html + esc(piece.slice(last)) + '…';
  };
  const search = raw => {
    terms = norm(raw).split(/\s+/).filter(t => t && !STOP.has(t));
    if (!terms.length) { res.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
    const wre = terms.map(t => new RegExp('(^|[^a-z0-9])' + reEsc(t)));
    hits = index.map(e => {
      let s = 0;
      for (const r of wre) {
        const inT = r.test(e.nt), inA = r.test(e.na), inB = r.test(e.n);
        if (!inT && !inA && !inB) return null;
        s += (inT ? 6 : 0) + (inA ? 3 : 0) + (inB ? 1 : 0);
      }
      return { e, s };
    }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 10);
    sel = 0;
    res.hidden = false;
    q.setAttribute('aria-expanded', 'true');
    if (!hits.length) { res.innerHTML = `<div class="cx-results-head">Nada encontrado para “${esc(raw)}”. Tente: dano, crítico, XP, mana, forja.</div>`; return; }
    res.innerHTML = `<div class="cx-results-head">${hits.length} trecho(s) · Enter abre o primeiro</div>` + hits.map((h, i) =>
      `<button class="cx-result" id="cx-r${i}" role="option" type="button" data-i="${i}" aria-selected="${i === 0}"><div class="cx-crumb">${esc(h.e.cat)} › ${esc(h.e.docTitle)}</div><div class="cx-rt">${esc(h.e.title)}</div><div class="cx-snip">${renderSnippet(h.e.text || h.e.title, terms)}</div></button>`
    ).join('');
    q.setAttribute('aria-activedescendant', 'cx-r0');
  };
  const pick = i => { const h = hits[i]; if (!h) return; res.hidden = true; q.setAttribute('aria-expanded', 'false'); q.blur(); go(h.e.id, terms); };
  q.addEventListener('input', () => search(q.value));
  q.addEventListener('focus', () => { if (q.value) search(q.value); });
  q.addEventListener('keydown', e => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) {
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      $$('.cx-result', res).forEach((b, i) => b.setAttribute('aria-selected', String(i === sel)));
      q.setAttribute('aria-activedescendant', 'cx-r' + sel);
      $('#cx-r' + sel).scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
    if (e.key === 'Escape') { res.hidden = true; q.blur(); }
  });
  res.addEventListener('click', e => { const b = e.target.closest('.cx-result'); if (b) pick(+b.dataset.i); });
  document.addEventListener('click', e => { if (!e.target.closest('.cx-search')) { res.hidden = true; q.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); q.focus(); q.select(); }
    if (e.key === 'Escape') closeSheets();
  });

  // ---------- Índice: marca onde o leitor está ----------
  const docLinks = new Map($$('.cx-toc-docs a').map(a => [a.dataset.doc, a]));
  const rail = $('#cx-rail');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        docLinks.forEach(a => a.classList.remove('is-active'));
        const a = docLinks.get(en.target.id);
        if (a) {
          a.classList.add('is-active');
          const r = a.getBoundingClientRect(), rr = rail.getBoundingClientRect();
          if (r.top < rr.top || r.bottom > rr.bottom) rail.scrollTop += r.top - rr.top - rr.height / 3;
        }
        const secId = en.target.closest('.cx-sec').id;
        $$('.cx-toc-sec').forEach(s => s.classList.toggle('is-active', s.dataset.sec === secId));
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    $$('.cx-doc').forEach(d => io.observe(d));
  }

  // ---------- Painéis (ficha rápida e índice no celular) ----------
  const refBtn = $('#cx-btn-ref'), tocBtn = $('#cx-btn-toc');
  const narrow = () => innerWidth <= 1180;
  const setRef = open => { document.body.classList.toggle('cx-ref-closed', !open); refBtn.setAttribute('aria-expanded', String(open)); };
  const setToc = open => { document.body.classList.toggle('cx-toc-open', open); tocBtn.setAttribute('aria-expanded', String(open)); };
  function closeSheets() { if (narrow()) setRef(false); setToc(false); }
  setRef(!narrow());
  refBtn.addEventListener('click', () => { const open = document.body.classList.contains('cx-ref-closed'); if (open) setToc(false); setRef(open); });
  tocBtn.addEventListener('click', () => { const open = !document.body.classList.contains('cx-toc-open'); if (open && narrow()) setRef(false); setToc(open); });
  $$('[data-cx-close]').forEach(b => b.addEventListener('click', closeSheets));
  $('#cx-scrim').addEventListener('click', closeSheets);

  // ---------- Links antigos (?doc= / ?cat= / ?q=) e âncoras ----------
  const params = new URLSearchParams(location.search);
  const legacy = params.get('doc') || params.get('cat');
  const target = location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : legacy;
  if (target) setTimeout(() => { if (!go(target) && legacy) go(legacy); }, 120);
  if (params.get('q')) { q.value = params.get('q'); setTimeout(() => { q.focus(); search(q.value); }, 150); }
})();
