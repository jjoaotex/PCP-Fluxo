"use strict";

window.DDInv = function() {
  const BANCO = window.DDBanco || null;
  const LOJA = "inv", PARTE = 2e3, DB_NOME = "pcpdemo_inv";
  const TIPOS_PADRAO = [ "Produto", "Matéria-Prima", "Embalagem", "Produto p/ Produção", "Produto p/ Consumo" ];
  const LOCAIS_PADRAO = [ "Principal", "Rotativo (supermercados)", "Anexo", "Expedição", "Produção", "Almoxarifado" ];
  const ROD = [ "", "1ª contagem", "2ª contagem", "3ª contagem" ];
  const SIT = {
    prep: [ "Preparando", "--warn" ],
    cont: [ "Em contagem", "--accent" ],
    fech: [ "Fechado", "--good" ]
  };
  const PASSOS = [ [ "preparar", "Preparar" ], [ "contar", "Contar" ], [ "conferir", "Conferir" ], [ "fechar", "Fechar" ] ];
  const FILTROS = [ [ "dif", "Com diferença" ], [ "nao", "Não contados com saldo" ], [ "rec", "Para recontar" ], [ "cont", "Contados" ], [ "bate", "Batem" ], [ "todos", "Todos" ] ];
  const semAcento = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const N = s => semAcento(s).toUpperCase().replace(/\s+/g, " ").trim();
  const normH = s => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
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
  }), nf3 = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 3
  });
  const f0 = v => v == null || !isFinite(v) ? "–" : nf0.format(Math.round(v));
  const fq = v => v == null || !isFinite(v) ? "–" : nf3.format(Math.round(v * 1e3) / 1e3);
  const sinal = v => (v > 1e-9 ? "+" : v < -1e-9 ? "−" : "") + fq(Math.abs(v));
  const p2 = n => String(n).padStart(2, "0");
  const isoDe = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const hojeISO = () => isoDe(new Date);
  const brData = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
  const tsTxt = ts => {
    const d = new Date(ts);
    return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  };
  const hora = ts => {
    const d = new Date(ts);
    return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clone = o => JSON.parse(JSON.stringify(o));
  const EPOCH = Date.UTC(1899, 11, 30), DIA = 864e5;
  const serialDeISO = iso => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - EPOCH) / DIA);
  const isoDeSerial = s => {
    const d = new Date(EPOCH + Math.floor(s) * DIA);
    return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
  };
  const chaveProd = s => String(s ?? "").toUpperCase().replace(/\s*-\s*(FÁBRICA MODELO|DIVERSOS)\s*\([^)]*\)\s*$/, "").replace(/^\s*-\s*/, "").replace(/\s+/g, " ").trim();
  const codLimpo = s => String(s ?? "").replace(/\s+/g, " ").trim().replace(/^'/, "").replace(/^0+/, "");
  const nomeTela = n => String(n || "").replace(/\s+-\s+FÁBRICA MODELO\s*$/i, "");
  const nomeCompleto = it => it.t ? `${it.n} (${it.t})` : it.n;
  function num(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    let s = String(v ?? "").trim().replace(/\s/g, "");
    if (!s) return NaN;
    if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) return +s.replace(/\./g, "");
    if (/^-?\d+(\.\d+)?$/.test(s)) return +s;
    if (/,/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN;
  }
  const ls = {
    get(k, d) {
      try {
        const v = localStorage.getItem("pcpdemo.inv." + k);
        return v == null ? d : v;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("pcpdemo.inv." + k, v);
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
  function msgErro(e) {
    const t = e && e.tipo;
    if (t === "conflito") return "Outra pessoa alterou o inventário agora mesmo. A tela foi atualizada: confira e faça de novo.";
    if (t === "offline") return "Sem conexão com o banco compartilhado: nada foi gravado.";
    if (t === "sessao") return "O seu login expirou: nada foi gravado. Recarregue a página (F5).";
    if (t === "permissao") return "O seu perfil não permite isso.";
    return String(e && e.message || e);
  }
  function mostrarErro(e) {
    const regra = e && e.constructor === Error && !e.tipo;
    if (regra) {
      const m = String(e.message).replace(/[.\s]+$/, "");
      aviso(esc(m.charAt(0).toUpperCase() + m.slice(1)) + ".", "aviso", 5e3);
      return;
    }
    console.error(e);
    alert("Erro: " + msgErro(e));
  }
  const nivel = k => BANCO ? BANCO.nivel(k) : 2;
  const ger = () => nivel("inv-ger");
  const podeContar = () => nivel("inv") >= 2 || nivel("inv-ger") >= 2;
  const comp = () => !!(BANCO && BANCO.modo() === "compartilhado");
  const eu = () => comp() ? BANCO.estado().email : "";
  const admin = () => !comp() || BANCO.admin();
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
      r.onblocked = () => rej(new Error("banco do inventário bloqueado (feche as outras abas do site e recarregue)"));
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
        console.error("inventário (cópia local):", e);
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
          acao: acao || "Inventário"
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
  async function salvarCab(inv, mudar, acao, extra) {
    for (let t = 0; ;t++) {
      const H0 = indice().cab.get(inv);
      if (!H0) throw new Error("inventário não encontrado");
      const H = clone(H0);
      if (mudar(H) === false) return false;
      try {
        await gravar([ {
          id: H.id,
          dados: H
        } ].concat(extra ? extra(H) : []), acao);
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
    const cab = new Map, lanc = new Map, cat = new Map;
    for (const d of docs()) {
      if (!d || typeof d.id !== "string") continue;
      const t = d.id.slice(0, d.id.indexOf("|"));
      const add = m => {
        let a = m.get(d.inv);
        if (!a) m.set(d.inv, a = []);
        a.push(d);
      };
      if (t === "inv") cab.set(d.inv, d); else if (t === "l") add(lanc); else if (t === "cat") add(cat);
    }
    IDX = {
      cab: cab,
      lanc: lanc,
      cat: cat
    };
    IDXver = ver;
    return IDX;
  }
  const inventarios = () => [ ...indice().cab.values() ].sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
  const CATS = new Map;
  function catalogo(H) {
    const L = H && H.lote;
    if (!L) return null;
    const partes = (indice().cat.get(H.inv) || []).filter(p => p.lote === L.id).sort((a, b) => a.k - b.k);
    const c0 = CATS.get(H.inv);
    if (c0 && c0.key === L.id && c0.partes.length === partes.length && c0.partes.every((p, i) => p === partes[i])) return c0;
    if (partes.length < L.partes) return {
      incompleto: true,
      tem: partes.length,
      de: L.partes
    };
    const itens = [], porCod = new Map, porLimpo = new Map;
    for (const p of partes) for (let j = 0; j < p.c.length; j++) {
      const cr = String(p.c[j] ?? ""), c = cr.trim();
      const it = {
        c: c,
        cr: cr,
        n: String(p.n[j] ?? ""),
        u: String(p.u[j] ?? ""),
        t: L.tipos[p.t[j]] || "",
        s: +p.s[j] || 0,
        m: p.m[j] ? 1 : 0
      };
      it.b = N(it.n + " " + c);
      itens.push(it);
      if (c && !porCod.has(c)) porCod.set(c, it);
      const z = codLimpo(c);
      if (z) {
        const a = porLimpo.get(z);
        if (a) a.push(it); else porLimpo.set(z, [ it ]);
      }
    }
    const porZero = {
      get: z => {
        const a = porLimpo.get(z);
        return a && a.length === 1 ? a[0] : undefined;
      }
    };
    const g = new Map;
    for (const it of itens) {
      const k = N(it.n);
      let a = g.get(k);
      if (!a) g.set(k, a = []);
      a.push(it);
    }
    const grupos = [];
    for (const [k, a] of g) if (a.length > 1) grupos.push({
      k: k,
      itens: a
    });
    grupos.sort((a, b) => a.k.localeCompare(b.k));
    const C = {
      key: L.id,
      partes: partes,
      itens: itens,
      porCod: porCod,
      porZero: porZero,
      grupos: grupos
    };
    CATS.set(H.inv, C);
    return C;
  }
  function escolhaPadrao(gr) {
    if (new Set(gr.itens.map(i => i.u)).size > 1) return "*";
    const vivos = gr.itens.filter(i => i.m || Math.abs(i.s) > 1e-9);
    return vivos.length > 1 ? "*" : (vivos[0] || gr.itens[0]).c;
  }
  const escolha = (H, gr) => H.rep && H.rep[gr.k] || escolhaPadrao(gr);
  function aliasDe(H, C) {
    const a = new Map;
    for (const gr of C.grupos) {
      const e = escolha(H, gr);
      if (e === "*") continue;
      const p = gr.itens.find(i => i.c === e) || gr.itens[0];
      for (const i of gr.itens) if (i !== p) a.set(i.c, p);
    }
    return a;
  }
  function apurar(H, C) {
    const alias = aliasDe(H, C), A = new Map, L = indice().lanc.get(H.inv) || [], loc = new Map;
    for (const l of L) {
      const i0 = C.porCod.get(l.c), it = i0 && alias.has(i0.c) ? alias.get(i0.c) : i0, c = it ? it.c : l.c;
      let a = A.get(c);
      if (!a) A.set(c, a = {
        loc: new Map,
        n: 0,
        ult: 0,
        it: it || null
      });
      const r = +l.r || 1;
      let x = a.loc.get(l.l);
      if (!x || r > x.r) a.loc.set(l.l, x = {
        r: r,
        q: 0,
        n: 0
      });
      if (r === x.r) {
        x.q += +l.q || 0;
        x.n++;
      }
      a.n++;
      if ((l.em || 0) > a.ult) a.ult = l.em || 0;
      let o = loc.get(l.l);
      if (!o) loc.set(l.l, o = {
        n: 0,
        itens: new Set,
        pess: new Set,
        ult: 0
      });
      o.n++;
      o.itens.add(c);
      o.pess.add(l.por || "");
      if ((l.em || 0) > o.ult) o.ult = l.em || 0;
    }
    for (const a of A.values()) {
      let t = 0, rm = 0;
      for (const x of a.loc.values()) {
        t += x.q;
        if (x.r > rm) rm = x.r;
      }
      a.tot = Math.round(t * 1e6) / 1e6;
      a.rmax = rm;
    }
    return {
      A: A,
      alias: alias,
      L: L,
      loc: loc
    };
  }
  function linhasConf(H, C, P) {
    const inc = new Set(H.tiposInc || []), tol = H.tol || {}, rec = new Set(H.recontar || []), out = [];
    for (const it of C.itens) {
      if (P.alias.has(it.c)) continue;
      const a = P.A.get(it.c);
      if (!a && !inc.has(it.t)) continue;
      const cont = a ? a.tot : null, dif = (a ? a.tot : 0) - it.s;
      const lim = Math.max(+tol.un || 0, (+tol.pct || 0) / 100 * Math.abs(it.s));
      const st = a ? Math.abs(dif) <= lim + 1e-9 ? "bate" : "dif" : Math.abs(it.s) > 1e-9 ? "nao" : "parado";
      out.push({
        it: it,
        a: a,
        cont: cont,
        dif: dif,
        st: st,
        rec: rec.has(it.c),
        dentro: inc.has(it.t)
      });
    }
    return out;
  }
  const filtroOk = (f, r) => f === "todos" || (f === "cont" ? !!r.a : f === "rec" ? r.rec : r.st === f);
  function resultado(H, C, P, zerar) {
    const rows = linhasConf(H, C, P), out = [];
    for (const r of rows) if (r.a) out.push({
      it: r.it,
      q: r.a.tot,
      dif: r.dif
    }); else if (zerar && r.st === "nao") out.push({
      it: r.it,
      q: 0,
      dif: -r.it.s,
      zero: true
    });
    if (zerar) {
      const inc = new Set(H.tiposInc || []);
      for (const [c, p] of P.alias) {
        const it = C.porCod.get(c);
        if (it && inc.has(it.t) && Math.abs(it.s) > 1e-9) out.push({
          it: it,
          q: 0,
          dif: -it.s,
          zero: true,
          rep: p.c
        });
      }
    }
    return out;
  }
  async function xlsx() {
    if (window.XLSX) return window.XLSX;
    if (!window.DDImport || !window.DDImport.carregarXLSX) throw new Error("o leitor de Excel não está disponível");
    await window.DDImport.carregarXLSX();
    return window.XLSX;
  }
  async function lerPlanilha(arq) {
    const X = await xlsx();
    const wb = X.read(new Uint8Array(await arq.arrayBuffer()), {
      type: "array"
    });
    return wb.SheetNames.map(n => ({
      nome: n,
      rows: X.utils.sheet_to_json(wb.Sheets[n], {
        header: 1,
        raw: true,
        defval: ""
      })
    }));
  }
  function mapear(rows, alias, obrig) {
    for (let r = 0; r < Math.min(15, rows.length); r++) {
      const hdr = new Map, row = rows[r] || [];
      for (let c = 0; c < row.length; c++) {
        const h = normH(row[c]);
        if (h && !hdr.has(h)) hdr.set(h, c);
      }
      const m = {};
      for (const k in alias) for (const a of alias[k]) if (hdr.has(a)) {
        m[k] = hdr.get(a);
        break;
      }
      if (obrig.every(k => k in m)) {
        m._linha = r;
        m._hdr = hdr;
        return m;
      }
    }
    return null;
  }
  const AL_LISTA = {
    cod: [ "cod", "codigo", "cod produto", "codigo produto", "codproduto" ],
    nome: [ "nome do produto", "nome produto", "nome", "produto", "descricao" ],
    un: [ "unid", "unidade", "un", "und" ],
    inv: [ "invent", "data inventario", "inventario", "dt inventario" ],
    ini: [ "inicial", "qtd inicial", "saldo inicial" ],
    saldo: [ "saldo", "saldo atual", "estoque atual", "estoque" ]
  };
  const AL_MOV = [ "ped", "pedidos", "vend", "vendas", "compr", "compras", "prod", "producao", "req entrada", "requisicao entrada", "req saida", "requisicao saida", "outras e", "outras entradas", "mat prima", "materia prima" ];
  async function lerListaERP(arq) {
    const abas = await lerPlanilha(arq);
    let aba = null, m = null;
    for (const a of abas) {
      m = mapear(a.rows, AL_LISTA, [ "cod", "nome", "saldo" ]);
      if (m) {
        aba = a;
        break;
      }
    }
    if (!aba) throw new Error("a planilha não tem as colunas Cód., Nome do Produto e Saldo");
    const rows = aba.rows, mov = AL_MOV.map(h => m._hdr.get(h)).filter(i => i != null);
    const colunas = (rows[m._linha] || []).map(v => String(v ?? ""));
    const tipos = [], tIdx = new Map, itens = [], vistos = new Set, dInv = new Map;
    let semCod = 0, repetidos = 0;
    for (let i = m._linha + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r) continue;
      const cr = String(r[m.cod] ?? ""), c = cr.trim(), nome = String(r[m.nome] ?? "").replace(/\s+/g, " ").trim();
      if (!c) {
        if (nome) semCod++;
        continue;
      }
      if (vistos.has(c)) {
        repetidos++;
        continue;
      }
      vistos.add(c);
      const mt = nome.match(/^(.*?)\s*\(([^()]*)\)\s*$/), t = mt ? mt[2].trim() : "", n = mt ? mt[1] : nome;
      if (!tIdx.has(t)) {
        tIdx.set(t, tipos.length);
        tipos.push(t);
      }
      const s = num(r[m.saldo]), mv = mov.some(j => {
        const v = num(r[j]);
        return isFinite(v) && Math.abs(v) > 1e-9;
      });
      if ("inv" in m) {
        const d = num(r[m.inv]);
        if (d > 0) {
          const k = Math.floor(d);
          dInv.set(k, (dInv.get(k) || 0) + 1);
        }
      }
      itens.push({
        cr: cr,
        n: n,
        u: String("un" in m ? r[m.un] ?? "" : "").trim(),
        t: tIdx.get(t),
        s: isFinite(s) ? s : 0,
        m: mv ? 1 : 0
      });
    }
    if (!itens.length) throw new Error("nenhum produto com código na planilha");
    const md = arq.name.match(/(\d{4})(\d{2})(\d{2})[_-](\d{2})(\d{2})(\d{2})/);
    const dataLista = md ? `${md[3]}/${md[2]}/${md[1]} ${md[4]}:${md[5]}` : tsTxt(arq.lastModified || Date.now());
    const dIn = [ ...dInv.entries() ].sort((a, b) => b[1] - a[1])[0];
    return {
      itens: itens,
      semCod: semCod,
      repetidos: repetidos,
      lote: {
        id: "L" + uid(),
        arquivo: arq.name,
        dataLista: dataLista,
        invAnterior: dIn ? isoDeSerial(dIn[0]) : "",
        tipos: tipos,
        n: itens.length,
        partes: Math.ceil(itens.length / PARTE),
        colunas: colunas,
        mapa: {
          cod: m.cod,
          nome: m.nome,
          un: m.un,
          inv: m.inv,
          ini: m.ini,
          saldo: m.saldo,
          mov: mov
        },
        em: Date.now(),
        por: eu()
      }
    };
  }
  function partesDaLista(inv, L) {
    const out = [];
    for (let k = 0; k * PARTE < L.itens.length; k++) {
      const fat = L.itens.slice(k * PARTE, (k + 1) * PARTE), id = `cat|${inv}|${L.lote.id}|${k}`;
      out.push({
        id: id,
        dados: {
          id: id,
          inv: inv,
          lote: L.lote.id,
          k: k,
          c: fat.map(x => x.cr),
          n: fat.map(x => x.n),
          u: fat.map(x => x.u),
          t: fat.map(x => x.t),
          s: fat.map(x => x.s),
          m: fat.map(x => x.m)
        }
      });
    }
    return out;
  }
  const resumoLeitura = L => `${f0(L.itens.length)} produtos${L.repetidos ? ` · ${f0(L.repetidos)} código${L.repetidos > 1 ? "s" : ""} em dobro ignorado${L.repetidos > 1 ? "s" : ""}` : ""}${L.semCod ? ` · ${f0(L.semCod)} linha${L.semCod > 1 ? "s" : ""} sem código` : ""}`;
  async function criar(nome, data, arq) {
    if (ger() < 2) throw new Error("o seu perfil não permite criar inventário");
    if (!arq) throw new Error("escolha a planilha do ERP");
    const L = await lerListaERP(arq), inv = "i" + uid(), id = "inv|" + inv;
    const H = {
      id: id,
      inv: inv,
      nome: String(nome || "").trim() || "Inventário",
      data: data || hojeISO(),
      situacao: "prep",
      criadoEm: Date.now(),
      criadoPor: eu(),
      lote: L.lote,
      tiposInc: L.lote.tipos.filter(t => TIPOS_PADRAO.includes(t)),
      locais: LOCAIS_PADRAO.slice(),
      rodada: 1,
      tol: {
        un: 0,
        pct: 0
      },
      rep: {},
      recontar: [],
      fech: null
    };
    await gravar(partesDaLista(inv, L).concat([ {
      id: id,
      dados: H
    } ]), `Inventário: criou "${H.nome}" (${L.itens.length} produtos)`);
    UI.inv = inv;
    UI.passo = "preparar";
    UI.novo = false;
    ls.set("sel", inv);
    aviso(`<b>${esc(H.nome)}</b> · ${esc(resumoLeitura(L))}`, "ok", 6e3);
  }
  async function trocarLista(H, arq) {
    if (H.situacao === "fech") throw new Error("o inventário está fechado");
    const L = await lerListaERP(arq), velhas = (indice().cat.get(H.inv) || []).map(p => ({
      id: p.id,
      del: true
    }));
    const novas = partesDaLista(H.inv, L);
    await gravar(novas, `Inventário: lista nova (${L.itens.length} produtos)`);
    await salvarCab(H.inv, X => {
      X.lote = L.lote;
      const novos = L.lote.tipos.filter(t => !(H.lote.tipos || []).includes(t) && TIPOS_PADRAO.includes(t));
      X.tiposInc = (X.tiposInc || []).filter(t => L.lote.tipos.includes(t)).concat(novos);
    }, "Inventário: trocou a lista do ERP");
    await gravar(velhas, "Inventário: apagou a lista anterior");
    aviso(esc(resumoLeitura(L)), "ok", 5e3);
  }
  async function lancar(H, C) {
    if (H.situacao !== "cont") throw new Error(H.situacao === "fech" ? "o inventário está fechado" : "a contagem ainda não começou");
    if (!podeContar()) throw new Error("o seu perfil não permite lançar contagem");
    const it = C.porCod.get(UI.sel);
    if (!it) throw new Error("escolha o produto");
    if (!UI.local || !(H.locais || []).includes(UI.local)) throw new Error("escolha o local");
    const q = num(UI.qtd);
    if (!String(UI.qtd).trim() || !isFinite(q) || q < 0 || q > 1e9) throw new Error("quantidade inválida");
    const id = `l|${H.inv}|${uid()}`;
    await gravar([ {
      id: id,
      dados: {
        id: id,
        inv: H.inv,
        c: it.c,
        q: q,
        l: UI.local,
        r: H.rodada || 1,
        por: eu(),
        em: Date.now()
      }
    } ], `Inventário: ${UI.local}, ${it.c} = ${fq(q)} ${it.u}`);
    UI.sel = "";
    UI.qtd = "";
    UI.busca = "";
    aviso(`<b>${fq(q)} ${esc(it.u)}</b> · ${esc(nomeTela(it.n))}`, "ok", 2500);
    UI.foco = "busca";
  }
  async function apagarLanc(H, id) {
    const l = (indice().lanc.get(H.inv) || []).find(x => x.id === id);
    if (!l) return;
    if (H.situacao === "fech") throw new Error("o inventário está fechado");
    if (l.por !== eu() && ger() < 2) throw new Error("só quem lançou apaga");
    await gravar([ {
      id: id,
      del: true
    } ], `Inventário: apagou ${l.c} (${l.l})`);
  }
  async function naoTem(H, C, c) {
    if (H.situacao !== "cont") throw new Error("o inventário não está em contagem");
    const it = C.porCod.get(c);
    if (!it) return;
    const id = `l|${H.inv}|${uid()}`, local = "Conferência";
    await gravar([ {
      id: id,
      dados: {
        id: id,
        inv: H.inv,
        c: c,
        q: 0,
        l: local,
        r: H.rodada || 1,
        por: eu(),
        em: Date.now()
      }
    } ], `Inventário: ${c} não tem (0)`);
  }
  const AL_CONT = {
    cod: [ "cod", "codigo", "cod produto", "codigo produto" ],
    qtd: [ "quantidade", "qtd", "qtde", "quant", "qtd contada", "quantidade contada", "contado", "contagem" ],
    local: [ "local", "onde", "setor", "localizacao" ],
    rod: [ "contagem n", "contagem no", "rodada", "n contagem" ]
  };
  async function importarContagem(H, C, arq) {
    if (H.situacao !== "cont") throw new Error("a contagem não está aberta");
    const abas = await lerPlanilha(arq);
    let aba = null, m = null;
    for (const a of abas) {
      m = mapear(a.rows, AL_CONT, [ "cod", "qtd" ]);
      if (m) {
        aba = a;
        break;
      }
    }
    if (!aba) throw new Error("a planilha não tem as colunas Código e Quantidade");
    const lista = [], fora = [], locais = new Set(H.locais || []), novosLoc = new Set, agora = Date.now(), loc0 = UI.local || "Planilha";
    let k = 0;
    for (let i = m._linha + 1; i < aba.rows.length; i++) {
      const r = aba.rows[i];
      if (!r) continue;
      const c0 = String(r[m.cod] ?? "").trim(), qv = r[m.qtd];
      if (!c0 || qv === "" || qv == null) continue;
      const it = (typeof r[m.cod] === "number" ? null : C.porCod.get(c0)) || C.porZero.get(codLimpo(c0));
      const q = num(qv);
      if (!it || !isFinite(q) || q < 0) {
        fora.push(c0);
        continue;
      }
      const l = String("local" in m ? r[m.local] ?? "" : "").trim() || loc0, rd = Math.min(3, Math.max(1, Math.floor(num("rod" in m ? r[m.rod] : "") || H.rodada || 1)));
      if (!locais.has(l)) novosLoc.add(l);
      const id = `l|${H.inv}|${uid()}${(k++).toString(36)}`;
      lista.push({
        id: id,
        dados: {
          id: id,
          inv: H.inv,
          c: it.c,
          q: q,
          l: l,
          r: rd,
          por: eu(),
          em: agora,
          pl: 1
        }
      });
    }
    if (!lista.length) throw new Error("nenhuma linha com código da lista e quantidade");
    if (!confirm(`Lançar ${lista.length} contagens da planilha?${fora.length ? `\n${fora.length} linha(s) ficam de fora (código fora da lista, código em dúvida ou quantidade inválida): ${fora.slice(0, 8).join(", ")}${fora.length > 8 ? "…" : ""}` : ""}`)) return;
    if (novosLoc.size) await salvarCab(H.inv, X => {
      X.locais = (X.locais || []).concat([ ...novosLoc ].filter(l => !X.locais.includes(l)));
    }, "Inventário: locais da planilha");
    await gravar(lista, `Inventário: importou ${lista.length} contagens de planilha`);
    aviso(`<b>${f0(lista.length)} contagens lançadas</b>${fora.length ? ` · ${f0(fora.length)} fora da lista` : ""}`, "ok", 6e3);
  }
  async function excluir(H) {
    if (!admin()) throw new Error("só o administrador exclui um inventário");
    if (!confirm(`Excluir "${H.nome}" com todas as contagens? Não dá para desfazer.`)) return;
    const I = indice(), lista = [ ...I.lanc.get(H.inv) || [], ...I.cat.get(H.inv) || [] ].map(d => ({
      id: d.id,
      del: true
    }));
    await gravar(lista.concat([ {
      id: H.id,
      del: true
    } ]), `Inventário: excluiu "${H.nome}"`);
    UI.inv = "";
    CATS.delete(H.inv);
  }
  async function baixarERP(H, C, P) {
    const X = await xlsx(), wb = X.utils.book_new(), L = H.lote, mp = L.mapa || {};
    const zerar = H.fech ? H.fech.zerar !== false : UI.zerar !== false;
    const R = resultado(H, C, P, zerar).sort((a, b) => a.it.c.localeCompare(b.it.c, "pt-BR", {
      numeric: true
    }));
    const sData = serialDeISO(H.data || hojeISO());
    const cols = L.colunas && L.colunas.length ? L.colunas : [ "Cód.", "Nome do Produto", "Unid.", "Invent.", "Inicial", "Saldo" ];
    const ix = L.colunas && L.colunas.length ? mp : {
      cod: 0,
      nome: 1,
      un: 2,
      inv: 3,
      ini: 4,
      saldo: 5,
      mov: []
    };
    const rel = [ cols.map(c => c === "" ? null : c) ];
    for (const o of R) {
      const a = new Array(cols.length).fill(null);
      a[ix.cod] = o.it.cr;
      a[ix.nome] = nomeCompleto(o.it);
      if (ix.un != null) a[ix.un] = o.it.u;
      if (ix.inv != null) a[ix.inv] = sData;
      if (ix.ini != null) a[ix.ini] = o.q;
      for (const j of ix.mov || []) a[j] = 0;
      a[ix.saldo] = o.q;
      rel.push(a);
    }
    const w1 = X.utils.aoa_to_sheet(rel);
    if (ix.inv != null) for (let i = 1; i < rel.length; i++) {
      const ref = X.utils.encode_cell({
        r: i,
        c: ix.inv
      });
      if (w1[ref]) w1[ref].z = "dd/mm/yyyy";
    }
    X.utils.book_append_sheet(wb, w1, "Relatorio");
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([ [ "Cód.", "Nome do Produto", "Unid.", "Quantidade" ], ...R.map(o => [ o.it.cr, nomeCompleto(o.it), o.it.u, o.q ]) ]), "Contagem");
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([ [ "Cód.", "Nome do Produto", "Unid.", "Saldo ERP", "Contado", "Diferença", "Entrada", "Saída" ], ...R.filter(o => Math.abs(o.dif) > 1e-9).map(o => [ o.it.cr, nomeCompleto(o.it), o.it.u, o.it.s, o.q, Math.round(o.dif * 1e6) / 1e6, o.dif > 0 ? Math.round(o.dif * 1e6) / 1e6 : 0, o.dif < 0 ? Math.round(-o.dif * 1e6) / 1e6 : 0 ]) ]), "Ajustes");
    const lan = P.L.slice().sort((a, b) => (a.l || "").localeCompare(b.l || "") || (a.em || 0) - (b.em || 0));
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([ [ "Local", "Contagem", "Cód.", "Nome do Produto", "Unid.", "Quantidade", "Contado por", "Data / hora" ], ...lan.map(l => {
      const it = C.porCod.get(l.c);
      return [ l.l, ROD[l.r || 1] || "", it ? it.cr : l.c, it ? nomeCompleto(it) : "", it ? it.u : "", l.q, curto(l.por), tsTxt(l.em || 0) ];
    }) ]), "Lançamentos");
    X.writeFile(wb, `${H.nome.replace(/[\\/:*?"<>|]+/g, " ").trim()} - ERP ${brData(H.data).replace(/\//g, "-")}.xlsx`, {
      compression: true
    });
  }
  async function exportarConf(H, C, P) {
    const X = await xlsx(), rows = linhasConf(H, C, P).filter(r => filtroOk(UI.filtro, r) && (!UI.tipoF || r.it.t === UI.tipoF) && casa(r.it.b, N(UI.q)));
    const ST = {
      bate: "Bate",
      dif: "Diferença",
      nao: "Não contado (com saldo)",
      parado: "Não contado (saldo zero)"
    };
    const wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([ [ "Cód.", "Nome do Produto", "Unid.", "Tipo", "Saldo ERP", "Contado", "Diferença", "Situação", "Recontar", "Locais" ], ...rows.map(r => [ r.it.cr, nomeCompleto(r.it), r.it.u, r.it.t, r.it.s, r.a ? r.a.tot : "", r.a ? Math.round(r.dif * 1e6) / 1e6 : "", ST[r.st], r.rec ? "sim" : "", r.a ? locaisTxt(r.a) : "" ]) ]), "Conferência");
    X.writeFile(wb, `${H.nome.replace(/[\\/:*?"<>|]+/g, " ").trim()} - conferência ${brData(hojeISO()).replace(/\//g, "-")}.xlsx`, {
      compression: true
    });
  }
  const locaisTxt = a => [ ...a.loc.entries() ].map(([l, x]) => `${l} ${fq(x.q)}${x.r > 1 ? ` (${x.r}ª)` : ""}`).join(" · ");
  function imprimirFolha(H, C) {
    const inc = new Set(H.tiposInc || []), alias = aliasDe(H, C), q = N(UI.folhaQ || "");
    const rows = C.itens.filter(it => !alias.has(it.c) && (UI.folhaTipo ? it.t === UI.folhaTipo : inc.has(it.t)) && (!UI.folhaMov || it.m || Math.abs(it.s) > 1e-9) && casa(it.b, q)).sort((a, b) => a.n.localeCompare(b.n, "pt-BR", {
      numeric: true
    }));
    if (!rows.length) throw new Error("nenhum produto nesse filtro");
    if (rows.length > 3e3 && !confirm(`São ${f0(rows.length)} produtos (muitas páginas). Imprimir assim mesmo?`)) return;
    const html = `<div class="pg"><div class="pcab"><div><div class="pmin">FÁBRICA MODELO · INVENTÁRIO</div><div class="ptit">FOLHA DE CONTAGEM — ${esc((H.nome || "").toUpperCase())}</div></div><div class="pnum">${brData(H.data)}</div></div>\n      <table class="pinfo"><tr><td><b>Local:</b> ______________________</td><td><b>${esc(ROD[H.rodada || 1])}</b></td><td><b>Tipo:</b> ${esc(UI.folhaTipo || "todos do inventário")}</td><td><b>Itens:</b> ${f0(rows.length)}</td></tr></table>\n      <table class="plin"><thead><tr><th>#</th><th>Cód.</th><th>Produto</th><th>Un.</th><th class="pf">Contado</th><th class="pf">Obs.</th></tr></thead>\n      <tbody>${rows.map((it, i) => `<tr><td>${i + 1}</td><td>${esc(it.c)}</td><td>${esc(nomeTela(it.n))}</td><td>${esc(it.u)}</td><td></td><td></td></tr>`).join("")}\n      ${Array.from({
      length: 12
    }, () => "<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>").join("")}</tbody></table>\n      <div class="pass"><div>Contado por</div><div>Conferido por</div><div>Data / hora</div></div></div>`;
    let box = document.getElementById("opsPrint");
    if (!box) {
      box = document.createElement("div");
      box.id = "opsPrint";
      document.body.appendChild(box);
    }
    box.innerHTML = html;
    document.body.classList.add("imprimindo-op");
    const fim = () => {
      document.body.classList.remove("imprimindo-op");
      window.removeEventListener("afterprint", fim);
    };
    window.addEventListener("afterprint", fim);
    window.print();
    setTimeout(fim, 1500);
  }
  const UI = {
    inv: ls.get("sel", ""),
    passo: ls.get("passo", ""),
    local: ls.get("local", ""),
    busca: "",
    sel: "",
    qtd: "",
    filtro: "dif",
    q: "",
    tipoF: "",
    lim: 200,
    meus: "meus",
    novo: false,
    foco: "",
    folhaTipo: "",
    folhaMov: true,
    folhaQ: "",
    zerar: true,
    site: true
  };
  let RAIZ = null, ocupado = false, ultPuxar = 0;
  const kpi = (rot, val, sub, cor, dica) => `<div class="card p-4"${dica ? ` title="${esc(dica)}"` : ""}><div class="text-[11px] uppercase tracking-wide muted">${rot}</div><div class="text-[26px] leading-tight font-bold tracking-tight mt-1 num"${cor ? ` style="color:var(${cor})"` : ""}>${val}</div>${sub ? `<div class="text-xs muted mt-1">${sub}</div>` : ""}</div>`;
  const lbl = (t, h, cls) => `<label class="flex flex-col ${cls || ""}"><span class="text-[11px] muted mb-1">${t}</span>${h}</label>`;
  const selo = H => {
    const s = SIT[H.situacao] || SIT.prep;
    return `<span class="badge"><span style="color:var(${s[1]})">●</span>${s[0]}</span>`;
  };
  const pct = (a, b) => b ? Math.round(100 * a / b) + "%" : "–";
  function render(el) {
    if (el) RAIZ = el;
    el = RAIZ;
    if (!el) return;
    ligar(el);
    if (!carregado) {
      el.innerHTML = '<div class="card p-6 text-sm muted">Carregando…</div>';
      pronto().then(() => render());
      return;
    }
    const g = ger(), lista = inventarios();
    let H = lista.find(h => h.inv === UI.inv) || lista.find(h => h.situacao !== "fech") || lista[0] || null;
    UI.inv = H ? H.inv : "";
    const passos = g >= 1 ? PASSOS : PASSOS.filter(p => p[0] === "contar");
    if (!passos.some(p => p[0] === UI.passo)) UI.passo = g >= 1 && H && H.situacao === "prep" ? "preparar" : g >= 1 && H && H.situacao === "fech" ? "fechar" : "contar";
    const topo = `<div class="flex flex-wrap items-center justify-between gap-3 mb-4">\n      ${H && passos.length > 1 && !UI.novo ? `<div class="seg" role="group" aria-label="Passos do inventário">${passos.map(([k, t]) => `<button type="button" data-invpasso="${k}" aria-pressed="${UI.passo === k}">${t}</button>`).join("")}</div>` : "<div></div>"}\n      <div class="flex flex-wrap items-center gap-3">\n        ${lista.length > 1 && !UI.novo ? `<select class="ctl" data-invcampo="inv" aria-label="Inventário">${lista.map(h => `<option value="${esc(h.inv)}" ${H && h.inv === H.inv ? "selected" : ""}>${esc(h.nome)} · ${brData(h.data)}</option>`).join("")}</select>` : H && !UI.novo ? `<b class="text-sm">${esc(H.nome)} · ${brData(H.data)}</b>` : ""}\n        ${H && !UI.novo ? selo(H) : ""}\n        ${g >= 2 && H && !UI.novo ? '<button type="button" class="btn" data-inv="novo">Novo inventário</button>' : ""}\n      </div></div>`;
    let corpo;
    if (!H || UI.novo) corpo = g >= 2 ? rNovo(H) : '<div class="card p-6 text-sm muted">Nenhum inventário aberto.</div>'; else {
      const C = catalogo(H);
      if (!C || C.incompleto) {
        corpo = `<div class="card p-6 text-sm flex flex-wrap items-center gap-3"><span class="muted">Baixando a lista do inventário${C ? ` (${C.tem} de ${C.de})` : ""}…</span>${admin() ? '<button type="button" class="btn ml-auto" data-inv="excluir">Excluir inventário</button>' : ""}</div>`;
        if (comp() && Date.now() - ultPuxar > 1e4) {
          ultPuxar = Date.now();
          BANCO.puxar().then(() => {
            ver++;
            agendar();
          }).catch(() => {});
        }
      } else {
        const P = apurar(H, C);
        corpo = ({
          preparar: rPreparar,
          contar: rContar,
          conferir: rConferir,
          fechar: rFechar
        }[UI.passo] || rContar)(H, C, P);
      }
    }
    const tela = guardarTela(el);
    el.innerHTML = topo + corpo;
    devolverTela(el, tela);
  }
  function guardarTela(el) {
    const a = document.activeElement, t = {
      rol: {},
      abertos: [],
      foco: null
    };
    el.querySelectorAll("[data-rolagem]").forEach(x => {
      t.rol[x.dataset.rolagem] = x.scrollTop;
    });
    el.querySelectorAll("details[data-invdet]").forEach(x => {
      if (x.open) t.abertos.push(x.dataset.invdet);
    });
    if (a && el.contains(a)) {
      const k = [ "data-invbusca", "data-invqtd", "data-invconfq", "data-invfolhaq", "data-invlocnovo" ].find(k => a.hasAttribute(k));
      if (k) t.foco = {
        k: k,
        ini: a.selectionStart,
        fim: a.selectionEnd
      };
    }
    return t;
  }
  function devolverTela(el, t) {
    el.querySelectorAll("[data-rolagem]").forEach(x => {
      if (t.rol[x.dataset.rolagem]) x.scrollTop = t.rol[x.dataset.rolagem];
    });
    el.querySelectorAll("details[data-invdet]").forEach(x => {
      if (t.abertos.includes(x.dataset.invdet)) x.open = true;
    });
    const pedido = UI.foco ? {
      busca: "data-invbusca",
      qtd: "data-invqtd"
    }[UI.foco] : null;
    UI.foco = "";
    const k = pedido || t.foco && t.foco.k;
    if (!k) return;
    const x = el.querySelector(`[${k}]`);
    if (!x) return;
    try {
      x.focus({
        preventScroll: true
      });
      if (!pedido && t.foco.ini != null) x.setSelectionRange(t.foco.ini, t.foco.fim);
    } catch (e) {}
  }
  function rNovo(H) {
    const m = new Date, nome = `Inventário ${[ "jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez" ][m.getMonth()]}/${m.getFullYear()}`;
    return `<div class="card p-5" style="max-width:680px"><h2 class="font-semibold">Novo inventário</h2>\n      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">\n        ${lbl("Nome", `<input class="ctl" data-invnovo="nome" value="${esc(nome)}" maxlength="60">`)}\n        ${lbl("Data da contagem", `<input type="date" class="ctl" data-invnovo="data" value="${hojeISO()}">`)}\n        ${lbl("Lista de produtos do ERP", '<input type="file" accept=".xlsx,.xls" class="ctl" data-invnovo="arq" title="Relatório de estoque do ERP: Cód., Nome do Produto, Unid., Saldo">', "sm:col-span-2")}\n      </div>\n      <div class="flex flex-wrap gap-2 mt-4"><button type="button" class="btn btn-pri" data-inv="criar">Importar e criar</button>${H ? '<button type="button" class="btn" data-inv="cancelarNovo">Cancelar</button>' : ""}</div></div>`;
  }
  function rPreparar(H, C, P) {
    const ed = ger() >= 2 && H.situacao !== "fech", L = H.lote, inc = new Set(H.tiposInc || []);
    const porT = new Map;
    for (const t of L.tipos) porT.set(t, {
      n: 0,
      sal: 0,
      neg: 0,
      mov: 0
    });
    for (const it of C.itens) {
      const o = porT.get(it.t);
      if (!o) continue;
      o.n++;
      if (Math.abs(it.s) > 1e-9) o.sal++;
      if (it.s < -1e-9) o.neg++;
      if (it.m) o.mov++;
    }
    const tipos = [ ...porT.entries() ].sort((a, b) => b[1].n - a[1].n);
    const nSal = C.itens.filter(i => Math.abs(i.s) > 1e-9).length, nNeg = C.itens.filter(i => i.s < -1e-9).length, nPar = C.itens.filter(i => !i.m && Math.abs(i.s) <= 1e-9).length;
    const sel = C.itens.filter(i => inc.has(i.t) && !P.alias.has(i.c)).length;
    const peso = gr => (gr.itens.some(i => i.m || Math.abs(i.s) > 1e-9) ? 0 : 2) + (gr.itens.some(i => inc.has(i.t)) ? 0 : 1);
    const rep = C.grupos.slice().sort((a, b) => peso(a) - peso(b) || a.k.localeCompare(b.k)).map(gr => {
      const e = escolha(H, gr), nm = "rep-" + gr.k.replace(/[^A-Z0-9]/g, "").slice(0, 40) + gr.itens[0].c;
      return `<tr><td>${esc(nomeTela(gr.itens[0].n))}<div class="text-[11px] muted">${esc(gr.itens[0].t)}</div></td><td><div class="flex flex-wrap gap-x-4 gap-y-1">${gr.itens.map(i => `<label class="flex items-center gap-1.5 text-xs"><input type="radio" name="${esc(nm)}" data-invrep="${esc(gr.k)}" value="${esc(i.c)}" ${e === i.c ? "checked" : ""} ${ed ? "" : "disabled"}><b>${esc(i.c)}</b> <span class="muted">${esc(i.u)} · saldo ${fq(i.s)}${i.m ? " · com movimento" : ""}</span></label>`).join("")}\n        <label class="flex items-center gap-1.5 text-xs"><input type="radio" name="${esc(nm)}" data-invrep="${esc(gr.k)}" value="*" ${e === "*" ? "checked" : ""} ${ed ? "" : "disabled"}>todos valem</label></div></td></tr>`;
    }).join("");
    return `\n      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">\n        ${kpi("Produtos na lista", f0(C.itens.length), "ERP · " + esc(L.dataLista))}\n        ${kpi("Com saldo no ERP", f0(nSal), `${f0(nNeg)} negativo${nNeg === 1 ? "" : "s"}`)}\n        ${kpi("Sem movimento", f0(nPar), L.invAnterior ? "desde " + brData(L.invAnterior) : "", "", "Saldo zero e nenhum movimento desde o último inventário do ERP")}\n        ${kpi("Entram na contagem", f0(sel), `${f0(inc.size)} tipo${inc.size === 1 ? "" : "s"}`, "--accent")}\n      </div>\n      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">\n        <div class="card p-5"><div class="flex flex-wrap items-center justify-between gap-3"><h2 class="font-semibold">Tipos no inventário</h2>\n          ${ed ? `<label class="btn" title="Lista nova do ERP (as contagens ficam)">Trocar a lista<input type="file" accept=".xlsx,.xls" class="hidden" data-invarq="lista"></label>` : ""}</div>\n          <div class="text-xs muted mt-1">Lista do ERP de ${esc(L.dataLista)}${L.invAnterior ? ` · último inventário no ERP ${brData(L.invAnterior)}` : ""}</div>\n          <div class="tblwrap mt-3"><table class="dt"><thead><tr><th></th><th>Tipo</th><th class="r">Itens</th><th class="r">Com saldo</th><th class="r">Negativos</th><th class="r" title="Com algum movimento desde o último inventário">Com movimento</th></tr></thead><tbody>\n          ${tipos.map(([t, o]) => `<tr><td><input type="checkbox" data-invtipo="${esc(t)}" ${inc.has(t) ? "checked" : ""} ${ed ? "" : "disabled"} aria-label="${esc(t || "(sem tipo)")}"></td><td>${esc(t || "(sem tipo)")}</td><td class="r num">${f0(o.n)}</td><td class="r num">${f0(o.sal)}</td><td class="r num">${o.neg ? `<span style="color:var(--down)">${f0(o.neg)}</span>` : '<span class="muted">–</span>'}</td><td class="r num">${f0(o.mov)}</td></tr>`).join("")}\n          </tbody></table></div></div>\n        <div class="flex flex-col gap-4">\n          <div class="card p-5"><h2 class="font-semibold">Locais da contagem</h2>\n            <div class="flex flex-wrap gap-2 mt-3">${(H.locais || []).map(l => `<span class="chip">${esc(l)}${P.loc.get(l) ? ` <span class="muted" title="Lançamentos">${f0(P.loc.get(l).n)}</span>` : ""}${ed && !P.loc.get(l) ? `<button type="button" data-invlocdel="${esc(l)}" aria-label="Tirar ${esc(l)}" style="background:none;border:0;padding:0 0 0 2px;cursor:pointer;color:var(--ink-2)">✕</button>` : ""}</span>`).join("") || '<span class="text-sm muted">Nenhum local.</span>'}</div>\n            ${ed ? `<div class="flex flex-wrap gap-2 mt-3"><input class="ctl grow" data-invlocnovo placeholder="Novo local" maxlength="40" value="${esc(UI.locNovo || "")}"><button type="button" class="btn" data-inv="addLocal">Incluir</button></div>` : ""}</div>\n          <div class="card p-5"><h2 class="font-semibold">Inventário</h2>\n            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">\n              ${lbl("Nome", `<input class="ctl" data-invcab="nome" value="${esc(H.nome)}" maxlength="60" ${ed ? "" : "disabled"}>`)}\n              ${lbl("Data da contagem", `<input type="date" class="ctl" data-invcab="data" value="${esc(H.data)}" ${ed ? "" : "disabled"}>`)}\n              ${lbl("Tolerância (un.)", `<input type="text" inputmode="decimal" class="ctl" data-invcab="tolun" value="${esc(fq((H.tol || {}).un || 0))}" ${ed ? "" : "disabled"} title="Diferença aceita sem recontar">`)}\n              ${lbl("Tolerância (%)", `<input type="text" inputmode="decimal" class="ctl" data-invcab="tolpct" value="${esc(fq((H.tol || {}).pct || 0))}" ${ed ? "" : "disabled"} title="Diferença aceita sem recontar, em % do saldo do ERP">`)}\n            </div>\n            <div class="flex flex-wrap items-center gap-2 mt-4">\n              ${ed && H.situacao === "prep" ? '<button type="button" class="btn btn-pri" data-inv="comecar">Começar a contagem</button>' : ""}\n              ${H.situacao !== "prep" ? `<span class="text-xs muted"${H.criadoPor ? ` title="${esc(curto(H.criadoPor))}"` : ""}>Criado em ${tsTxt(H.criadoEm).slice(0, 10)}</span>` : ""}\n              ${admin() ? '<button type="button" class="btn ml-auto" data-inv="excluir">Excluir inventário</button>' : ""}\n            </div></div>\n        </div>\n      </div>\n      <details class="card p-5 mt-4" data-invdet="rep"><summary class="font-semibold">Nomes repetidos <span class="muted font-normal">${f0(C.grupos.length)} · ${f0(P.alias.size)} código${P.alias.size === 1 ? "" : "s"} fora da contagem</span></summary>\n        <div class="tblwrap mt-3" style="max-height:60vh" data-rolagem="rep"><table class="dt"><thead><tr><th>Produto</th><th title="A contagem do nome vai para o código marcado">Código que vale</th></tr></thead><tbody>\n        ${rep || '<tr><td colspan="2" class="muted">Nenhum nome repetido.</td></tr>'}</tbody></table></div></details>`;
  }
  function rContar(H, C, P) {
    if (H.situacao === "prep") return `<div class="card p-6 flex flex-wrap items-center gap-3"><b>A contagem ainda não começou.</b>${ger() >= 2 ? '<button type="button" class="btn btn-pri" data-inv="comecar">Começar a contagem</button>' : ""}</div>`;
    if (H.situacao === "fech") return `<div class="card p-6 text-sm"><b>Inventário fechado</b>${H.fech ? ` em ${tsTxt(H.fech.em).slice(0, 10)}` : ""}</div>`;
    const pode = podeContar(), rod = H.rodada || 1, loc = (H.locais || []).includes(UI.local) ? UI.local : "";
    if (!loc) UI.local = "";
    const meu = eu(), aqui = new Map;
    for (const l of P.L) if (l.l === loc && (l.r || 1) === rod) aqui.set(l.c, (aqui.get(l.c) || 0) + (+l.q || 0));
    const doLocal = P.L.filter(l => l.l === loc && (l.r || 1) === rod), meus = doLocal.filter(l => UI.meus === "todos" || l.por === meu).sort((a, b) => (b.em || 0) - (a.em || 0));
    const it = UI.sel ? C.porCod.get(UI.sel) : null, inc = new Set(H.tiposInc || []);
    const rec = rod > 1 ? (H.recontar || []).map(c => C.porCod.get(c)).filter(Boolean) : [];
    const recFeito = new Set(P.L.filter(l => (l.r || 1) === rod).map(l => {
      const i0 = C.porCod.get(l.c);
      return i0 && P.alias.has(i0.c) ? P.alias.get(i0.c).c : l.c;
    }));
    const locAnt = c => {
      const a = P.A.get(c);
      return a ? [ ...a.loc.keys() ].join(", ") : "";
    };
    const nCont = linhasConf(H, C, P).filter(r => r.dentro && Math.abs(r.it.s) > 1e-9), feitos = nCont.filter(r => r.a).length;
    return `\n      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4">\n        <div class="card p-5">\n          <div class="flex flex-wrap items-end gap-3">\n            ${lbl("Local", `<select class="ctl" data-invcampo="local" style="min-width:220px"><option value="">Escolha o local</option>${(H.locais || []).map(l => `<option ${l === loc ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`)}\n            <div><div class="text-[11px] muted mb-1">Contagem</div><div class="text-sm font-semibold" style="height:34px;display:flex;align-items:center">${ROD[rod]}</div></div>\n          </div>\n          ${!pode ? '<div class="text-sm muted mt-4">Somente leitura.</div>' : !loc ? '<div class="rounded-xl p-4 mt-4 text-sm" style="background:var(--surface-2)">Escolha o local para começar.</div>' : `\n          <input type="search" class="ctl w-full mt-4" style="height:48px;font-size:17px" data-invbusca placeholder="Código ou nome do produto" value="${esc(UI.busca)}" autocomplete="off" enterkeyhint="search" aria-label="Código ou nome do produto">\n          <div data-invres>${resultados(H, C, P, aqui)}</div>\n          ${it ? `<div class="rounded-xl p-4 mt-3" style="background:var(--surface-2)">\n            <div class="text-[11px] muted">cód. ${esc(it.c)} · ${esc(it.t || "sem tipo")}${!inc.has(it.t) ? ' · <span style="color:var(--warn)">fora dos tipos do inventário</span>' : ""}</div>\n            <div class="text-lg font-semibold leading-snug mt-0.5">${esc(nomeTela(it.n))}</div>\n            <div class="flex flex-wrap items-end gap-3 mt-3">\n              ${lbl(`Quantidade (${esc(it.u || "un.")})`, `<input type="text" inputmode="decimal" class="ctl text-right num" style="width:160px;height:52px;font-size:22px" data-invqtd value="${esc(UI.qtd)}" autocomplete="off" enterkeyhint="done">`)}\n              <button type="button" class="btn btn-pri" style="height:52px;min-width:110px" data-inv="lancar">Lançar</button>\n              <button type="button" class="btn" style="height:52px" data-inv="limparSel">Cancelar</button>\n            </div>\n            ${aqui.has(it.c) ? `<div class="text-xs muted mt-2">Já lançado aqui nesta contagem: <b>${fq(aqui.get(it.c))} ${esc(it.u)}</b></div>` : ""}</div>` : ""}`}\n        </div>\n        <div class="flex flex-col gap-4">\n          <div class="grid grid-cols-2 gap-3">\n            ${kpi("Aqui", f0(doLocal.length), `lançamento${doLocal.length === 1 ? "" : "s"} · ${f0(aqui.size)} ite${aqui.size === 1 ? "m" : "ns"}`)}\n            ${kpi("Inventário", pct(feitos, nCont.length), `${f0(feitos)} de ${f0(nCont.length)} itens`, "", "Itens com saldo no ERP (dos tipos do inventário) que já têm contagem")}\n          </div>\n          ${rec.length ? `<div class="card p-4"><div class="flex items-center justify-between gap-2"><h2 class="font-semibold text-sm">Para recontar</h2><span class="text-xs muted">${f0(rec.filter(i => recFeito.has(i.c)).length)} de ${f0(rec.length)}</span></div>\n            <div class="mt-2 flex flex-col" style="max-height:300px;overflow:auto" data-rolagem="rec">${rec.map(i => `<button type="button" class="text-left rounded-lg px-2 py-1.5 hover:bg-[var(--surface-2)]" data-invpick="${esc(i.c)}"><div class="text-sm">${recFeito.has(i.c) ? '<span style="color:var(--good)">✓</span> ' : ""}${esc(nomeTela(i.n))}</div><div class="text-[11px] muted">cód. ${esc(i.c)}${locAnt(i.c) ? " · antes em " + esc(locAnt(i.c)) : ""}</div></button>`).join("")}</div></div>` : ""}\n          <div class="card p-4"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-semibold text-sm">Lançamentos${loc ? " · " + esc(loc) : ""}</h2>\n            <div class="seg" role="group" aria-label="De quem"><button type="button" data-invmeus="meus" aria-pressed="${UI.meus !== "todos"}">Meus</button><button type="button" data-invmeus="todos" aria-pressed="${UI.meus === "todos"}">Todos</button></div></div>\n            <div class="mt-2" style="max-height:420px;overflow:auto" data-rolagem="meus"><table class="dt"><tbody>\n            ${meus.slice(0, 60).map(l => {
      const i = C.porCod.get(l.c);
      return `<tr><td class="text-[11px] muted num">${hora(l.em || 0)}</td><td><div class="text-[13px] leading-snug">${esc(i ? nomeTela(i.n) : l.c)}</div><div class="text-[11px] muted"${l.por ? ` title="${esc("Contado por " + curto(l.por))}"` : ""}>cód. ${esc(l.c)}</div></td><td class="r num"><b>${fq(l.q)}</b> <span class="text-[11px] muted">${esc(i ? i.u : "")}</span></td><td class="r">${l.por === meu || ger() >= 2 ? `<button type="button" class="btn" style="padding:2px 8px" data-invdel="${esc(l.id)}" aria-label="Apagar">✕</button>` : ""}</td></tr>`;
    }).join("") || `<tr><td class="muted text-sm">${loc ? "Nenhum lançamento." : "Escolha o local."}</td></tr>`}\n            </tbody></table></div>${meus.length > 60 ? `<div class="text-xs muted mt-2">60 de ${f0(meus.length)}</div>` : ""}</div>\n        </div>\n      </div>\n      <details class="card p-5 mt-4" data-invdet="folha"><summary class="font-semibold">Folha de contagem</summary>\n        <div class="flex flex-wrap items-end gap-3 mt-3">\n          ${lbl("Tipo", `<select class="ctl" data-invcampo="folhaTipo"><option value="">Todos do inventário</option>${(H.lote.tipos || []).map(t => `<option value="${esc(t)}" ${UI.folhaTipo === t ? "selected" : ""}>${esc(t || "(sem tipo)")}</option>`).join("")}</select>`)}\n          ${lbl("Nome ou código", `<input type="search" class="ctl" data-invfolhaq value="${esc(UI.folhaQ)}" placeholder="Ex.: forminha imperial">`)}\n          <label class="flex items-center gap-2 text-sm" style="height:34px" title="Itens com saldo no ERP ou com algum movimento desde o último inventário"><input type="checkbox" data-invcampo="folhaMov" ${UI.folhaMov ? "checked" : ""}>Só itens com saldo ou movimento</label>\n          <button type="button" class="btn" data-inv="folha">Imprimir</button>\n        </div></details>\n      ${ger() >= 2 ? `<details class="card p-5 mt-4" data-invdet="imp"><summary class="font-semibold">Importar contagem de planilha</summary>\n        <div class="flex flex-wrap items-center gap-3 mt-3"><label class="btn" title="Colunas: Código e Quantidade (opcionais: Local e Contagem nº). Sem a coluna Local, vai para o local escolhido acima.">Escolher planilha<input type="file" accept=".xlsx,.xls,.csv" class="hidden" data-invarq="contagem"></label>\n        <span class="text-xs muted">Código · Quantidade · Local · Contagem nº</span></div></details>` : ""}`;
  }
  function buscar(H, C, P, txt) {
    const q = N(txt);
    if (!q) return {
      lista: [],
      mais: 0
    };
    const inc = new Set(H.tiposInc || []), out = [];
    const ex = C.porCod.get(String(txt).trim()) || C.porZero.get(codLimpo(txt));
    if (ex) out.push(P.alias.get(ex.c) || ex);
    let mais = 0;
    for (const it of C.itens) {
      if (P.alias.has(it.c) || !inc.has(it.t) || out.includes(it) || !casa(it.b, q)) continue;
      if (out.length < 12) out.push(it); else mais++;
    }
    return {
      lista: out,
      mais: mais
    };
  }
  function resultados(H, C, P, aqui) {
    if (!UI.busca.trim() || UI.sel) return "";
    const R = buscar(H, C, P, UI.busca);
    if (!R.lista.length) return '<div class="text-sm muted mt-3">Nenhum produto.</div>';
    return `<div class="mt-2 flex flex-col">${R.lista.map(it => `<button type="button" class="text-left rounded-lg px-3 py-2 hover:bg-[var(--surface-2)]" data-invpick="${esc(it.c)}"><div class="text-sm font-medium leading-snug">${esc(nomeTela(it.n))}</div><div class="text-[11px] muted">cód. ${esc(it.c)} · ${esc(it.u)} · ${esc(it.t || "sem tipo")}${aqui.has(it.c) ? ` · <b style="color:var(--good)">aqui: ${fq(aqui.get(it.c))}</b>` : ""}</div></button>`).join("")}\n      ${R.mais ? `<div class="text-xs muted px-3 py-1">+${f0(R.mais)}</div>` : ""}</div>`;
  }
  function rConferir(H, C, P) {
    const ed = ger() >= 2 && H.situacao === "cont", rows = linhasConf(H, C, P), dentro = rows.filter(r => r.dentro);
    const q = N(UI.q), base = rows.filter(r => (!UI.tipoF || r.it.t === UI.tipoF) && casa(r.it.b, q));
    const cnt = k => base.filter(r => filtroOk(k, r)).length;
    const vis = base.filter(r => filtroOk(UI.filtro, r)).sort((a, b) => UI.filtro === "dif" ? Math.abs(b.dif) - Math.abs(a.dif) : UI.filtro === "nao" ? Math.abs(b.it.s) - Math.abs(a.it.s) : a.it.n.localeCompare(b.it.n));
    const cont = rows.filter(r => r.a).length, bate = rows.filter(r => r.st === "bate").length, dif = rows.filter(r => r.st === "dif").length, nao = dentro.filter(r => r.st === "nao").length;
    const comSaldo = dentro.filter(r => Math.abs(r.it.s) > 1e-9), contSaldo = comSaldo.filter(r => r.a).length;
    const tol = H.tol || {}, rod = H.rodada || 1, tiposVis = [ ...new Set(rows.map(r => r.it.t)) ].sort();
    const ST = {
      bate: [ "Bate", "--good" ],
      dif: [ "Diferença", "--serious" ],
      nao: [ "Não contado", "--warn" ],
      parado: [ "Não contado", "--ink-3" ]
    };
    const linha = r => `<tr><td>${ed ? `<input type="checkbox" data-invrec="${esc(r.it.c)}" ${r.rec ? "checked" : ""} aria-label="Recontar">` : r.rec ? "↻" : ""}</td><td class="num">${esc(r.it.c)}</td><td><div class="leading-snug">${esc(nomeTela(r.it.n))}</div><div class="text-[11px] muted">${esc(r.it.t)}${r.a ? " · " + esc(locaisTxt(r.a)) : ""}</div></td><td>${esc(r.it.u)}</td>\n      <td class="r num">${r.it.s < -1e-9 ? `<span style="color:var(--down)">${fq(r.it.s)}</span>` : fq(r.it.s)}</td><td class="r num">${r.a ? `<b>${fq(r.a.tot)}</b>` : '<span class="muted">–</span>'}</td>\n      <td class="r num">${r.a || r.st === "nao" ? `<span style="color:var(${r.dif > 1e-9 ? "--up" : r.dif < -1e-9 ? "--down" : "--ink-2"})">${sinal(r.dif)}</span>` : '<span class="muted">–</span>'}</td>\n      <td><span class="badge"><span style="color:var(${ST[r.st][1]})">●</span>${ST[r.st][0]}</span>${r.a && r.a.rmax > 1 ? ` <span class="text-[11px] muted">${r.a.rmax}ª</span>` : ""}</td>\n      <td class="r">${ed && r.st === "nao" ? `<button type="button" class="btn" style="padding:2px 8px" data-invnaotem="${esc(r.it.c)}" title="Lança 0 (não tem)">Não tem</button>` : ""}</td></tr>`;
    const locs = [ ...P.loc.entries() ].sort((a, b) => b[1].n - a[1].n);
    return `\n      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">\n        ${kpi("Contados", f0(cont), `${f0(contSaldo)} de ${f0(comSaldo.length)} com saldo · ${pct(contSaldo, comSaldo.length)}`, "--accent", "Itens com saldo no ERP (dos tipos do inventário) que já têm contagem")}\n        ${kpi("Batem", f0(bate), pct(bate, cont) + " dos contados", "--good", `Diferença até ${fq(tol.un || 0)} un. ou ${fq(tol.pct || 0)}%`)}\n        ${kpi("Com diferença", f0(dif), "", dif ? "--serious" : "")}\n        ${kpi("Não contados com saldo", f0(nao), "", nao ? "--warn" : "")}\n        ${kpi("Lançamentos", f0(P.L.length), `${f0(new Set(P.L.map(l => l.por)).size)} pessoa${new Set(P.L.map(l => l.por)).size === 1 ? "" : "s"} · ${f0(P.loc.size)} loca${P.loc.size === 1 ? "l" : "is"}`)}\n      </div>\n      <div class="card p-5">\n        <div class="flex flex-wrap items-center justify-between gap-3">\n          <div class="flex flex-wrap gap-2">${FILTROS.map(([k, t]) => `<button type="button" class="chip" data-invfil="${k}" aria-pressed="${UI.filtro === k}">${t} <span class="muted">${f0(cnt(k))}</span></button>`).join("")}</div>\n          <div class="flex flex-wrap items-center gap-2">\n            ${ed ? `<span class="text-xs muted">Contagem</span><div class="seg" role="group" aria-label="Contagem atual" title="Contagem dos novos lançamentos">${[ 1, 2, 3 ].map(n => `<button type="button" data-invrod="${n}" aria-pressed="${rod === n}">${n}ª</button>`).join("")}</div>` : `<span class="text-xs muted">${ROD[rod]}</span>`}\n          </div></div>\n        <div class="flex flex-wrap items-center gap-2 mt-3">\n          <input type="search" class="ctl w-full sm:w-[280px]" data-invconfq placeholder="Buscar código ou nome" value="${esc(UI.q)}">\n          <select class="ctl" data-invcampo="tipoF" aria-label="Tipo"><option value="">Todos os tipos</option>${tiposVis.map(t => `<option value="${esc(t)}" ${UI.tipoF === t ? "selected" : ""}>${esc(t || "(sem tipo)")}</option>`).join("")}</select>\n          <span class="grow"></span>\n          ${ed && vis.length ? `<button type="button" class="btn" data-inv="recontarLista">Recontar os ${f0(vis.length)} da lista</button>` : ""}\n          ${ed && (H.recontar || []).length ? `<button type="button" class="btn" data-inv="limparRec">Limpar recontagem</button>` : ""}\n          <button type="button" class="btn" data-inv="exportarConf">Exportar Excel</button>\n        </div>\n        <div class="tblwrap mt-3" style="max-height:70vh" data-rolagem="conf"><table class="dt"><thead><tr><th title="Recontar">↻</th><th>Cód.</th><th>Produto</th><th>Un.</th><th class="r">ERP</th><th class="r" title="Soma dos locais; em cada local vale a última contagem">Contado</th><th class="r">Diferença</th><th>Situação</th><th></th></tr></thead><tbody>\n          ${vis.slice(0, UI.lim).map(linha).join("") || '<tr><td colspan="9" class="muted">Nenhum item neste filtro.</td></tr>'}\n        </tbody></table></div>\n        ${vis.length > UI.lim ? `<div class="flex flex-wrap items-center gap-3 mt-3"><button type="button" class="btn" data-inv="mais">Mostrar mais</button><span class="text-xs muted">${f0(UI.lim)} de ${f0(vis.length)}</span></div>` : ""}\n      </div>\n      <div class="card p-5 mt-4"><h2 class="font-semibold">Por local</h2>\n        <div class="tblwrap mt-3"><table class="dt"><thead><tr><th>Local</th><th class="r">Lançamentos</th><th class="r">Itens</th><th>Quem contou</th><th class="r">Último</th></tr></thead><tbody>\n        ${locs.map(([l, o]) => `<tr><td>${esc(l)}</td><td class="r num">${f0(o.n)}</td><td class="r num">${f0(o.itens.size)}</td><td class="text-xs">${esc([ ...o.pess ].map(curto).filter(Boolean).join(", ") || "–")}</td><td class="r text-xs muted">${o.ult ? tsTxt(o.ult) : ""}</td></tr>`).join("") || '<tr><td colspan="5" class="muted">Nenhum lançamento.</td></tr>'}\n        </tbody></table></div></div>`;
  }
  function rFechar(H, C, P) {
    const ed = ger() >= 2, fech = H.situacao === "fech", zerar = fech ? (H.fech || {}).zerar !== false : UI.zerar !== false, site = fech ? (H.fech || {}).site !== false : UI.site !== false;
    const R = resultado(H, C, P, zerar), rows = linhasConf(H, C, P), nao = rows.filter(r => r.dentro && r.st === "nao").length;
    const sobra = R.filter(o => o.dif > 1e-9).length, falta = R.filter(o => o.dif < -1e-9).length, iguais = R.filter(o => Math.abs(o.dif) <= 1e-9).length;
    return `\n      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">\n        ${kpi("Vão para o ERP", f0(R.length), `${f0(iguais)} sem mudança`, "--accent")}\n        ${kpi("Sobras", f0(sobra), "itens", sobra ? "--up" : "", "Contado maior que o saldo do ERP (entrada)")}\n        ${kpi("Faltas", f0(falta), "itens", falta ? "--down" : "", "Contado menor que o saldo do ERP (saída)")}\n        ${kpi("Não contados com saldo", f0(nao), zerar ? "entram com zero" : "ficam como estão", nao ? "--warn" : "")}\n      </div>\n      <div class="card p-5" style="max-width:820px">\n        <h2 class="font-semibold">${fech ? "Inventário fechado" : "Fechar o inventário"}</h2>\n        ${fech && H.fech ? `<div class="text-sm ink-2 mt-1"${H.fech.por ? ` title="${esc(curto(H.fech.por))}"` : ""}>${tsTxt(H.fech.em).slice(0, 10)}</div>` : ""}\n        <div class="flex flex-col gap-3 mt-4 text-sm">\n          <div class="flex flex-wrap items-center gap-3"><span class="ink-2" style="min-width:210px">Não contados com saldo</span>\n            <div class="seg" role="group" aria-label="Não contados com saldo"><button type="button" data-invzerar="1" aria-pressed="${zerar}" ${fech || !ed ? "disabled" : ""}>Entram com zero</button><button type="button" data-invzerar="0" aria-pressed="${!zerar}" ${fech || !ed ? "disabled" : ""}>Ficam como estão</button></div></div>\n          <label class="flex items-center gap-2" title="Os produtos do site passam a usar a quantidade contada como contagem física"><input type="checkbox" data-invcampo="site" ${site ? "checked" : ""} ${fech || !ed ? "disabled" : ""}>Usar no estoque do site</label>\n        </div>\n        <div class="flex flex-wrap items-center gap-2 mt-5">\n          <button type="button" class="btn ${fech ? "btn-pri" : ""}" data-inv="erp">Baixar planilha para o ERP</button>\n          ${ed && !fech && H.situacao === "cont" ? '<button type="button" class="btn btn-pri" data-inv="fechar">Fechar inventário</button>' : ""}\n          ${fech && admin() ? '<button type="button" class="btn" data-inv="reabrir">Reabrir</button>' : ""}\n        </div>\n        ${fech && site ? `<div class="text-xs muted mt-3">${aplicado && aplicado.inv === H.inv ? `Estoque do site: ${f0(aplicado.n)} produtos com a contagem de ${brData(H.data)}` : "Estoque do site: vale na próxima vez que a página abrir"}</div>` : ""}\n      </div>`;
  }
  let ultimaAcao = 0, ponteiro = false;
  function ligar(el) {
    if (el.dataset.invOk) return;
    el.dataset.invOk = "1";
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
    const atual = () => {
      const H = indice().cab.get(UI.inv);
      const C = H ? catalogo(H) : null;
      return {
        H: H,
        C: C && !C.incompleto ? C : null
      };
    };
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
      const b = e.target.closest("button, [data-invpick]");
      if (!b || !el.contains(b) || b.disabled) return;
      const {H: H, C: C} = atual(), d = b.dataset;
      if (d.invpasso) {
        UI.passo = d.invpasso;
        ls.set("passo", UI.passo);
        UI.lim = 200;
        render();
        return;
      }
      if (d.invfil) {
        UI.filtro = d.invfil;
        UI.lim = 200;
        render();
        return;
      }
      if (d.invmeus) {
        UI.meus = d.invmeus;
        render();
        return;
      }
      if (d.invpick) {
        UI.sel = d.invpick;
        UI.qtd = "";
        UI.foco = "qtd";
        render();
        return;
      }
      if (d.invzerar) {
        UI.zerar = d.invzerar === "1";
        render();
        return;
      }
      if (d.invdel && H) {
        fazer(() => apagarLanc(H, d.invdel));
        return;
      }
      if (d.invnaotem && H && C) {
        fazer(() => naoTem(H, C, d.invnaotem));
        return;
      }
      if (d.invlocdel && H) {
        const l = d.invlocdel;
        fazer(() => salvarCab(H.inv, X => {
          X.locais = (X.locais || []).filter(x => x !== l);
        }, "Inventário: tirou o local " + l));
        return;
      }
      if (d.invrod && H) {
        const n = +d.invrod;
        fazer(() => salvarCab(H.inv, X => {
          if (X.rodada === n) return false;
          X.rodada = n;
        }, `Inventário: ${ROD[n]}`));
        return;
      }
      const ac = d.inv;
      if (!ac) return;
      switch (ac) {
       case "novo":
        UI.novo = true;
        render();
        return;

       case "cancelarNovo":
        UI.novo = false;
        render();
        return;

       case "criar":
        {
          const v = k => el.querySelector(`[data-invnovo="${k}"]`);
          fazer(() => criar(v("nome").value, v("data").value, v("arq").files && v("arq").files[0]), true, true);
          return;
        }

       case "limparSel":
        UI.sel = "";
        UI.qtd = "";
        UI.foco = "busca";
        render();
        return;

       case "lancar":
        if (H && C) {
          const q = el.querySelector("[data-invqtd]");
          if (q) UI.qtd = q.value;
          fazer(() => lancar(H, C), true, true);
        }
        return;

       case "mais":
        UI.lim += 300;
        render();
        return;

       case "addLocal":
        {
          const x = el.querySelector("[data-invlocnovo]"), l = (x ? x.value : "").replace(/\s+/g, " ").trim();
          if (!l || !H) return;
          UI.locNovo = "";
          fazer(() => salvarCab(H.inv, X => {
            if ((X.locais || []).some(y => N(y) === N(l))) return false;
            X.locais = (X.locais || []).concat([ l.slice(0, 40) ]);
          }, "Inventário: local " + l));
          return;
        }

       case "comecar":
        if (H) fazer(async () => {
          await salvarCab(H.inv, X => {
            if (X.situacao !== "prep") return false;
            X.situacao = "cont";
            X.inicioEm = Date.now();
          }, `Inventário: começou a contagem de "${H.nome}"`);
          UI.passo = "contar";
          ls.set("passo", "contar");
        });
        return;

       case "recontarLista":
        if (H && C) fazer(async () => {
          const P = apurar(H, C), q = N(UI.q), cods = linhasConf(H, C, P).filter(r => filtroOk(UI.filtro, r) && (!UI.tipoF || r.it.t === UI.tipoF) && casa(r.it.b, q)).map(r => r.it.c);
          if (!confirm(`Marcar ${cods.length} ite${cods.length === 1 ? "m" : "ns"} para recontar?`)) return;
          await salvarCab(H.inv, X => {
            const s = new Set(X.recontar || []);
            cods.forEach(c => s.add(c));
            X.recontar = [ ...s ];
            if ((X.rodada || 1) < 2) X.rodada = 2;
          }, `Inventário: ${cods.length} itens para recontar`);
        });
        return;

       case "limparRec":
        if (H) fazer(() => {
          if (!confirm("Tirar todos os itens da recontagem?")) return;
          return salvarCab(H.inv, X => {
            X.recontar = [];
          }, "Inventário: limpou a recontagem");
        });
        return;

       case "exportarConf":
        if (H && C) fazer(() => exportarConf(H, C, apurar(H, C)), false);
        return;

       case "folha":
        if (H && C) fazer(() => imprimirFolha(H, C), false);
        return;

       case "erp":
        if (H && C) fazer(() => baixarERP(H, C, apurar(H, C)), false);
        return;

       case "fechar":
        if (H && C) fazer(async () => {
          const zerar = UI.zerar !== false, site = UI.site !== false;
          if (!confirm(`Fechar "${H.nome}"? Depois de fechado, ninguém lança mais contagem.`)) return;
          const fechou = await salvarCab(H.inv, X => {
            if (X.situacao !== "cont") return false;
            X.situacao = "fech";
            X.fech = {
              em: Date.now(),
              por: eu(),
              zerar: zerar,
              site: site
            };
          }, `Inventário: fechou "${H.nome}"`);
          if (fechou && comp()) await gravar((indice().cat.get(H.inv) || []).map(d => ({
            id: d.id,
            dados: d
          })), `Inventário: lista de "${H.nome}" liberada`);
          aviso("<b>Inventário fechado</b>", "ok", 4e3);
        });
        return;

       case "reabrir":
        if (H) fazer(() => {
          if (!confirm(`Reabrir "${H.nome}" para contagem?`)) return;
          return salvarCab(H.inv, X => {
            X.situacao = "cont";
            X.fech = null;
          }, `Inventário: reabriu "${H.nome}"`);
        });
        return;

       case "excluir":
        if (H) fazer(() => excluir(H));
        return;
      }
    });
    el.addEventListener("change", e => {
      const x = e.target, {H: H, C: C} = atual(), d = x.dataset;
      if (d.invcampo) {
        const k = d.invcampo;
        if (k === "inv") {
          UI.inv = x.value;
          ls.set("sel", UI.inv);
          UI.sel = "";
          UI.busca = "";
          render();
          return;
        }
        if (k === "local") {
          UI.local = x.value;
          ls.set("local", UI.local);
          UI.foco = "busca";
          render();
          return;
        }
        if (k === "folhaMov" || k === "site") {
          UI[k] = x.checked;
          if (k === "site") render();
          return;
        }
        UI[k] = x.value;
        UI.lim = 200;
        render();
        return;
      }
      if (!H) return;
      if (d.invtipo != null) {
        const t = d.invtipo, on = x.checked;
        fazer(() => salvarCab(H.inv, X => {
          const s = new Set(X.tiposInc || []);
          if (on) s.add(t); else s.delete(t);
          X.tiposInc = (X.lote.tipos || []).filter(y => s.has(y));
        }, `Inventário: ${on ? "incluiu" : "tirou"} ${t || "(sem tipo)"}`));
        return;
      }
      if (d.invrep != null) {
        const k = d.invrep, v = x.value;
        fazer(() => salvarCab(H.inv, X => {
          X.rep = Object.assign({}, X.rep || {}, {
            [k]: v
          });
        }, "Inventário: código que vale num nome repetido"));
        return;
      }
      if (d.invrec != null) {
        const c = d.invrec, on = x.checked;
        fazer(() => salvarCab(H.inv, X => {
          const s = new Set(X.recontar || []);
          if (on) s.add(c); else s.delete(c);
          X.recontar = [ ...s ];
        }, `Inventário: recontar ${c}`));
        return;
      }
      if (d.invcab) {
        const k = d.invcab, v = x.value;
        fazer(() => salvarCab(H.inv, X => {
          if (k === "nome") {
            const n = v.trim().slice(0, 60);
            if (!n || n === X.nome) return false;
            X.nome = n;
          } else if (k === "data") {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v === X.data) return false;
            X.data = v;
          } else {
            const n = num(v);
            if (!isFinite(n) || n < 0) throw new Error("tolerância inválida");
            X.tol = Object.assign({
              un: 0,
              pct: 0
            }, X.tol || {}, {
              [k === "tolun" ? "un" : "pct"]: n
            });
          }
        }, "Inventário: alterou os dados"));
        return;
      }
      if (d.invarq) {
        const f = x.files && x.files[0];
        x.value = "";
        if (!f) return;
        if (d.invarq === "lista") fazer(() => {
          if (!confirm("Trocar a lista do ERP? As contagens continuam.")) return;
          return trocarLista(H, f);
        }); else if (d.invarq === "contagem" && C) fazer(() => importarContagem(H, C, f));
      }
    });
    el.addEventListener("input", e => {
      const x = e.target, d = x.dataset;
      if (d.invbusca != null) {
        const tinha = !!UI.sel;
        UI.busca = x.value;
        UI.sel = "";
        if (tinha) {
          render();
          return;
        }
        const {H: H, C: C} = atual(), box = el.querySelector("[data-invres]");
        if (H && C && box) {
          const P = apurar(H, C), aqui = new Map;
          for (const l of P.L) if (l.l === UI.local && (l.r || 1) === (H.rodada || 1)) aqui.set(l.c, (aqui.get(l.c) || 0) + (+l.q || 0));
          box.innerHTML = resultados(H, C, P, aqui);
        }
        return;
      }
      if (d.invqtd != null) {
        UI.qtd = x.value;
        return;
      }
      if (d.invlocnovo != null) {
        UI.locNovo = x.value;
        return;
      }
      if (d.invfolhaq != null) {
        UI.folhaQ = x.value;
        return;
      }
      if (d.invconfq != null) {
        UI.q = x.value;
        UI.lim = 200;
        clearTimeout(tmBusca);
        tmBusca = setTimeout(() => render(), 250);
      }
    });
    el.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      const x = e.target, d = x.dataset;
      if (d.invbusca != null) {
        e.preventDefault();
        const {H: H, C: C} = atual();
        if (!H || !C) return;
        const R = buscar(H, C, apurar(H, C), x.value), ex = C.porCod.get(x.value.trim()) || C.porZero.get(codLimpo(x.value));
        const it = ex ? R.lista[0] : R.lista.length === 1 ? R.lista[0] : null;
        if (it) {
          UI.sel = it.c;
          UI.qtd = "";
          UI.foco = "qtd";
          render();
        }
        return;
      }
      if (d.invqtd != null) {
        e.preventDefault();
        UI.qtd = x.value;
        const {H: H, C: C} = atual();
        if (H && C) fazer(() => lancar(H, C), true, true);
        return;
      }
      if (d.invlocnovo != null) {
        e.preventDefault();
        const b = el.querySelector('[data-inv="addLocal"]');
        if (b) b.click();
      }
    });
  }
  let tmBusca = null, tmR = null, fila = Promise.resolve();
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
    if (lojas && lojas.has && lojas.has(LOJA)) {
      ver++;
      agendar();
    }
  });
  let aplicado = null;
  async function aplicarNoSite(DD) {
    await pronto();
    const fech = inventarios().filter(h => h.situacao === "fech" && h.fech && h.fech.site !== false && h.data).sort((a, b) => a.data.localeCompare(b.data));
    if (!fech.length || !DD || !DD.produtos || !DD.meta) return null;
    const PR = DD.produtos, porExato = new Map, porCod = new Map, porNome = new Map;
    PR.forEach((p, i) => {
      const e = String(p[1] ?? "").trim().replace(/^'/, "");
      if (e && !porExato.has(e)) porExato.set(e, i);
      const c = codLimpo(p[1]);
      if (c && !porCod.has(c)) porCod.set(c, i);
      const k = chaveProd(p[0]);
      if (k && !porNome.has(k)) porNome.set(k, i);
    });
    const E = DD.estoque || (DD.estoque = {
      p: [],
      saldo: [],
      un: []
    });
    const ct = E.cont || (E.cont = {
      p: [],
      data: [],
      qtd: [],
      sis: [],
      semData: []
    });
    const idx = new Map(ct.p.map((p, i) => [ p, i ])), noE = new Set(E.p);
    let n = 0, ult = null;
    for (const H of fech) {
      const C = catalogo(H);
      if (!C || C.incompleto) continue;
      const P = apurar(H, C), zerar = H.fech.zerar !== false, d = serialDeISO(H.data) - DD.meta.serial0;
      const lista = linhasConf(H, C, P).filter(r => r.a || zerar && r.dentro).map(r => ({
        it: r.it,
        q: r.a ? r.a.tot : 0
      }));
      if (zerar) for (const c of P.alias.keys()) {
        const it = C.porCod.get(c);
        if (it && (H.tiposInc || []).includes(it.t)) lista.push({
          it: it,
          q: 0
        });
      }
      const melhor = new Map;
      for (const o of lista) {
        let p = porExato.get(o.it.c), conf = 3;
        if (p === undefined && C.porZero.get(codLimpo(o.it.c)) === o.it) {
          p = porCod.get(codLimpo(o.it.c));
          conf = 2;
        }
        if (p === undefined) {
          p = porNome.get(chaveProd(nomeCompleto(o.it)));
          conf = 1;
        }
        if (p === undefined) continue;
        const b = melhor.get(p);
        if (!b || conf > b.conf || conf === b.conf && o.q > b.o.q) melhor.set(p, {
          o: o,
          conf: conf
        });
      }
      let m = 0;
      for (const [p, {o: o}] of melhor) {
        const j = idx.get(p);
        if (j !== undefined) {
          if (ct.data[j] > d) continue;
          ct.data[j] = d;
          ct.qtd[j] = o.q;
          ct.sis[j] = o.it.s;
          ct.semData[j] = 0;
        } else {
          idx.set(p, ct.p.length);
          ct.p.push(p);
          ct.data.push(d);
          ct.qtd.push(o.q);
          ct.sis.push(o.it.s);
          ct.semData.push(0);
        }
        if (!noE.has(p)) {
          noE.add(p);
          E.p.push(p);
          E.saldo.push(0);
          E.un.push(o.it.u || "");
          if (E.comp) for (const k in E.comp) if (Array.isArray(E.comp[k])) E.comp[k].push(0);
        }
        m++;
      }
      ult = {
        inv: H.inv,
        nome: H.nome,
        data: H.data,
        n: m
      };
      n += m;
    }
    aplicado = ult;
    if (ult) DD.meta.inventario = ult;
    return ult;
  }
  function resumo() {
    if (!carregado) return null;
    const H = inventarios().find(h => h.situacao === "cont");
    if (!H) return null;
    const C = catalogo(H);
    if (!C || C.incompleto) return {
      nome: H.nome,
      situacao: H.situacao
    };
    const rows = linhasConf(H, C, apurar(H, C)).filter(r => r.dentro && Math.abs(r.it.s) > 1e-9);
    return {
      nome: H.nome,
      situacao: H.situacao,
      lista: rows.length,
      contados: rows.filter(r => r.a).length
    };
  }
  return {
    render: render,
    aplicarNoSite: aplicarNoSite,
    resumo: resumo,
    pronto: pronto,
    _t: {
      UI: UI,
      indice: indice,
      catalogo: catalogo,
      apurar: apurar,
      linhasConf: linhasConf,
      resultado: resultado,
      lerListaERP: lerListaERP,
      buscar: buscar,
      aliasDe: aliasDe,
      num: num
    }
  };
}();