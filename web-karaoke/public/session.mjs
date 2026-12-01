export const isLocalPlayer=hostname=>['localhost','127.0.0.1','[::1]'].includes(hostname);

// randomUUID is unavailable on plain HTTP LAN addresses in many browsers.
// This ID identifies a tab, rather than serving as an authentication secret.
export function createClientId(crypto=globalThis.crypto){
  if(typeof crypto?.randomUUID==='function')return crypto.randomUUID();
  const bytes=new Uint8Array(16);
  if(typeof crypto?.getRandomValues==='function')crypto.getRandomValues(bytes);
  else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=[...bytes].map(value=>value.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
