// Confere a fábrica fictícia: node --test testes/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const pasta = new URL('../demo/', import.meta.url);
const ler = f => fs.readFileSync(new URL(f, pasta), 'utf8');
const gerar = () => { const w = {}; new Function('window', ler('fabrica_ficticia.js'))(w); return w; };
const { DASH_DATA: D, CADASTRO_PCP: C } = gerar();

test('os dados se repetem a cada carga do mesmo dia', () => {
  assert.deepEqual(gerar().DASH_DATA.rows, D.rows);
});

test('todas as colunas dos pedidos têm o mesmo tamanho e apontam para cadastros que existem', () => {
  const n = D.rows.d.length;
  assert.ok(n > 5000);
  for (const k in D.rows) assert.equal(D.rows[k].length, n, k);
  assert.ok(D.rows.p.every(p => D.produtos[p]));
  assert.ok(D.rows.c.every(c => D.clientes[c]));
});

test('o saldo pendente nunca passa do pedido', () => {
  assert.ok(D.rows.r.every((r, i) => r >= 0 && r <= D.rows.q[i]));
});

test('o saldo de estoque fecha com as movimentações', () => {
  const { comp: c, saldo } = D.estoque;
  saldo.forEach((s, i) => assert.equal(c.ini[i] - c.ven[i] + c.com[i] + c.pro[i] - c.mp[i] - c.rs[i] + c.re[i] + c.oe[i], s));
});

test('todo modelo tem mesa, meta e ficha de corte', () => {
  for (const { modelo } of C.modeloParaItem) {
    assert.ok(C.metaMesa.some(m => m.modelo === modelo), modelo);
    assert.ok(C.itensCorte.some(i => i.item.startsWith(modelo + ' ')), modelo);
  }
});

test('clientes são todos fictícios', () => {
  assert.ok(D.clientes.every(c => / Exemplo \d{3}$/.test(c)));
});

test('os arquivos da demonstração não têm erro de sintaxe e não chamam servidor próprio', () => {
  for (const f of fs.readdirSync(pasta).filter(f => f.endsWith('.js'))) new vm.Script(ler(f), { filename: f });
  assert.ok(!/\.pages\.dev|workers\.dev/.test(ler('index.html') + ler('central_ops.js')));
});
