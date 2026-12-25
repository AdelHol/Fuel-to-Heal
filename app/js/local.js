// Načítá se jen z vlastního serveru (npm start). Nabízí stejné služby jako claude.ai,
// takže zbytek aplikace je pro obě verze společný.
window.claude = (() => {
  const api = async (method, url, body) => {
    const r = await fetch(url, {
      method,
      headers: { 'x-app': '1', 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    }).catch(() => null);
    if (!r) throw { code: 'offline' };
    const v = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: v.code || 'error' };
    return v;
  };
  let docs = null;
  const subs = [],
    load = async () => {
      docs = await api('GET', '/api/docs');
      subs.forEach((f) => f());
    };
  const ready = load(),
    watch = (f, bad) => {
      subs.push(f);
      ready.then(f, bad);
      return () => subs.includes(f) && subs.splice(subs.indexOf(f), 1);
    };
  const at = (p) => '/api/doc?path=' + encodeURIComponent(p);
  const db = {
    doc: (p) => ({
      set: async (v) => {
        await api('PUT', at(p), v);
        docs[p] = v;
        subs.forEach((f) => f());
      },
      delete: async () => {
        await api('DELETE', at(p));
        delete docs[p];
        subs.forEach((f) => f());
      },
      onSnapshot: (f, bad) => watch(() => f({ exists: p in docs, data: () => docs[p], metadata: {} }), bad),
    }),
    collection: (p) => {
      let from = '';
      const o = {
        where: (_, __, v) => ((from = v), o),
        onSnapshot: (f, bad) =>
          watch(
            () =>
              f({
                docs: Object.keys(docs)
                  .filter((k) => k.startsWith(p + '/') && (!from || docs[k].date >= from))
                  .map((k) => ({ id: k.slice(p.length + 1), data: () => docs[k] })),
              }),
            bad,
          ),
      };
      return o;
    },
  };
  // Aktivity i regenerace přijdou jedním načtením, druhé volání použije stejný výsledek.
  let last = null;
  const garmin = async (tool) => {
    if (tool === 'list_activities' || !last) {
      last = api('POST', '/api/garmin/sync');
      last.then(load).catch(() => (last = null));
    }
    const r = await last;
    return { data: tool === 'list_activities' ? r.acts : r.well, missing: r.missing, body: r.body };
  };
  const mcp = {
    callTool: (_, tool) => garmin(tool),
    watchTool(_, tool, __, h, o) {
      const run = () =>
        garmin(tool).then(
          (result) => h({ type: 'data', result }),
          (error) => h({ type: 'error', error }),
        );
      setTimeout(run, tool === 'list_activities' ? 0 : 50);
      if (o?.refetchInterval) setInterval(run, o.refetchInterval);
    },
  };
  // Fotky a texty čte Claude Code přihlášený na tomto počítači.
  const b64 = (f) =>
    new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(r.result.split(',')[1]);
      r.onerror = no;
      r.readAsDataURL(f);
    });
  const ask = async (text, o) => ({
    text: (await api('POST', '/api/claude', { text, images: await Promise.all((o?.images || []).map(b64)) })).text,
  });
  ask.json = async (text, o) => {
    const t = (await ask(text, o)).text,
      i = t.search(/[[{]/);
    if (i < 0) throw { code: 'claude_failed' };
    return JSON.parse(t.slice(i, Math.max(t.lastIndexOf(']'), t.lastIndexOf('}')) + 1));
  };
  ask.limits = async () => ({ images: true, webSearch: false });
  const hasClaude = api('GET', '/api/claude').then(
    (r) => r.ok,
    () => false,
  );
  return {
    local: {
      garmin: (method, body) => api(method, '/api/garmin', body),
      weather: async (place, date) => (await api('GET', '/api/weather?' + new URLSearchParams({ place, date }))).day,
      foods: async (q) => (await api('GET', '/api/foods?' + new URLSearchParams({ q }))).foods,
      food: async (code) => (await api('GET', '/api/food?code=' + code)).food,
      labels: async (q) => (await api('GET', '/api/labels?' + new URLSearchParams({ q }))).foods,
      label: async (code) => (await api('GET', '/api/label?code=' + code)).food,
      hasClaude,
    },
    use: async (n) =>
      n === 'sample' ? ((await hasClaude) ? ask : null) : { db, mcp, user: { id: async () => 'local' } }[n] || null,
  };
})();
