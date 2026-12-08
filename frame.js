// Atlas video v2 — "رحلة سؤال" scene renderer. renderScene(scene, ctx) -> HTMLElement (1920x1080 frame).
// ctx = { speakers, stops, meta, img(src), lower }  (lower = show the big name strip: first scenes of a speaker's segment)
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const FULL = ['section', 'route', 'team', 'thanks', 'cover', 'ask'];
  const SEG = { '0': '', '1': 'قبل الانطلاق', '7': 'فحص الجودة', '8': 'تقرير الطريق', '9': 'الوصول' };

  const spName = (ctx, id) => (ctx.speakers.find(x => x.id === id) || {}).name || id || '';
  const initials = n => (n || '?').replace(/[\[\]]/g, '').trim().charAt(0);
  const spOf = (ctx, id) => ctx.speakers.find(x => x.id === id) || {};
  const stopIdx = (ctx, id) => ctx.stops.findIndex(s => s.id === id);
  const blockOf = s => String(s.block ?? String(s.id).split('.')[0]);

  function routeMode(scene) {
    if (scene.stop) return 'stop';
    const b = blockOf(scene);
    return ['7', '8', '9'].includes(b) ? 'done' : b === '1' ? 'pending' : 'none';
  }

  function routeBar(scene, ctx) {
    const mode = routeMode(scene); if (mode === 'none' || !ctx.stops.length || FULL.includes(scene.type)) return '';
    const n = ctx.stops.length, cur = mode === 'stop' ? stopIdx(ctx, scene.stop) : mode === 'done' ? n : -1;
    const pct = cur < 0 ? 0 : Math.min(100, (Math.min(cur, n - 1) / (n - 1)) * 100);
    return `<div class="route ${mode}"><div class="rl"><i style="width:${pct}%"></i></div>${ctx.stops.map((s, i) => {
      const st = mode === 'done' || i < cur ? 'done' : i === cur ? 'cur' : '';
      return `<div class="rs ${st}" style="right:${(i / (n - 1)) * 100}%"><span class="dot">${st === 'done' ? '✓' : AR(i + 1)}</span><b>${esc(s.name)}</b></div>`;
    }).join('')}${mode === 'stop' ? `<div class="box" style="right:${pct}%"></div>` : ''}</div>`;
  }

  function topBar(scene, ctx) {
    const m = ctx.meta || {};
    const who = scene.speaker && !ctx.lower ? `<span class="who"><i></i>${esc(spName(ctx, scene.speaker))}</span>` : '';
    return `<div class="tb"><span class="trk"><b>${esc(m.tracking || 'ATL-001')}</b>${esc(m.question || '')}</span>${who}
      ${scene.q ? `<span class="qq">${esc(scene.q)}</span>` : ''}<span class="mk">Atlas <em>×</em> سال</span></div>`;
  }

  function lowerThird(scene, ctx) {
    if (!ctx.lower || !scene.speaker || FULL.includes(scene.type)) return '';
    const role = scene.stop ? (ctx.stops.find(s => s.id === scene.stop) || {}).name : SEG[blockOf(scene)] || '';
    return `<div class="lt"><div><b>${esc(spName(ctx, scene.speaker))}</b><i>${esc(role)}${spOf(ctx, scene.speaker).sid ? ` · <tt>${esc(spOf(ctx, scene.speaker).sid)}</tt>` : ''}</i></div></div>`;
  }

  function kicker(scene, ctx) {
    if (scene.stop) { const i = stopIdx(ctx, scene.stop); return i < 0 ? '' : `المحطة ${AR(i + 1)} · ${esc(ctx.stops[i].name)}`; }
    return esc(SEG[blockOf(scene)] || '');
  }

  const body = {
    bignums(d) {
      return `<div class="nums n${(d.items || []).length}">${(d.items || []).map(it => `<div class="num">
        <div class="v"><span class="${String(it.value).length > 8 ? 'long' : ''}">${esc(it.value)}</span><small>${esc(it.unit || '')}</small></div>
        <div class="l">${esc(it.label || '')}</div>${it.delta ? `<div class="dl ${esc(it.tone || '')}">${esc(it.delta)}</div>` : ''}</div>`).join('')}</div>`;
    },
    list(d) {
      return `<ul class="lst${(d.items || []).length > 5 ? ' many' : ''}">${(d.items || []).map(x => `<li><span class="mk"></span><span>${esc(typeof x === 'string' ? x : (x.t || ''))}${x && x.s ? `<i>${esc(x.s)}</i>` : ''}</span></li>`).join('')}</ul>`;
    },
    flow(d) {
      const st = d.steps || [];
      return `<div class="flow">${st.map((s, i) => `${i ? '<span class="cv"><i></i></span>' : ''}<div class="fc ${d.highlight_last !== false && i === st.length - 1 ? 'hl' : ''}"><b>${esc(s.t)}</b><i>${esc(s.s || '')}</i></div>`).join('')}</div>`;
    },
    code(d) {
      const hl = new Set(d.hl || []);
      return `<div class="win"><div class="wt"><span class="tag">${esc((d.lang || 'code').toUpperCase())}</span>${esc(d.window || '')}</div>
        <pre dir="ltr">${(d.lines || []).map((l, i) => `<div class="${hl.has(i + 1) ? 'h' : ''}"><u>${i + 1}</u>${esc(l)}</div>`).join('')}</pre></div>`;
    },
    terminal(d) { return body.code(Object.assign({ window: 'PowerShell', lang: 'shell' }, d)); },
    json(d) { return `<div class="win"><div class="wt"><span class="tag">JSON</span>tool call</div><pre dir="ltr">${(d.lines || []).map(l => `<div class="${/^\s*\/\//.test(l) ? 'cm' : ''}">${esc(l)}</div>`).join('')}</pre></div>`; },
    screen(d, ctx) {
      const img = ctx.img(d.src);
      return `<figure class="lap"><div class="scr">${img ? `<img src="${img}">` : `<div class="rec"><b>⏺ لقطة تُسجَّل</b><small>${esc(String(d.src || '').replace(/^record:\s*/, ''))}</small></div>`}</div><div class="base"></div>
        ${d.caption ? `<figcaption>${esc(d.caption)}</figcaption>` : ''}</figure>`;
    },
    compare(d) {
      const cols = d.cols || [], badges = d.badges || [];
      return `<div class="cmp n${cols.length}">${cols.map((c, ci) => `<div class="col c${ci}">${badges[ci] ? `<span class="bd">${esc(badges[ci])}</span>` : ''}<h3>${esc(c)}</h3>
        <ul>${(d.rows || []).map(r => r[ci] ? `<li>${esc(r[ci])}</li>` : '').join('')}</ul></div>`).join('')}</div>`;
    },
    incident(d) {
      const fix = d.fix || d.solution || [];
      return `<div class="inc"><div class="hz"></div><div class="ir"><em>العطل</em><b>${esc(d.problem)}</b></div>
        ${d.cause ? `<div class="ir"><em>السبب</em><span>${esc(d.cause)}</span></div>` : ''}
        <div class="ir fx"><em>الإصلاح</em><ul>${(Array.isArray(fix) ? fix : [fix]).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
    },
    quote(d) { return `<div class="qt"><span class="seal">قاعدة</span><p>${esc(d.text)}</p>${d.source ? `<cite>${esc(d.source)}</cite>` : ''}</div>`; },
    recap(d) { return `<div class="rcp">${(d.lines || []).map((x, i) => `<div><span>${AR(i + 1)}</span><b>${esc(x.t)}</b><i>${esc(x.s || '')}</i></div>`).join('')}</div>`; },
    title() { return ''; },
  };
  body.problem_solution = body.incident;

  function full(scene, ctx) {
    const t = scene.type, d = scene.data || {}, trk = esc((ctx.meta || {}).tracking || 'ATL-001');
    if (t === 'cover') {
      return `<div class="full cover"><div class="wb"><div class="wbh"><span>بوليصة شحن · سؤال</span><b>${trk}</b></div>
        <h1>${esc(scene.title)}</h1>${scene.subtitle ? `<p>${esc(scene.subtitle)}</p>` : ''}
        <div class="grid"><div><em>الجهة</em>${esc(d.university || '')}</div><div><em>المقرر</em>${esc(d.course || '')}</div>
        <div><em>الشعبة · المجموعة</em>${esc([d.section, d.group].filter(Boolean).join(' · '))}</div><div><em>المشرف</em>${esc(d.supervisor || '')}</div></div>
        <div class="bc"></div></div></div>`;
    }
    if (t === 'ask') {
      return `<div class="full ask"><div class="qbox"><span class="trk2">${trk}</span><b>${esc(d.question || scene.title)}</b><span class="send">↵</span></div>
        <div class="ans"><div class="ah"><span class="av2">A</span>Atlas<i>${esc(d.meta || '')}</i></div>
        <ul>${(d.answer || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="src">${(d.sources || []).map(x => `<span>${esc(x)}</span>`).join('')}</div></div></div>`;
    }
    if (t === 'route') {
      const n = ctx.stops.length;
      return `<div class="full routemap"><h1>${esc(scene.title)}</h1>${scene.subtitle ? `<p>${esc(scene.subtitle)}</p>` : ''}
        <div class="map"><div class="ml"></div>${ctx.stops.map((s, i) => `<div class="ms" style="right:${(i / (n - 1)) * 100}%"><span>${AR(i + 1)}</span><b>${esc(s.name)}</b><i>${esc(s.sub || '')}</i></div>`).join('')}
        <div class="box big" style="right:0"></div></div>${d.note ? `<div class="note">${esc(d.note)}</div>` : ''}</div>`;
    }
    if (t === 'section') {
      const st = d.stop ? ctx.stops.find(s => s.id === d.stop) : null, i = st ? stopIdx(ctx, st.id) : -1;
      const pid = d.presenter || scene.speaker;
      return `<div class="full stamp"><div class="ring"><em>${st ? `المحطة ${AR(i + 1)}` : trk}</em><b>${esc(scene.title)}</b><i>${st ? esc(st.sub || '') : ''}</i></div>
        <div class="by">${d.lead ? `<p>${esc(d.lead)}</p>` : ''}${pid ? `<span>يشرحها ${esc(spName(ctx, pid))}</span>` : ''}</div></div>`;
    }
    if (t === 'team') {
      const ids = d.members || ctx.speakers.map(s => s.id);
      return `<div class="full team"><h1>${esc(scene.title || 'الطاقم')}</h1>${scene.subtitle ? `<p>${esc(scene.subtitle)}</p>` : ''}
        <div class="cards">${ids.map(id => { const n = spName(ctx, id); return `<div class="tc"><b>${esc(n)}</b>${spOf(ctx, id).name_en ? `<small>${esc(spOf(ctx, id).name_en)}</small>` : ''}${spOf(ctx, id).sid ? `<tt>${esc(spOf(ctx, id).sid)}</tt>` : ''}</div>`; }).join('')}</div></div>`;
    }
    if (t === 'thanks') {
      return `<div class="full thanks"><h1>${esc(scene.title || 'شكرًا')}</h1>${scene.subtitle ? `<p>${esc(scene.subtitle)}</p>` : ''}</div>`;
    }
    return null;
  }

  function renderScene(scene, ctx) {
    ctx = Object.assign({ stops: [], speakers: [], meta: {}, img: () => null, lower: false }, ctx);
    const t = scene.type, d = scene.data || {};
    let inner = full(scene, ctx);
    if (inner == null) {
      const fn = body[t] || body.title, k = kicker(scene, ctx);
      inner = `<main class="mn ${t === 'title' ? 'big' : ''}"><header class="hd">${k ? `<span class="kk">${k}</span>` : ''}<h1>${esc(scene.title)}</h1>${scene.subtitle ? `<p>${esc(scene.subtitle)}</p>` : ''}</header>
        <div class="ct ct-${t}">${fn(d, ctx)}</div></main>`;
    }
    const chrome = ['cover', 'thanks'].includes(t) ? '' : topBar(scene, ctx);
    const lt = lowerThird(scene, ctx);
    return el(`<div class="frame t-${t}${lt ? ' has-lt' : ''}" dir="rtl">${chrome}${inner}${lt}${routeBar(scene, ctx)}</div>`);
  }

  window.AtlasFrame = { renderScene, AR };
})();
