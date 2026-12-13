import {Children,isValidElement,useRef,useState,type ReactNode} from 'react'
import './station38.css'
type Props={children:ReactNode,value:string|number,disabled?:boolean,'aria-label'?:string,onChange:(e:{target:{value:string}})=>void}
export function Select38(props:Props){
 const ref=useRef<HTMLDialogElement>(null)
 const [filter,set]=useState('')
 const title=props['aria-label']||'Elegí una opción'
 const rows=Children.toArray(props.children).flatMap(node=>{
  if(!isValidElement<{value?:number|string,children:ReactNode}>(node))return []
  const label=Children.toArray(node.props.children).join('')
  return [{label,key:String(node.props.value??label)}]
 })
 const active=String(props.value)
 const visible=rows.filter(r=>r.label.toLowerCase().includes(filter.toLowerCase()))
 return <span className="choose38">
 <button type="button" aria-haspopup="dialog" aria-label={title} disabled={props.disabled} onClick={()=>{
  ref.current?.showModal()
  ref.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
 }}>{rows.find(r=>r.key===active)?.label??active}</button>
 <dialog ref={ref} className="sheet38" aria-label={title} onClose={()=>set('')} onClick={e=>{if(e.target===ref.current)ref.current?.close()}}>
 <div><div className="heading38"><strong>{title}</strong><button type="button" onClick={()=>ref.current?.close()}>Cerrar</button></div>
 {rows.length>10&&<input type="search" placeholder="Buscar…" aria-label="Filtrar opciones" value={filter} onChange={e=>set(e.target.value)}/>}
 <div className="list38">{visible.map(r=><button type="button" key={r.key} aria-pressed={active===r.key} onClick={()=>{ref.current?.close();props.onChange({target:{value:r.key}})}}>{r.label}</button>)}{!visible.length&&'Sin coincidencias'}</div></div>
 </dialog></span>
}
