class UpdatePrompts{
 constructor({dialog,enabled,download,install,onError}){Object.assign(this,{dialog,enabled,download,install,onError});this.shown=new Set();this.queue=Promise.resolve();}
 changed(state){if(!this.enabled()||!['available','ready'].includes(state.status))return;const key=state.status+':'+state.version;if(this.shown.has(key))return;this.shown.add(key);
  this.queue=this.queue.then(async()=>{const download=state.status==='available';const result=await this.dialog.showMessageBox({type:'question',title:'ce-answers 程式更新',message:download?`發現新版本 ${state.version}，要下載嗎？`:`${state.version} 已下載並驗證。要現在安裝並重新啟動嗎？`,detail:download?'選擇稍後仍可在「程式更新」下載。':'選擇稍後仍可在「程式更新」安裝。',buttons:download?['下載更新','稍後']:['立即安裝','稍後'],defaultId:1,cancelId:1});if(result.response===0)await(download?this.download():this.install());}).catch(error=>this.onError(error));
 }
}
module.exports={UpdatePrompts};
