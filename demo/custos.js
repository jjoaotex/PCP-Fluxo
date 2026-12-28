"use strict";

window.DDCus = function() {
  const BANCO = window.DDBanco || null;
  const LOJA = "custos", DB_NOME = "pcpdemo_cus";
  const PAR0 = {
    imp: .1,
    desp: .1,
    com: .05,
    frete: .05,
    ml: .2
  };
  const PAR_ROT = [ [ "imp", "Impostos" ], [ "desp", "Despesas" ], [ "com", "Comissão" ], [ "frete", "Frete" ], [ "ml", "Margem líquida" ] ];
  const semAcento = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const N = s => semAcento(s).toUpperCase().replace(/\s+/g, " ").trim();
  const casa = (b, q) => !q || q.split(" ").every(w => b.includes(w));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
  const nf0 = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 0
  });
  const nf2 = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const nf4 = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
  });
  const nf6 = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 6
  });
  const f0 = v => v == null || !isFinite(v) ? "–" : nf0.format(Math.round(v));
  const fR = v => v == null || !isFinite(v) ? "–" : "R$ " + nf2.format(v);
  const fR4 = v => v == null || !isFinite(v) ? "–" : "R$ " + nf4.format(v);
  const fP = v => v == null || !isFinite(v) ? "–" : nf2.format(v * 100).replace(/,00$/, "") + "%";
  const fIn = v => v == null || v === "" || !isFinite(v) ? "" : nf6.format(v).replace(/\./g, "");
  const p2 = n => String(n).padStart(2, "0");
  const tsTxt = ts => {
    const d = new Date(ts);
    return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clone = o => JSON.parse(JSON.stringify(o));
  const slug = s => semAcento(s).toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "X";
  function num(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    let s = String(v ?? "").trim().replace(/\s/g, "").replace(/^R\$/i, "").replace(/%$/, "");
    if (!s) return NaN;
    if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) return +s.replace(/\./g, "");
    if (/^-?\d+(\.\d+)?$/.test(s)) return +s;
    if (/,/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN;
  }
  const ls = {
    get(k, d) {
      try {
        const v = localStorage.getItem("pcpdemo.cus." + k);
        return v == null ? d : v;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("pcpdemo.cus." + k, v);
      } catch (e) {}
    }
  };
  function aviso(html, tipo, ms) {
    let box = document.getElementById("ddToasts");
    if (!box) {
      box = document.createElement("div");
      box.id = "ddToasts";
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    box.querySelectorAll(`.ddtoast[data-tipo="${tipo || "ok"}"]`).forEach(t => t.remove());
    const t = document.createElement("div");
    t.className = "ddtoast";
    t.dataset.tipo = tipo || "ok";
    t.innerHTML = html;
    box.appendChild(t);
    if (ms !== 0) setTimeout(() => {
      t.classList.add("saindo");
      setTimeout(() => t.remove(), 250);
    }, ms || 3500);
  }
  function mostrarErro(e) {
    if (e && e.constructor === Error && !e.tipo) {
      const m = String(e.message).replace(/[.\s]+$/, "");
      aviso(esc(m.charAt(0).toUpperCase() + m.slice(1)) + ".", "aviso", 5e3);
      return;
    }
    const t = e && e.tipo;
    const msg = t === "conflito" ? "Outra pessoa alterou os custos agora mesmo. A tela foi atualizada: confira e faça de novo." : t === "offline" ? "Sem conexão com o banco compartilhado: nada foi gravado." : t === "sessao" ? "O seu login expirou: nada foi gravado. Recarregue a página (F5)." : t === "permissao" ? "O seu perfil não permite isso." : String(e && e.message || e);
    console.error(e);
    alert("Erro: " + msg);
  }
  const nivel = () => BANCO ? BANCO.nivel("cus") : 2;
  const ed = () => nivel() >= 2;
  const comp = () => !!(BANCO && BANCO.modo() === "compartilhado");
  const eu = () => comp() ? BANCO.estado().email : "";
  const curto = e => String(e || "").split("@")[0];
  let LOCAL = new Map, carregado = false, carregando = null, ver = 1;
  function abrirLocal() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB_NOME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("docs", {
        keyPath: "k"
      });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error("banco dos custos bloqueado (feche as outras abas do site e recarregue)"));
    });
  }
  function pronto() {
    if (carregado) return Promise.resolve();
    if (comp() || !window.indexedDB) {
      carregado = true;
      return Promise.resolve();
    }
    return carregando || (carregando = (async () => {
      try {
        const db = await abrirLocal();
        const lista = await new Promise((res, rej) => {
          const q = db.transaction("docs", "readonly").objectStore("docs").getAll();
          q.onsuccess = () => res(q.result || []);
          q.onerror = () => rej(q.error);
        });
        db.close();
        LOCAL = new Map(lista.map(d => [ d.k, d.dados ]));
      } catch (e) {
        console.error("custos (cópia local):", e);
      }
      carregado = true;
      ver++;
    })());
  }
  const docs = () => comp() ? BANCO.lista(LOJA) : [ ...LOCAL.values() ];
  async function gravar(lista, acao) {
    if (!lista.length) return;
    if (comp()) {
      aviso("Salvando…", "salvando", 0);
      try {
        await BANCO.gravarEmPartes(lista.map(d => d.del ? {
          loja: LOJA,
          id: d.id,
          del: true
        } : {
          loja: LOJA,
          id: d.id,
          dados: d.dados
        }), {
          acao: acao || "Custos"
        });
      } finally {
        const t = document.querySelector('.ddtoast[data-tipo="salvando"]');
        if (t) t.remove();
      }
    } else {
      const db = await abrirLocal();
      await new Promise((res, rej) => {
        const t = db.transaction("docs", "readwrite"), st = t.objectStore("docs");
        for (const d of lista) {
          if (d.del) st.delete(d.id); else st.put({
            k: d.id,
            dados: d.dados
          });
        }
        t.oncomplete = () => res();
        t.onerror = t.onabort = () => rej(t.error || new Error("falha ao gravar"));
      });
      db.close();
      for (const d of lista) {
        if (d.del) LOCAL.delete(d.id); else LOCAL.set(d.id, d.dados);
      }
    }
    ver++;
  }
  async function salvarDoc(id, mudar, acao) {
    for (let t = 0; ;t++) {
      const a = indice().porId.get(id);
      const D = a ? clone(a) : {
        id: id
      };
      if (mudar(D) === false) return false;
      D.em = Date.now();
      D.por = eu();
      try {
        await gravar([ {
          id: id,
          dados: D
        } ], acao);
        return true;
      } catch (e) {
        if (e && e.tipo === "conflito" && comp() && t < 2) {
          try {
            await BANCO.puxar();
          } catch (er) {}
          ver++;
          continue;
        }
        throw e;
      }
    }
  }
  let IDX = null, IDXver = 0;
  function indice() {
    if (IDX && IDXver === ver) return IDX;
    const porId = new Map, mp = new Map, mpNome = new Map, prod = [];
    let par = null;
    for (const d of docs()) {
      if (!d || typeof d.id !== "string") continue;
      porId.set(d.id, d);
      if (d.id === "par") par = d; else if (d.id.startsWith("mp|")) {
        mp.set(d.id, d);
        const k = N(d.nome);
        if (!mpNome.has(k)) mpNome.set(k, d);
      } else if (d.id.startsWith("p|")) prod.push(d);
    }
    const uso = new Map;
    for (const p of prod) for (const it of p.itens || []) if (it.mp) uso.set(it.mp, (uso.get(it.mp) || 0) + 1);
    IDX = {
      porId: porId,
      mp: mp,
      mpNome: mpNome,
      prod: prod,
      uso: uso,
      par: Object.assign({}, PAR0, par || {}),
      parDoc: par
    };
    IDXver = ver;
    return IDX;
  }
  const ehGGF = it => it && it.g != null;
  let CLC = null, CLt = 0;
  function checkList() {
    if (CLC && Date.now() - CLt < 1500) return CLC;
    const m = new Map;
    try {
      const T = window.DDOps && window.DDOps._t;
      for (const F of T && T.fichasComp ? T.fichasComp() : []) m.set(F.it.item, {
        F: F,
        L: new Map(F.linhas.map(l => [ l.id, l ]))
      });
    } catch (e) {
      console.warn("custos: check list", e);
    }
    CLC = m;
    CLt = Date.now();
    return m;
  }
  const linhaCL = (p, it) => {
    if (!p.cl || !it.cl) return null;
    const c = checkList().get(p.cl);
    return c ? c.L.get(it.cl) || null : null;
  };
  function consumo(p, it) {
    const l = linhaCL(p, it);
    if (l && l.qtd != null && isFinite(l.qtd)) return l.nao ? 0 : l.qtd * (+it.f || 0);
    return +it.c || 0;
  }
  function custo(p, I) {
    I = I || indice();
    let base = 0, pct = 0;
    const L = [];
    for (const it of p.itens || []) {
      if (ehGGF(it)) {
        pct += +it.g || 0;
        L.push({
          it: it,
          ggf: true
        });
        continue;
      }
      const m = it.mp ? I.mp.get(it.mp) : null, cu = m ? +m.cu || 0 : +it.cu || 0, c = consumo(p, it), v = cu * c;
      base += v;
      L.push({
        it: it,
        m: m,
        cu: cu,
        c: c,
        v: v,
        cl: linhaCL(p, it)
      });
    }
    const ggf = base * pct;
    for (const x of L) if (x.ggf) x.v = base * (+x.it.g || 0);
    return {
      base: base,
      ggf: ggf,
      total: base + ggf,
      L: L
    };
  }
  const deducoes = par => par.imp + par.desp + par.com + par.frete;
  const precoSug = (total, par) => {
    const d = 1 - deducoes(par) - par.ml;
    return d > 0 ? total / d : null;
  };
  function margem(pv, total, par) {
    if (!(pv > 0)) return null;
    const ml = pv - pv * deducoes(par) - total;
    return {
      ml: ml,
      pct: ml / pv,
      markup: total > 0 ? pv / total : null
    };
  }
  async function xlsx() {
    if (window.XLSX) return window.XLSX;
    if (!window.DDImport || !window.DDImport.carregarXLSX) throw new Error("o leitor de Excel não está disponível");
    await window.DDImport.carregarXLSX();
    return window.XLSX;
  }
  const normH = s => semAcento(s).toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();
  function acharCab(rows, pedidos) {
    for (let r = 0; r < Math.min(rows.length, 15); r++) {
      const h = (rows[r] || []).map(normH), m = {};
      for (const [k, nomes] of Object.entries(pedidos)) {
        const i = h.findIndex(x => nomes.some(n => x === n || x.startsWith(n)));
        if (i >= 0) m[k] = i;
      }
      if (Object.keys(pedidos).every(k => k in m || k.endsWith("?"))) return {
        r: r,
        m: m
      };
    }
    return null;
  }
  const nOk = v => typeof v === "number" && isFinite(v) ? v : num(v);
  function lerCustos(wb, X) {
    const aba = re => {
      const n = wb.SheetNames.find(s => re.test(N(s)));
      return n ? X.utils.sheet_to_json(wb.Sheets[n], {
        header: 1,
        raw: true,
        defval: null
      }) : null;
    };
    const rC = aba(/^CALCULO DE CUSTO/), rM = aba(/^MATERIA PRIMA/), rP = aba(/^PRECIFICACAO$/);
    if (!rC) throw new Error("a planilha não tem a aba CALCULO DE CUSTO");
    if (!rM) throw new Error("a planilha não tem a aba MATERIA PRIMA");
    const cm = acharCab(rM, {
      nome: [ "materia prima" ],
      un: [ "unid referencia", "unid" ],
      ult: [ "ultimo custo compra" ],
      preco: [ "valor com frete e ipi" ],
      qtd: [ "qtd unidade" ],
      cu: [ "custo unitarios mp", "custo unitario" ],
      forn: [ "fornecedor" ]
    });
    if (!cm) throw new Error("não achei as colunas da aba MATERIA PRIMA (Matéria prima, Custo unitários MP…)");
    const mps = [], ids = new Set;
    for (let r = cm.r + 1; r < rM.length; r++) {
      const x = rM[r] || [], nome = String(x[cm.m.nome] ?? "").replace(/\s+/g, " ").trim();
      if (!nome) continue;
      let preco = nOk(x[cm.m.preco]);
      if (!(preco > 0)) preco = nOk(x[cm.m.ult]);
      const qtd = nOk(x[cm.m.qtd]);
      let cu = nOk(x[cm.m.cu]);
      if (!isFinite(cu) && preco > 0 && qtd > 0) cu = preco / qtd;
      if (!isFinite(cu)) continue;
      let id = "mp|" + slug(nome), k = 2;
      while (ids.has(id)) id = "mp|" + slug(nome) + "-" + k++;
      ids.add(id);
      const forn = x[cm.m.forn];
      mps.push({
        id: id,
        nome: nome,
        un: String(x[cm.m.un] ?? "").trim().slice(0, 80),
        preco: preco > 0 ? preco : null,
        qtd: qtd > 0 ? qtd : null,
        cu: cu,
        forn: typeof forn === "string" ? forn.trim().slice(0, 60) : ""
      });
    }
    const mpNome = new Map;
    for (const m of mps) if (!mpNome.has(N(m.nome))) mpNome.set(N(m.nome), m);
    const cc = acharCab(rC, {
      linha: [ "linhas", "linha" ],
      modelo: [ "modelo" ],
      item: [ "compostos do produto" ],
      cu: [ "custo unitario mp" ],
      obs: [ "observacao" ],
      tot: [ "custo total" ]
    });
    if (!cc) throw new Error("não achei as colunas da aba CALCULO DE CUSTO (Linhas, Modelo, Compostos do produto, Custo unitário MP, Custo total)");
    const porK = new Map, conf = new Map;
    for (let r = cc.r + 1; r < rC.length; r++) {
      const x = rC[r] || [], modelo = String(x[cc.m.modelo] ?? "").replace(/\s+/g, " ").trim(), n = String(x[cc.m.item] ?? "").replace(/\s+/g, " ").trim();
      if (!modelo || !n) continue;
      const linha = String(x[cc.m.linha] ?? "").replace(/\s+/g, " ").trim() || "SEM LINHA", k = linha + "\0" + modelo;
      let p = porK.get(k);
      if (!p) porK.set(k, p = {
        linha: linha,
        modelo: modelo,
        itens: []
      });
      let cu = nOk(x[cc.m.cu]), tot = nOk(x[cc.m.tot]);
      if (!isFinite(cu)) cu = 0;
      if (!isFinite(tot)) tot = 0;
      conf.set(k, (conf.get(k) || 0) + tot);
      if (N(n) === "GGF") {
        p.itens.push({
          n: "GGF",
          g: cu,
          tot: tot
        });
        continue;
      }
      let c;
      if (Math.abs(cu) > 1e-12) c = tot / cu; else if (tot) {
        cu = tot;
        c = 1;
      } else c = 0;
      const m = mpNome.get(N(n)), it = {
        n: n.slice(0, 120),
        cu: cu,
        c: c
      };
      if (m && Math.abs(m.cu - cu) <= 1e-9 + Math.abs(cu) * 1e-9) it.mp = m.id;
      const o = String(x[cc.m.obs] ?? "").trim();
      if (o) it.o = o.slice(0, 160);
      p.itens.push(it);
    }
    const prods = [], pids = new Set;
    for (const [k, p] of porK) {
      const base = p.itens.reduce((s, it) => it.g != null ? s : s + it.cu * it.c, 0), nG = p.itens.filter(it => it.g != null).length;
      for (const it of p.itens) if (it.g != null) {
        if (nG === 1 && base > 0 && Math.abs(it.g * base - it.tot) > 1e-4) it.g = it.tot / base;
        delete it.tot;
      }
      let id = "p|" + slug(p.linha + " " + p.modelo), j = 2;
      while (pids.has(id)) id = "p|" + slug(p.linha + " " + p.modelo) + "-" + j++;
      pids.add(id);
      p.id = id;
      p.planilha = Math.round(conf.get(k) * 1e6) / 1e6;
      prods.push(p);
    }
    let par = null;
    if (rP) for (const x of rP) {
      const i = (x || []).findIndex(v => normH(v) === "var%");
      if (i < 0) continue;
      const v = x.slice(i + 1).map(nOk).filter(n => isFinite(n));
      if (v.length >= 5) par = {
        imp: v[0],
        desp: v[1],
        com: v[2],
        frete: v[3],
        ml: v[4]
      };
      break;
    }
    return {
      mps: mps,
      prods: prods,
      par: par
    };
  }
  async function importar(f) {
    if (!f) throw new Error("escolha a planilha de custos");
    const X = await xlsx();
    aviso("Lendo a planilha…", "salvando", 0);
    let R;
    try {
      R = lerCustos(X.read(new Uint8Array(await f.arrayBuffer()), {
        type: "array"
      }), X);
    } finally {
      const t = document.querySelector('.ddtoast[data-tipo="salvando"]');
      if (t) t.remove();
    }
    if (!R.prods.length) throw new Error("nenhum produto na aba CALCULO DE CUSTO");
    const I = indice();
    if (I.prod.length && !confirm(`Trocar os custos pelos da planilha? ${f0(R.prods.length)} produtos e ${f0(R.mps.length)} matérias-primas. Os preços de venda digitados continuam.`)) return;
    const em = Date.now(), por = eu(), lista = [], novos = new Set;
    for (const m of R.mps) {
      novos.add(m.id);
      lista.push({
        id: m.id,
        dados: Object.assign(m, {
          em: em,
          por: por
        })
      });
    }
    for (const p of R.prods) {
      novos.add(p.id);
      const a = I.porId.get(p.id);
      const d = {
        id: p.id,
        linha: p.linha,
        modelo: p.modelo,
        itens: p.itens,
        planilha: p.planilha,
        em: em,
        por: por
      };
      if (a && a.pv > 0) d.pv = a.pv;
      lista.push({
        id: p.id,
        dados: d
      });
    }
    const par = Object.assign({}, I.parDoc || {}, R.par || {}, {
      id: "par",
      importacao: {
        em: em,
        por: por,
        arq: f.name,
        prods: R.prods.length,
        mps: R.mps.length
      },
      em: em,
      por: por
    });
    lista.push({
      id: "par",
      dados: par
    });
    for (const [id, d] of I.porId) if (!novos.has(id) && (/^mp\|[A-Z0-9-]+$/.test(id) || id.startsWith("p|") && !id.startsWith("p|CL-") && d.planilha != null)) lista.push({
      id: id,
      del: true
    });
    await gravar(lista, `Custos: importou a planilha (${R.prods.length} produtos)`);
    const I2 = indice();
    let ok = 0;
    for (const p of R.prods) {
      const d = I2.porId.get(p.id);
      if (d && Math.abs(custo(d, I2).total - p.planilha) <= .005 + Math.abs(p.planilha) * 1e-4) ok++;
    }
    aviso(`<b>Planilha importada</b> · ${f0(R.prods.length)} produtos · ${f0(R.mps.length)} matérias-primas · ${f0(ok)} com o mesmo total da planilha`, "ok", 8e3);
    return {
      prods: R.prods.length,
      mps: R.mps.length,
      ok: ok
    };
  }
  const LINHA_CL = "FORMINHAS · CHECK LIST";
  const REGRAS_CL = [ [ "flores", /^M\.?\s?O\b/ ], [ "colaQuente", /^COLA\b/ ], [ "master", /CAIXA MASTER/ ], [ "tampa", /^TAMPA/ ], [ "caixa", /^(CAIXA ACETA|ACETATO$)/ ], [ "adesivo", /^ETIQUETA/ ], [ "rotulo", /ROTULO|ESPECIAL (90|120)G/ ], [ "composto", /^(COMPOSTO|PIGMENTACAO)/ ] ];
  function produtoPlanilha(I, base) {
    const k = N(base) + " UNID", c = I.prod.filter(p => !p.cl && /FORMINHAS/.test(N(p.linha)) && N(p.modelo).startsWith(k));
    return c.find(p => /2025/.test(p.modelo)) || c.find(p => N(p.modelo) === k + ".") || c[0] || null;
  }
  function montarCL(F, I) {
    const base = F.base, src = produtoPlanilha(I, base), L = new Map(F.linhas.map(l => [ l.id, l ]));
    const qOk = id => {
      const l = L.get(id);
      return l && !l.nao && l.qtd > 0 ? l : null;
    };
    const aces = F.linhas.filter(l => /^ace/.test(l.id)), aceT = aces.find(l => /TAMPA/.test(N(l.id)) && !/CAIXA/.test(N(l.id))), aceC = aces.find(l => l !== aceT) || null;
    const alvo = {
      flores: "flores",
      colaQuente: "colaQuente",
      master: "master",
      adesivo: "adesivo",
      rotulo: "rotulo",
      composto: "petala",
      tampa: (aceT || aceC || {}).id,
      caixa: (aceC || aceT || {}).id
    };
    const itens = [], usados = new Set, comps = src ? (src.itens || []).filter(x => !ehGGF(x)) : [];
    const liga = (x, id) => {
      const l = qOk(id);
      usados.add(x);
      itens.push(l ? {
        n: x.n,
        mp: x.mp,
        cu: x.cu,
        c: x.c,
        cl: id,
        f: x.c / l.qtd
      } : {
        n: x.n,
        mp: x.mp,
        cu: x.cu,
        c: x.c
      });
    };
    for (const x of comps) {
      const r = REGRAS_CL.find(([, re]) => re.test(N(x.n)));
      if (r && alvo[r[0]]) liga(x, alvo[r[0]]);
    }
    const papeis = comps.filter(x => !usados.has(x) && /^PAPEL/.test(N(x.n)) && +x.c > 0).sort((a, b) => b.c - a.c);
    if (papeis[0]) liga(papeis[0], "petala");
    if (papeis[1] && qOk("sepala")) liga(papeis[1], "sepala");
    for (const x of comps) if (!usados.has(x)) itens.push({
      n: x.n,
      mp: x.mp,
      cu: x.cu,
      c: x.c
    });
    for (const l of F.linhas) if (!l.nao && l.qtd > 0 && !itens.some(x => x.cl === l.id)) itens.push({
      n: l.nome,
      cu: 0,
      c: l.qtd,
      cl: l.id,
      f: 1
    });
    const ordem = new Map(F.linhas.map((l, i) => [ l.id, i ]));
    itens.sort((a, b) => (a.cl ? ordem.get(a.cl) : 999) - (b.cl ? ordem.get(b.cl) : 999));
    const g = src && (src.itens || []).find(ehGGF);
    itens.push({
      n: "GGF",
      g: g ? +g.g || 0 : .07
    });
    return {
      linha: LINHA_CL,
      modelo: `${base} · ${F.papel}`,
      cl: F.it.item,
      itens: itens,
      origem: src ? `${src.linha} · ${src.modelo}` : ""
    };
  }
  async function montarPeloCheckList() {
    const I = indice(), C = [ ...checkList().values() ];
    if (!C.length) throw new Error("o check list das caixinhas não está disponível");
    if (!I.prod.length) throw new Error("importe a planilha de custos antes");
    const em = Date.now(), por = eu(), lista = [];
    for (const {F: F} of C) {
      const id = "p|CL-" + slug(F.it.item);
      if (I.porId.has(id)) continue;
      lista.push({
        id: id,
        dados: Object.assign({
          id: id
        }, montarCL(F, I), {
          em: em,
          por: por
        })
      });
    }
    if (!lista.length) {
      aviso("As caixinhas do check list já estão nos custos.", "ok");
      return 0;
    }
    await gravar(lista, `Custos: ${lista.length} caixinhas pelo check list`);
    UI.linha = LINHA_CL;
    ls.set("linha", LINHA_CL);
    aviso(`<b>${f0(lista.length)} caixinhas</b> pelo check list`, "ok", 5e3);
    return lista.length;
  }
  async function exportar() {
    const X = await xlsx(), I = indice(), par = I.par, wb = X.utils.book_new();
    const P = I.prod.slice().sort((a, b) => a.linha.localeCompare(b.linha, "pt-BR") || a.modelo.localeCompare(b.modelo, "pt-BR", {
      numeric: true
    }));
    const r4 = v => v == null || !isFinite(v) ? "" : Math.round(v * 1e4) / 1e4;
    const prods = [ [ "Linha", "Produto", "Itens", "GGF", "Custo total", "Preço sugerido", "Preço de venda", "Margem líquida", "Margem %" ] ];
    const est = [ [ "Linha", "Produto", "Item", "Matéria-prima ligada", "Custo unitário", "Consumo", "Custo", "Observação" ] ];
    for (const p of P) {
      const C = custo(p, I), mg = margem(p.pv, C.total, par);
      prods.push([ p.linha, p.modelo, r4(C.base), r4(C.ggf), r4(C.total), r4(precoSug(C.total, par)), p.pv > 0 ? p.pv : "", mg ? r4(mg.ml) : "", mg ? r4(mg.pct) : "" ]);
      for (const x of C.L) est.push(x.ggf ? [ p.linha, p.modelo, "GGF", "", "", r4(x.it.g), r4(x.v), "% da soma dos itens" ] : [ p.linha, p.modelo, x.it.n, x.m ? "sim" : "", r4(x.cu), Math.round(x.c * 1e6) / 1e6, r4(x.v), [ x.cl ? "check list: " + x.cl.nome : "", x.it.o || "" ].filter(Boolean).join(" · ") ]);
    }
    const mps = [ [ "Matéria-prima", "Unidade", "Preço de compra", "Qtd por compra", "Custo unitário", "Fornecedor", "Produtos que usam" ] ];
    for (const m of [ ...I.mp.values() ].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))) mps.push([ m.nome, m.un || "", m.preco || "", m.qtd || "", r4(m.cu), m.forn || "", I.uso.get(m.id) || 0 ]);
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(prods), "Produtos");
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(est), "Composição");
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(mps), "Matérias-primas");
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([ [ "Item", "%" ], ...PAR_ROT.map(([k, t]) => [ t, par[k] ]) ]), "Precificação");
    const d = new Date;
    X.writeFile(wb, `Custos dos produtos ${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}.xlsx`, {
      compression: true
    });
  }
  const UI = {
    aba: "prod",
    sel: ls.get("sel", ""),
    linha: ls.get("linha", ""),
    q: "",
    mpFil: "",
    ord: "produto",
    dir: 1,
    lim: 300,
    mpq: "",
    mpOrd: "nome",
    mpDir: 1,
    mpLim: 300
  };
  let RAIZ = null, ocupado = false, ponteiro = false, ultimaAcao = 0, fila = Promise.resolve(), tmR = null, tmBusca = null;
  const kpi = (rot, val, sub, cor, dica) => `<div class="card p-4"${dica ? ` title="${esc(dica)}"` : ""}><div class="text-[11px] uppercase tracking-wide muted">${rot}</div><div class="text-[26px] leading-tight font-bold tracking-tight mt-1 num"${cor ? ` style="color:var(${cor})"` : ""}>${val}</div>${sub ? `<div class="text-xs muted mt-1">${sub}</div>` : ""}</div>`;
  const lbl = (t, h, cls, dica) => `<label class="flex flex-col ${cls || ""}"${dica ? ` title="${esc(dica)}"` : ""}><span class="text-[11px] muted mb-1">${t}</span>${h}</label>`;
  const dis = () => ed() ? "" : " disabled";
  const corMg = (mg, par) => !mg ? "" : mg.pct >= par.ml - 1e-9 ? "--good" : mg.pct > 0 ? "--warn" : "--critical";
  const th = (k, t, o, d, attr, cls) => `<th class="${cls || ""}" data-${attr}="${k}" style="cursor:pointer" aria-sort="${o === k ? d > 0 ? "ascending" : "descending" : "none"}">${t}${o === k ? d > 0 ? " ▲" : " ▼" : ""}</th>`;
  function render(el, aba) {
    if (el) RAIZ = el;
    el = RAIZ;
    if (!el) return;
    if (aba) UI.aba = aba;
    ligar(el);
    if (!carregado) {
      el.innerHTML = '<div class="card p-6 text-sm muted">Carregando…</div>';
      pronto().then(() => render());
      return;
    }
    const I = indice(), imp = I.parDoc && I.parDoc.importacao;
    const topo = `<div class="flex flex-wrap items-center justify-between gap-3 mb-4">\n      <div class="text-xs muted"${imp ? ` title="${esc(`${imp.arq || ""}${imp.por ? " · " + curto(imp.por) : ""}`)}"` : ""}>${imp ? `Planilha de ${tsTxt(imp.em).slice(0, 10)}` : ""}</div>\n      <div class="flex flex-wrap items-center gap-2">\n        ${I.prod.length ? '<button type="button" class="btn" data-cus="exportar">Exportar Excel</button>' : ""}\n        ${ed() ? `<label class="btn" style="cursor:pointer" title="Planilha de custos (.xlsb ou .xlsx): abas CALCULO DE CUSTO, MATERIA PRIMA e PRECIFICAÇÃO">Importar planilha<input type="file" accept=".xlsb,.xlsx,.xlsm" class="hidden" data-cusarq></label>` : ""}\n      </div></div>`;
    let corpo;
    if (!I.prod.length && !I.mp.size) corpo = `<div class="card p-6 text-sm muted">Nenhum custo cadastrado.</div>`; else corpo = UI.aba === "mp" ? rMP(I) : UI.aba === "par" ? rPar(I) : rProd(I);
    const tela = guardarTela(el);
    el.innerHTML = topo + corpo;
    devolverTela(el, tela);
  }
  function guardarTela(el) {
    const a = document.activeElement, t = {
      rol: {},
      foco: null
    };
    el.querySelectorAll("[data-rolagem]").forEach(x => {
      t.rol[x.dataset.rolagem] = x.scrollTop;
    });
    if (a && el.contains(a) && a.dataset.k) t.foco = {
      k: a.dataset.k,
      ini: a.selectionStart,
      fim: a.selectionEnd
    };
    return t;
  }
  function devolverTela(el, t) {
    el.querySelectorAll("[data-rolagem]").forEach(x => {
      if (t.rol[x.dataset.rolagem]) x.scrollTop = t.rol[x.dataset.rolagem];
    });
    if (!t.foco) return;
    const x = el.querySelector(`[data-k="${CSS.escape(t.foco.k)}"]`);
    if (!x) return;
    try {
      x.focus({
        preventScroll: true
      });
      if (t.foco.ini != null && x.setSelectionRange) x.setSelectionRange(t.foco.ini, t.foco.fim);
    } catch (e) {}
  }
  function linhasProd(I) {
    const par = I.par, q = N(UI.q);
    const rows = I.prod.filter(p => (!UI.linha || p.linha === UI.linha) && (!UI.mpFil || (p.itens || []).some(it => it.mp === UI.mpFil)) && casa(N(p.linha + " " + p.modelo), q)).map(p => {
      const C = custo(p, I), sug = precoSug(C.total, par), mg = margem(p.pv, C.total, par);
      return {
        p: p,
        C: C,
        sug: sug,
        mg: mg
      };
    });
    const k = UI.ord, d = UI.dir, val = r => k === "custo" ? r.C.total : k === "sug" ? r.sug : k === "pv" ? r.p.pv || -1 : k === "mg" ? r.mg ? r.mg.pct : -9 : null;
    rows.sort((a, b) => k === "produto" ? d * (a.p.modelo.localeCompare(b.p.modelo, "pt-BR", {
      numeric: true
    }) || a.p.linha.localeCompare(b.p.linha, "pt-BR")) : d * ((val(a) ?? -1) - (val(b) ?? -1)));
    return rows;
  }
  function rProd(I) {
    const par = I.par, rows = linhasProd(I);
    const linhas = new Map;
    for (const p of I.prod) linhas.set(p.linha, (linhas.get(p.linha) || 0) + 1);
    const comPv = I.prod.filter(p => p.pv > 0), abaixo = comPv.filter(p => {
      const mg = margem(p.pv, custo(p, I).total, par);
      return mg && mg.pct < par.ml - 1e-9;
    }).length;
    const sel = I.porId.get(UI.sel);
    const lista = `<div class="card p-5 min-w-0">\n      <div class="flex flex-wrap items-center gap-2">\n        <h2 class="font-semibold mr-auto">Produtos <span class="muted font-normal text-sm">${f0(rows.length)}</span></h2>\n        <select class="ctl" data-cusset="linha" aria-label="Linha" style="max-width:100%;min-width:0"><option value="">Todas as linhas</option>${[ ...linhas ].sort((a, b) => a[0].localeCompare(b[0], "pt-BR", {
      numeric: true
    })).map(([l, n]) => `<option value="${esc(l)}" ${UI.linha === l ? "selected" : ""}>${esc(l)} (${f0(n)})</option>`).join("")}</select>\n        ${UI.mpFil && I.mp.get(UI.mpFil) ? `<button type="button" class="btn" data-cusmpfil title="Produtos que usam a matéria-prima">${esc(I.mp.get(UI.mpFil).nome)} ×</button>` : ""}\n        <input class="ctl" type="search" placeholder="Buscar produto" value="${esc(UI.q)}" data-cusbusca data-k="busca" aria-label="Buscar produto" style="min-width:180px">\n        ${ed() ? '<button type="button" class="btn" data-cus="novo">Novo produto</button>' : ""}\n        ${ed() && faltaCL(I) ? `<button type="button" class="btn btn-pri" data-cus="checklist" title="Um produto por caixinha da Composição dos produtos, com os itens do check list">Forminhas pelo check list (${f0(faltaCL(I))})</button>` : ""}\n      </div>\n      <div class="tblwrap mt-3" style="max-height:70vh" data-rolagem="prod"><table class="dt"><thead><tr>\n        ${th("produto", "Produto", UI.ord, UI.dir, "cusord")}${th("custo", "Custo", UI.ord, UI.dir, "cusord", "r")}${th("sug", "Preço sugerido", UI.ord, UI.dir, "cusord", "r")}${th("pv", "Preço de venda", UI.ord, UI.dir, "cusord", "r")}${th("mg", "Margem", UI.ord, UI.dir, "cusord", "r")}\n      </tr></thead><tbody>\n      ${rows.slice(0, UI.lim).map(r => `<tr data-cussel="${esc(r.p.id)}" style="cursor:pointer${r.p.id === UI.sel ? ";background:var(--surface-2)" : ""}">\n        <td><div class="font-medium">${esc(r.p.modelo)}</div><div class="text-[11px] muted">${esc(r.p.linha)}</div></td>\n        <td class="r num">${fR(r.C.total)}</td><td class="r num">${fR(r.sug)}</td><td class="r num">${r.p.pv > 0 ? fR(r.p.pv) : "–"}</td>\n        <td class="r num"${r.mg ? ` style="color:var(${corMg(r.mg, par)})" title="${fR(r.mg.ml)} por unidade"` : ""}>${r.mg ? fP(r.mg.pct) : "–"}</td></tr>`).join("")}\n      </tbody></table>\n      ${rows.length > UI.lim ? `<div class="p-3 text-center"><button type="button" class="btn" data-cus="mais">Mostrar mais (${f0(rows.length - UI.lim)})</button></div>` : ""}\n      ${!rows.length ? '<div class="p-4 text-sm muted">Nenhum produto.</div>' : ""}</div></div>`;
    return `<div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">\n        ${kpi("Produtos", f0(I.prod.length), `${f0(linhas.size)} linha${linhas.size === 1 ? "" : "s"}`)}\n        ${kpi("Matérias-primas", f0(I.mp.size), `${f0(I.uso.size)} nos produtos`)}\n        ${kpi("Com preço de venda", f0(comPv.length), "", "--accent")}\n        ${kpi("Abaixo da margem", f0(abaixo), `meta ${fP(par.ml)}`, abaixo ? "--warn" : "", "Produtos com preço de venda e margem líquida abaixo da meta da Precificação")}\n      </div>\n      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">${lista}${sel ? rFicha(sel, I) : `<div class="card p-6 text-sm muted">Escolha um produto.</div>`}</div>`;
  }
  const faltaCL = I => I.prod.length ? [ ...checkList().keys() ].filter(k => !I.porId.has("p|CL-" + slug(k))).length : 0;
  function rFicha(p, I) {
    const par = I.par, C = custo(p, I), sug = precoSug(C.total, par), mg = margem(p.pv, C.total, par), e = ed(), D = dis();
    const linhaIt = (x, i) => {
      if (x.ggf) return `<tr><td><b>GGF</b></td><td class="r"><input class="ctl num r" style="width:84px" data-cusit="g" data-i="${i}" data-k="g${i}" value="${fIn((+x.it.g || 0) * 100)}"${D} aria-label="GGF %" title="% da soma dos itens">%</td><td></td><td class="r num">${fR4(x.v)}</td><td>${e ? `<button type="button" class="btn" data-custira="${i}" aria-label="Tirar">×</button>` : ""}</td></tr>`;
      return `<tr>\n        <td><input class="ctl" style="min-width:190px;width:100%" list="cusMpLista" data-cusit="n" data-i="${i}" data-k="n${i}" value="${esc(x.it.n)}"${D} aria-label="Item"${x.it.o ? ` title="${esc(x.it.o)}"` : ""}>${x.m || x.cl ? `<div class="text-[11px] muted mt-0.5">${[ x.m ? "matéria-prima" : "", x.cl ? `check list: ${esc(x.cl.nome)}${x.cl.qtd != null ? " · " + esc(nf6.format(Math.round(x.cl.qtd * 1e3) / 1e3)) + " " + esc(x.cl.un || "") : ""}` : "" ].filter(Boolean).join(" · ")}</div>` : ""}</td>\n        <td class="r">${x.m ? `<span class="num" title="Custo unitário da matéria-prima">${fR4(x.cu)}</span>` : `<input class="ctl num r" style="width:100px" data-cusit="cu" data-i="${i}" data-k="cu${i}" value="${fIn(x.cu)}"${D} aria-label="Custo unitário">`}</td>\n        <td class="r"><input class="ctl num r" style="width:96px" data-cusit="c" data-i="${i}" data-k="c${i}" value="${fIn(Math.round(x.c * 1e6) / 1e6)}"${D} aria-label="Consumo" title="${x.cl && x.cl.qtd > 0 ? `Quantidade da matéria-prima em uma unidade do produto = ${esc(x.cl.nome)} do check list × ${esc(nf6.format(+x.it.f || 0))}` : "Quantidade da matéria-prima em uma unidade do produto"}"></td>\n        <td class="r num">${fR4(x.v)}</td>\n        <td>${e ? `<button type="button" class="btn" data-custira="${i}" aria-label="Tirar">×</button>` : ""}</td></tr>`;
    };
    const temGGF = C.L.some(x => x.ggf);
    return `<div class="card p-5 min-w-0">\n      <div class="flex flex-wrap items-start gap-3">\n        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 min-w-0">\n          ${lbl("Produto", `<input class="ctl" data-cusp="modelo" data-k="modelo" value="${esc(p.modelo)}" maxlength="120"${D}>`)}\n          ${lbl("Linha", `<input class="ctl" list="cusLinhas" data-cusp="linha" data-k="linha" value="${esc(p.linha)}" maxlength="80"${D}>`)}\n        </div>\n        <button type="button" class="btn" data-cus="fechar" aria-label="Fechar a ficha">×</button>\n      </div>\n      ${p.cl ? `<div class="text-xs mt-2"><a href="#ops/ops-comp" style="color:var(--accent)"${p.origem ? ` title="Preços e consumos de partida: ${esc(p.origem)}"` : ""}>Check list da caixinha</a>${checkList().has(p.cl) ? "" : ' <span style="color:var(--warn)">· caixinha fora do check list</span>'}</div>` : ""}\n      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">\n        <div><div class="text-[11px] muted">Custo</div><div class="text-xl font-bold num">${fR(C.total)}</div><div class="text-[11px] muted">GGF ${fR(C.ggf)}</div></div>\n        <div title="Custo ÷ (1 − impostos − despesas − comissão − frete − margem)"><div class="text-[11px] muted">Preço sugerido</div><div class="text-xl font-bold num">${fR(sug)}</div><div class="text-[11px] muted">margem ${fP(par.ml)}</div></div>\n        ${lbl("Preço de venda", `<input class="ctl num" data-cusp="pv" data-k="pv" value="${p.pv > 0 ? fIn(p.pv) : ""}" placeholder="R$"${D}>`)}\n        <div${mg ? ` title="Markup ${nf2.format(mg.markup || 0)}"` : ""}><div class="text-[11px] muted">Margem líquida</div><div class="text-xl font-bold num"${mg ? ` style="color:var(${corMg(mg, par)})"` : ""}>${mg ? fP(mg.pct) : "–"}</div><div class="text-[11px] muted">${mg ? fR(mg.ml) + " por unidade" : ""}</div></div>\n      </div>\n      <div class="tblwrap mt-4" style="max-height:none"><table class="dt"><thead><tr><th>Item</th><th class="r">Custo unitário</th><th class="r" title="Quantidade da matéria-prima em uma unidade do produto">Consumo</th><th class="r">Custo</th><th></th></tr></thead>\n        <tbody>${C.L.map(linhaIt).join("")}</tbody>\n        <tfoot><tr><td><b>Total</b></td><td></td><td></td><td class="r num"><b>${fR4(C.total)}</b></td><td></td></tr></tfoot></table></div>\n      ${e ? `<div class="flex flex-wrap gap-2 mt-3">\n        <button type="button" class="btn" data-cus="addItem">+ Item</button>\n        ${temGGF ? "" : '<button type="button" class="btn" data-cus="addGGF">+ GGF</button>'}\n        <span class="flex-1"></span>\n        <button type="button" class="btn" data-cus="duplicar">Duplicar</button>\n        <button type="button" class="btn" data-cus="excluir">Excluir</button></div>` : ""}\n      <div class="text-[11px] muted mt-3"${p.por ? ` title="${esc(curto(p.por))}"` : ""}>${p.em ? `Alterado em ${tsTxt(p.em).slice(0, 10)}` : ""}</div>\n      <datalist id="cusMpLista">${[ ...I.mp.values() ].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")).map(m => `<option value="${esc(m.nome)}"></option>`).join("")}</datalist>\n      <datalist id="cusLinhas">${[ ...new Set(I.prod.map(x => x.linha)) ].sort().map(l => `<option value="${esc(l)}"></option>`).join("")}</datalist>\n    </div>`;
  }
  function rMP(I) {
    const q = N(UI.mpq), k = UI.mpOrd, d = UI.mpDir;
    const rows = [ ...I.mp.values() ].filter(m => casa(N(m.nome + " " + (m.forn || "") + " " + (m.un || "")), q));
    rows.sort((a, b) => k === "nome" ? d * a.nome.localeCompare(b.nome, "pt-BR", {
      numeric: true
    }) : k === "uso" ? d * ((I.uso.get(a.id) || 0) - (I.uso.get(b.id) || 0)) : k === "em" ? d * ((a.em || 0) - (b.em || 0)) : d * ((+a[k] || 0) - (+b[k] || 0)));
    const D = dis(), semUso = [ ...I.mp.keys() ].filter(id => !I.uso.get(id)).length;
    return `<div class="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">\n        ${kpi("Matérias-primas", f0(I.mp.size))}\n        ${kpi("Usadas nos produtos", f0(I.uso.size), "", "--accent")}\n        ${kpi("Sem uso", f0(semUso))}\n      </div>\n      <div class="card p-5">\n        <div class="flex flex-wrap items-center gap-2">\n          <h2 class="font-semibold mr-auto">Matérias-primas <span class="muted font-normal text-sm">${f0(rows.length)}</span></h2>\n          <input class="ctl" type="search" placeholder="Buscar" value="${esc(UI.mpq)}" data-cusmpbusca data-k="mpbusca" aria-label="Buscar matéria-prima" style="min-width:180px">\n          ${ed() ? '<button type="button" class="btn" data-cus="novaMP">Nova matéria-prima</button>' : ""}\n        </div>\n        <div class="tblwrap mt-3" style="max-height:72vh" data-rolagem="mp"><table class="dt"><thead><tr>\n          ${th("nome", "Matéria-prima", k, d, "cusmpord")}<th>Unidade</th>${th("preco", "Preço de compra", k, d, "cusmpord", "r")}${th("qtd", "Qtd por compra", k, d, "cusmpord", "r")}${th("cu", "Custo unitário", k, d, "cusmpord", "r")}<th>Fornecedor</th>${th("uso", "Produtos", k, d, "cusmpord", "r")}${th("em", "Alterado", k, d, "cusmpord")}<th></th>\n        </tr></thead><tbody>\n        ${rows.slice(0, UI.mpLim).map(m => {
      const id = esc(m.id), u = I.uso.get(m.id) || 0;
      return `<tr>\n          <td><input class="ctl" style="min-width:220px;width:100%" data-cusmp="nome" data-id="${id}" data-k="mn${id}" value="${esc(m.nome)}" maxlength="120"${D} aria-label="Matéria-prima"></td>\n          <td><input class="ctl" style="width:150px" data-cusmp="un" data-id="${id}" data-k="mu${id}" value="${esc(m.un || "")}" maxlength="80"${D} aria-label="Unidade"></td>\n          <td class="r"><input class="ctl num r" style="width:100px" data-cusmp="preco" data-id="${id}" data-k="mp${id}" value="${fIn(m.preco)}"${D} aria-label="Preço de compra" title="Valor com frete e IPI"></td>\n          <td class="r"><input class="ctl num r" style="width:84px" data-cusmp="qtd" data-id="${id}" data-k="mq${id}" value="${fIn(m.qtd)}"${D} aria-label="Quantidade por compra"></td>\n          <td class="r"><input class="ctl num r" style="width:100px" data-cusmp="cu" data-id="${id}" data-k="mc${id}" value="${fIn(m.cu)}"${D} aria-label="Custo unitário" title="Preço de compra ÷ quantidade"></td>\n          <td><input class="ctl" style="width:130px" data-cusmp="forn" data-id="${id}" data-k="mf${id}" value="${esc(m.forn || "")}" maxlength="60"${D} aria-label="Fornecedor"></td>\n          <td class="r num">${u ? `<button type="button" class="btn" style="min-height:28px;padding:2px 10px" data-cusmpver="${id}" title="Ver os produtos">${f0(u)}</button>` : '<span class="muted">0</span>'}</td>\n          <td class="text-xs muted" style="white-space:nowrap"${m.por ? ` title="${esc(curto(m.por))}"` : ""}>${m.em ? tsTxt(m.em) : ""}</td>\n          <td>${ed() && !u ? `<button type="button" class="btn" data-cusmpdel="${id}" aria-label="Excluir">×</button>` : ""}</td></tr>`;
    }).join("")}\n        </tbody></table>\n        ${rows.length > UI.mpLim ? `<div class="p-3 text-center"><button type="button" class="btn" data-cus="maisMP">Mostrar mais (${f0(rows.length - UI.mpLim)})</button></div>` : ""}</div>\n      </div>`;
  }
  function rPar(I) {
    const par = I.par, D = dis(), soma = deducoes(par) + par.ml, div = 1 - soma;
    return `<div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start">\n      <div class="card p-5"><h2 class="font-semibold">Precificação</h2>\n        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">\n          ${PAR_ROT.map(([k, t]) => lbl(t + " (%)", `<input class="ctl num" data-cuspar="${k}" data-k="par${k}" value="${fIn(par[k] * 100)}"${D}>`)).join("")}\n        </div></div>\n      <div class="grid grid-cols-2 gap-4">\n        ${kpi("Deduções", fP(deducoes(par)), "", "", "Impostos + despesas + comissão + frete")}\n        ${kpi("Com a margem", fP(soma), "", soma >= 1 ? "--critical" : "")}\n        ${kpi("Fator", div > 0 ? nf4.format(1 / div) : "–", "", "--accent", "Preço sugerido ÷ custo = 1 ÷ (1 − deduções − margem)")}\n        ${kpi("Produtos", f0(I.prod.length))}\n      </div></div>`;
  }
  const acao = t => "Custos: " + t;
  function mudarProd(id, fn, txt) {
    return salvarDoc(id, P => {
      if (!P.linha && !P.modelo) throw new Error("produto não encontrado");
      return fn(P);
    }, acao(txt));
  }
  function ligar(el) {
    if (el.dataset.cusOk) return;
    el.dataset.cusOk = "1";
    document.addEventListener("pointerdown", () => {
      ponteiro = true;
      ultimaAcao = Date.now();
    }, true);
    document.addEventListener("pointerup", () => {
      ponteiro = false;
      ultimaAcao = Date.now();
    }, true);
    document.addEventListener("keydown", () => {
      ultimaAcao = Date.now();
    }, true);
    const fazer = (fn, depois, unico) => {
      if (unico && ocupado) return;
      fila = fila.then(async () => {
        ocupado = true;
        try {
          await fn();
        } catch (e) {
          mostrarErro(e);
        } finally {
          ocupado = false;
        }
        if (depois !== false) quandoSoltar(render);
      });
    };
    el.addEventListener("click", e => {
      const tr = e.target.closest("tr[data-cussel]");
      if (tr && !e.target.closest("input, button, a")) {
        UI.sel = tr.dataset.cussel;
        ls.set("sel", UI.sel);
        render();
        return;
      }
      const b = e.target.closest("button");
      if (!b || !el.contains(b) || b.disabled) return;
      const d = b.dataset, I = indice(), P = I.porId.get(UI.sel);
      if (d.cusord) {
        if (UI.ord === d.cusord) UI.dir = -UI.dir; else {
          UI.ord = d.cusord;
          UI.dir = d.cusord === "produto" ? 1 : -1;
        }
        render();
        return;
      }
      if (d.cusmpord) {
        if (UI.mpOrd === d.cusmpord) UI.mpDir = -UI.mpDir; else {
          UI.mpOrd = d.cusmpord;
          UI.mpDir = d.cusmpord === "nome" ? 1 : -1;
        }
        render();
        return;
      }
      if (d.cusmpver) {
        UI.mpFil = d.cusmpver;
        UI.q = "";
        UI.linha = "";
        UI.lim = 300;
        location.hash = "#custos/cus";
        return;
      }
      if (d.cusmpfil != null) {
        UI.mpFil = "";
        render();
        return;
      }
      if (d.custira != null && P) {
        const i = +d.custira;
        fazer(() => mudarProd(P.id, X => {
          X.itens = (X.itens || []).filter((_, j) => j !== i);
        }, `tirou um item de ${P.modelo}`));
        return;
      }
      if (d.cusmpdel) {
        const m = I.mp.get(d.cusmpdel);
        if (!m) return;
        fazer(() => {
          if (I.uso.get(m.id)) throw new Error("a matéria-prima está em produtos");
          if (!confirm(`Excluir ${m.nome}?`)) return;
          return gravar([ {
            id: m.id,
            del: true
          } ], acao("excluiu a matéria-prima " + m.nome));
        });
        return;
      }
      switch (d.cus) {
       case "exportar":
        fazer(exportar, false);
        return;

       case "checklist":
        fazer(montarPeloCheckList, true, true);
        return;

       case "mais":
        UI.lim += 300;
        render();
        return;

       case "maisMP":
        UI.mpLim += 300;
        render();
        return;

       case "fechar":
        UI.sel = "";
        ls.set("sel", "");
        render();
        return;

       case "novo":
        fazer(async () => {
          const id = "p|" + uid();
          await salvarDoc(id, X => {
            X.linha = UI.linha || "NOVOS";
            X.modelo = "Novo produto";
            X.itens = [ {
              n: "",
              cu: 0,
              c: 1
            } ];
          }, acao("novo produto"));
          UI.sel = id;
          ls.set("sel", id);
        }, true, true);
        return;

       case "duplicar":
        if (P) fazer(async () => {
          const id = "p|" + uid();
          await salvarDoc(id, X => {
            X.linha = P.linha;
            X.modelo = (P.modelo + " (cópia)").slice(0, 120);
            X.itens = clone(P.itens || []);
            if (P.pv > 0) X.pv = P.pv;
          }, acao("duplicou " + P.modelo));
          UI.sel = id;
          ls.set("sel", id);
        }, true, true);
        return;

       case "excluir":
        if (P) fazer(async () => {
          if (!confirm(`Excluir ${P.modelo} (${P.linha})?`)) return;
          await gravar([ {
            id: P.id,
            del: true
          } ], acao("excluiu " + P.modelo));
          UI.sel = "";
        });
        return;

       case "addItem":
        if (P) fazer(() => mudarProd(P.id, X => {
          const it = X.itens || (X.itens = []);
          const g = it.findIndex(ehGGF);
          it.splice(g >= 0 ? g : it.length, 0, {
            n: "",
            cu: 0,
            c: 1
          });
        }, `item novo em ${P.modelo}`));
        return;

       case "addGGF":
        if (P) fazer(() => mudarProd(P.id, X => {
          (X.itens || (X.itens = [])).push({
            n: "GGF",
            g: .07
          });
        }, `GGF em ${P.modelo}`));
        return;

       case "novaMP":
        fazer(async () => {
          const id = "mp|" + uid();
          await salvarDoc(id, X => {
            X.nome = "Nova matéria-prima";
            X.un = "";
            X.preco = null;
            X.qtd = null;
            X.cu = 0;
            X.forn = "";
          }, acao("nova matéria-prima"));
          UI.mpq = "";
          UI.mpOrd = "em";
          UI.mpDir = -1;
        }, true, true);
        return;
      }
    });
    el.addEventListener("change", e => {
      const x = e.target, d = x.dataset, I = indice(), P = I.porId.get(UI.sel), v = x.value;
      if (d.cusarq != null) {
        const f = x.files && x.files[0];
        x.value = "";
        if (f) fazer(() => importar(f), true, true);
        return;
      }
      if (d.cusset === "linha") {
        UI.linha = v;
        ls.set("linha", v);
        UI.lim = 300;
        render();
        return;
      }
      if (d.cusp && P) {
        const k = d.cusp;
        fazer(() => mudarProd(P.id, X => {
          if (k === "pv") {
            const n = num(v);
            if (v.trim() && !(n >= 0)) throw new Error("preço de venda inválido");
            if (!v.trim() || !n) delete X.pv; else X.pv = n;
            return;
          }
          const t = v.replace(/\s+/g, " ").trim();
          if (!t) throw new Error(k === "linha" ? "informe a linha" : "informe o nome do produto");
          if (t === X[k]) return false;
          X[k] = t;
        }, `alterou ${P.modelo}`));
        return;
      }
      if (d.cusit && P) {
        const i = +d.i, k = d.cusit;
        fazer(() => mudarProd(P.id, X => {
          const it = (X.itens || [])[i];
          if (!it) return false;
          if (k === "n") {
            const t = v.replace(/\s+/g, " ").trim(), m = I.mpNome.get(N(t));
            it.n = m ? m.nome : t;
            if (m) {
              it.mp = m.id;
              it.cu = +m.cu || 0;
            } else {
              if (it.mp) {
                const a = I.mp.get(it.mp);
                if (a) it.cu = +a.cu || 0;
              }
              delete it.mp;
            }
            return;
          }
          const n = num(v);
          if (!isFinite(n) || n < 0) throw new Error("número inválido");
          if (k === "g") it.g = n / 100; else it[k] = n;
          if (k === "c" && it.cl) {
            const l = linhaCL(X, it);
            if (l && l.qtd > 0 && !l.nao) it.f = n / l.qtd;
          }
        }, `alterou ${P.modelo}`));
        return;
      }
      if (d.cusmp) {
        const id = d.id, k = d.cusmp, m0 = I.mp.get(id);
        if (!m0) return;
        fazer(() => salvarDoc(id, M => {
          if ([ "nome", "un", "forn" ].includes(k)) {
            const t = v.replace(/\s+/g, " ").trim();
            if (k === "nome" && !t) throw new Error("informe o nome da matéria-prima");
            if (t === (M[k] || "")) return false;
            M[k] = t;
            return;
          }
          const n = v.trim() ? num(v) : null;
          if (n != null && (!isFinite(n) || n < 0)) throw new Error("número inválido");
          if (k === "cu") {
            if (n == null) throw new Error("informe o custo unitário");
            M.cu = n;
            return;
          }
          M[k] = n;
          if (M.preco > 0 && M.qtd > 0) M.cu = M.preco / M.qtd;
        }, acao("alterou a matéria-prima " + m0.nome)));
        return;
      }
      if (d.cuspar) {
        const k = d.cuspar, n = num(v);
        fazer(() => {
          if (!isFinite(n) || n < 0 || n >= 100) throw new Error("percentual inválido");
          return salvarDoc("par", X => {
            Object.keys(PAR0).forEach(c => {
              if (X[c] == null) X[c] = I.par[c];
            });
            X[k] = n / 100;
          }, acao("alterou a precificação"));
        });
      }
    });
    el.addEventListener("input", e => {
      const x = e.target, d = x.dataset;
      if (d.cusbusca != null) {
        UI.q = x.value;
        UI.lim = 300;
        clearTimeout(tmBusca);
        tmBusca = setTimeout(() => render(), 250);
        return;
      }
      if (d.cusmpbusca != null) {
        UI.mpq = x.value;
        UI.mpLim = 300;
        clearTimeout(tmBusca);
        tmBusca = setTimeout(() => render(), 250);
      }
    });
    el.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      const x = e.target;
      if (x.tagName === "INPUT" && x.type !== "search" && x.type !== "file") {
        e.preventDefault();
        x.blur();
      }
    });
  }
  function quandoSoltar(fn) {
    if (!ponteiro) {
      fn();
      return;
    }
    const f = () => {
      document.removeEventListener("pointerup", f, true);
      setTimeout(fn, 60);
    };
    document.addEventListener("pointerup", f, true);
  }
  function agendar() {
    clearTimeout(tmR);
    tmR = setTimeout(function f() {
      if (!RAIZ || RAIZ.offsetParent === null) return;
      if (ponteiro || ocupado || Date.now() - ultimaAcao < 2500) {
        tmR = setTimeout(f, 1e3);
        return;
      }
      render();
    }, 400);
  }
  if (BANCO) BANCO.aoMudar(lojas => {
    if (!lojas || !lojas.has) return;
    if (lojas.has(LOJA)) {
      ver++;
      agendar();
    } else if (lojas.has("cfg")) {
      CLC = null;
      agendar();
    }
  });
  return {
    render: render,
    pronto: pronto,
    importar: importar,
    montarPeloCheckList: montarPeloCheckList,
    _t: {
      UI: UI,
      indice: indice,
      custo: custo,
      consumo: consumo,
      checkList: checkList,
      montarCL: montarCL,
      precoSug: precoSug,
      margem: margem,
      lerCustos: lerCustos,
      num: num
    }
  };
}();