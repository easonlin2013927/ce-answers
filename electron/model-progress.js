const stage=document.getElementById('stage'),bar=document.getElementById('bar'),detail=document.getElementById('detail'),close=document.getElementById('close');
window.ce.onModelProgress(value=>{
  stage.textContent=value.stage;
  if(value.total>0){bar.max=value.total;bar.value=value.completed;}else if(value.done){bar.max=1;bar.value=0;}else bar.removeAttribute('value');
  detail.textContent=value.message || (value.total ? `已完成 ${value.completed} / ${value.total} 個 · 通過 ${value.passed} 個${value.model ? ' · 正在測試 '+value.model : ''}` : '正在向供應商取得模型清單…');
  close.disabled=!value.done;
});
close.addEventListener('click',()=>window.close());
