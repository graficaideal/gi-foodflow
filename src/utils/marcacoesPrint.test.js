import { test } from 'node:test'
import assert from 'node:assert/strict'
import { marcacoesHtml } from './marcacoesPrint.js'

const m = (numero, nome, tipo, num, prato, data = '2026-12-04') => ({numero, nome, tipo, num, prato, data})
const html = (rows, extra = {}) => marcacoesHtml({rows, refeicao:'ambos', detalhada:true, periodoLabel:'Hoje', agora:new Date(2026, 11, 3, 9, 5), ...extra})
const ROWS = [m('169', 'Bruno', 'A', 2, 'Bacalhau'), m('12', 'Ana', 'A', 1, 'Frango'), m('12', 'Ana', 'J', 1, 'Vitela')]

test('marcacoesHtml: cabeçalho com data/hora, período e refeição, em papel de 80mm', () => {
  const h = html(ROWS)
  assert.match(h, /@page \{ size: 80mm auto; margin: 4mm; \}/)
  assert.match(h, /Impresso: 03\/12\/2026 09:05/)
  assert.match(h, /Hoje · Almoço \+ Jantar/)
  assert.match(html(ROWS, {refeicao:'J'}), /Hoje · Jantar</)
})

test('marcacoesHtml: ambos separa almoço e jantar, por Nº numérico, com totais', () => {
  const h = html(ROWS)
  assert.match(h, /ALMOÇO \(2\)/)
  assert.match(h, /JANTAR \(1\)/)
  assert.ok(h.indexOf('<td>12</td>') < h.indexOf('<td>169</td>'))
  assert.match(h, /Total: 2 marcações/)
  assert.match(h, /Total: 1 marcação</)
  assert.match(h, /TOTAL GERAL<\/strong><\/td><td class="num"><strong>3</)
})

test('marcacoesHtml: ambos omite a refeição sem marcações', () => {
  assert.doesNotMatch(html(ROWS.slice(0, 2)), /JANTAR/)
})

test('marcacoesHtml: só totais não lista funcionários', () => {
  const h = html(ROWS, {detalhada:false})
  assert.doesNotMatch(h, /Ana|Bruno/)
  assert.match(h, /<td>Bacalhau<\/td><td class="num">1</)
})

test('marcacoesHtml: totais por slot usam a label mais recente, ou "Prato N" sem ementa', () => {
  const h = html([m('1', 'A', 'A', 1, 'Novo', '2026-12-05'), m('2', 'B', 'A', 1, 'Antigo', '2026-12-04'), m('3', 'C', 'A', 3, '—')], {refeicao:'A', detalhada:false})
  assert.match(h, /<td>Novo<\/td><td class="num">2</)
  assert.match(h, /<td>Prato 3<\/td><td class="num">1</)
  assert.doesNotMatch(h, /Antigo/)
})

test('marcacoesHtml: escapa HTML nos nomes e pratos', () => {
  const h = html([m('1', '<b>X</b>', 'A', 1, 'Arroz & <i>feijão</i>')])
  assert.match(h, /&lt;b&gt;X&lt;\/b&gt;/)
  assert.match(h, /Arroz &amp; &lt;i&gt;feijão/)
  assert.doesNotMatch(h, /<b>X|<i>/)
})

test('marcacoesHtml: sem marcações o total geral é 0', () => {
  for (const refeicao of ['ambos', 'A']) assert.match(html([], {refeicao}), /TOTAL GERAL<\/strong><\/td><td class="num"><strong>0</)
})

test('marcacoesHtml: nos totais, o nome do prato não herda a largura da coluna Nº', () => {
  assert.match(html(ROWS), /table\.totais td:first-child \{ width:auto; \}/)
})
