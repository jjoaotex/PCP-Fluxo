"use strict";

(function() {
  let s = 20260101;
  const R = () => {
    s |= 0;
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const entre = (a, b) => a + R() * (b - a), int = (a, b) => Math.floor(entre(a, b + 1)), um = l => l[Math.floor(R() * l.length)];
  const p2 = n => String(n).padStart(2, "0"), DIA = 864e5, EP = Date.UTC(1899, 11, 30);
  const ag = new Date, hojeU = Date.UTC(ag.getFullYear(), ag.getMonth(), ag.getDate());
  const NDIAS = 760, iso = d => new Date(hojeU - (NDIAS - d) * DAY0).toISOString().slice(0, 10), DAY0 = DIA, br = i => `${i.slice(8, 10)}/${i.slice(5, 7)}/${i.slice(0, 4)}`;
  const dow = d => new Date(hojeU - (NDIAS - d) * DIA).getUTCDay(), util = d => dow(d) > 0 && dow(d) < 6;
  const tsDe = (d, h) => new Date(iso(d) + `T${p2(h)}:00:00`).getTime();
  const CORES = [ "BRANCO", "VERMELHO", "ROSA BEBE", "DOURADO", "AZUL CLARO", "LILAS", "MARFIM", "AMARELO", "VERDE MENTA", "LARANJA", "PINK", "PRATA", "AZUL ROYAL", "PRETO" ];
  const MODELOS = [ [ "Aurora 30", 30, 3, "Petala B", 60, "A", 20, 12, 300 ], [ "Duquesa 20", 20, 2, "Petala B", 60, "A", 40, 8, 300 ], [ "Duquesa 30", 30, 2, "Petala B", 60, "A", 30, 10, 350 ], [ "Imperial 30", 30, 3, "Petala R", 60, "B", 25, 13, 300 ], [ "Lisboa 30", 30, 3, "Petala M", 60, "", 50, 9, 350 ], [ "Lisboa 50", 50, 3, "Petala M", 60, "", 30, 14, 350 ], [ "Prisma 25", 25, 1, "Petala S", 60, "C", 60, 7, 300 ], [ "Orquidea 40", 40, 1, "Petala L", 40, "", 50, 11, 350 ], [ "Verona 50", 50, 1, "Petala V", 60, "", 40, 15, 350 ] ].map(a => ({
    nome: a[0],
    fam: a[0].replace(/ \d+$/, ""),
    un: a[1],
    ppf: a[2],
    pet: a[3],
    gram: "Florpel " + a[4],
    item: `${a[0]} - G${a[4]}`,
    faca: a[5],
    meta: a[6],
    preco: a[7],
    bob: a[8],
    peso: Math.round(a[1] * a[2] / 3)
  }));
  for (const m of MODELOS) m.cpm = 250 / m.peso;
  const M = n => MODELOS.find(m => m.nome === n);
  const MESAS = [ [ "A", 1, [ "Aurora 30", "Imperial 30" ] ], [ "B", 1, [ "Duquesa 30", "Duquesa 20" ] ], [ "C", 2, [ "Lisboa 30", "Lisboa 50" ] ], [ "D", 2, [ "Prisma 25" ] ], [ "E", 3, [ "Orquidea 40" ] ], [ "F", 3, [ "Verona 50" ] ] ].map(([l, c, mods]) => ({
    chave: `MESA ${l} - CEL ${c} - G1`,
    mesa: "Mesa " + l,
    celula: "Célula " + c,
    sigla: l,
    mods: mods
  }));
  const PES = 6, MONT = 3, FUNC = {
    Montadora: 3,
    Fresadora: 1,
    "Dobra de caixas": 1,
    Embaladora: 1
  };
  const dims = {
    modelo: [],
    cor: [ "(sem)", ...CORES ],
    grupo: [ "FORMINHAS", "PAPELARIA" ],
    subgrupo: [],
    uf: [ "SP", "MG", "PR", "RJ", "BA", "GO", "SC", "PE", "RS", "CE" ],
    vendedor: [ "Vendedor 1", "Vendedor 2", "Vendedor 3", "Vendedor 4" ]
  };
  const produtos = [], info = [], idx = {};
  MODELOS.forEach((m, i) => {
    dims.modelo.push(m.nome.toUpperCase());
    let sg = dims.subgrupo.indexOf(m.fam.toUpperCase());
    if (sg < 0) sg = dims.subgrupo.push(m.fam.toUpperCase()) - 1;
    CORES.forEach((c, j) => {
      idx[m.nome + "|" + c] = produtos.length;
      info.push({
        m: m,
        c: c,
        preco: m.preco,
        w: 1.5 / (1 + i * .12) * (1 / Math.pow(j + 1, .75)) * entre(.7, 1.3)
      });
      produtos.push([ `FORMINHA ${m.nome.toUpperCase()} UN ${c}`, String(1e4 + i * 100 + j), i, j + 1, 0, sg ]);
    });
  });
  const NF = produtos.length;
  [ [ "CAIXA PRESENTE P", 6 ], [ "CAIXA PRESENTE M", 8 ], [ "CAIXA PRESENTE G", 11 ], [ "SACOLA DE PAPEL", 5 ] ].forEach(([n, pr], i) => {
    const k = dims.modelo.push(n) - 1, sg = dims.subgrupo.push(n) - 1;
    [ "BRANCO", "PRETO", "DOURADO", "VERMELHO" ].forEach((c, j) => {
      info.push({
        c: c,
        preco: pr,
        w: .25 * entre(.5, 1.2)
      });
      produtos.push([ `${n} 10 UN ${c}`, String(2e4 + i * 100 + j), k, CORES.indexOf(c) + 1, 1, sg ]);
    });
  });
  const NP = produtos.length, acum = [];
  let tw = 0;
  for (const x of info) acum.push(tw += x.w);
  const sorteia = () => {
    const v = R() * tw;
    let a = 0, b = NP - 1;
    while (a < b) {
      const m = a + b >> 1;
      if (acum[m] < v) a = m + 1; else b = m;
    }
    return a;
  };
  const NC = 120, tipoC = [ "Confeitaria", "Distribuidora", "Loja de Festas", "Embalagens", "Doceria" ];
  const clientes = Array.from({
    length: NC
  }, (_, i) => `${tipoC[i % 5]} Exemplo ${String(i + 1).padStart(3, "0")}`), clientesChave = clientes.map((_, i) => "J" + String(i + 1).padStart(8, "0"));
  const cUf = clientes.map(() => Math.floor(Math.pow(R(), 1.7) * dims.uf.length)), cVen = clientes.map(() => int(0, 3)), cIni = clientes.map((_, i) => i < 85 ? 0 : int(60, 720));
  const SAZ = [ .85, .95, 1.05, 1.1, 1.15, .95, .9, .95, 1, 1.1, 1.2, 1.25 ];
  const rows = {
    d: [],
    p: [],
    q: [],
    v: [],
    u: [],
    s: [],
    o: [],
    r: [],
    c: [],
    e: []
  }, venda = new Float64Array(NP);
  let nPed = 1e3;
  for (let d = 0; d <= NDIAS; d++) {
    if (!util(d)) continue;
    const mes = +iso(d).slice(5, 7) - 1, n = Math.max(3, Math.round(9.5 * SAZ[mes] * (.8 + .3 * d / NDIAS) * entre(.7, 1.3)));
    for (let k = 0; k < n; k++) {
      let c;
      do {
        c = Math.floor(Math.pow(R(), 1.8) * NC);
      } while (cIni[c] > d);
      const idade = NDIAS - d, aberto = idade <= 18 && R() < (idade < 4 ? .85 : idade < 9 ? .4 : .12), o = nPed++, vis = new Set;
      for (let j = int(3, 8); j > 0; j--) {
        const p = sorteia();
        if (vis.has(p)) continue;
        vis.add(p);
        const q = Math.max(2, Math.round(-Math.log(1 - R()) * 16 + 4));
        rows.d.push(d);
        rows.p.push(p);
        rows.q.push(q);
        rows.v.push(Math.round(q * info[p].preco * (1 + .06 * d / NDIAS) * entre(.95, 1.05) * 100));
        rows.u.push(cUf[c]);
        rows.s.push(aberto ? 1 : 0);
        rows.o.push(o);
        rows.r.push(aberto ? q : 0);
        rows.c.push(c);
        rows.e.push(cVen[c]);
        if (d > NDIAS - 90) venda[p] += q / 3;
      }
    }
  }
  const plano = [], uteis = [];
  for (let d = NDIAS; uteis.length < 16 && d > 0; d--) if (util(d)) uteis.unshift(d);
  for (let d = NDIAS + 1, k = 0; k < 2; d++) if (dow(d) > 0 && dow(d) < 6) {
    uteis.push(d);
    k++;
  }
  const giro = {};
  for (const d of uteis) MESAS.forEach((ms, i) => {
    const nome = ms.mods[(uteis.indexOf(d) + i) % ms.mods.length], m = M(nome), alvo = m.meta * PES;
    giro[nome] = giro[nome] || 0;
    const cores = [ 0, 1, 2, 3 ].map(j => CORES[(giro[nome] + j) % 11]);
    giro[nome] += 4;
    const fr = [ .4, .28, .2, .12 ], ls = cores.map((c, j) => {
      const mc = Math.max(2, Math.round(alvo * fr[j] / m.cpm));
      return {
        modelo: nome,
        cor: c,
        cx: Math.floor(mc * m.cpm + 1e-9)
      };
    });
    const ef = R() < .22 ? entre(.68, .85) : entre(.93, 1);
    ls.forEach((l, j) => {
      l.feito = d < NDIAS ? ef > .93 ? l.cx : Math.round(l.cx * (j === 3 ? Math.max(0, ef - .3) : ef)) : d === NDIAS ? j < 2 ? Math.round(l.cx * entre(.4, .9)) : 0 : 0;
    });
    plano.push({
      d: d,
      ms: ms,
      linhas: ls
    });
  });
  const prod = {
    arquivo: "bipagem fictícia",
    fora: 0,
    d: [],
    p: [],
    q: [],
    c: [],
    cels: MESAS.map(m => m.chave)
  }, d1 = uteis[0];
  for (let d = 330; d < d1; d++) if (util(d)) MESAS.forEach((ms, i) => {
    const nome = um(ms.mods), alvo = M(nome).meta * PES * entre(.7, 1.02);
    for (const f of [ .45, .3, .25 ]) {
      prod.d.push(d);
      prod.p.push(idx[nome + "|" + CORES[Math.floor(Math.pow(R(), 1.6) * CORES.length)]]);
      prod.q.push(Math.round(alvo * f));
      prod.c.push(i);
    }
  });
  for (const x of plano) for (const l of x.linhas) if (l.feito > 0) {
    prod.d.push(x.d);
    prod.p.push(idx[l.modelo + "|" + l.cor]);
    prod.q.push(l.feito);
    prod.c.push(MESAS.indexOf(x.ms));
  }
  const est = {
    p: [],
    saldo: [],
    un: [],
    comp: {
      ini: [],
      ven: [],
      com: [],
      pro: [],
      mp: [],
      rs: [],
      re: [],
      oe: []
    },
    dataInv: br(iso(NDIAS - 45)),
    cont: {
      p: [],
      data: [],
      qtd: [],
      sis: [],
      semData: []
    }
  };
  for (let p = 0; p < NP; p++) {
    const x = R(), sal = Math.round(venda[p] * (x < .07 ? 0 : x < .22 ? entre(.05, .25) : x < .85 ? entre(.4, 1.5) : entre(2, 4))), pro = Math.round(venda[p] * 1.4), ven = Math.round(venda[p] * 1.5);
    est.p.push(p);
    est.saldo.push(sal);
    est.un.push("CX");
    for (const k in est.comp) est.comp[k].push(0);
    est.comp.pro[p] = pro;
    est.comp.ven[p] = ven;
    est.comp.ini[p] = Math.max(0, sal + ven - pro);
    est.comp.oe[p] = sal - (est.comp.ini[p] - ven + pro);
  }
  const S0 = Math.round((hojeU - EP) / DIA) - NDIAS, quando = br(iso(NDIAS)) + " 07:00";
  window.DASH_DATA = {
    meta: {
      geradoEm: quando,
      fontePedidos: "Dados fictícios",
      fontesPedidos: [ [ "Dados fictícios", "Dados fictícios", quando, rows.d.length, rows.d.length ] ],
      fonteEstoque: "Dados fictícios",
      dataEstoque: quando,
      arquivosEstoque: 1,
      pastaEntrada: "",
      contagens: {
        lancadas: 0,
        aplicadas: 0,
        semProduto: 0,
        semData: 0
      },
      tipoBase: "pedidos",
      valorEstimado: false,
      naturezasVenda: [ "VENDA" ],
      naoVenda: [],
      cobPreco: 1,
      cobCliente: 1,
      serial0: S0,
      serialMax: S0 + NDIAS,
      estoqueNegativos: 0
    },
    dims: dims,
    produtos: produtos,
    rows: rows,
    clientes: clientes,
    clientesChave: clientesChave,
    producao: prod,
    estoque: est
  };
  const F = [ "Demonstração", quando ], sep = MODELOS.filter(m => m.faca), COMPS = [ "Caixa", "Tampa" ];
  const qm = MODELOS.map(m => ({
    modelo: m.nome,
    gramatura: m.gram,
    pesoPacote: 250,
    pesoCaixinha: m.peso,
    cxPorMaco: m.cpm,
    lista: "COR_" + m.nome.toUpperCase().replace(/ /g, "_"),
    situacao: "ok",
    padrao: m.nome,
    familia: m.fam,
    unCaixa: m.un,
    meta: m.meta
  }));
  const corte = m => ({
    item: m.item,
    gramatura: m.gram,
    pesoPacote: 250,
    pesoCaixinha: m.peso,
    petalasPorForminha: m.ppf,
    petala: m.pet,
    macosCxCorte: 50,
    macosCxDestaque: 100,
    obs: ""
  });
  window.CADASTRO_PCP = {
    geradoEm: quando,
    fontes: {
      calculadora: F,
      quadroPapel: F,
      cadeia: F,
      quadroAcetato: F,
      quadroMensal: F,
      opPintura: F,
      coresMacos: F,
      opReferencia: F,
      caixinhasPorMaco: F
    },
    avisos: [],
    itensCorte: MODELOS.map(corte),
    modeloParaItem: MODELOS.map(m => ({
      modelo: m.nome,
      item: m.item
    })),
    sepalas: sep.map(m => ({
      item: "Sepala " + m.item,
      gramatura: "Florpel 40",
      pesoPacote: 150,
      pesoCaixinha: m.un / 6,
      macosCxCorte: 60,
      macosCxDestaque: 100,
      sepalasPorCaixinha: m.un,
      faca: "Faca " + m.faca,
      obs: ""
    })),
    dobras: [ {
      tipo: "Florpel 60",
      papeisPorDobra: 8,
      dobras: 1
    }, {
      tipo: "Florpel 40",
      papeisPorDobra: 8,
      dobras: 1
    } ],
    papel: [ 60, 40 ].map(g => ({
      gramatura: "Florpel " + g,
      folhasPorDobra: "8 papeis",
      resmasPorCxPreta: 5,
      folhasPorResma: 500,
      modelos: MODELOS.filter(m => m.gram.endsWith(g)).map(m => m.nome).join(" · "),
      grafica: false
    })),
    papelMaq: {
      maquinas: [ 1, 2 ].map(n => ({
        nome: "Cortadeira 0" + n,
        curto: "Cortadeira 0" + n,
        codigo: "CORTE-0" + n,
        operadores: 1
      })),
      galpao: "G1"
    },
    resumoPor1000: MODELOS.map(m => ({
      modelo: m.nome,
      resmasPor1000: 10,
      resmasSepalaPor1000: m.faca ? 2 : null,
      acetatoKgPor1000: 80
    })),
    acetato: MODELOS.flatMap(m => COMPS.map(c => ({
      modelo: m.nome,
      corte: `${m.nome} — ${c}`,
      componente: c,
      bobinaMm: m.bob,
      unPorBobina: 1e3,
      alternativa: false,
      obs: ""
    }))),
    acetatoMaq: {
      maquinas: "Cortadeira 03",
      galpao: "G1",
      corteDia: 1e4,
      perdaTroca: 2e3,
      guilhotinaDia: 6e3,
      guilhotinas: 1
    },
    estoqueMacos: [],
    petalas: [ ...new Set(MODELOS.map(m => m.pet)) ].map(p => ({
      petala: p,
      modelos: MODELOS.filter(m => m.pet === p).map(m => m.nome).join(", ")
    })).concat([ "A", "B", "C" ].map(f => ({
      petala: "Sepala " + f,
      modelos: sep.filter(m => m.faca === f).map(m => m.fam).filter((x, i, l) => l.indexOf(x) === i).join(", ")
    }))),
    metodosPintura: [ "Borrifo", "Imersão" ],
    coresMacos: CORES.slice(1).map(c => ({
      cor: c,
      armazenamento: "Fora do saco",
      loteMinimo: 10,
      lisboa: true,
      imperial: true,
      prisma: true
    })),
    loteMinimoPintura: {
      dentroDoSaco: 10,
      foraDoSaco: 10
    },
    lotesOP: produtos.slice(0, NF).map(p => ({
      codigo: p[1],
      produto: p[0],
      op: 50
    })),
    celulas: MESAS.map(m => ({
      galpao: "G1",
      celula: m.celula,
      mesa: m.mesa
    })),
    metaMesa: MESAS.flatMap(ms => ms.mods.map(n => ({
      galpao: "G1",
      mesas: [ ms.mesa ],
      modelo: n,
      meta: M(n).meta,
      pessoas: PES,
      montadoras: MONT,
      metaInd: M(n).meta * PES / MONT,
      fator: MONT / PES,
      padrao: PES,
      funcoes: Object.assign({}, FUNC),
      origem: "Demonstração"
    }))),
    metaModelos: MODELOS.map(m => ({
      modelo: m.nome,
      familia: m.fam,
      unCaixa: m.un,
      meta: m.meta
    })),
    quadro: {
      arquivo: "Demonstração",
      data: quando,
      lidoEm: hojeU,
      modelos: qm,
      variantes: MODELOS.map(m => ({
        modelo: m.nome,
        papel: m.gram,
        pesoPacote: 250,
        pesoCaixinha: m.peso,
        cadastro: m.item
      })),
      postos: MESAS.map(m => ({
        chave: m.chave,
        galpao: "G1",
        tipo: "Fixa",
        celula: m.celula,
        mesa: m.mesa,
        operadores: PES,
        modo: "Manual",
        habitual: m.mods.join(" / "),
        obs: "",
        sigla: m.sigla,
        antigos: []
      })),
      cores: Object.assign({
        COR_TODAS: CORES.slice()
      }, Object.fromEntries(qm.map(m => [ m.lista, CORES.slice() ]))),
      prev: [],
      emUso: MODELOS.map(m => m.nome),
      masters: MODELOS.map(m => ({
        modelo: m.nome,
        padrao: m.nome,
        unCaixa: m.un,
        caixa: "CX-" + m.un,
        porMaster: 60,
        master: "M1",
        situacao: "Confirmado"
      }))
    },
    estoqueRef: {
      arquivo: "Demonstração",
      data: br(iso(NDIAS)),
      lidoEm: hojeU,
      itens: produtos.slice(0, NF).map((p, i) => [ p[1], p[0], est.saldo[i] ])
    },
    operadores: MESAS.map(m => ({
      chave: m.chave,
      galpao: "G1",
      pessoas: PES,
      montadoras: MONT,
      modelos: m.mods.join("; "),
      base: "Montadora"
    }))
  };
  const MARCA = "pcpdemo.semente", VER = "3|" + iso(NDIAS);
  let nova = true;
  try {
    nova = localStorage.getItem(MARCA) !== VER;
  } catch (e) {}
  const abrir = (nome, v, lojas) => new Promise((ok, no) => {
    const r = indexedDB.open(nome, v);
    r.onupgradeneeded = () => {
      for (const [n, k] of lojas) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, {
        keyPath: k
      });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  async function encher(nome, v, lojas, loja, docs) {
    const db = await abrir(nome, v, lojas);
    await new Promise((ok, no) => {
      const t = db.transaction(lojas.map(l => l[0]), "readwrite");
      for (const [n] of lojas) t.objectStore(n).clear();
      for (const d of docs) t.objectStore(loja).put(d);
      t.oncomplete = ok;
      t.onerror = () => no(t.error);
    });
    db.close();
  }
  const pessoas = MESAS.flatMap((ms, i) => [ "Montador(a)", "Montador(a)", "Montador(a)", "Frisador(a)", "Dobra", "Embalagem" ].map((c, j) => ({
    id: `pes${i}${j}`,
    nome: `Colaborador ${p2(i * 6 + j + 1)}`,
    galpao: "G1",
    posto: ms.chave,
    cargo: c,
    funcao: [ "Montadora", "Montadora", "Montadora", "Fresadora", "Dobra de caixas", "Embaladora" ][j],
    ativo: true
  })));
  function docsCustos() {
    const t = Date.now(), mp = [ [ "Papel 60 g", "folha", 100, 500 ], [ "Papel 40 g", "folha", 75, 500 ], [ "Acetato", "kg", 20, 1 ], [ "Tinta", "g", 60, 1e3 ], [ "Cola quente", "g", 30, 1e3 ], [ "Etiqueta", "un", 50, 1e3 ], [ "Caixa de transporte", "un", 6, 1 ] ].map(([nome, un, preco, qtd], i) => ({
      id: "mp|m" + i,
      nome: nome,
      un: un,
      preco: preco,
      qtd: qtd,
      cu: preco / qtd,
      forn: "Fornecedor " + "ABC"[i % 3],
      em: t,
      por: ""
    }));
    const ps = MODELOS.map((m, i) => {
      const it = [ [ m.gram.endsWith("60") ? 0 : 1, m.un * m.ppf / 60 ], [ 2, m.un / 600 ], [ 3, m.un / 15 ], [ 4, m.un / 10 ], [ 5, 1 ], [ 6, 1 / 60 ] ].map(([k, c]) => ({
        n: mp[k].nome,
        mp: mp[k].id,
        cu: mp[k].cu,
        c: c
      }));
      const cu = it.reduce((a, x) => a + x.cu * x.c, 0) * 1.4;
      return {
        id: "p|d" + i,
        linha: "Forminhas",
        modelo: m.nome.toUpperCase(),
        itens: [ ...it, {
          n: "GGF",
          g: .4
        } ],
        pv: Math.round(cu * [ 2.6, 2.2, 2.9, 2.4, 1.9 ][i % 5] * 100) / 100,
        em: t,
        por: ""
      };
    });
    return [ {
      id: "par",
      imp: .1,
      desp: .1,
      com: .05,
      frete: .05,
      ml: .2,
      em: t,
      por: ""
    }, ...mp, ...ps ];
  }
  function docsSol() {
    return [ [ "Compra de papel 60 g", "Compra de material", "dir", "Corte", "alta", "and", 12, 5 ], [ "Manutenção da cortadeira 02", "Manutenção", "pcp", "Corte", "urg", "ana", 3, 2 ], [ "Contratar 2 montadores", "Contratação de pessoas", "dir", "Montagem", "normal", "apr", 20, 15 ], [ "Treinamento de embalagem", "Treinamento", "pcp", "Embalagem", "normal", "con", 28, -5 ], [ "Bancada nova para a Mesa C", "Máquina ou equipamento", "dir", "Montagem", "baixa", "rec", 1, 25 ], [ "Suporte para secagem dos maços", "Melhoria no processo", "pcp", "Pintura", "normal", "and", 9, 8 ], [ "Pistolas de cola quente", "Ferramenta ou utensílio", "pcp", "Montagem", "alta", "con", 33, -20 ] ].map(([titulo, tipo, para, setor, prio, sit, ha, pz], i) => {
      const em = tsDe(NDIAS - ha, 9), D = {
        id: "s|" + (i + 1),
        n: i + 1,
        data: iso(NDIAS - ha),
        titulo: titulo,
        tipo: tipo,
        para: para,
        solicitante: "Setor de " + setor,
        setor: setor,
        prio: prio,
        prazo: iso(NDIAS + pz),
        qtd: "",
        valor: "",
        desc: "Exemplo fictício.",
        resp: "",
        sit: sit,
        hist: [ {
          em: em,
          por: "",
          sit: "rec"
        }, ...sit !== "rec" ? [ {
          em: em + DIA,
          por: "",
          sit: sit
        } ] : [] ],
        criadoEm: em,
        criadoPor: "",
        em: em,
        por: ""
      };
      if (sit === "con") D.fim = iso(NDIAS - ha + 7);
      return D;
    });
  }
  function docsMet() {
    const L = [ {
      id: "g",
      min: 480,
      apr: 80,
      res: 5,
      em: Date.now(),
      por: ""
    } ];
    MODELOS.forEach((m, i) => {
      const ms = MESAS.find(x => x.mods.includes(m.nome));
      L.push({
        id: "p|" + m.nome.toUpperCase().replace(/ /g, "-"),
        modelo: m.nome,
        fpc: m.un,
        fpb: 5,
        dpc: 1,
        ppf: m.ppf,
        pes: {
          friso: 1,
          emb: 1,
          dobra: 1,
          mont: MONT
        },
        em: Date.now(),
        por: ""
      });
      [ [ "friso", 60, 6 ], [ "emb", 20, 60 ], [ "dobra", 20, 50 ], [ "mont", 60, 17280 / (m.meta * PES / MONT * m.un) ] ].forEach(([fun, qtd, t], j) => {
        for (let k = 0; k < 2; k++) L.push({
          id: `t|${i}${j}${k}`,
          data: iso(uteis[8 + k]),
          fun: fun,
          modelo: m.nome,
          mesa: ms.chave,
          pessoa: pessoas[MESAS.indexOf(ms) * 6 + [ 3, 5, 4, 0 ][j]].nome,
          qtd: qtd,
          seg: Math.round(qtd * t * entre(.7, 1.1)),
          obs: "",
          criadoEm: tsDe(uteis[8 + k], 10),
          criadoPor: "",
          em: tsDe(uteis[8 + k], 10),
          por: ""
        });
      });
    });
    return L;
  }
  const LOPS = [ [ "ops", "id" ], [ "movs", "id" ], [ "cfg", "k" ], [ "sep", "id" ] ], LD = [ [ "docs", "k" ] ];
  window.DEMO = {
    async preparar() {
      if (!nova || !window.indexedDB) return;
      const emb = l => l.map(d => ({
        k: d.id,
        id: d.id,
        dados: d
      }));
      await encher("pcpdemo_ops", 2, LOPS, "cfg", []);
      await encher("pcpdemo_cus", 1, LD, "docs", emb(docsCustos()));
      await encher("pcpdemo_sol", 1, LD, "docs", emb(docsSol()));
      await encher("pcpdemo_met", 1, LD, "docs", emb(docsMet()));
      await encher("pcpdemo_inv", 1, LD, "docs", []);
    },
    async semear() {
      if (!nova) return;
      const T = window.DDOps._t, lista = [], dI = uteis[0] - 3, tI = tsDe(dI, 8);
      const mov = (key, qtd) => {
        const id = "ini-" + lista.length;
        lista.push({
          loja: "movs",
          id: id,
          dados: {
            id: id,
            key: key,
            qtd: qtd,
            tipo: "inicial",
            data: iso(dI),
            ts: tI,
            por: "",
            obs: "Saldo inicial"
          }
        });
      };
      for (const [pet, gram] of new Map(MODELOS.map(m => [ m.pet + m.gram, [ m.pet, m.gram ] ])).values()) {
        for (const c of CORES) mov(`MAC|${pet}|${gram}|${c}`, c === "BRANCO" ? int(500, 600) : int(70, 190));
        mov(`CXP|${pet}|${gram}`, int(8, 25));
        mov(`CPC|${pet}|${gram}`, int(3, 12));
      }
      for (const f of [ "A", "B", "C" ]) {
        for (const c of [ "VERDE", "BRANCO" ]) mov(`MAC|Sepala ${f}|Florpel 40|${c}`, int(180, 260));
        mov(`CXP|Sepala ${f}|Florpel 40`, int(4, 10));
      }
      mov("MP|Florpel 60", 260);
      mov("MP|Florpel 40", 90);
      mov("BOB|300", 60);
      mov("BOB|350", 190);
      for (const m of MODELOS) for (const c of COMPS) mov(`ACE|${m.nome}|${c}`, int(6500, 9e3));
      const cfg = (k, v) => lista.push({
        loja: "cfg",
        id: k,
        dados: {
          k: k,
          v: v
        }
      });
      cfg("colaboradores", {
        lista: pessoas,
        em: Date.now(),
        por: ""
      });
      cfg("jornada", {
        min: 480,
        em: Date.now()
      });
      for (const m of MODELOS) cfg("comp|" + m.item.toUpperCase().replace(/[^A-Z0-9]+/g, "-"), {
        item: m.item,
        v: {
          adesivo: 1,
          rotulo: 1
        },
        extras: [],
        em: Date.now(),
        por: ""
      });
      const FUN = {
        0: "Montadora",
        1: "Montadora",
        2: "Montadora"
      };
      for (const d of uteis.filter(x => x < NDIAS)) {
        const L = {};
        plano.filter(x => x.d === d).forEach(x => {
          const i = MESAS.indexOf(x.ms), tot = x.linhas.reduce((a, l) => a + l.feito, 0);
          for (const j in FUN) {
            const p = pessoas[i * 6 + +j];
            L[p.id] = {
              cx: Math.round(tot / MONT * [ 1.08, 1, .92 ][j]),
              posto: x.ms.chave,
              grupo: "",
              fun: FUN[j],
              modelo: x.linhas[0].modelo,
              nome: p.nome,
              cargo: p.cargo,
              origem: "site",
              por: "",
              em: tsDe(d, 17)
            };
          }
        });
        cfg("prodind|" + iso(d), {
          dia: iso(d),
          linhas: L,
          em: tsDe(d, 17),
          por: ""
        });
      }
      for (const x of plano) {
        const f = T.formNovo(iso(x.d), x.ms.chave);
        Object.assign(f, {
          data: iso(x.d),
          inicioPrev: iso(x.d),
          conclPrev: iso(x.d),
          dataEmissao: iso(Math.min(x.d - 1, NDIAS)),
          linhas: x.linhas.map(l => ({
            modelo: l.modelo,
            cor: l.cor,
            papel: "",
            cx: l.cx,
            p: idx[l.modelo + "|" + l.cor]
          })),
          origem: "Plano de produção"
        });
        const op = T.opDoFormulario(f, null);
        op.emitidaEm = tsDe(Math.min(x.d - 1, NDIAS), 7);
        op.id = `op-${x.d}-${x.ms.sigla}`;
        x.id = op.id;
        lista.push({
          loja: "ops",
          id: op.id,
          dados: op
        });
      }
      await T.gravar(lista);
      await T.lancarBipagem();
      const fim = [], ant = plano.filter(x => x.d < NDIAS), deixa = new Set(ant.filter(x => x.linhas.some(l => l.feito < l.cx)).slice(-2).map(x => x.id));
      for (const x of plano) {
        const o0 = T.DB.ops.find(o => o.id === x.id);
        if (!o0 || !o0.apont.length) continue;
        const op = structuredClone(o0), h = x.d < NDIAS ? tsDe(x.d, 16) : Date.now();
        op.apont.forEach(a => {
          a.ts = h;
        });
        if (x.d < NDIAS && !deixa.has(x.id)) {
          const faltas = op.linhas.filter(l => l.qtd - l.feito > 1e-9).map(l => ({
            linha: l.id,
            desc: l.desc,
            q: l.qtd - l.feito,
            un: l.un
          }));
          op.linhas.forEach(l => {
            l.encerrada = true;
          });
          op.finalizada = {
            em: h,
            por: "",
            motivo: faltas.length ? um([ "Produção não alcançou a meta", "Falta de material", "Máquina / mesa parada" ]) : "",
            obs: "",
            faltas: faltas
          };
          op.statusQuadro = "Concluída";
          op.conclReal = iso(x.d);
        }
        fim.push({
          loja: "ops",
          id: op.id,
          dados: op
        });
      }
      const setor = async (t, itens, d, frac) => {
        const linhas = itens.map(([k, q]) => {
          const l = T.linhaDaChave(t, k);
          if (l) l.qtd = q;
          return l;
        }).filter(Boolean);
        if (!linhas.length) return;
        const n = (await T.reservarNumeros([ t ], iso(NDIAS)))[t], op = {
          id: `op-${t}-${d}`,
          numero: n,
          tipo: t,
          rodada: "",
          manual: true,
          emitidaEm: tsDe(Math.min(d, NDIAS) - 1, 8),
          emitidaPor: "",
          dataNecessaria: iso(d),
          status: "ativa",
          obs: "",
          linhas: linhas,
          apont: [],
          origem: "OP manual"
        };
        if (t === "ACE") linhas.forEach(l => {
          l.extra = Object.assign({}, l.extra, {
            dia: iso(d)
          });
        });
        const mv = [];
        if (frac) linhas.forEach((l, i) => {
          if (i / linhas.length < frac) mv.push(...T.lancarApont(op, l, l.qtd, iso(NDIAS), "", "", null, "", `ap-${t}-${d}-${i}`, Date.now(), ""));
        });
        await T.gravar([ {
          loja: "ops",
          id: op.id,
          dados: op
        }, ...mv.map(m => ({
          loja: "movs",
          id: m.id,
          dados: m
        })) ]);
      };
      await T.gravar(fim);
      const f1 = uteis[uteis.length - 2], f2 = uteis[uteis.length - 1];
      await setor("PIN", [ "VERMELHO", "ROSA BEBE", "LILAS", "AZUL CLARO" ].map((c, i) => [ `MAC|Petala B|Florpel 60|${c}`, 30 - i * 5 ]), f1, .5);
      await setor("PIN", [ "AMARELO", "PINK", "LARANJA" ].map(c => [ `MAC|Petala M|Florpel 60|${c}`, 20 ]), f2);
      await setor("DES", [ [ "MAC|Petala B|Florpel 60|BRANCO", 100 ], [ "MAC|Petala R|Florpel 60|BRANCO", 50 ] ], f1, .5);
      await setor("COR", [ [ "CXP|Petala M|Florpel 60", 6 ], [ "CXP|Petala L|Florpel 40", 4 ] ], f2);
      await setor("ACE", [ [ "ACE|Lisboa 30|Caixa", 2e3 ], [ "ACE|Lisboa 30|Tampa", 2e3 ], [ "ACE|Prisma 25|Caixa", 1500 ] ], f1, .3);
      const ab = [ ...new Set(rows.o.filter((o, i) => rows.r[i] > 0)) ].sort((a, b) => a - b);
      for (const [i, dest] of [ [ 0, "expedicao" ], [ 1, "separados" ], [ 2, "separados" ], [ 3, "separados" ], [ -1, "orcamento" ], [ -2, "orcamento" ], [ -3, "aprovacao" ] ]) {
        const c0 = window.confirm;
        window.confirm = () => true;
        try {
          await T.moverKan(ab.at(i), dest);
        } catch (e) {
          console.warn("demo: quadro de pedidos", e.message);
        }
        window.confirm = c0;
      }
      for (const o of ab.slice(4, 10)) {
        const v = new Map;
        for (let i = 0; i < rows.o.length; i++) if (rows.o[i] === o) v.set("PA|" + produtos[rows.p[i]][0], Math.round(rows.q[i] * um([ 1, 1, .5 ])));
        try {
          await T.salvarSeparacao(o, v, "");
        } catch (e) {
          console.warn("demo: separação", e.message);
        }
      }
      Object.assign(T.UI, {
        faturando: null,
        kanAberto: null,
        kanSep: null,
        kanAviso: "",
        msg: ""
      });
      try {
        localStorage.setItem(MARCA, VER);
      } catch (e) {}
    }
  };
})();