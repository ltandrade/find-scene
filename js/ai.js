/* Find-Scene — IAs públicas de texto. Elas NÃO geram imagens: leem o pedido (PT, EN ou ES) e escrevem
   os termos de busca para cada tipo de fonte. Várias IAs respondem ao mesmo tempo e o resultado é combinado. */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  var POL_GAP_MS = 30000; /* limite anônimo do Pollinations: 1 consulta a cada 30 s */
  var CACHE_KEY = 'findscene.plans';
  var CACHE_MAX = 20;
  var CACHE_TTL = 7 * 24 * 3600 * 1000;

  function textOf(c) {
    if (typeof c === 'string') return c;
    if (Array.isArray(c)) return c.map(function (p) { return typeof p === 'string' ? p : (p && p.text) || ''; }).join('');
    return c == null ? '' : String(c);
  }

  /* serviços com API no formato da OpenAI (LLM7, Groq, OpenRouter, Mistral, DeepSeek); extra = campos a mais no pedido */
  function openAiCompat(url, token, model, prompt, extra) {
    return FS.fetchTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(Object.assign({ model: model, temperature: 0.2, max_tokens: 700, messages: [{ role: 'user', content: prompt }] }, extra || {}))
    }, 12000).then(function (r) { return r.json(); }).then(function (j) {
      var m = j && j.choices && j.choices[0] && j.choices[0].message;
      return textOf(m && m.content);
    });
  }

  var puterReady = null;
  function loadPuter() {
    if (typeof window.puter !== 'undefined') return Promise.resolve(window.puter);
    if (puterReady) return puterReady;
    puterReady = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://js.puter.com/v2/';
      s.async = true;
      s.onload = function () { if (window.puter) resolve(window.puter); else { puterReady = null; reject(FS.err('net')); } };
      s.onerror = function () { puterReady = null; reject(FS.err('net')); };
      document.head.appendChild(s);
    });
    return puterReady;
  }

  var providers = {
    pollinations: function (prompt) {
      if (POL_GAP_MS - (Date.now() - FS.lsNum('findscene.ai.pol')) > 0) return Promise.reject(FS.err('wait'));
      FS.lsSetNum('findscene.ai.pol', Date.now());
      return FS.fetchTimeout('https://text.pollinations.ai/' + encodeURIComponent(prompt) + '?json=true', {}, 12000).then(function (r) { return r.text(); });
    },
    llm7: function (prompt, c) {
      return openAiCompat('https://api.llm7.io/v1/chat/completions', c.key || 'unused', c.model || 'default', prompt);
    },
    puter: function (prompt, c) {
      return loadPuter().then(function (puter) {
        return puter.ai.chat(prompt, c.model ? { model: c.model } : {});
      }).then(function (r) { return textOf(r && r.message ? r.message.content : r); });
    },
    /* Claude (Anthropic): IA paga, usa a chave da API do próprio usuário. O cabeçalho
       anthropic-dangerous-direct-browser-access é o que a Anthropic exige para chamadas direto do navegador. */
    claude: function (prompt, c) {
      return FS.fetchTimeout('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': c.key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({ model: c.model || 'claude-haiku-5-5', max_tokens: 700, messages: [{ role: 'user', content: prompt }] })
      }, 15000).then(function (r) { return r.json(); }).then(function (j) { return textOf(j && j.content); });
    },
    /* DeepSeek: IA paga, usa a chave da API do próprio usuário. O modo "thinking" vem ligado por padrão;
       aqui fica desligado, porque a tarefa é curta e assim a resposta sai mais rápida e mais barata. */
    deepseek: function (prompt, c) {
      return openAiCompat('https://api.deepseek.com/chat/completions', c.key, c.model || 'deepseek-flash', prompt, { thinking: { type: 'disabled' } });
    },
    gemini: function (prompt, c) {
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(c.model || 'gemini-2.5-flash') + ':generateContent';
      return FS.fetchTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } })
      }, 12000).then(function (r) { return r.json(); }).then(function (j) {
        var parts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
        return (parts || []).map(function (p) { return p.text || ''; }).join('');
      });
    },
    groq: function (prompt, c) {
      return openAiCompat('https://api.groq.com/openai/v1/chat/completions', c.key, c.model || 'llama-3.3-70b-versatile', prompt);
    },
    openrouter: function (prompt, c) {
      return openAiCompat('https://openrouter.ai/api/v1/chat/completions', c.key, c.model || 'openrouter/free', prompt);
    },
    /* Mistral: modo gratuito sem cartão; a API aceita chamadas direto do navegador (conferido em 2026-12-10) */
    mistral: function (prompt, c) {
      return openAiCompat('https://api.mistral.ai/v1/chat/completions', c.key, c.model || 'mistral-small-latest', prompt);
    }
  };
  FS.aiProviders = providers;

  FS.defaultAiCfg = function () {
    var on = {};
    FS.AIS.forEach(function (d) { on[d.id] = !!d.defaultOn; });
    return { on: on, keys: {}, models: {} };
  };

  /* IAs ligadas e prontas (as que pedem chave só entram com a chave colada) */
  FS.aiEnabled = function (cfg) {
    return FS.AIS.filter(function (d) { return cfg.on[d.id] && (!d.needsKey || (cfg.keys && cfg.keys[d.id])); });
  };

  function cfgFor(cfg, d) { return { key: (cfg.keys || {})[d.id] || '', model: (cfg.models || {})[d.id] || d.model || '' }; }

  function cacheKey(tabId, text, sel) {
    var s = {};
    Object.keys(sel || {}).sort().forEach(function (k) { s[k] = sel[k]; });
    return tabId + '|' + FS.norm(text) + '|' + JSON.stringify(s);
  }
  function cacheGet(k) {
    var e = FS.load(CACHE_KEY, {})[k];
    return e && Date.now() - e.t < CACHE_TTL ? e.plan : null;
  }
  function cachePut(k, plan) {
    var all = FS.load(CACHE_KEY, {});
    all[k] = { t: Date.now(), plan: plan };
    var keep = Object.keys(all).sort(function (a, b) { return all[b].t - all[a].t; }).slice(0, CACHE_MAX);
    var next = {};
    keep.forEach(function (x) { next[x] = all[x]; });
    FS.save(CACHE_KEY, next);
  }

  /* Pergunta a todas as IAs ligadas ao mesmo tempo e junta as respostas.
     Espera no máximo deadlineMs; depois da primeira resposta, só mais graceMs pelas outras.
     onRun(runs) é chamado a cada mudança, para a tela mostrar quem já respondeu. */
  FS.aiPlan = function (tabId, text, sel, cfg, onRun, opts) {
    opts = opts || {};
    var deadline = opts.deadlineMs || 10000;
    var grace = opts.graceMs || 2500;
    var key = cacheKey(tabId, text, sel);
    if (!opts.noCache) {
      var cached = cacheGet(key);
      if (cached) return Promise.resolve({ plan: cached, runs: [{ id: 'cache', label: '', state: 'cache' }] });
    }
    var defs = FS.aiEnabled(cfg);
    if (!defs.length) return Promise.resolve({ plan: null, runs: [] });

    var prompt = FS.planPrompt(tabId, text, sel);
    var runs = defs.map(function (d) { return { id: d.id, label: d.label, state: 'loading', n: 0 }; });
    var results = {};
    function snapshot() { return runs.map(function (r) { return Object.assign({}, r); }); }
    function emit() { if (onRun) onRun(snapshot()); }
    emit();

    return new Promise(function (resolve) {
      var done = false, pending = defs.length, graceTimer = null, hardTimer = null;

      function finish() {
        if (done) return;
        done = true;
        clearTimeout(graceTimer); clearTimeout(hardTimer);
        runs.forEach(function (r) { if (r.state === 'loading') r.state = 'slow'; });
        emit();
        var plan = FS.mergePlans(defs.map(function (d) { return results[d.id] ? { id: d.id, plan: results[d.id] } : null; }));
        var has = plan.by.length > 0;
        if (has) cachePut(key, plan);
        resolve({ plan: has ? plan : null, runs: snapshot() });
      }

      hardTimer = setTimeout(finish, deadline);
      defs.forEach(function (d, i) {
        var p;
        try { p = providers[d.id](prompt, cfgFor(cfg, d)); } catch (e) { p = Promise.reject(e); }
        p.then(function (raw) {
          if (done) return;
          var plan = FS.parsePlan(raw, tabId);
          if (plan) {
            results[d.id] = plan;
            runs[i].state = 'ok';
            runs[i].n = plan.motion.length + plan.film.length + plan.films.length;
            if (!graceTimer) graceTimer = setTimeout(finish, grace);
          } else {
            runs[i].state = 'empty';
          }
        }, function (e) {
          if (done) return;
          var code = e && e.code;
          runs[i].state = code === 'wait' ? 'wait' : code === 'slow' ? 'slow' : 'error';
          runs[i].code = code || 'net';
        }).then(function () {
          if (done) return;
          emit();
          pending--;
          if (pending === 0) finish();
        });
      });
    });
  };
})();
