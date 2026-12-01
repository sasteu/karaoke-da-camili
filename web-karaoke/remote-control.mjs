import {randomUUID} from 'node:crypto';

export function remoteCommand(input,library){
  const command={action:input.action};
  if(['play','pause','next','library'].includes(input.action))return command;
  if(input.action==='select'){
    if(!library.has(input.songId))throw new Error('Música não encontrada.');
    return {...command,songId:input.songId,singer:String(input.singer||'Convidado').trim().slice(0,40)||'Convidado'};
  }
  if(input.action==='volume'&&Number.isFinite(input.value)&&input.value>=0&&input.value<=1)return {...command,value:input.value};
  if(input.action==='track'&&['instrumental','original'].includes(input.value))return {...command,value:input.value};
  if(input.action==='sync'&&[-.1,0,.1].includes(input.value))return {...command,value:input.value};
  if(input.action==='microphone'&&typeof input.enabled==='boolean')return {...command,enabled:input.enabled};
  if(input.action==='singer')return {...command,value:String(input.value||'Convidado').trim().slice(0,40)||'Convidado'};
  throw new Error('Comando remoto inválido.');
}

export class RemoteControl {
  constructor({send,now=Date.now,timeout=15000}){this.send=send;this.now=now;this.timeout=timeout;this.player=null;this.pending=new Map();}
  ready(){return !!this.player&&this.now()-this.player.seen<20000;}
  register(clientId){
    if(this.ready()&&this.player.id!==clientId)throw new Error('Outro computador já está preparado. Feche a outra aba e aguarde alguns segundos.');
    this.player={id:clientId,seen:this.now(),volume:.75,track:'instrumental',sync:0,microphone:false};
  }
  unregister(clientId){if(this.player?.id===clientId){this.close();this.player=null;}}
  touch(clientId,settings={}){
    if(this.player?.id!==clientId)throw new Error('Prepare o PC novamente para receber comandos.');
    this.player.seen=this.now();
    if(Number.isFinite(settings.volume))this.player.volume=Math.max(0,Math.min(1,settings.volume));
    if(['instrumental','original'].includes(settings.track))this.player.track=settings.track;
    if(Number.isFinite(settings.sync))this.player.sync=Math.max(-10,Math.min(10,settings.sync));
    if(typeof settings.microphone==='boolean')this.player.microphone=settings.microphone;
  }
  status(){const {volume=.75,track='instrumental',sync=0,microphone=false}=this.player||{};return {ready:this.ready(),volume,track,sync,microphone};}
  dispatch(command){
    if(!this.ready())throw new Error('No PC, abra Usar celular e toque em Preparar PC para controle.');
    if(this.pending.size>=12)throw new Error('Aguarde os comandos anteriores terminarem.');
    const id=randomUUID(),target=this.player.id;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('O PC não respondeu. Confira se a página está aberta e conectada.'));},this.timeout);
      this.pending.set(id,{target,resolve,reject,timer});
      this.send({...command,id,target});
    });
  }
  acknowledge(clientId,{id,error}){
    const pending=this.pending.get(id);
    if(!pending||pending.target!==clientId)throw new Error('Confirmação de comando inválida.');
    clearTimeout(pending.timer);this.pending.delete(id);
    if(error)pending.reject(new Error(String(error).slice(0,300)));else pending.resolve({ok:true});
  }
  close(){for(const pending of this.pending.values()){clearTimeout(pending.timer);pending.reject(new Error('O controle do PC foi encerrado.'));}this.pending.clear();}
}
