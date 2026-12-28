"use strict";

window.DDSol = function() {
  const BANCO = window.DDBanco || null;
  const LOJA = "sol", DB_NOME = "pcpdemo_sol";
  const SIT = {
    rec: [ "Recebida", "--s1" ],
    ana: [ "Em análise", "--warn" ],
    apr: [ "Aprovada", "--s4" ],
    and: [ "Em andamento", "--s2" ],
    con: [ "Concluída", "--good" ],
    rcs: [ "Recusada", "--critical" ],
    can: [ "Cancelada", "--neutral" ]
  };
  const ABERTAS = [ "rec", "ana", "apr", "and" ], FECHADAS = [ "con", "rcs", "can" ];
  const PARA = {
    pcp: "PCP",
    dir: "Diretoria"
  };
  const PRIO = {
    urg: [ "Urgente", "--critical" ],
    alta: [ "Alta", "--serious" ],
    normal: [ "Normal", "" ],
    baixa: [ "Baixa", "--neutral" ]
  };
  const PRIO_ORD = [ "urg", "alta", "normal", "baixa" ];
  const TIPOS = [ "Compra de material", "Contratação de pessoas", "Manutenção", "Máquina ou equipamento", "Ferramenta ou utensílio", "Treinamento", "Melhoria no processo", "Outros" ];
  const SETORES = [ "Pintura", "Destaque", "Corte", "Papel", "Acetato", "Montagem", "Embalagem", "Expedição", "Estoque", "PCP", "Comercial", "Administrativo", "Manutenção" ];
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
  const nf1 = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1
  });
  const nf2 = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const f0 = v => v == null || !isFinite(v) ? "–" : nf0.format(Math.round(v));
  const fR = v => v == null || !isFinite(v) ? "–" : "R$ " + nf2.format(v);
  const fIn = v => v == null || v === "" || !isFinite(v) ? "" : nf2.format(v).replace(/\./g, "").replace(/,00$/, "");
  const p2 = n => String(n).padStart(2, "0");
  const isoDe = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const hojeISO = () => isoDe(new Date);
  const brData = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
  const tsTxt = ts => {
    const d = new Date(ts);
    return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  };
  const dias = (a, b) => Math.round((Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00")) / 864e5);
  const clone = o => JSON.parse(JSON.stringify(o));
  const RX_DIA = /^\d{4}-\d{2}-\d{2}$/;
  function num(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    let s = String(v ?? "").trim().replace(/\s/g, "").replace(/^R\$/i, "");
    if (!s) return NaN;
    if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) return +s.replace(/\./g, "");
    if (/^-?\d+(\.\d+)?$/.test(s)) return +s;
    if (/,/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN;
  }
  const ls = {
    get(k, d) {
      try {
        const v = localStorage.getItem("pcpdemo.sol." + k);
        return v == null ? d : v;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("pcpdemo.sol." + k, v);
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
    const msg = t === "conflito" ? "Outra pessoa alterou esta solicitação agora mesmo. A tela foi atualizada: confira e faça de novo." : t === "offline" ? "Sem conexão com o banco compartilhado: nada foi gravado." : t === "sessao" ? "O seu login expirou: nada foi gravado. Recarregue a página (F5)." : t === "permissao" ? "O seu perfil não permite isso." : String(e && e.message || e);
    console.error(e);
    alert("Erro: " + msg);
  }
  const nivel = () => BANCO ? BANCO.nivel("sol") : 2;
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
      r.onblocked = () => rej(new Error("banco das solicitações bloqueado (feche as outras abas do site e recarregue)"));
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
        console.error("solicitações (cópia local):", e);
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
          acao: acao || "Solicitações"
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
      if (!a) throw new Error("solicitação não encontrada");
      const D = clone(a);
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
  function proximoN() {
    const ids = comp() ? BANCO.lista(LOJA, true).map(r => r.id) : [ ...LOCAL.keys() ];
    let mx = 0;
    for (const id of ids) {
      const m = /^s\|(\d+)$/.exec(id || "");
      if (m) mx = Math.max(mx, +m[1]);
    }
    return mx + 1;
  }
  async function criar(R) {
    if (!String(R.titulo || "").trim()) throw new Error("informe o que está sendo pedido");
    for (let t = 0; ;t++) {
      const n = proximoN(), id = "s|" + n, agora = Date.now(), sit = SIT[R.sit] ? R.sit : "rec";
      const D = Object.assign({}, R, {
        id: id,
        n: n,
        sit: sit,
        hist: [ {
          em: agora,
          por: eu(),
          sit: sit
        } ],
        criadoEm: agora,
        criadoPor: eu(),
        em: agora,
        por: eu()
      });
      if (FECHADAS.includes(sit)) D.fim = hojeISO(); else delete D.fim;
      try {
        await gravar([ {
          id: id,
          dados: D
        } ], `Solicitações: registrou a nº ${n}`);
        return id;
      } catch (e) {
        if (e && e.tipo === "conflito" && comp() && t < 4) {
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
    const porId = new Map, lista = [];
    for (const d of docs()) {
      if (!d || typeof d.id !== "string" || !d.id.startsWith("s|")) continue;
      porId.set(d.id, d);
      lista.push(d);
    }
    lista.sort((a, b) => (b.n || 0) - (a.n || 0));
    IDX = {
      porId: porId,
      lista: lista
    };
    IDXver = ver;
    return IDX;
  }
  const aberta = s => ABERTAS.includes(s.sit);
  const vencida = (s, hoje) => aberta(s) && s.prazo && s.prazo < (hoje || hojeISO());
  const numTxt = s => "Nº " + p2(s.n || 0);
  function resumo() {
    if (!carregado) {
      pronto();
      return null;
    }
    const hoje = hojeISO(), L = indice().lista.filter(aberta);
    return {
      abertas: L.length,
      urgentes: L.filter(s => s.prio === "urg").length,
      vencidas: L.filter(s => vencida(s, hoje)).length
    };
  }
  function pessoas() {
    try {
      const T = window.DDOps && window.DDOps._t;
      return ((T && T.DB.cfg.colaboradores || {}).lista || []).filter(p => p.ativo !== false).map(p => p.nome).filter(Boolean);
    } catch (e) {
      return [];
    }
  }
  const PERIODOS = [ [ "mes", "Este mês" ], [ "mesant", "Mês passado" ], [ "90", "90 dias" ], [ "ano", "Este ano" ], [ "tudo", "Tudo" ] ];
  function periodo(k) {
    const d = new Date, h = isoDe(d);
    if (k === "mes") return [ isoDe(new Date(d.getFullYear(), d.getMonth(), 1)), h ];
    if (k === "mesant") return [ isoDe(new Date(d.getFullYear(), d.getMonth() - 1, 1)), isoDe(new Date(d.getFullYear(), d.getMonth(), 0)) ];
    if (k === "90") return [ isoDe(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 89)), h ];
    if (k === "ano") return [ `${d.getFullYear()}-01-01`, h ];
    return [ "", "" ];
  }
  const SIT_FIL = [ [ "", "Todas" ], [ "abertas", "Em aberto" ], [ "fechadas", "Fechadas" ], ...Object.entries(SIT).map(([k, v]) => [ k, v[0] ]) ];
  const casaSit = (s, f) => !f || (f === "abertas" ? aberta(s) : f === "fechadas" ? !aberta(s) : s.sit === f);
  function linhasRel(I) {
    const de = UI.rDe, ate = UI.rAte;
    return I.lista.filter(s => (!de || (s.data || "") >= de) && (!ate || (s.data || "") <= ate) && (!UI.rPara || s.para === UI.rPara) && (!UI.rTipo || s.tipo === UI.rTipo) && (!UI.rSetor || s.setor === UI.rSetor) && casaSit(s, UI.rSit));
  }
  function totais(L) {
    const hoje = hojeISO(), con = L.filter(s => s.sit === "con" && s.fim && s.data);
    const grupo = (chave, rotulo, cor) => {
      const m = new Map;
      for (const s of L) {
        const k = chave(s) || "";
        const g = m.get(k) || {
          k: k,
          n: 0,
          ab: 0,
          valor: 0
        };
        g.n++;
        if (aberta(s)) g.ab++;
        if (s.valor > 0) g.valor += s.valor;
        m.set(k, g);
      }
      return [ ...m.values() ].map(g => Object.assign(g, {
        rot: rotulo(g.k),
        cor: cor ? cor(g.k) : ""
      })).sort((a, b) => b.n - a.n || a.rot.localeCompare(b.rot, "pt-BR"));
    };
    return {
      n: L.length,
      ab: L.filter(aberta).length,
      con: L.filter(s => s.sit === "con").length,
      rcs: L.filter(s => s.sit === "rcs" || s.sit === "can").length,
      venc: L.filter(s => vencida(s, hoje)).length,
      urg: L.filter(s => aberta(s) && s.prio === "urg").length,
      valor: L.reduce((t, s) => t + (s.valor > 0 ? s.valor : 0), 0),
      valorAb: L.reduce((t, s) => t + (aberta(s) && s.valor > 0 ? s.valor : 0), 0),
      tempo: con.length ? con.reduce((t, s) => t + Math.max(0, dias(s.data, s.fim)), 0) / con.length : null,
      porTipo: grupo(s => s.tipo, k => k || "Sem tipo"),
      porSit: grupo(s => s.sit, k => (SIT[k] || [ "–" ])[0], k => (SIT[k] || [])[1]).sort((a, b) => Object.keys(SIT).indexOf(a.k) - Object.keys(SIT).indexOf(b.k)),
      porSetor: grupo(s => s.setor, k => k || "Sem setor"),
      porPara: grupo(s => s.para, k => PARA[k] || "–", k => k === "dir" ? "--s4" : "--s1")
    };
  }
  const perTxt = () => UI.rDe || UI.rAte ? `${UI.rDe ? brData(UI.rDe) : "início"} a ${UI.rAte ? brData(UI.rAte) : "hoje"}` : "Todo o período";
  const filtrosTxt = () => [ UI.rPara ? "Para: " + PARA[UI.rPara] : "", UI.rTipo ? "Tipo: " + UI.rTipo : "", UI.rSit ? "Situação: " + SIT_FIL.find(x => x[0] === UI.rSit)[1] : "", UI.rSetor ? "Setor: " + UI.rSetor : "" ].filter(Boolean);
  function imprimir() {
    const I = indice(), L = linhasRel(I), T = totais(L);
    if (!L.length) throw new Error("nenhuma solicitação nesse filtro");
    const fil = filtrosTxt();
    const html = `<div class="pg prel"><div class="pcab"><div><div class="pmin">FÁBRICA MODELO · PCP</div><div class="ptit">RELATÓRIO DE SOLICITAÇÕES</div></div><div class="pnum">${esc(perTxt())}</div></div>\n      <table class="pinfo"><tr><td><b>Solicitações:</b> ${f0(T.n)}</td><td><b>Em aberto:</b> ${f0(T.ab)}</td><td><b>Concluídas:</b> ${f0(T.con)}</td><td><b>Recusadas / canceladas:</b> ${f0(T.rcs)}</td><td><b>Prazo vencido:</b> ${f0(T.venc)}</td><td><b>Valor estimado:</b> ${fR(T.valor)}</td></tr>\n        ${fil.length ? `<tr><td colspan="6">${esc(fil.join(" · "))}</td></tr>` : ""}</table>\n      <table class="plin"><thead><tr><th>Tipo</th><th class="pr">Qtd</th><th class="pr">Em aberto</th><th class="pr">Valor estimado</th><th>Para</th><th class="pr">Qtd</th><th class="pr">Em aberto</th></tr></thead><tbody>\n        ${Array.from({
      length: Math.max(T.porTipo.length, T.porPara.length)
    }, (_, i) => {
      const a = T.porTipo[i], b = T.porPara[i];
      return `<tr><td>${a ? esc(a.rot) : ""}</td><td class="pr">${a ? f0(a.n) : ""}</td><td class="pr">${a ? f0(a.ab) : ""}</td><td class="pr">${a && a.valor ? fR(a.valor) : ""}</td><td>${b ? esc(b.rot) : ""}</td><td class="pr">${b ? f0(b.n) : ""}</td><td class="pr">${b ? f0(b.ab) : ""}</td></tr>`;
    }).join("")}</tbody></table>\n      <table class="plin"><thead><tr><th>Nº</th><th>Data</th><th>Pedido</th><th>Tipo</th><th>Para</th><th>Quem pediu</th><th>Setor</th><th>Prioridade</th><th>Prazo</th><th class="pr">Valor</th><th>Situação</th></tr></thead><tbody>\n        ${L.map(s => `<tr><td>${esc(p2(s.n || 0))}</td><td>${brData(s.data)}</td><td><b>${esc(s.titulo)}</b>${s.qtd ? ` · ${esc(s.qtd)}` : ""}${s.desc ? `<div class="psm">${esc(s.desc)}</div>` : ""}</td><td>${esc(s.tipo || "")}</td><td>${esc(PARA[s.para] || "")}</td><td>${esc(s.solicitante || "")}</td><td>${esc(s.setor || "")}</td><td>${esc((PRIO[s.prio] || PRIO.normal)[0])}</td><td>${brData(s.prazo)}</td><td class="pr">${s.valor > 0 ? fR(s.valor) : ""}</td><td>${esc((SIT[s.sit] || [ "–" ])[0])}${s.fim ? ` <span class="psm">${brData(s.fim)}</span>` : ""}</td></tr>`).join("")}</tbody></table>\n      <div class="psm" style="margin-top:6mm">Emitido em ${tsTxt(Date.now())}</div></div>`;
    folha(html);
  }
  function folha(html) {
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
  const prioK = s => PRIO[s.prio] ? s.prio : "normal";
  const ordemDir = (a, b) => (a.para === "dir" ? 0 : 1) - (b.para === "dir" ? 0 : 1) || PRIO_ORD.indexOf(prioK(a)) - PRIO_ORD.indexOf(prioK(b)) || (a.prazo || "9999").localeCompare(b.prazo || "9999") || (a.n || 0) - (b.n || 0);
  function imprimirDiretoria() {
    const L = linhasLista(indice()).slice().sort(ordemDir), hoje = hojeISO();
    if (!L.length) throw new Error("nenhuma solicitação na lista");
    const T = totais(L), fil = [ UI.fSit ? "Situação: " + (SIT[UI.fSit] ? SIT[UI.fSit][0] : "Em aberto") : "", UI.fPara ? "Para: " + PARA[UI.fPara] : "", UI.fTipo ? "Tipo: " + UI.fTipo : "", UI.q.trim() ? "Busca: " + UI.q.trim() : "" ].filter(Boolean);
    const cel = (r, v, cs) => `<td${cs ? ` colspan="${cs}"` : ""}><span class="sr">${r}</span>${v || "–"}</td>`;
    const ficha = (s, cab) => {
      const ult = (s.hist || []).filter(h => h.obs).pop(), venc = vencida(s, hoje);
      return `<div class="sblo">${cab || ""}<table><colgroup><col><col><col><col></colgroup>\n        <tr><td colspan="2"><span class="sr">${numTxt(s)}</span><span class="stt">${esc(s.titulo)}</span></td>${cel("Prioridade", `<b>${esc(PRIO[prioK(s)][0])}</b>`)}${cel("Situação", esc((SIT[s.sit] || [ "–" ])[0]))}</tr>\n        <tr>${cel("Tipo", esc(s.tipo))}${cel("Quem pediu", esc(s.solicitante))}${cel("Setor", esc(s.setor))}${cel("Data do pedido", brData(s.data))}</tr>\n        <tr>${cel("Prazo", s.prazo ? brData(s.prazo) + (venc ? " <b>(vencido)</b>" : "") : "")}${cel("Quantidade", esc(s.qtd))}${cel("Valor estimado", s.valor > 0 ? fR(s.valor) : "")}${cel("Responsável", esc(s.resp))}</tr>\n        ${s.desc ? `<tr>${cel("Detalhes", esc(s.desc).replace(/\n/g, "<br>"), 4)}</tr>` : ""}\n        ${ult ? `<tr>${cel("Último andamento", `${tsTxt(ult.em)} · ${esc(ult.obs)}`, 4)}</tr>` : ""}\n        <tr><td colspan="4"><span class="sr">Decisão da Diretoria</span><div class="sdec"><span class="scx"></span>Aprovada<span class="scx"></span>Recusada<span class="scx"></span>Aguardar<span class="sob">Observação:</span><span class="slin"></span></div><div class="slin2"></div></td></tr>\n      </table></div>`;
    };
    const grupos = [ [ "dir", "Pedidos à Diretoria" ], [ "pcp", "Pedidos ao PCP" ] ].map(([k, t]) => [ t, L.filter(s => (s.para === "dir" ? "dir" : "pcp") === k) ]).filter(g => g[1].length);
    const html = `<div class="pg psdir"><div class="pcab"><div><div class="pmin">FÁBRICA MODELO · PCP</div><div class="ptit">SOLICITAÇÕES À DIRETORIA</div></div><div class="pnum">${brData(hoje)}</div></div>\n      <table class="pinfo"><tr><td><b>Solicitações:</b> ${f0(T.n)}</td><td><b>Urgentes:</b> ${f0(L.filter(s => s.prio === "urg").length)}</td><td><b>Prazo vencido:</b> ${f0(T.venc)}</td><td><b>Valor estimado:</b> ${fR(T.valor)}</td></tr>\n        ${fil.length ? `<tr><td colspan="4">${esc(fil.join(" · "))}</td></tr>` : ""}</table>\n      ${grupos.map(([t, G]) => G.map((s, i) => ficha(s, i === 0 && grupos.length > 1 ? `<div class="sgr">${t} <span class="psm">${f0(G.length)}</span></div>` : "")).join("")).join("")}\n      <div class="pass"><div>PCP</div><div>Diretoria</div><div>Data</div></div>\n      <div class="psm" style="margin-top:4mm">Emitido em ${tsTxt(Date.now())}</div></div>`;
    folha(html);
  }
  async function exportar() {
    if (!window.XLSX) {
      if (!window.DDImport || !window.DDImport.carregarXLSX) throw new Error("o leitor de Excel não está disponível");
      await window.DDImport.carregarXLSX();
    }
    const X = window.XLSX, I = indice(), L = linhasRel(I), T = totais(L), wb = X.utils.book_new();
    if (!L.length) throw new Error("nenhuma solicitação nesse filtro");
    const ultAnd = s => {
      const h = (s.hist || []).filter(x => x.obs).pop();
      return h ? `${tsTxt(h.em)} ${h.obs}` : "";
    };
    const lin = [ [ "Nº", "Data", "Pedido", "Tipo", "Para", "Quem pediu", "Setor", "Prioridade", "Prazo", "Quantidade", "Valor estimado", "Responsável", "Situação", "Fechada em", "Dias", "Detalhes", "Último andamento" ] ];
    for (const s of L) lin.push([ s.n, brData(s.data), s.titulo || "", s.tipo || "", PARA[s.para] || "", s.solicitante || "", s.setor || "", (PRIO[s.prio] || PRIO.normal)[0], brData(s.prazo), s.qtd || "", s.valor > 0 ? s.valor : "", s.resp || "", (SIT[s.sit] || [ "–" ])[0], brData(s.fim), s.fim && s.data ? Math.max(0, dias(s.data, s.fim)) : "", s.desc || "", ultAnd(s) ]);
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(lin), "Solicitações");
    const res = [ [ "Período", perTxt() ], ...filtrosTxt().map(t => t.split(": ")), [], [ "Tipo", "Qtd", "Em aberto", "Valor estimado" ], ...T.porTipo.map(g => [ g.rot, g.n, g.ab, g.valor || "" ]), [], [ "Situação", "Qtd" ], ...T.porSit.map(g => [ g.rot, g.n ]), [], [ "Setor", "Qtd", "Em aberto" ], ...T.porSetor.map(g => [ g.rot, g.n, g.ab ]), [], [ "Para", "Qtd", "Em aberto" ], ...T.porPara.map(g => [ g.rot, g.n, g.ab ]) ];
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(res), "Resumo");
    const d = new Date;
    X.writeFile(wb, `Solicitações ${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}.xlsx`, {
      compression: true
    });
  }
  const per0 = ls.get("rPer", "mes"), [de0, ate0] = per0 === "custom" ? [ ls.get("rDe", ""), ls.get("rAte", "") ] : periodo(per0);
  const UI = {
    aba: "lista",
    sel: ls.get("sel", ""),
    rasc: null,
    obs: "",
    fSit: ls.get("fSit", "abertas"),
    fPara: "",
    fTipo: "",
    q: "",
    lim: 200,
    rPer: per0,
    rDe: de0,
    rAte: ate0,
    rPara: "",
    rTipo: "",
    rSit: "",
    rSetor: ""
  };
  let RAIZ = null, ocupado = false, ponteiro = false, ultimaAcao = 0, fila = Promise.resolve(), tmR = null, tmBusca = null;
  const kpi = (rot, val, sub, cor, dica) => `<div class="card p-4"${dica ? ` title="${esc(dica)}"` : ""}><div class="text-[11px] uppercase tracking-wide muted">${rot}</div><div class="text-[26px] leading-tight font-bold tracking-tight mt-1 num"${cor ? ` style="color:var(${cor})"` : ""}>${val}</div>${sub ? `<div class="text-xs muted mt-1">${sub}</div>` : ""}</div>`;
  const lbl = (t, h, cls, dica) => `<label class="flex flex-col min-w-0 ${cls || ""}"${dica ? ` title="${esc(dica)}"` : ""}><span class="text-[11px] muted mb-1">${t}</span>${h}</label>`;
  const grp = (t, h, cls, dica) => `<div class="flex flex-col min-w-0 ${cls || ""}"${dica ? ` title="${esc(dica)}"` : ""}><span class="text-[11px] muted mb-1">${t}</span>${h}</div>`;
  const ponto = cor => `<span aria-hidden="true" style="width:8px;height:8px;border-radius:99px;flex:none;background:var(${cor || "--neutral"})"></span>`;
  const sitBadge = s => {
    const x = SIT[s.sit] || [ "–", "--neutral" ];
    return `<span class="badge">${ponto(x[1])}${x[0]}</span>`;
  };
  const prioTxt = s => {
    const p = PRIO[s.prio] || PRIO.normal;
    return p[1] ? `<span style="color:var(${p[1]});font-weight:600">${p[0]}</span>` : `<span class="muted">${p[0]}</span>`;
  };
  const opts = (lista, v, vazio) => (vazio != null ? `<option value="">${esc(vazio)}</option>` : "") + lista.map(([k, t]) => `<option value="${esc(k)}" ${v === k ? "selected" : ""}>${esc(t)}</option>`).join("");
  const usados = (I, k, base) => [ ...new Set([ ...base || [], ...I.lista.map(s => s[k]).filter(Boolean) ]) ].sort((a, b) => a.localeCompare(b, "pt-BR"));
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
    el.innerHTML = UI.aba === "rel" ? rRel(I) : rLista(I);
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
  function linhasLista(I) {
    const q = N(UI.q);
    return I.lista.filter(s => casaSit(s, UI.fSit) && (!UI.fPara || s.para === UI.fPara) && (!UI.fTipo || s.tipo === UI.fTipo) && casa(N([ p2(s.n || 0), s.titulo, s.tipo, s.solicitante, s.setor, s.desc, s.resp ].join(" ")), q));
  }
  function rLista(I) {
    const hoje = hojeISO(), ab = I.lista.filter(aberta);
    const ini = hoje.slice(0, 8) + "01", conMes = I.lista.filter(s => s.sit === "con" && s.fim && s.fim >= ini).length;
    const rows = linhasLista(I);
    const nSit = k => I.lista.filter(s => casaSit(s, k)).length;
    const chips = [ [ "abertas", "Em aberto" ], [ "", "Todas" ], ...Object.entries(SIT).map(([k, v]) => [ k, v[0] ]) ].map(([k, t]) => `<button type="button" class="chip" data-solfsit="${k}" aria-pressed="${UI.fSit === k}">${SIT[k] ? ponto(SIT[k][1]) : ""}${t} <span class="muted">${f0(nSit(k))}</span></button>`).join("");
    const tipos = usados(I, "tipo", TIPOS);
    const novo = UI.sel === "+" && UI.rasc, sel = novo ? null : I.porId.get(UI.sel);
    const lista = `<div class="card p-5 min-w-0">\n      <div class="flex flex-wrap items-center gap-2">\n        <h2 class="font-semibold mr-auto">Solicitações <span class="muted font-normal text-sm">${f0(rows.length)}</span></h2>\n        <button type="button" class="btn" data-sol="diretoria" title="Imprime as solicitações da lista, uma ficha cada, com o campo da decisão"${rows.length ? "" : " disabled"}>Relatório para a Diretoria</button>\n        ${ed() ? '<button type="button" class="btn btn-pri" data-sol="novo">Nova solicitação</button>' : ""}\n      </div>\n      <div class="flex flex-wrap gap-2 mt-3">${chips}</div>\n      <div class="flex flex-wrap gap-2 mt-3">\n        <select class="ctl" data-solset="fPara" aria-label="Para">${opts(Object.entries(PARA), UI.fPara, "PCP e Diretoria")}</select>\n        <select class="ctl" data-solset="fTipo" aria-label="Tipo" style="max-width:100%;min-width:0">${opts(tipos.map(t => [ t, t ]), UI.fTipo, "Todos os tipos")}</select>\n        <input class="ctl flex-1" type="search" placeholder="Buscar" value="${esc(UI.q)}" data-solbusca data-k="busca" aria-label="Buscar solicitação" style="min-width:160px">\n      </div>\n      <div class="tblwrap mt-3" style="max-height:66vh" data-rolagem="lista"><table class="dt"><thead><tr><th>Nº</th><th>Pedido</th><th>Para</th><th>Prioridade</th><th>Prazo</th><th>Situação</th></tr></thead><tbody>\n      ${rows.slice(0, UI.lim).map(s => `<tr data-solsel="${esc(s.id)}" style="cursor:pointer${s.id === UI.sel ? ";background:var(--surface-2)" : ""}">\n        <td class="num muted">${esc(p2(s.n || 0))}</td>\n        <td style="min-width:200px"><div class="font-medium">${esc(s.titulo)}</div><div class="text-[11px] muted">${esc([ s.tipo, s.solicitante, s.setor ].filter(Boolean).join(" · "))}</div></td>\n        <td>${esc(PARA[s.para] || "")}</td><td>${prioTxt(s)}</td>\n        <td class="num" style="white-space:nowrap${vencida(s, hoje) ? ";color:var(--critical);font-weight:600" : ""}"${vencida(s, hoje) ? ' title="Prazo vencido"' : ""}>${brData(s.prazo) || '<span class="muted">–</span>'}</td>\n        <td>${sitBadge(s)}</td></tr>`).join("")}\n      </tbody></table>\n      ${rows.length > UI.lim ? `<div class="p-3 text-center"><button type="button" class="btn" data-sol="mais">Mostrar mais (${f0(rows.length - UI.lim)})</button></div>` : ""}\n      ${!rows.length ? `<div class="p-4 text-sm muted">${I.lista.length ? "Nenhuma solicitação nesse filtro." : "Nenhuma solicitação registrada."}</div>` : ""}</div></div>`;
    return `<div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">\n        ${kpi("Em aberto", f0(ab.length), `${f0(ab.filter(s => s.para === "dir").length)} para a Diretoria`, "--accent")}\n        ${kpi("Urgentes", f0(ab.filter(s => s.prio === "urg").length), "em aberto", ab.some(s => s.prio === "urg") ? "--critical" : "")}\n        ${kpi("Prazo vencido", f0(ab.filter(s => vencida(s, hoje)).length), "em aberto", ab.some(s => vencida(s, hoje)) ? "--warn" : "")}\n        ${kpi("Concluídas no mês", f0(conMes), "", conMes ? "--good" : "")}\n      </div>\n      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">${lista}${novo ? rFicha(UI.rasc, I, true) : sel ? rFicha(sel, I, false) : `<div class="card p-6 text-sm muted">Escolha uma solicitação.</div>`}</div>`;
  }
  function rFicha(s, I, novo) {
    const D = ed() ? "" : " disabled", e = ed();
    const inp = (k, extra, val) => `<input class="ctl w-full" data-solf="${k}" data-k="f${k}" value="${esc(val != null ? val : s[k] || "")}"${extra || ""}${D}>`;
    const hist = (s.hist || []).slice().reverse();
    const seg = (k, lista, v) => `<div class="flex flex-wrap gap-1.5">${lista.map(([c, t, cor]) => `<button type="button" class="chip" data-sol${k}="${c}" aria-pressed="${v === c}"${D}>${cor ? ponto(cor) : ""}${t}</button>`).join("")}</div>`;
    return `<div class="card p-5 min-w-0">\n      <div class="flex flex-wrap items-center gap-3">\n        <h2 class="font-semibold text-lg mr-auto">${novo ? "Nova solicitação" : `${numTxt(s)} <span class="ml-2 align-middle">${sitBadge(s)}</span>`}</h2>\n        <button type="button" class="btn" data-sol="fechar" aria-label="Fechar">×</button>\n      </div>\n      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">\n        ${lbl("O que está sendo pedido", inp("titulo", ' maxlength="160" placeholder="Ex.: 2 auxiliares para a montagem"'), "sm:col-span-2")}\n        ${lbl("Tipo", inp("tipo", ' list="solTipos" maxlength="60"'))}\n        ${grp("Para", seg("para", Object.entries(PARA), s.para || "pcp"))}\n        ${lbl("Quem pediu", inp("solicitante", ' list="solPessoas" maxlength="80"'))}\n        ${lbl("Setor", inp("setor", ' list="solSetores" maxlength="60"'))}\n        ${lbl("Data do pedido", inp("data", ' type="date"'))}\n        ${lbl("Prazo", inp("prazo", ' type="date"'), "", "Para quando a pessoa precisa")}\n        ${grp("Prioridade", seg("prio", PRIO_ORD.map(k => [ k, PRIO[k][0], PRIO[k][1] || "--neutral" ]), s.prio || "normal"))}\n        ${lbl("Quantidade", inp("qtd", ' maxlength="60" placeholder="Ex.: 500 kg, 2 pessoas"'))}\n        ${lbl("Valor estimado (R$)", inp("valor", ' inputmode="decimal"', fIn(s.valor)))}\n        ${lbl("Responsável", inp("resp", ' list="solPessoas" maxlength="80"'), "", "Quem vai resolver")}\n        ${lbl("Detalhes", `<textarea class="ctl w-full" rows="3" data-solf="desc" data-k="fdesc" maxlength="2000"${D}>${esc(s.desc || "")}</textarea>`, "sm:col-span-2")}\n        ${grp("Situação", seg("sit", Object.entries(SIT).map(([k, v]) => [ k, v[0], v[1] ]), s.sit || "rec"), "sm:col-span-2")}\n      </div>\n      ${novo ? `<div class="flex flex-wrap gap-2 mt-4"><button type="button" class="btn btn-pri" data-sol="registrar">Registrar</button><button type="button" class="btn" data-sol="fechar">Cancelar</button></div>` : `\n      <div class="mt-5"><div class="text-[11px] uppercase tracking-wide muted mb-2">Andamento</div>\n        ${e ? `<div class="flex flex-wrap gap-2 items-start"><textarea class="ctl flex-1" rows="2" style="min-width:200px" data-solobs data-k="obs" maxlength="1000" placeholder="Anotação">${esc(UI.obs)}</textarea><button type="button" class="btn" data-sol="anotar">Anotar</button></div>` : ""}\n        <div class="mt-3 flex flex-col gap-2" data-rolagem="hist" style="max-height:260px;overflow:auto">${hist.map(h => `<div class="text-sm" style="border-left:2px solid var(${h.sit ? (SIT[h.sit] || [])[1] || "--line" : "--line"});padding-left:10px">\n          <div class="text-[11px] muted">${tsTxt(h.em)}${h.por ? " · " + esc(curto(h.por)) : ""}</div>\n          <div>${h.sit ? `<b>${esc((SIT[h.sit] || [ "–" ])[0])}</b>` : ""}${h.obs ? `${h.sit ? " · " : ""}${esc(h.obs)}` : ""}</div></div>`).join("")}</div>\n      </div>\n      <div class="flex flex-wrap items-center gap-2 mt-4">\n        <span class="text-xs muted mr-auto"${s.criadoPor ? ` title="${esc(`Registrada por ${curto(s.criadoPor)}${s.criadoEm ? " em " + tsTxt(s.criadoEm) : ""}`)}"` : ""}>${s.criadoEm ? `Aberta ${tsTxt(s.criadoEm).slice(0, 5)}` : ""}${s.fim ? ` · fechada ${brData(s.fim).slice(0, 5)}` : ""}</span>\n        ${e ? '<button type="button" class="btn" data-sol="excluir">Excluir</button>' : ""}\n      </div>`}\n      <datalist id="solTipos">${usados(I, "tipo", TIPOS).map(t => `<option value="${esc(t)}"></option>`).join("")}</datalist>\n      <datalist id="solSetores">${usados(I, "setor", SETORES).map(t => `<option value="${esc(t)}"></option>`).join("")}</datalist>\n      <datalist id="solPessoas">${[ ...new Set([ ...pessoas(), ...usados(I, "solicitante"), ...usados(I, "resp") ]) ].sort((a, b) => a.localeCompare(b, "pt-BR")).map(t => `<option value="${esc(t)}"></option>`).join("")}</datalist>\n    </div>`;
  }
  function barras(titulo, linhas, valor) {
    const mx = Math.max(1, ...linhas.map(l => l.n));
    return `<div class="card p-5 min-w-0"><h2 class="font-semibold mb-3">${titulo}</h2>${linhas.length ? linhas.map(l => `<div class="mb-3">\n        <div class="flex items-baseline justify-between gap-2 text-sm"><span class="truncate">${esc(l.rot)}</span><span class="num font-semibold" style="white-space:nowrap">${f0(l.n)}${l.ab ? ` <span class="text-[11px] muted font-normal">· ${f0(l.ab)} em aberto</span>` : ""}</span></div>\n        <div style="height:6px;border-radius:99px;background:var(--surface-2);margin-top:5px"><div style="height:6px;border-radius:99px;width:${(l.n / mx * 100).toFixed(1)}%;background:var(${l.cor || "--accent"})"></div></div>\n        ${valor && l.valor ? `<div class="text-[11px] muted mt-1 num">${fR(l.valor)}</div>` : ""}</div>`).join("") : '<div class="text-sm muted">–</div>'}</div>`;
  }
  function rRel(I) {
    const L = linhasRel(I), T = totais(L), hoje = hojeISO();
    const filtros = `<div class="card p-5 mb-4">\n      <div class="flex flex-wrap items-end gap-3">\n        ${grp("Período", `<div class="seg" role="group" aria-label="Período" style="flex-wrap:wrap">${PERIODOS.map(([k, t]) => `<button type="button" data-solper="${k}" aria-pressed="${UI.rPer === k}">${t}</button>`).join("")}</div>`)}\n        <div class="flex gap-3">${lbl("De", `<input class="ctl" type="date" data-solrel="rDe" data-k="rDe" value="${esc(UI.rDe)}">`)}\n        ${lbl("Até", `<input class="ctl" type="date" data-solrel="rAte" data-k="rAte" value="${esc(UI.rAte)}">`)}</div>\n        <span class="flex-1"></span>\n        <button type="button" class="btn" data-sol="exportar"${L.length ? "" : " disabled"}>Exportar Excel</button>\n        <button type="button" class="btn btn-pri" data-sol="imprimir"${L.length ? "" : " disabled"}>Imprimir relatório</button>\n      </div>\n      <div class="flex flex-wrap items-end gap-3 mt-3">\n        ${lbl("Para", `<select class="ctl" data-solrel="rPara">${opts(Object.entries(PARA), UI.rPara, "PCP e Diretoria")}</select>`)}\n        ${lbl("Tipo", `<select class="ctl" data-solrel="rTipo" style="max-width:100%">${opts(usados(I, "tipo").map(t => [ t, t ]), UI.rTipo, "Todos")}</select>`)}\n        ${lbl("Situação", `<select class="ctl" data-solrel="rSit">${opts(SIT_FIL, UI.rSit)}</select>`)}\n        ${lbl("Setor", `<select class="ctl" data-solrel="rSetor" style="max-width:100%">${opts(usados(I, "setor").map(t => [ t, t ]), UI.rSetor, "Todos")}</select>`)}\n      </div></div>`;
    const kpis = `<div class="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-4 mb-4">\n      ${kpi("Solicitações", f0(T.n), T.porPara.map(g => `${esc(g.rot)} ${f0(g.n)}`).join(" · "))}\n      ${kpi("Em aberto", f0(T.ab), T.urg ? `${f0(T.urg)} urgente${T.urg > 1 ? "s" : ""}` : "", "--accent")}\n      ${kpi("Concluídas", f0(T.con), "", T.con ? "--good" : "")}\n      ${kpi("Recusadas / canceladas", f0(T.rcs), "", T.rcs ? "--critical" : "")}\n      ${kpi("Valor estimado", fR(T.valor), T.valorAb ? `${fR(T.valorAb)} em aberto` : "", "", "Soma do valor estimado das solicitações do filtro")}\n      ${kpi("Tempo até concluir", T.tempo == null ? "–" : nf1.format(T.tempo) + " d", T.venc ? `<span style="color:var(--warn)">${f0(T.venc)} com prazo vencido</span>` : "", "", "Média de dias entre o pedido e a conclusão")}\n    </div>`;
    const graf = `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-4">${barras("Por tipo", T.porTipo, true)}${barras("Por situação", T.porSit)}${barras("Por setor", T.porSetor)}</div>`;
    const tabela = `<div class="card p-5 min-w-0"><h2 class="font-semibold">Solicitações <span class="muted font-normal text-sm">${f0(L.length)} · ${esc(perTxt())}</span></h2>\n      <div class="tblwrap mt-3" style="max-height:70vh" data-rolagem="rel"><table class="dt"><thead><tr><th>Nº</th><th>Data</th><th>Pedido</th><th>Tipo</th><th>Para</th><th>Quem pediu</th><th>Setor</th><th>Prioridade</th><th>Prazo</th><th class="r">Valor</th><th>Situação</th></tr></thead><tbody>\n      ${L.map(s => `<tr data-solabrir="${esc(s.id)}" style="cursor:pointer"><td class="num muted">${esc(p2(s.n || 0))}</td><td class="num" style="white-space:nowrap">${brData(s.data)}</td>\n        <td style="min-width:200px"><div class="font-medium">${esc(s.titulo)}</div>${s.qtd ? `<div class="text-[11px] muted">${esc(s.qtd)}</div>` : ""}</td>\n        <td>${esc(s.tipo || "")}</td><td>${esc(PARA[s.para] || "")}</td><td>${esc(s.solicitante || "")}</td><td>${esc(s.setor || "")}</td><td>${prioTxt(s)}</td>\n        <td class="num" style="white-space:nowrap${vencida(s, hoje) ? ";color:var(--critical);font-weight:600" : ""}">${brData(s.prazo)}</td><td class="r num" style="white-space:nowrap">${s.valor > 0 ? fR(s.valor) : ""}</td><td>${sitBadge(s)}</td></tr>`).join("")}\n      </tbody></table>${!L.length ? '<div class="p-4 text-sm muted">Nenhuma solicitação nesse filtro.</div>' : ""}</div></div>`;
    return filtros + kpis + graf + tabela;
  }
  const rasc0 = () => ({
    titulo: "",
    tipo: "",
    para: "pcp",
    solicitante: "",
    setor: "",
    data: hojeISO(),
    prazo: "",
    prio: "normal",
    qtd: "",
    valor: null,
    desc: "",
    resp: "",
    sit: "rec"
  });
  function lerCampo(k, v) {
    if (k === "valor") {
      if (!v.trim()) return undefined;
      const n = num(v);
      if (!(n >= 0)) throw new Error("valor inválido");
      return n || undefined;
    }
    if (k === "data" || k === "prazo") {
      if (v && !RX_DIA.test(v)) throw new Error("data inválida");
      if (k === "data" && !v) throw new Error("informe a data do pedido");
      return v || undefined;
    }
    const t = k === "desc" ? v.trim() : v.replace(/\s+/g, " ").trim();
    if (k === "titulo" && !t) throw new Error("informe o que está sendo pedido");
    return t || undefined;
  }
  function mudarSit(D, sit) {
    if (!SIT[sit] || D.sit === sit) return false;
    D.sit = sit;
    (D.hist || (D.hist = [])).push({
      em: Date.now(),
      por: eu(),
      sit: sit
    });
    if (FECHADAS.includes(sit)) D.fim = hojeISO(); else delete D.fim;
  }
  const abrir = id => {
    UI.sel = id;
    UI.rasc = null;
    UI.obs = "";
    ls.set("sel", id);
  };
  function ligar(el) {
    if (el.dataset.solOk) return;
    el.dataset.solOk = "1";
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
    const mudar = (id, fn, txt) => fazer(() => salvarDoc(id, fn, "Solicitações: " + txt));
    el.addEventListener("click", e => {
      const tr = e.target.closest("tr[data-solsel]");
      if (tr && !e.target.closest("input, button, a")) {
        abrir(tr.dataset.solsel);
        render();
        return;
      }
      const tra = e.target.closest("tr[data-solabrir]");
      if (tra) {
        abrir(tra.dataset.solabrir);
        UI.fSit = "";
        UI.q = "";
        UI.fPara = "";
        UI.fTipo = "";
        location.hash = "#solicitacoes/sol";
        return;
      }
      const b = e.target.closest("button");
      if (!b || !el.contains(b) || b.disabled) return;
      const d = b.dataset, I = indice(), S = UI.sel === "+" ? null : I.porId.get(UI.sel), R = UI.sel === "+" ? UI.rasc : null;
      if (d.solfsit != null) {
        UI.fSit = d.solfsit;
        ls.set("fSit", UI.fSit);
        UI.lim = 200;
        render();
        return;
      }
      if (d.solper) {
        UI.rPer = d.solper;
        [UI.rDe, UI.rAte] = periodo(d.solper);
        ls.set("rPer", UI.rPer);
        render();
        return;
      }
      for (const k of [ "para", "prio", "sit" ]) {
        const v = d["sol" + k];
        if (v == null) continue;
        if (R) {
          R[k] = v;
          render();
          return;
        }
        if (S) {
          if (k === "sit") mudar(S.id, X => mudarSit(X, v), `${numTxt(S)} ${SIT[v][0].toLowerCase()}`); else mudar(S.id, X => {
            if (X[k] === v) return false;
            X[k] = v;
          }, `alterou a ${numTxt(S)}`);
        }
        return;
      }
      switch (d.sol) {
       case "novo":
        UI.sel = "+";
        UI.rasc = rasc0();
        UI.obs = "";
        render();
        {
          const x = el.querySelector('[data-solf="titulo"]');
          if (x) x.focus();
        }
        return;

       case "fechar":
        UI.sel = "";
        UI.rasc = null;
        ls.set("sel", "");
        render();
        return;

       case "mais":
        UI.lim += 200;
        render();
        return;

       case "registrar":
        if (R) fazer(async () => {
          el.querySelectorAll("[data-solf]").forEach(x => {
            try {
              const v = lerCampo(x.dataset.solf, x.value);
              if (v === undefined) delete R[x.dataset.solf]; else R[x.dataset.solf] = v;
            } catch (er) {}
          });
          const id = await criar(Object.assign({}, R));
          abrir(id);
          if (!casaSit(indice().porId.get(id), UI.fSit)) UI.fSit = "";
          aviso(`<b>${numTxt(indice().porId.get(id))}</b> registrada`, "ok");
        }, true, true);
        return;

       case "anotar":
        if (S) {
          const t = UI.obs.trim();
          if (!t) return;
          mudar(S.id, X => {
            (X.hist || (X.hist = [])).push({
              em: Date.now(),
              por: eu(),
              obs: t.slice(0, 1e3)
            });
            UI.obs = "";
          }, `anotou na ${numTxt(S)}`);
        }
        return;

       case "excluir":
        if (S) fazer(async () => {
          if (!confirm(`Excluir a ${numTxt(S)} (${S.titulo})?`)) return;
          await gravar([ {
            id: S.id,
            del: true
          } ], `Solicitações: excluiu a ${numTxt(S)}`);
          UI.sel = "";
          ls.set("sel", "");
        });
        return;

       case "imprimir":
        fazer(imprimir, false);
        return;

       case "diretoria":
        fazer(imprimirDiretoria, false);
        return;

       case "exportar":
        fazer(exportar, false);
        return;
      }
    });
    el.addEventListener("change", e => {
      const x = e.target, d = x.dataset, v = x.value;
      if (d.solset) {
        UI[d.solset] = v;
        UI.lim = 200;
        render();
        return;
      }
      if (d.solrel) {
        UI[d.solrel] = v;
        if (d.solrel === "rDe" || d.solrel === "rAte") {
          UI.rPer = "custom";
          ls.set("rPer", "custom");
          ls.set(d.solrel, v);
        }
        render();
        return;
      }
      if (d.solf) {
        const k = d.solf;
        if (UI.sel === "+" && UI.rasc) {
          try {
            const n = lerCampo(k, v);
            if (n === undefined) delete UI.rasc[k]; else UI.rasc[k] = n;
          } catch (er) {
            mostrarErro(er);
          }
          return;
        }
        const S = indice().porId.get(UI.sel);
        if (!S) return;
        mudar(S.id, X => {
          const n = lerCampo(k, v);
          if (n === X[k] || n === undefined && X[k] == null) return false;
          if (n === undefined) delete X[k]; else X[k] = n;
        }, `alterou a ${numTxt(S)}`);
      }
    });
    el.addEventListener("input", e => {
      const x = e.target, d = x.dataset;
      if (d.solbusca != null) {
        UI.q = x.value;
        UI.lim = 200;
        clearTimeout(tmBusca);
        tmBusca = setTimeout(() => render(), 250);
        return;
      }
      if (d.solobs != null) UI.obs = x.value;
    });
    el.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      const x = e.target;
      if (x.tagName === "INPUT" && x.type !== "search") {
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
    if (lojas && lojas.has && lojas.has(LOJA)) {
      ver++;
      agendar();
    }
  });
  return {
    render: render,
    pronto: pronto,
    resumo: resumo,
    _t: {
      UI: UI,
      indice: indice,
      criar: criar,
      imprimir: imprimir,
      imprimirDiretoria: imprimirDiretoria,
      linhasLista: linhasLista,
      exportar: exportar,
      totais: totais,
      linhasRel: linhasRel,
      periodo: periodo,
      proximoN: proximoN,
      SIT: SIT,
      PARA: PARA
    }
  };
}();