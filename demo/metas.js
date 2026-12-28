"use strict";

window.DDMet = function() {
  const BANCO = window.DDBanco || null;
  const LOJA = "met", DB_NOME = "pcpdemo_met";
  const FUN = {
    cola: {
      nome: "Colagem",
      un: "pétalas",
      un1: "pétala",
      pes: "Na colagem",
      cad: [ "Colagem de papéis", "Colagem de papeis", "Colagem" ],
      cor: "--neutral"
    },
    friso: {
      nome: "Friso",
      un: "batidas",
      un1: "batida",
      pes: "Frisadores",
      cad: [ "Fresadora", "Frisadora", "Frisador" ],
      cor: "--s1"
    },
    emb: {
      nome: "Embalagem",
      un: "caixas",
      un1: "caixa",
      pes: "Embaladoras",
      cad: [ "Embaladora", "Embalagem" ],
      cor: "--s3"
    },
    dobra: {
      nome: "Dobra da caixa de acetato",
      curto: "Dobra da caixa",
      un: "caixas de acetato",
      un1: "caixa de acetato",
      pes: "Na dobra",
      cad: [ "Dobra de caixas", "Dobra" ],
      cor: "--s2"
    },
    mont: {
      nome: "Montagem",
      un: "forminhas",
      un1: "forminha",
      pes: "Montadoras",
      cad: [],
      cor: "--s4"
    }
  };
  const FUNS = [ "cola", "friso", "mont", "emb", "dobra" ];
  const G0 = {
    min: 480,
    apr: 80,
    res: 5
  };
  const semAcento = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const N = s => semAcento(s).toUpperCase().replace(/\s+/g, " ").trim();
  const slug = s => N(s).replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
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
  const nf1 = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  const nf2 = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const ok = v => v != null && isFinite(v);
  const f0 = v => ok(v) ? nf0.format(Math.round(v)) : "–";
  const f1 = v => ok(v) ? nf1.format(v) : "–";
  const f2 = v => ok(v) ? nf2.format(v) : "–";
  const fPct = v => ok(v) ? nf0.format(Math.round(v * 100)) + "%" : "–";
  const fIn = v => ok(v) && v !== "" ? String(Math.round(v * 1e3) / 1e3).replace(".", ",") : "";
  const p2 = n => String(n).padStart(2, "0");
  const isoDe = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const hojeISO = () => isoDe(new Date);
  const brData = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
  const clone = o => JSON.parse(JSON.stringify(o));
  const fTempo = s => {
    if (!ok(s)) return "–";
    const m = Math.floor(s / 60), r = s - m * 60;
    return m ? `${m}:${p2(Math.floor(r))}` : nf1.format(r) + " s";
  };
  const fCron = ms => {
    const s = ms / 1e3, m = Math.floor(s / 60), r = s - m * 60;
    return `${p2(m)}:${p2(Math.floor(r))},${Math.floor(r % 1 * 10)}`;
  };
  function num(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    let s = String(v ?? "").trim().replace(/\s/g, "").replace(/%$/, "");
    if (!s) return NaN;
    if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) return +s.replace(/\./g, "");
    if (/^-?\d+(\.\d+)?$/.test(s)) return +s;
    if (/,/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN;
  }
  function lerTempo(v) {
    const s = String(v ?? "").trim().replace(/\s*s$/i, "");
    if (!s) return NaN;
    const m = /^(\d+):(\d{1,2}(?:[.,]\d+)?)$/.exec(s);
    if (m) {
      const sg = num(m[2]);
      return sg < 60 ? +m[1] * 60 + sg : NaN;
    }
    return num(s);
  }
  const ls = {
    get(k, d) {
      try {
        const v = localStorage.getItem("pcpdemo.met." + k);
        return v == null ? d : v;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("pcpdemo.met." + k, v);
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
    const msg = t === "conflito" ? "Outra pessoa alterou isto agora mesmo. A tela foi atualizada: confira e faça de novo." : t === "offline" ? "Sem conexão com o banco compartilhado: nada foi gravado." : t === "sessao" ? "O seu login expirou: nada foi gravado. Recarregue a página (F5)." : t === "permissao" ? "O seu perfil não permite isso." : String(e && e.message || e);
    console.error(e);
    alert("Erro: " + msg);
  }
  const nivel = () => BANCO ? BANCO.nivel("met") : 2;
  const ed = () => nivel() >= 2;
  const comp = () => !!(BANCO && BANCO.modo() === "compartilhado");
  const eu = () => comp() ? BANCO.estado().email : "";
  let LOCAL = new Map, carregado = false, carregando = null, ver = 1;
  function abrirLocal() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB_NOME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("docs", {
        keyPath: "k"
      });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error("banco das metas bloqueado (feche as outras abas do site e recarregue)"));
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
        console.error("metas (cópia local):", e);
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
        await BANCO.gravar(lista.map(d => d.del ? {
          loja: LOJA,
          id: d.id,
          del: true
        } : {
          loja: LOJA,
          id: d.id,
          dados: d.dados
        }), {
          acao: acao || "Metas"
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
    const porId = new Map, tomadas = [], modelos = new Map;
    let geral = null;
    for (const d of docs()) {
      if (!d || typeof d.id !== "string") continue;
      porId.set(d.id, d);
      if (d.id.startsWith("t|")) tomadas.push(d); else if (d.id.startsWith("p|")) modelos.set(d.id, d); else if (d.id === "g") geral = d;
    }
    tomadas.sort((a, b) => (b.data || "").localeCompare(a.data || "") || (b.em || 0) - (a.em || 0));
    IDX = {
      porId: porId,
      tomadas: tomadas,
      modelos: modelos,
      geral: geral
    };
    IDXver = ver;
    return IDX;
  }
  const CAD = () => window.CADASTRO_PCP || {};
  const cfgOps = () => {
    try {
      const T = window.DDOps && window.DDOps._t;
      return T && T.DB && T.DB.cfg || {};
    } catch (e) {
      return {};
    }
  };
  function listaModelos() {
    const vistos = new Set, L = [];
    for (const r of CAD().metaMesa || []) {
      const k = N(r.modelo);
      if (!r.modelo || vistos.has(k)) continue;
      vistos.add(k);
      L.push(r);
    }
    return L;
  }
  const linhaDe = modelo => listaModelos().find(r => N(r.modelo) === N(modelo)) || null;
  function metaMont(r) {
    const h = (((cfgOps().metaMontadora || {}).modelos || {})[N(r.modelo)] || {}).hist || [];
    const hoje = hojeISO(), e = h.filter(x => x.desde <= hoje).sort((a, b) => a.desde.localeCompare(b.desde) || (a.em || 0) - (b.em || 0)).pop();
    if (e && +e.v > 0) return +e.v;
    if (+r.metaInd > 0) return +r.metaInd;
    return +r.meta > 0 && +r.montadoras > 0 && +r.pessoas > 0 ? r.meta * r.pessoas / r.montadoras : null;
  }
  function metaDaMesa(r) {
    if (!r) return {
      cx: null,
      txt: ""
    };
    const mm = metaMont(r);
    if (+r.montadoras > 0 && mm > 0) return {
      cx: r.montadoras * mm,
      txt: `${f0(r.montadoras)} montadoras × ${f1(mm)} cx`
    };
    if (+r.pessoas > 0 && +r.meta > 0) return {
      cx: r.pessoas * r.meta,
      txt: `${f1(r.pessoas)} pessoas × ${f1(r.meta)} cx`
    };
    return {
      cx: null,
      txt: ""
    };
  }
  function unCaixa(modelo) {
    const L = CAD().metaModelos || [], m = N(modelo);
    const r = L.find(o => N(o.modelo) === m) || L.filter(o => m.startsWith(N(o.modelo) + " ")).sort((a, b) => b.modelo.length - a.modelo.length)[0];
    if (r && +r.unCaixa > 0) return +r.unCaixa;
    const n = /(\d+)\s*$/.exec(modelo || "");
    return n ? +n[1] : null;
  }
  function petalasDe(modelo) {
    const C = CAD(), m = N(modelo), mp = (C.modeloParaItem || []).find(o => N(o.modelo) === m);
    const it = (C.itensCorte || []).find(i => mp ? N(i.item) === N(mp.item) : N(i.item).startsWith(m + " ") || N(i.item) === m);
    return it && +it.petalasPorForminha > 0 ? +it.petalasPorForminha : null;
  }
  function pessoasPadrao(r, f) {
    if (!r) return null;
    if (f === "mont") return +r.montadoras > 0 ? +r.montadoras : null;
    const F = r.funcoes || {};
    for (const k of FUN[f].cad) if (+F[k] > 0) return +F[k];
    return null;
  }
  function nomesPessoas() {
    try {
      return ((cfgOps().colaboradores || {}).lista || []).filter(p => p.ativo !== false).map(p => p.nome).filter(Boolean).sort((a, b) => a.localeCompare(b, "pt-BR"));
    } catch (e) {
      return [];
    }
  }
  function geral(I) {
    const g = (I || indice()).geral || {}, jor = +(cfgOps().jornada || {}).min || G0.min;
    return {
      min: +g.min > 0 ? +g.min : jor,
      apr: +g.apr > 0 ? +g.apr : G0.apr,
      res: g.res != null && +g.res >= 0 ? +g.res : G0.res,
      jor: jor,
      salvo: !!(I || indice()).geral
    };
  }
  const parModelo = (I, modelo) => (I || indice()).modelos.get("p|" + slug(modelo)) || {};
  function estat(I, f, modelo) {
    const L = I.tomadas.filter(t => t.fun === f && N(t.modelo) === N(modelo) && t.qtd > 0 && t.seg > 0);
    const q = L.reduce((a, t) => a + t.qtd, 0), s = L.reduce((a, t) => a + t.seg, 0);
    const v = L.flatMap(t => Array.isArray(t.voltas) ? t.voltas : []).filter(x => x > 0);
    return {
      n: L.length,
      q: q,
      s: s,
      por: q > 0 ? s / q : null,
      vMin: v.length ? Math.min(...v) : null,
      vMax: v.length ? Math.max(...v) : null
    };
  }
  function calc(I, r, f) {
    const G = geral(I), P = parModelo(I, r.modelo), mesa = metaDaMesa(r);
    const fpc = +P.fpc > 0 ? +P.fpc : unCaixa(r.modelo), fpb = +P.fpb > 0 ? +P.fpb : null, dpc = +P.dpc > 0 ? +P.dpc : 1, ppfPad = petalasDe(r.modelo), ppf = +P.ppf > 0 ? +P.ppf : ppfPad;
    const u = f === "friso" ? fpc > 0 && fpb > 0 ? fpc / fpb : null : f === "cola" ? fpc > 0 && ppf > 0 ? fpc * ppf : null : f === "mont" ? fpc > 0 ? fpc : null : f === "dobra" ? dpc : 1;
    const pesSalvo = P.pes && +P.pes[f] > 0 ? +P.pes[f] : null, pesPad = pessoasPadrao(r, f), pes = pesSalvo || pesPad;
    const E = estat(I, f, r.modelo), util = G.min * 60 * G.apr / 100;
    const cap = E.por > 0 ? util / E.por : null;
    const nec = mesa.cx > 0 && u > 0 ? mesa.cx * u * (f === "dobra" ? 1 + G.res / 100 : 1) : null;
    const metaP = nec != null && pes > 0 ? nec / pes : null;
    return {
      f: f,
      r: r,
      mesa: mesa,
      fpc: fpc,
      fpb: fpb,
      dpc: dpc,
      ppf: ppf,
      ppfPad: ppfPad,
      u: u,
      pes: pes,
      pesPad: pesPad,
      pesSalvo: pesSalvo,
      E: E,
      util: util,
      cap: cap,
      nec: nec,
      metaP: metaP,
      occ: metaP != null && cap > 0 ? metaP / cap : null,
      precisa: nec != null && cap > 0 ? nec / cap : null,
      segCx: E.por != null && u > 0 ? E.por * u : null,
      capCx: cap != null && u > 0 ? cap / u : null,
      metaCx: metaP != null && u > 0 ? metaP / u : null
    };
  }
  const corOcc = o => !ok(o) ? "" : o > 1.0001 ? "--critical" : o >= .85 ? "--good" : "--warn";
  const CR = {
    fun: ls.get("fun", "friso"),
    modelo: ls.get("modelo", ""),
    mesa: ls.get("mesa", ""),
    pessoa: "",
    rodando: false,
    t0: 0,
    acum: 0,
    voltas: [],
    ult: 0,
    qtd: 0,
    fQtd: "",
    fTempo: "",
    obs: ""
  };
  const decorrido = () => CR.acum + (CR.rodando ? performance.now() - CR.t0 : 0);
  let tick = null;
  function pintarCron() {
    if (!RAIZ) return;
    const t = RAIZ.querySelector("[data-metcro-tempo]");
    if (t) t.textContent = fCron(decorrido());
    const q = RAIZ.querySelector("[data-metcro-qtd]");
    if (q) q.textContent = f0(CR.qtd);
    const c = RAIZ.querySelector("[data-metcro-ciclo]");
    if (c) {
      const v = CR.voltas;
      c.textContent = v.length ? f2(v[v.length - 1]) + " s" : "–";
    }
    const m = RAIZ.querySelector("[data-metcro-media]");
    if (m) m.textContent = CR.qtd ? f2(decorrido() / 1e3 / CR.qtd) + " s" : "–";
  }
  function ligarTick() {
    if (!tick) tick = setInterval(() => {
      if (!CR.rodando) {
        clearInterval(tick);
        tick = null;
      }
      pintarCron();
    }, 100);
  }
  function iniciar() {
    if (CR.rodando) return;
    CR.rodando = true;
    CR.t0 = performance.now();
    if (!CR.ult) CR.ult = CR.t0; else CR.ult = CR.t0 - (CR.pausaDesdeUlt || 0);
    ligarTick();
  }
  function parar() {
    if (!CR.rodando) return;
    const agora = performance.now();
    CR.acum += agora - CR.t0;
    CR.rodando = false;
    CR.pausaDesdeUlt = agora - CR.ult;
    CR.fQtd = CR.qtd ? String(CR.qtd) : CR.fQtd;
    const sg = CR.acum / 1e3, rs = Math.min(59, Math.round(sg % 60));
    CR.fTempo = sg < 60 ? nf1.format(sg) : `${Math.floor(sg / 60)}:${p2(rs)}`;
  }
  function mais1() {
    if (!CR.rodando) {
      iniciar();
      return;
    }
    const agora = performance.now();
    CR.voltas.push(Math.round((agora - CR.ult) / 10) / 100);
    CR.ult = agora;
    CR.qtd++;
    if (CR.voltas.length > 2e3) CR.voltas.shift();
    pintarCron();
  }
  function zerar() {
    CR.rodando = false;
    CR.t0 = 0;
    CR.acum = 0;
    CR.voltas = [];
    CR.ult = 0;
    CR.qtd = 0;
    CR.fQtd = "";
    CR.fTempo = "";
    CR.obs = "";
    CR.pausaDesdeUlt = 0;
  }
  async function salvarTomada() {
    if (!ed()) throw Object.assign(new Error("permissão"), {
      tipo: "permissao"
    });
    if (CR.rodando) parar();
    const qtd = num(CR.fQtd !== "" ? CR.fQtd : CR.qtd), seg = CR.fTempo !== "" ? lerTempo(CR.fTempo) : CR.acum / 1e3;
    if (!FUN[CR.fun]) throw new Error("escolha a função");
    if (!CR.modelo) throw new Error("escolha o modelo");
    if (!(qtd > 0)) throw new Error(`informe quantas ${FUN[CR.fun].un} foram contadas`);
    if (!(seg > 0)) throw new Error("informe o tempo (ex.: 2:30 ou 150)");
    const id = "t|" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), agora = Date.now();
    const D = {
      id: id,
      data: hojeISO(),
      fun: CR.fun,
      modelo: CR.modelo,
      mesa: CR.mesa || "",
      pessoa: String(CR.pessoa || "").trim().slice(0, 80),
      qtd: qtd,
      seg: Math.round(seg * 100) / 100,
      obs: String(CR.obs || "").trim().slice(0, 300),
      criadoEm: agora,
      criadoPor: eu(),
      em: agora,
      por: eu()
    };
    const somaV = CR.voltas.reduce((a, x) => a + x, 0);
    if (CR.voltas.length && CR.voltas.length === qtd && Math.abs(somaV - seg) <= Math.max(1.5, seg * .03)) D.voltas = CR.voltas.slice(-500);
    await gravar([ {
      id: id,
      dados: D
    } ], `Metas: cronometragem de ${FUN[CR.fun].nome} (${CR.modelo})`);
    zerar();
    aviso(`Tomada salva: ${f0(qtd)} ${esc(FUN[D.fun].un)} em ${esc(fTempo(D.seg))}.`, "ok");
    return id;
  }
  const UI = {
    aba: "cro",
    fFun: ls.get("fFun", ""),
    fMod: "",
    mod: ls.get("mod", ""),
    lim: 100
  };
  let RAIZ = null, ocupado = false, ponteiro = false, ultimaAcao = 0, fila = Promise.resolve(), tmR = null;
  const estaArmado = k => !!(UI.arm && UI.arm.k === k && Date.now() < UI.arm.ate);
  function armado(k) {
    if (estaArmado(k)) {
      UI.arm = null;
      return true;
    }
    UI.arm = {
      k: k,
      ate: Date.now() + 4e3
    };
    render();
    setTimeout(() => {
      if (UI.arm && UI.arm.k === k && Date.now() >= UI.arm.ate) {
        UI.arm = null;
        render();
      }
    }, 4100);
    return false;
  }
  const btnArmado = "background:var(--critical);border-color:var(--critical);color:#fff;font-weight:600";
  const kpi = (rot, val, sub, cor, dica) => `<div class="card p-4"${dica ? ` title="${esc(dica)}"` : ""}><div class="text-[11px] uppercase tracking-wide muted">${rot}</div><div class="text-[26px] leading-tight font-bold tracking-tight mt-1 num"${cor ? ` style="color:var(${cor})"` : ""}>${val}</div>${sub ? `<div class="text-xs muted mt-1">${sub}</div>` : ""}</div>`;
  const lbl = (t, h, cls, dica) => `<label class="flex flex-col min-w-0 ${cls || ""}"${dica ? ` title="${esc(dica)}"` : ""}><span class="text-[11px] muted mb-1">${t}</span>${h}</label>`;
  const ponto = cor => `<span aria-hidden="true" style="width:8px;height:8px;border-radius:99px;flex:none;background:var(${cor || "--neutral"})"></span>`;
  const opts = (lista, v, vazio) => (vazio != null ? `<option value="">${esc(vazio)}</option>` : "") + lista.map(([k, t]) => `<option value="${esc(k)}" ${v === k ? "selected" : ""}>${esc(t)}</option>`).join("");
  const linhaInfo = (rot, val, dica, forte) => `<div class="flex items-baseline justify-between gap-3 py-1.5" style="border-top:1px solid var(--line)"${dica ? ` title="${esc(dica)}"` : ""}><span class="text-sm muted">${rot}</span><span class="num ${forte ? "font-bold" : "font-semibold"}">${val}</span></div>`;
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
    const I = indice(), tela = guardarTela(el);
    el.innerHTML = UI.aba === "fun" ? rMetas(I) : rCron(I);
    devolverTela(el, tela);
    pintarCron();
    if (CR.rodando) ligarTick();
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
  const mesasDe = r => r ? r.mesas || [] : [];
  const todasMesas = () => [ ...new Set(listaModelos().flatMap(mesasDe)) ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  function rCron(I) {
    const MOD = listaModelos(), e = ed(), D = e ? "" : " disabled";
    if (!CR.modelo || !linhaDe(CR.modelo)) CR.modelo = (MOD[0] || {}).modelo || "";
    const r = linhaDe(CR.modelo), F = FUN[CR.fun] || FUN.friso;
    const mesas = mesasDe(r).length ? mesasDe(r) : todasMesas();
    if (CR.mesa && !mesas.includes(CR.mesa)) CR.mesa = "";
    const hoje = hojeISO(), nHoje = I.tomadas.filter(t => t.data === hoje).length;
    const segChips = FUNS.map(k => `<button type="button" class="chip" data-metfun="${k}" aria-pressed="${CR.fun === k}"${D}>${ponto(FUN[k].cor)}${FUN[k].curto || FUN[k].nome}</button>`).join("");
    const E = r ? estat(I, CR.fun, r.modelo) : {
      n: 0
    };
    const cron = `<div class="card p-5 min-w-0">\n      <h2 class="font-semibold mb-3">Cronômetro</h2>\n      <div class="flex flex-wrap gap-1.5">${segChips}</div>\n      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">\n        ${lbl("Modelo", `<select class="ctl w-full" data-metcr="modelo"${D}>${opts(MOD.map(m => [ m.modelo, m.modelo ]), CR.modelo)}</select>`)}\n        ${lbl("Mesa", `<select class="ctl w-full" data-metcr="mesa"${D}>${opts(mesas.map(m => [ m, m ]), CR.mesa, "–")}</select>`)}\n        ${lbl("Pessoa", `<input class="ctl w-full" data-metcr="pessoa" data-k="crpessoa" list="metPessoas" maxlength="80" value="${esc(CR.pessoa)}"${D}>`)}\n      </div>\n      <div class="mt-4 rounded-2xl p-4" style="background:var(--surface-2)">\n        <div class="flex flex-wrap items-end gap-x-8 gap-y-2">\n          <div><div class="text-[11px] uppercase tracking-wide muted">Tempo</div><div class="num font-bold tracking-tight" style="font-size:44px;line-height:1.05" data-metcro-tempo>00:00,0</div></div>\n          <div title="${esc("Cada toque no botão de contar soma 1")}"><div class="text-[11px] uppercase tracking-wide muted">${esc(F.un)}</div><div class="num font-bold tracking-tight" style="font-size:44px;line-height:1.05;color:var(${F.cor})" data-metcro-qtd>0</div></div>\n          <div title="Tempo entre os dois últimos toques"><div class="text-[11px] uppercase tracking-wide muted">Último ciclo</div><div class="num font-semibold text-xl" data-metcro-ciclo>–</div></div>\n          <div title="Tempo ÷ quantidade"><div class="text-[11px] uppercase tracking-wide muted">Média por ${esc(F.un1)}</div><div class="num font-semibold text-xl" data-metcro-media>–</div></div>\n        </div>\n        <div class="flex flex-wrap gap-2 mt-4">\n          <button type="button" class="btn btn-pri" data-met="mais1" style="min-width:170px;min-height:56px;font-size:17px"${CR.rodando ? "" : ' title="Começa a contar o tempo; depois, um toque a cada ' + esc(F.un1) + '"'}${D}>${CR.rodando ? "+1 " + esc(F.un1) : CR.acum ? "Continuar" : "Começar"}</button>\n          ${CR.rodando ? `<button type="button" class="btn" data-met="parar" style="min-height:56px">Parar</button>` : ""}\n          <button type="button" class="btn" data-met="zerar" style="min-height:56px"${D}>Zerar</button>\n        </div>\n      </div>\n      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">\n        ${lbl(`Quantidade (${esc(F.un)})`, `<input class="ctl w-full" data-metcr="fQtd" data-k="crqtd" inputmode="decimal" value="${esc(CR.fQtd)}" placeholder="${esc(CR.qtd ? String(CR.qtd) : "")}"${D}>`)}\n        ${lbl("Tempo (min:seg)", `<input class="ctl w-full" data-metcr="fTempo" data-k="crtempo" value="${esc(CR.fTempo)}" placeholder="2:30"${D}>`, "", "Ex.: 2:30 = 2 minutos e 30 segundos; 45 = 45 segundos")}\n        ${lbl("Observação", `<input class="ctl w-full" data-metcr="obs" data-k="crobs" maxlength="300" value="${esc(CR.obs)}"${D}>`)}\n      </div>\n      <div class="flex flex-wrap items-center gap-2 mt-4">\n        ${e ? '<button type="button" class="btn btn-pri" data-met="salvar">Salvar tomada</button>' : ""}\n        <span class="text-xs muted ml-auto"${E.n ? ` title="${esc(`${f0(E.q)} ${F.un} em ${fTempo(E.s)}`)}"` : ""}>${E.n ? `${f0(E.n)} tomada${E.n > 1 ? "s" : ""} · ${f2(E.por)} s por ${esc(F.un1)}` : "Sem tomadas"}</span>\n      </div>\n      <datalist id="metPessoas">${nomesPessoas().map(n => `<option value="${esc(n)}"></option>`).join("")}</datalist>\n    </div>`;
    const L = I.tomadas.filter(t => (!UI.fFun || t.fun === UI.fFun) && (!UI.fMod || N(t.modelo) === N(UI.fMod)));
    const modsUsados = [ ...new Set(I.tomadas.map(t => t.modelo)) ].sort((a, b) => a.localeCompare(b, "pt-BR"));
    const chipsF = [ [ "", "Todas" ], ...FUNS.map(k => [ k, FUN[k].curto || FUN[k].nome ]) ].map(([k, t]) => `<button type="button" class="chip" data-metffun="${k}" aria-pressed="${UI.fFun === k}">${k ? ponto(FUN[k].cor) : ""}${t} <span class="muted">${f0(I.tomadas.filter(x => !k || x.fun === k).length)}</span></button>`).join("");
    const lista = `<div class="card p-5 min-w-0">\n      <div class="flex flex-wrap items-center gap-2"><h2 class="font-semibold mr-auto">Tomadas <span class="muted font-normal text-sm">${f0(L.length)}</span></h2>\n        <select class="ctl" data-metset="fMod" aria-label="Modelo">${opts(modsUsados.map(m => [ m, m ]), UI.fMod, "Todos os modelos")}</select></div>\n      <div class="flex flex-wrap gap-2 mt-3">${chipsF}</div>\n      <div class="tblwrap mt-3" style="max-height:62vh" data-rolagem="tomadas"><table class="dt"><thead><tr><th>Data</th><th>Função</th><th>Modelo</th><th>Pessoa</th><th class="r">Qtd.</th><th class="r">Tempo</th><th class="r" title="Segundos por unidade">s/un.</th><th class="r" title="Unidades por minuto">por min</th>${e ? "<th></th>" : ""}</tr></thead><tbody>\n      ${L.slice(0, UI.lim).map(t => `<tr>\n        <td class="num" style="white-space:nowrap">${brData(t.data)}</td>\n        <td style="white-space:nowrap"><span class="badge">${ponto((FUN[t.fun] || {}).cor)}${esc((FUN[t.fun] || {}).curto || (FUN[t.fun] || {}).nome || t.fun)}</span></td>\n        <td><div>${esc(t.modelo)}</div>${t.mesa ? `<div class="text-[11px] muted">${esc(t.mesa)}</div>` : ""}</td>\n        <td${t.obs ? ` title="${esc(t.obs)}"` : ""}>${esc(t.pessoa || "")}${t.obs ? ' <span class="muted">·</span>' : ""}</td>\n        <td class="r num">${f0(t.qtd)}</td><td class="r num" style="white-space:nowrap">${esc(fTempo(t.seg))}</td>\n        <td class="r num font-semibold">${f2(t.seg / t.qtd)}</td><td class="r num">${f1(t.qtd / t.seg * 60)}</td>\n        ${e ? `<td class="r"><button type="button" class="btn" data-metdel="${esc(t.id)}" aria-label="Excluir tomada" title="Excluir"${estaArmado("del|" + t.id) ? ` style="${btnArmado};white-space:nowrap"` : ""}>${estaArmado("del|" + t.id) ? "Excluir?" : "×"}</button></td>` : ""}</tr>`).join("")}\n      </tbody></table>\n      ${L.length > UI.lim ? `<div class="p-3 text-center"><button type="button" class="btn" data-met="mais">Mostrar mais (${f0(L.length - UI.lim)})</button></div>` : ""}\n      ${!L.length ? `<div class="p-4 text-sm muted">Nenhuma tomada.</div>` : ""}</div></div>`;
    return `<div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">\n        ${kpi("Tomadas", f0(I.tomadas.length), "", "--accent")}\n        ${kpi("Hoje", f0(nHoje), "")}\n        ${kpi("Modelos", f0(new Set(I.tomadas.map(t => N(t.modelo))).size), `de ${f0(MOD.length)}`)}\n        ${kpi("Funções", f0(new Set(I.tomadas.map(t => t.fun)).size), `de ${FUNS.length}`)}\n      </div>\n      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">${cron}${lista}</div>`;
  }
  function rMetas(I) {
    const MOD = listaModelos(), e = ed(), D = e ? "" : " disabled", G = geral(I);
    if (!UI.mod || !linhaDe(UI.mod)) UI.mod = (MOD[0] || {}).modelo || "";
    const r = linhaDe(UI.mod);
    if (!r) return '<div class="card p-6 text-sm muted">Sem modelos no Cadastro PCP.</div>';
    const mesa = metaDaMesa(r), P = parModelo(I, r.modelo);
    const par = `<div class="card p-5 min-w-0">\n      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">\n        ${lbl("Minutos por dia", `<input class="ctl w-full" data-metg="min" data-k="gmin" inputmode="numeric" value="${esc(fIn(G.min))}"${D}>`, "", `Tempo de trabalho no dia (jornada das células: ${f0(G.jor)} min)`)}\n        ${lbl("Aproveitamento (%)", `<input class="ctl w-full" data-metg="apr" data-k="gapr" inputmode="decimal" value="${esc(fIn(G.apr))}"${D}>`, "", "Parte do dia em que a pessoa produz no ritmo cronometrado (tira pausas, troca de material, ajustes)")}\n        ${lbl("Reserva da dobra (%)", `<input class="ctl w-full" data-metg="res" data-k="gres" inputmode="decimal" value="${esc(fIn(G.res))}"${D}>`, "", "Caixas de acetato a mais que as caixas embaladas: perdas e começo do dia seguinte")}\n      </div></div>`;
    const sel = `<div class="card p-5 min-w-0">\n      <div class="flex flex-wrap items-end gap-x-8 gap-y-3">\n        ${lbl("Modelo", `<select class="ctl" data-metset="mod" style="min-width:200px">${opts(MOD.map(m => [ m.modelo, m.modelo ]), UI.mod)}</select>`)}\n        <div title="${esc(mesa.txt)}"><div class="text-[11px] uppercase tracking-wide muted">Meta da mesa</div><div class="num font-bold tracking-tight" style="font-size:34px;line-height:1.05">${f0(mesa.cx)} <span class="text-base font-semibold muted">cx/dia</span></div></div>\n        <div><div class="text-[11px] uppercase tracking-wide muted">Mesa</div><div class="font-semibold mt-1">${esc(mesasDe(r).join(" · ") || "–")}</div></div>\n        <div><div class="text-[11px] uppercase tracking-wide muted">Forminhas por caixa</div><div class="font-semibold mt-1 num">${f0(+P.fpc > 0 ? +P.fpc : unCaixa(r.modelo))}</div></div>\n      </div></div>`;
    const cards = FUNS.map(f => cardFun(I, r, f, D)).join("");
    return `<div class="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4">${sel}${par}</div>\n      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5 gap-4 items-start">${cards}</div>\n      ${rResumo(I, MOD)}`;
  }
  function cardFun(I, r, f, D) {
    const F = FUN[f], C = calc(I, r, f), P = parModelo(I, r.modelo);
    const inp = (k, val, ph, dica, rot) => lbl(rot, `<input class="ctl w-full" data-metp="${k}" data-metmod="${esc(r.modelo)}" data-k="p${f}${k}" inputmode="decimal" value="${esc(val)}" placeholder="${esc(ph || "")}"${D}>`, "", dica);
    const campos = [];
    if (f === "cola") campos.push(inp("ppf", fIn(+P.ppf > 0 ? +P.ppf : null), fIn(C.ppfPad), "Pétalas coladas em cada forminha", "Pétalas por forminha"));
    if (f === "mont") campos.push(inp("fpc", fIn(+P.fpc > 0 ? +P.fpc : null), fIn(unCaixa(r.modelo)), "Forminhas em uma caixa do modelo", "Forminhas por caixa"));
    if (f === "friso") {
      campos.push(inp("fpc", fIn(+P.fpc > 0 ? +P.fpc : null), fIn(unCaixa(r.modelo)), "Forminhas em uma caixa do modelo", "Forminhas por caixa"));
      campos.push(inp("fpb", fIn(C.fpb), "", "Quantas forminhas saem a cada batida do friso", "Forminhas por batida"));
    }
    if (f === "dobra") campos.push(inp("dpc", fIn(+P.dpc > 0 ? +P.dpc : null), "1", "Caixas de acetato dobradas para cada caixa embalada", "Caixas de acetato por caixa"));
    campos.push(inp("pes|" + f, fIn(C.pesSalvo), fIn(C.pesPad), `Pessoas na função na mesa${C.pesPad ? ` (padrão do Cadastro PCP: ${f1(C.pesPad)})` : ""}`, F.pes));
    const occ = C.occ, cor = corOcc(occ);
    const barra = ok(occ) ? `<div class="mt-2 h-2 rounded-full overflow-hidden" style="background:var(--surface-3)" title="Meta por pessoa ÷ capacidade"><div style="height:100%;width:${Math.min(100, occ * 100)}%;background:var(${cor})"></div></div>` : "";
    const semDados = !C.E.n;
    const unCx = f === "friso" ? "batidas" : F.un;
    return `<div class="card p-5 min-w-0" data-metcard="${f}">\n      <div class="flex items-center gap-2"><span aria-hidden="true" style="flex:none;width:10px;height:10px;border-radius:99px;background:var(${F.cor})"></span><h3 class="font-semibold mr-auto"${F.curto ? ` title="${esc(F.nome)}"` : ""}>${esc(F.curto || F.nome)}</h3>\n        <button type="button" class="btn" data-metcrono="${f}" data-metmod="${esc(r.modelo)}" title="Abrir o cronômetro com esta função e este modelo">Cronometrar</button></div>\n      <div class="mt-3"><div class="text-[11px] uppercase tracking-wide muted">Meta por pessoa</div>\n        <div class="num font-bold tracking-tight" style="font-size:32px;line-height:1.1">${f0(C.metaP)} <span class="text-sm font-semibold muted">${esc(unCx)}/dia</span></div>\n        ${(f === "friso" || f === "cola" || f === "mont") && ok(C.metaCx) ? `<div class="text-xs muted num">${f0(C.metaCx)} cx/dia</div>` : ""}\n        ${ok(C.nec) && (f === "dobra" || !(C.pes > 0)) ? `<div class="text-xs muted num" title="${f === "dobra" ? "Meta da mesa × caixas de acetato por caixa × (1 + reserva)" : "Meta da mesa" + (f === "friso" ? " × batidas por caixa" : f === "cola" ? " × pétalas por caixa" : f === "mont" ? " × forminhas por caixa" : "")}${C.pes > 0 ? "" : " · informe as pessoas na função"}">${f0(C.nec)} na mesa</div>` : ""}\n      </div>\n      <div class="mt-3 flex items-baseline justify-between"><span class="text-[11px] uppercase tracking-wide muted">Ocupação</span><span class="num font-bold text-lg"${cor ? ` style="color:var(${cor})"` : ""}>${semDados ? "–" : fPct(occ)}</span></div>${barra}\n      <div class="mt-3">\n        ${f === "friso" ? linhaInfo("Batidas por caixa", f2(C.u), "Forminhas por caixa ÷ forminhas por batida", true) : ""}\n        ${f === "cola" ? linhaInfo("Pétalas por caixa", f0(C.u), `Forminhas por caixa × pétalas por forminha${+P.ppf > 0 ? "" : " (padrão do Cadastro PCP)"}`, true) : ""}\n        ${linhaInfo(`Tempo por ${esc(F.un1)}`, semDados ? "sem tomada" : f2(C.E.por) + " s", C.E.n ? `${f0(C.E.n)} tomada(s) · ${f0(C.E.q)} ${F.un} em ${fTempo(C.E.s)}${C.E.vMin ? ` · ciclo de ${f2(C.E.vMin)} a ${f2(C.E.vMax)} s` : ""}` : "")}\n        ${f === "friso" || f === "dobra" || f === "cola" || f === "mont" ? linhaInfo("Tempo por caixa", ok(C.segCx) ? f2(C.segCx) + " s" : "–", f === "friso" ? "Tempo por batida × batidas por caixa" : f === "cola" ? "Tempo por pétala × pétalas por caixa" : f === "mont" ? "Tempo por forminha × forminhas por caixa" : "Tempo por caixa de acetato × caixas de acetato por caixa") : ""}\n        ${linhaInfo("Capacidade por pessoa", ok(C.cap) ? `${f0(C.cap)} ${esc(unCx)}/dia` : "–", `Tempo útil do dia (${f0(C.util / 60)} min) ÷ tempo por ${F.un1}`)}\n        ${linhaInfo(esc(F.pes), ok(C.pes) ? f1(C.pes) : "–", C.pesSalvo ? "Digitado aqui" : "Padrão do Cadastro PCP")}\n        ${linhaInfo("Pessoas necessárias", ok(C.precisa) ? f1(C.precisa) : "–", "Necessidade da mesa ÷ capacidade por pessoa", true)}\n      </div>\n      <div class="grid grid-cols-2 gap-3 mt-4">${campos.join("")}</div>\n    </div>`;
  }
  function rResumo(I, MOD) {
    const cel = C => C.E.n ? `<td class="r num">${f0(C.metaP)}</td><td class="r num font-semibold"${corOcc(C.occ) ? ` style="color:var(${corOcc(C.occ)})"` : ""}>${fPct(C.occ)}</td>` : `<td class="r num">${f0(C.metaP)}</td><td class="r muted">–</td>`;
    return `<div class="card p-5 min-w-0 mt-4">\n      <h2 class="font-semibold">Todos os modelos</h2>\n      <div class="tblwrap mt-3" data-rolagem="resumo"><table class="dt"><thead>\n        <tr><th rowspan="2">Modelo</th><th rowspan="2" class="r">Meta da mesa (cx)</th>${FUNS.map(f => `<th colspan="2" style="text-align:center">${esc(FUN[f].curto || FUN[f].nome)}</th>`).join("")}</tr>\n        <tr>${FUNS.map(f => `<th class="r" title="Meta por pessoa (${esc(f === "friso" ? "batidas" : FUN[f].un)} por dia)">Meta</th><th class="r" title="Meta por pessoa ÷ capacidade">Ocup.</th>`).join("")}</tr></thead><tbody>\n      ${MOD.map(r => {
      const m = metaDaMesa(r);
      return `<tr data-metsel="${esc(r.modelo)}" style="cursor:pointer${N(r.modelo) === N(UI.mod) ? ";background:var(--surface-2)" : ""}"><td class="font-medium">${esc(r.modelo)}</td><td class="r num">${f0(m.cx)}</td>${FUNS.map(f => cel(calc(I, r, f))).join("")}</tr>`;
    }).join("")}\n      </tbody></table></div></div>`;
  }
  let ligado = null;
  function ligar(el) {
    if (ligado === el) return;
    ligado = el;
    el.addEventListener("pointerdown", () => {
      ponteiro = true;
      ultimaAcao = Date.now();
    }, true);
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-metdesfaz]");
      if (!b) return;
      const c = UI.desfazer;
      UI.desfazer = null;
      const t = b.closest(".ddtoast");
      if (t) t.remove();
      if (!c || CR.rodando || CR.qtd || CR.acum) return;
      Object.assign(CR, c, {
        rodando: false,
        t0: 0
      });
      render();
    });
    document.addEventListener("pointerup", () => {
      ponteiro = false;
      ultimaAcao = Date.now();
    }, true);
    const executar = (fn, depois) => {
      fila = fila.then(async () => {
        ocupado = true;
        try {
          const r = await fn();
          if (depois !== false) quandoSoltar(render);
          return r;
        } catch (er) {
          mostrarErro(er);
          quandoSoltar(render);
        } finally {
          ocupado = false;
          ultimaAcao = Date.now();
        }
      });
      return fila;
    };
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-met], [data-metfun], [data-metffun], [data-metdel], [data-metcrono], [data-metsel]");
      if (!b || b.disabled) return;
      const d = b.dataset;
      ultimaAcao = Date.now();
      if (d.metfun) {
        CR.fun = d.metfun;
        ls.set("fun", CR.fun);
        render();
        return;
      }
      if (d.metffun != null) {
        UI.fFun = d.metffun;
        ls.set("fFun", UI.fFun);
        UI.lim = 100;
        render();
        return;
      }
      if (d.metsel) {
        UI.mod = d.metsel;
        ls.set("mod", UI.mod);
        render();
        return;
      }
      if (d.metcrono) {
        CR.fun = d.metcrono;
        CR.modelo = d.metmod;
        ls.set("fun", CR.fun);
        ls.set("modelo", CR.modelo);
        location.hash = "#metas/met";
        return;
      }
      if (d.metdel) {
        const t = indice().porId.get(d.metdel);
        if (!t) return;
        if (!armado("del|" + t.id)) return;
        executar(() => gravar([ {
          id: t.id,
          del: true
        } ], `Metas: excluiu uma cronometragem de ${t.modelo}`));
        return;
      }
      switch (d.met) {
       case "mais1":
        {
          const estava = CR.rodando;
          mais1();
          if (!estava) render();
          return;
        }

       case "iniciar":
        iniciar();
        render();
        return;

       case "parar":
        parar();
        render();
        return;

       case "zerar":
        {
          const tinha = CR.qtd > 0 || CR.acum > 0 || CR.rodando;
          if (CR.rodando) parar();
          const copia = tinha ? clone({
            acum: CR.acum,
            voltas: CR.voltas,
            ult: CR.ult,
            qtd: CR.qtd,
            fQtd: CR.fQtd,
            fTempo: CR.fTempo,
            obs: CR.obs,
            pausaDesdeUlt: CR.pausaDesdeUlt
          }) : null;
          zerar();
          render();
          if (copia) {
            UI.desfazer = copia;
            aviso(`Cronômetro zerado (${f0(copia.qtd)} ${esc((FUN[CR.fun] || FUN.friso).un)}). <button type="button" class="btn" data-metdesfaz style="margin-left:8px">Desfazer</button>`, "zerado", 8e3);
          }
          return;
        }

       case "salvar":
        executar(() => salvarTomada());
        return;

       case "mais":
        UI.lim += 100;
        render();
        return;
      }
    });
    el.addEventListener("change", e => {
      const x = e.target, d = x.dataset, v = x.value;
      if (d.metset) {
        UI[d.metset] = v;
        if (d.metset === "mod") ls.set("mod", v);
        render();
        return;
      }
      if (d.metcr) {
        CR[d.metcr] = v;
        if (d.metcr === "modelo") {
          ls.set("modelo", v);
          CR.mesa = "";
          render();
        }
        if (d.metcr === "mesa") ls.set("mesa", v);
        return;
      }
      if (d.metg) {
        const k = d.metg, n = v.trim() === "" ? null : num(v);
        if (n != null && !(k === "min" ? n >= 30 && n <= 1440 : k === "apr" ? n > 0 && n <= 100 : n >= 0 && n <= 100)) {
          alert(k === "min" ? "Informe os minutos por dia (entre 30 e 1440)." : "Informe um percentual entre 0 e 100.");
          render();
          return;
        }
        executar(() => salvarDoc("g", X => {
          if (n == null) delete X[k]; else X[k] = n;
        }, "Metas: parâmetros gerais"));
        return;
      }
      if (d.metp) {
        const modelo = d.metmod, n = v.trim() === "" ? null : num(v);
        if (n != null && !(n > 0 && n < 1e5)) {
          alert("Informe um número maior que zero.");
          render();
          return;
        }
        const [k, f] = d.metp.split("|");
        executar(() => salvarDoc("p|" + slug(modelo), X => {
          X.modelo = modelo;
          if (k === "pes") {
            X.pes = X.pes || {};
            if (n == null) delete X.pes[f]; else X.pes[f] = n;
          } else if (n == null) delete X[k]; else X[k] = n;
        }, `Metas: ${modelo}`));
      }
    });
    el.addEventListener("input", e => {
      const x = e.target, d = x.dataset;
      if (d.metcr && [ "fQtd", "fTempo", "obs", "pessoa" ].includes(d.metcr)) CR[d.metcr] = x.value;
    });
    el.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      const x = e.target;
      if (x.tagName === "INPUT") {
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
      if (ponteiro || ocupado || CR.rodando || Date.now() - ultimaAcao < 2500) {
        tmR = setTimeout(f, 1e3);
        return;
      }
      render();
    }, 400);
  }
  if (BANCO) BANCO.aoMudar(lojas => {
    if (lojas && lojas.has && (lojas.has(LOJA) || lojas.has("cfg"))) {
      ver++;
      agendar();
    }
  });
  return {
    render: render,
    pronto: pronto,
    _t: {
      UI: UI,
      CR: CR,
      indice: indice,
      calc: calc,
      estat: estat,
      metaDaMesa: metaDaMesa,
      listaModelos: listaModelos,
      linhaDe: linhaDe,
      geral: geral,
      salvarTomada: salvarTomada,
      salvarDoc: salvarDoc,
      mais1: mais1,
      iniciar: iniciar,
      parar: parar,
      zerar: zerar,
      lerTempo: lerTempo,
      FUN: FUN
    }
  };
}();