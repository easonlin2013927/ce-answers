window.ce.onToast(value=>{document.getElementById('title').textContent=value.title;document.getElementById('body').textContent=value.body;document.getElementById('body').style.fontSize=value.fontSize+'px';document.getElementById('duration').textContent=value.duration?value.duration+' 秒後收起':'保留至關閉';});
document.getElementById('pin').addEventListener('click',()=>{window.ce.toastAction('pin');document.getElementById('duration').textContent='已釘選，保留至關閉或下一則通知';document.getElementById('pin').disabled=true;});
document.getElementById('dismiss').addEventListener('click',()=>window.ce.toastAction('dismiss'));
document.getElementById('open').addEventListener('click',()=>window.ce.toastAction('open'));
