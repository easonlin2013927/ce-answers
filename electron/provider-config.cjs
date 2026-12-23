const PROVIDERS=require('./provider-catalog.json');
function baseUrl(input){
  if(input.provider!=='custom')return PROVIDERS[input.provider]?.baseUrl;
  let url;try{url=new URL(input.baseUrl);}catch{throw new Error('請填寫完整 API Base URL，例如 http://127.0.0.1:11434/v1。');}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new Error('API URL 僅可使用 HTTP／HTTPS，不可包含帳密、查詢參數或錨點。');
  const host=url.hostname,ipv4=require('node:net').isIP(host)===4,parts=host.split('.').map(Number);
  const local=host==='localhost'||host==='[::1]'||(ipv4&&(parts[0]===127||parts[0]===10||parts[0]===192&&parts[1]===168||parts[0]===172&&parts[1]>=16&&parts[1]<=31));
  if(url.protocol==='http:'&&!local&&input.allowInsecureHttp!==true)throw new Error('遠端 API 請使用 HTTPS；若是你管理的 HTTP 服務，請先勾選允許未加密 HTTP。');
  return url.href.replace(/\/+$/,'');
}
function validModel(value){return typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]{0,255}$/.test(value);}
module.exports={PROVIDERS,baseUrl,validModel};
