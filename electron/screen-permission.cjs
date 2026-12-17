async function requestScreenPermission({status,capture,openSettings}){
  if(status()==='not-determined')await capture();
  const current=status();
  if(current==='granted')return{status:current,message:'已允許螢幕錄製，可以完成設定。'};
  if(current==='restricted')return{status:current,message:'此 Mac 的螢幕錄製受到管理限制，請洽裝置管理員。'};
  await openSettings();
  return{status:current,message:'已開啟系統設定，請允許 ce-answers 的螢幕錄製。若系統要求，請結束並重開程式。'};
}
module.exports={requestScreenPermission};
