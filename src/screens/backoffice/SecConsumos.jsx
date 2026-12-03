import { useState } from 'react'
import { C } from '../../constants/colors'
import { monthRange, fmtS } from '../../utils/date'
import { matchFunc } from '../../utils/text'
import Avatar from '../../components/Avatar'
import PratoTag from '../../components/PratoTag'
import Icon from '../../components/Icon'
import KpiLine from '../../components/KpiLine'
import PrintPreview from '../../components/PrintPreview'
import { PeriodFilter, SearchInput, pill } from '../../components/Filters'
import { HEADERS, agruparPorFuncionario, exportRows, exportSummary, printHtml } from '../../utils/consumosExport'
import { valorDe, eur } from '../../utils/precos'

const COLS = '120px 110px 120px 1fr'   // registos dentro de um grupo
const TH   ={fontSize:11,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.1em'}

export default function SecConsumos({consumos, visitantes=[], funcionarios, ementas, precos=[]}) {
  const [[fStart, fEnd], setPeriod] = useState(() => monthRange(0))
  const [fMeal,  setFMeal]  = useState('')
  const [q,      setQ]      = useState('')
  const [fEstado,setFEstado]= useState('')   // '' | 'C' consumidos | 'N' não consumidos (automatico)
  const [abertos,setAbertos]= useState([])   // chaves dos grupos expandidos
  const [preview,setPreview]= useState(null) // HTML do documento em pré-visualização
  const alternar = key => setAbertos(a => a.includes(key) ? a.filter(k => k !== key) : [...a, key])

  const enriched = consumos.map(c => {
    const fn = funcionarios.find(f => f.id === c.funcionario_id)
    const em = ementas.find(e => e.id === c.ementa_id)
    if (!fn || !em) return null
    const pk = `prato${c.prato_num}`
    return {...c, nome:fn.nome, foto:fn.foto||fn.foto_url, numero:fn.numero, data:em.data, tipo:em.tipo, pratoLabel:em[pk+'_label'], pratoDesc:em[pk+'_desc']}
  }).filter(Boolean)

  const filtered = enriched.filter(c =>
    (!fStart || c.data >= fStart) &&
    (!fEnd   || c.data <= fEnd)   &&
    (!fMeal  || c.tipo === fMeal) &&
    (!fEstado || (fEstado === 'N') === !!c.automatico) &&
    matchFunc(q, c)
  )

  const enrichedVisitantes = visitantes.map(v => {
    const em = ementas.find(e => e.id === v.ementa_id)
    if (!em) return null
    const pk = `prato${v.prato_num}`
    return {...v, data:em.data, tipo:em.tipo, pratoLabel:em[pk+'_label']}
  }).filter(Boolean)

  const filteredVisitantes = enrichedVisitantes.filter(v =>
    (!fStart || v.data >= fStart) &&
    (!fEnd   || v.data <= fEnd)   &&
    (!fMeal  || v.tipo === fMeal) &&
    fEstado !== 'N' &&   // visitantes contam sempre como consumidos
    !q.trim()            // e não têm nome: saem ao pesquisar
  )

  const sorted = [
    ...filtered.map(c => ({key:`c-${c.id}`, ts:c.validado_em, data:c.data, tipo:c.tipo, pratoNum:c.prato_num, pratoLabel:c.pratoLabel, quantidade:1, nome:c.nome, foto:c.foto, numero:c.numero, automatico:c.automatico})),
    ...filteredVisitantes.map(v => ({key:`v-${v.id}`, ts:v.registado_em, data:v.data, tipo:v.tipo, pratoNum:v.prato_num, pratoLabel:v.pratoLabel, quantidade:v.quantidade})),
  ].sort((a, b) => new Date(b.ts) - new Date(a.ts))

  const visQtd  = tipo => filteredVisitantes.filter(v => !tipo || v.tipo === tipo).reduce((s,v)=>s+v.quantidade,0)
  const funcQtd = tipo => filtered.filter(c => !tipo || c.tipo === tipo).length

  const stats = {
    total: funcQtd() + visQtd(),
    a: funcQtd('A') + visQtd('A'),
    j: funcQtd('J') + visQtd('J'),
    funcionarios: new Set(filtered.map(c => c.funcionario_id)).size,
    visitantes: visQtd(),
    naoConsumidos: filtered.filter(c => c.automatico).length,
  }
  // Valor ao preço em vigor no dia de cada refeição (Definições → Preço por refeição); sem preços, não se mostra
  const comValor = precos.length > 0
  if (comValor) Object.assign(stats, valorDe(precos, sorted))
  const valorGrupo = g => comValor ? ` · ${eur(valorDe(precos, g.itens).valor)}` : ''

  const exportar = async formato => {
    const pdf = formato === 'pdf'   // o PDF não leva valores: nem a coluna nem a linha "Valor a faturar"
    const rows = exportRows(sorted, precos)
    const summary = exportSummary({fStart,fEnd,fMeal,fEstado,q,stats:pdf ? {...stats, valor:undefined} : stats})
    if (pdf) return setPreview(printHtml(rows, summary))
    const XLSX = await import('xlsx')   // ponytail: carregado só ao exportar (~400 KB)
    const ws = XLSX.utils.aoa_to_sheet([...summary.map(s => [s]), [], HEADERS, ...rows])
    ws['!cols'] = [6, 30, 10, 10, 8, 12].map(wch => ({wch}))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Consumos')
    XLSX.writeFile(wb, `consumos_por_funcionario_${fStart||'inicio'}_${fEnd||'fim'}.xlsx`)
  }

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',minHeight:0}}>

      {/* ── Toolbar ── */}
      <div style={{padding:'14px 32px',display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:'10px 24px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>

        {/* Stats */}
        <KpiLine items={[...(comValor ? [{value:eur(stats.valor),label:'a faturar'}] : []),{value:stats.total,label:'consumos'},{value:stats.a,label:'almoços'},{value:stats.j,label:'jantares'},{value:stats.funcionarios,label:'funcionários'},{value:stats.visitantes,label:'visitantes'},{value:stats.naoConsumidos,label:'não consumidos'}]}/>

        {/* Filters */}
        <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:6}}>
          <PeriodFilter start={fStart} end={fEnd} onChange={(a,b) => setPeriod([a,b])}/>
          <SearchInput value={q} onChange={setQ}/>
          <select value={fMeal} onChange={e => setFMeal(e.target.value)} style={{...pill,width:128}}>
            <option value="">Todas</option>
            <option value="A">Almoço</option>
            <option value="J">Jantar</option>
          </select>
          <select value={fEstado} onChange={e => setFEstado(e.target.value)} style={{...pill,width:150}}>
            <option value="">Todos os estados</option>
            <option value="C">Consumidos</option>
            <option value="N">Não consumidos</option>
          </select>
          {['pdf','xlsx'].map(f => (
            <button key={f} onClick={() => exportar(f)} disabled={!sorted.length}
              style={{...pill,padding:'0 12px',color:C.textSub,background:'transparent',display:'inline-flex',alignItems:'center',gap:6,opacity:sorted.length?1:0.4,cursor:sorted.length?'pointer':'default'}}>
              <Icon name="download" size={13} color={C.textSub}/>{f === 'pdf' ? 'PDF' : 'Excel'}
            </button>
          ))}
        </div>

      </div>

      {/* ── Content ── */}
      <div style={{flex:1,overflow:'auto',padding:'20px 24px 24px'}}>
        <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:14,overflow:'hidden'}}>

          {/* Header */}
          <div style={{display:'flex',justifyContent:'space-between',padding:'10px 18px',gap:14,background:C.surface2,borderBottom:`1px solid ${C.border}`}}>
            {['Funcionário','Total'].map(h => <div key={h} style={TH}>{h}</div>)}
          </div>

          {/* Grupos */}
          {sorted.length === 0
            ? <div style={{padding:'44px 0',textAlign:'center',color:C.textMuted,fontSize:13,fontStyle:'italic'}}>
                {consumos.length === 0 && visitantes.length === 0 ? 'Sem consumos registados.' : 'Sem registos para os filtros aplicados.'}
              </div>
            : agruparPorFuncionario(sorted).map((g, i) => {
              const aberto = abertos.includes(g.key)
              const fundo = g.naoConsumidos ? `${C.orange}14` : 'transparent'
              return (
                <div key={g.key} style={{borderTop:i ? `1px solid ${C.border}` : 'none'}}>
                  <button onClick={() => alternar(g.key)} aria-expanded={aberto}
                    onMouseEnter={e => e.currentTarget.style.background = C.surface2}
                    onMouseLeave={e => e.currentTarget.style.background = fundo}
                    style={{width:'100%',display:'flex',alignItems:'center',gap:10,padding:'10px 18px',background:fundo,border:'none',cursor:'pointer',fontFamily:'inherit',textAlign:'left',transition:'background 0.1s'}}>
                    <span style={{display:'flex',flexShrink:0,transform:aberto?'rotate(90deg)':'none',transition:'transform 0.15s'}}><Icon name="chev-r" size={16} color={C.textMuted}/></span>
                    {g.nome
                      ? <Avatar nome={g.nome} foto={g.foto} size={30}/>
                      : <div style={{width:30,height:30,borderRadius:'50%',background:C.surface2,border:`1px solid ${C.border}`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                          <Icon name="users" size={15} color={C.textMuted}/>
                        </div>
                    }
                    <div style={{flex:1,minWidth:0}}>
                      {g.nome
                        ? <>
                            <div style={{fontSize:13,fontWeight:600,color:C.text}}>{g.nome}</div>
                            <div style={{fontSize:11,color:C.textMuted}}>Nº {g.numero}</div>
                          </>
                        : <div style={{fontSize:13,fontStyle:'italic',color:C.textSub}}>Visitante(s)</div>
                      }
                    </div>
                    <div style={{fontSize:13,fontWeight:700,flexShrink:0}}>
                      <span style={{color:C.yellow}}>{g.total} {g.total === 1 ? 'consumo' : 'consumos'}{valorGrupo(g)}</span>
                      {g.naoConsumidos > 0 && <span style={{color:C.orange}}> · {g.naoConsumidos} {g.naoConsumidos === 1 ? 'não consumido' : 'não consumidos'}</span>}
                    </div>
                  </button>
                  {aberto && g.itens.map(c => (
                    <div key={c.key} style={{display:'grid',gridTemplateColumns:COLS,padding:'8px 18px 8px 44px',gap:14,borderTop:`1px solid ${C.border}`,alignItems:'center',background:C.bg}}>
                      <div style={{fontSize:12,color:C.textSub}}>{fmtS(c.data)}</div>
                      <div style={{fontSize:13,color:C.textSub}}>{c.tipo === 'A' ? '🌞 Almoço' : '🌙 Jantar'}</div>
                      <PratoTag slot={c.pratoNum} label={c.pratoLabel}/>
                      <div>
                        {c.automatico && <span title="Marcou mas não validou; registado no fecho da refeição"
                          style={{fontSize:10,fontWeight:700,letterSpacing:'0.04em',padding:'2px 7px',borderRadius:99,color:C.orange,background:`${C.orange}1a`,border:`1px solid ${C.orange}44`}}>NÃO CONSUMIDO</span>}
                        {!c.nome && <span style={{fontSize:13,fontWeight:800,color:C.yellow}}>×{c.quantidade}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )
            })
          }
        </div>
      </div>

      {preview && <PrintPreview html={preview} width="182mm" margin="14mm" onClose={() => setPreview(null)}/>}
    </div>
  )
}
