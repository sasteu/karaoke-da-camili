import {test} from 'node:test';
import assert from 'node:assert/strict';
import {layoutLyrics} from '../public/lyrics-layout.mjs';
const measure=text=>text.length;
const line=texts=>({notes:texts.map((text,i)=>({text,start:i,end:i+1,pitch:60,kind:':'}))});

test('Frases grandes viram trechos que cabem na tela, sem perder texto ou alterar notas',()=>{
  const source=[line(['Vou ','te ','levar ','para ','um ','outro ','lugar ','além ','do ','sol ','e ','do ','mar'])],before=structuredClone(source);
  const rows=layoutLyrics(source,{measure,maxWidth:20});
  assert.ok(rows.length>2);assert.ok(rows.every(row=>row.text.length<=20));
  assert.equal(rows.flatMap(row=>row.notes).map(note=>note.text).join(''),source[0].notes.map(note=>note.text).join(''));
  assert.deepEqual(source,before);assert.deepEqual(rows.flatMap(row=>row.notes),source[0].notes);
});
test('Quebra prefere palavras inteiras e preserva sílabas, melismas e separações originais',()=>{
  const rows=layoutLyrics([line(['Eu ','que','ro ','can','tar ','~ ']),line(['Outra ','frase'])],{measure,maxWidth:10});
  assert.deepEqual(rows.map(row=>row.text),['Eu quero','cantar','Outra','frase']);
  assert.equal(rows[1].end,6);assert.ok(!rows.some(row=>row.text.includes('~')));
});
test('Largura menor refaz o layout; pausas e versos compridos ganham divisões',()=>{
  const source=[line(['um ','dois ','três ','quatro ','cinco ','seis ','sete ','oito ','nove'])];
  const narrow=layoutLyrics(source,{measure,maxWidth:12}),wide=layoutLyrics(source,{measure,maxWidth:90});
  assert.ok(narrow.length>wide.length);assert.ok(wide.every(row=>row.end-row.start<=7));
  assert.equal(layoutLyrics([{notes:[{text:'Oi ',start:0,end:1},{text:'Mundo',start:3,end:4}]}],{measure,maxWidth:90}).length,2);
});
test('Uma nota com parágrafo ou palavra gigante também cabe, com fragmentos visuais contínuos',()=>{
  for(const text of ['uma frase inteira dentro de uma única nota','supercalifragilisticamente']){
    const note={text,start:10,end:20},rows=layoutLyrics([{notes:[note]}],{measure,maxWidth:9});
    assert.ok(rows.every(row=>row.text.length<=9));
    const fragments=rows.flatMap(row=>row.notes);assert.equal(fragments.map(n=>n.text).join(''),text);
    assert.equal(fragments[0].start,10);assert.equal(fragments.at(-1).end,20);
    for(let i=1;i<fragments.length;i++)assert.equal(fragments[i].start,fragments[i-1].end);
    assert.deepEqual(note,{text,start:10,end:20});
  }
  assert.deepEqual(layoutLyrics([],{measure,maxWidth:0}),[]);
});
