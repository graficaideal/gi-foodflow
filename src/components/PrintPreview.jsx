import { useRef, useState } from 'react'
import { C } from '../constants/colors'

// Pré-visualização de impressão: mostra o documento tal como vai para o papel; só imprime no botão.
// width/margin: largura útil e margem do papel (as do @page do documento), para o texto quebrar nas mesmas linhas.
export default function PrintPreview({html, width, margin, onClose}) {
  const frame = useRef(null)
  const [height, setHeight] = useState(0)

  // O Enter de um leitor de cartões HID não pode reativar o botão: tira-lhe o foco
  const imprimir = e => { e.currentTarget.blur(); frame.current.contentWindow.print() }

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div role="dialog" aria-modal="true" aria-label="Pré-visualização de impressão"
        style={{minWidth:'min(480px, 92vw)',maxWidth:'92vw',maxHeight:'90vh',background:C.surface,border:`1px solid ${C.border}`,borderRadius:20,padding:28,display:'flex',flexDirection:'column',gap:18}}>
        <div style={{fontSize:22,fontWeight:700,color:C.text,flexShrink:0}}>Pré-visualização</div>

        <div style={{flex:'0 1 auto',minHeight:0,overflowX:'auto',overflowY:'scroll',background:C.bg,borderRadius:12,padding:16}}>
          <div style={{width:'fit-content',margin:'0 auto',padding:margin,background:'#fff'}}>
            {/* Sem foco nem cliques: senão as teclas do leitor HID ficavam presas no iframe */}
            <iframe ref={frame} title="Documento a imprimir" srcDoc={html} tabIndex={-1} scrolling="no"
              onLoad={e => setHeight(e.currentTarget.contentDocument.documentElement.scrollHeight)}
              style={{display:'block',width,height,border:'none',pointerEvents:'none'}}/>
          </div>
        </div>

        <div style={{display:'flex',gap:12,flexShrink:0}}>
          <button onClick={onClose}
            style={{flex:1,minHeight:56,background:'transparent',border:`1px solid ${C.border}`,borderRadius:12,color:C.textSub,fontSize:15,fontWeight:600,cursor:'pointer'}}>
            Fechar
          </button>
          <button onClick={imprimir}
            style={{flex:2,minHeight:56,background:C.yellow,border:'none',borderRadius:12,color:C.bg,fontSize:15,fontWeight:700,cursor:'pointer'}}>
            Imprimir
          </button>
        </div>
      </div>
    </div>
  )
}
