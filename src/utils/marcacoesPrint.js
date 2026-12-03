// Talão de 80mm das marcações. rows: {numero, nome, prato, num, data, tipo}, já filtradas pela refeição ('A' | 'J' | 'ambos').
// detalhada=false → só cabeçalho e totais.
export const marcacoesHtml = ({rows, refeicao, detalhada, periodoLabel, agora = new Date()}) => {
  const porNumero = (a,b) => (a.numero||'').localeCompare(b.numero||'', undefined, {numeric:true})
  const groups = refeicao==='ambos'
    ? [{label:'ALMOÇO', rows:rows.filter(r=>r.tipo==='A').sort(porNumero)},
       {label:'JANTAR',  rows:rows.filter(r=>r.tipo==='J').sort(porNumero)}].filter(g=>g.rows.length>0)
    : [{label:null, rows:[...rows].sort(porNumero)}]

  const refeicaoLabel = refeicao==='A' ? 'Almoço' : refeicao==='J' ? 'Jantar' : 'Almoço + Jantar'
  const agoraStr = `${String(agora.getDate()).padStart(2,'0')}/${String(agora.getMonth()+1).padStart(2,'0')}/${agora.getFullYear()} ${String(agora.getHours()).padStart(2,'0')}:${String(agora.getMinutes()).padStart(2,'0')}`
  const esc = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')

  // Agrupa por prato_num; o nome é a label do slot na ementa mais recente do período
  const contarTotais = rows => {
    const by = {}
    rows.forEach(r => {
      const g = by[r.num] ||= {count:0,label:null,data:''}
      g.count++
      if (r.prato!=='—' && r.data>=g.data) { g.label=r.prato; g.data=r.data }
    })
    return Object.keys(by).sort((a,b)=>a-b).map(n=>[by[n].label||`Prato ${n}`, by[n].count])
  }

  const rowsHtml = groups.map(g => `
      ${g.label ? `<div class="sub">${g.label} (${g.rows.length})</div>` : ''}
      <table>
        <tr><th>Nº</th><th>Nome</th><th>Prato</th></tr>
        ${g.rows.map(r=>`<tr><td>${esc(r.numero)}</td><td>${esc(r.nome)}</td><td>${esc(r.prato)}</td></tr>`).join('')}
      </table>
      <div class="total">Total: ${g.rows.length} marcaç${g.rows.length===1?'ão':'ões'}</div>
    `).join('<div class="sep"></div>')

  const totaisHtml = groups.map(g => `
      <div class="sub">${g.label ? `TOTAIS — ${g.label}` : 'TOTAIS'}</div>
      <div class="sep"></div>
      <table class="totais">
        ${contarTotais(g.rows).map(([label,count])=>`<tr><td>${esc(label)}</td><td class="num">${count}</td></tr>`).join('')}
      </table>
    `).join('<div class="sep"></div>')

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Marcações</title><style>
      @page { size: 80mm auto; margin: 4mm; }
      * { color:#000 !important; background:#fff !important; box-sizing:border-box; }
      body { font-family: monospace; font-size: 11px; width: 72mm; margin:0; }
      .titulo { text-align:center; font-weight:bold; font-size:14px; }
      .sep { border-top:1px dashed #000; margin:6px 0; }
      .sub { font-weight:bold; margin-top:6px; }
      table { width:100%; border-collapse:collapse; margin-top:4px; }
      th,td { text-align:left; padding:2px 0; vertical-align:top; }
      th:first-child,td:first-child { width:22px; }
      .total { font-weight:bold; margin-top:6px; }
      table.totais td:first-child { width:auto; }
      table.totais td.num { text-align:right; font-weight:700; }
    </style></head><body>
      <div class="titulo">FOODFLOW</div>
      <div class="sep"></div>
      <div>Impresso: ${agoraStr}</div>
      <div>${periodoLabel} · ${refeicaoLabel}</div>
      <div class="sep"></div>
      ${detalhada ? `${rowsHtml}<div class="sep"></div>` : ''}
      ${totaisHtml}
      <div class="sep"></div>
      <table class="totais"><tr><td><strong>TOTAL GERAL</strong></td><td class="num"><strong>${rows.length}</strong></td></tr></table>
      <div class="sep"></div>
    </body></html>`
}
