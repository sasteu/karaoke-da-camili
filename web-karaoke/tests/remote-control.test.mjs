import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RemoteControl,remoteCommand} from '../remote-control.mjs';
import {createClientId,isLocalPlayer} from '../public/session.mjs';

test('Celular em HTTP sem randomUUID recebe sessão válida e identifica o PC corretamente',()=>{
  const id=createClientId({getRandomValues:bytes=>bytes.fill(17)});
  assert.match(id,/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
  assert.equal(createClientId({randomUUID:()=>'native-id'}),'native-id');
  assert.equal(new Set(Array.from({length:50},()=>createClientId(null))).size,50);
  assert.equal(isLocalPlayer('192.168.1.100'),false);assert.equal(isLocalPlayer('localhost'),true);
});
test('Controle aceita somente comandos válidos e músicas existentes',()=>{
  const library=new Map([['song',{}]]);
  assert.deepEqual(remoteCommand({action:'select',songId:'song',singer:' Ana '},library),{action:'select',songId:'song',singer:'Ana'});
  assert.throws(()=>remoteCommand({action:'select',songId:'missing'},library),/encontrada/);
  for(const command of [{action:'volume',value:5},{action:'volume',value:'1'},{action:'track',value:'file:///secret'},{action:'sync',value:5},{action:'microphone',enabled:'true'},{action:'restart'}])assert.throws(()=>remoteCommand(command,library),/inválido/);
});
test('Comando só conclui quando o PC correto confirma; desconexão expira a disponibilidade',async()=>{
  let time=0;const sent=[],remote=new RemoteControl({send:c=>sent.push(c),now:()=>time});
  assert.throws(()=>remote.dispatch({action:'play'}),/Prepare|Preparar/);
  remote.register('pc');assert.throws(()=>remote.register('other'),/Outro/);
  remote.touch('pc',{volume:.4,microphone:true});assert.equal(remote.status().microphone,true);
  const operation=remote.dispatch({action:'play'}),command=sent[0];assert.equal(command.target,'pc');
  assert.throws(()=>remote.acknowledge('other',{id:command.id}),/inválida/);
  remote.acknowledge('pc',{id:command.id});assert.deepEqual(await operation,{ok:true});
  time=21000;assert.equal(remote.status().ready,false);assert.throws(()=>remote.dispatch({action:'play'}));
  remote.register('replacement');assert.equal(remote.status().ready,true);
  remote.unregister('pc');assert.equal(remote.status().ready,true);
  remote.unregister('replacement');assert.equal(remote.status().ready,false);remote.close();
});
test('Falha no PC e ausência de resposta chegam ao celular sem afirmar sucesso',async()=>{
  const sent=[],remote=new RemoteControl({send:c=>sent.push(c),timeout:15});remote.register('pc');
  const failed=remote.dispatch({action:'play'}),check=assert.rejects(failed,/reprodução/);
  remote.acknowledge('pc',{id:sent[0].id,error:'Libere a reprodução no PC.'});await check;
  await assert.rejects(remote.dispatch({action:'play'}),/não respondeu/);assert.equal(remote.pending.size,0);remote.close();
});
