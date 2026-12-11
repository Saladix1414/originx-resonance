import {signatureThemes} from './model';
import type {PreviewTheme} from './theme-preview-model';
import {resolveThemePreview} from './theme-preview-model';
import './theme-preview.css';
export function ThemePreviewBar({es,active,change,close}:{es:boolean;active:PreviewTheme;change:(theme:PreviewTheme)=>void;close:()=>void}){
 return <aside className="ox-preview-bar" aria-label={es?'Modo de prueba local':'Local preview mode'}><div><strong>{es?'VISTA PREVIA · DEV':'PREVIEW · DEV'}</strong><select aria-label={es?'Tema de prueba':'Preview theme'} value={active} onChange={e=>{const t=resolveThemePreview(e.target.value);if(t)change(t)}}>{signatureThemes.map(t=><option key={t.id} value={t.theme}>{t.name}</option>)}</select></div><button type="button" onClick={close}>{es?'Salir de prueba':'Exit preview'} ×</button></aside>
}
