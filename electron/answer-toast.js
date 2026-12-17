window.ce.onToast(value=>{document.getElementById('title').textContent=value.title;document.getElementById('body').textContent=value.body;});
document.getElementById('dismiss').addEventListener('click',()=>window.ce.toastAction('dismiss'));
document.getElementById('open').addEventListener('click',()=>window.ce.toastAction('open'));
