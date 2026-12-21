export default function WorkspaceSettings({form,onChange}:{form:any;onChange:(value:any)=>void}){
 const update=(key:string,value:unknown)=>onChange({...form,[key]:value});
 return <section className="card"><h2>截圖、練習與通知</h2>
  <label>擷取方式<select aria-label="擷取方式" value={form.captureMode} onChange={e=>update('captureMode',e.target.value)}><option value="screen">滑鼠所在螢幕</option><option value="region">按快捷鍵後框選題目</option></select></label>
  <label className="checkbox"><input type="checkbox" checked={form.practiceMode} onChange={e=>update('practiceMode',e.target.checked)}/><span>練習模式：先給提示，在回答紀錄作答後才揭露答案</span></label>
  <div className="settings-grid"><label>通知位置<select value={form.toastPosition} onChange={e=>update('toastPosition',e.target.value)}><option value="bottom-right">右下角</option><option value="bottom-left">左下角</option><option value="top-right">右上角</option><option value="top-left">左上角</option></select></label>
  <label>通知字體<select value={form.toastFontSize} onChange={e=>update('toastFontSize',Number(e.target.value))}>{[12,14,16,18,20,24].map(n=><option key={n} value={n}>{n} px</option>)}</select></label>
  <label>通知停留<select value={form.toastDuration} onChange={e=>update('toastDuration',Number(e.target.value))}>{[0,5,10,15,30,60,120].map(n=><option key={n} value={n}>{n?n+' 秒':'保留至關閉'}</option>)}</select></label></div>
  <p className="muted">通知可拖曳標題移動，也可釘選保留至關閉或下一則通知。設定後請按「儲存設定」。</p>
  <label className="checkbox"><input type="checkbox" checked={form.autoCheckUpdates} onChange={e=>update('autoCheckUpdates',e.target.checked)}/><span>啟動後與每 4 小時自動檢查更新；下載與安裝皆先詢問</span></label>
 </section>;
}
