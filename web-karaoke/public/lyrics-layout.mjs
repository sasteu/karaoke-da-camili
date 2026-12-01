const visibleText=text=>text.replace(/^~(?=\s|$)/,'').replace(/\s+/gu,' ');
const lineText=notes=>notes.map(note=>visibleText(note.text)).join('').trim();

// Display fragments only: the original chart and scoring notes stay untouched.
function fragments(note,maxWidth,measure){
  const text=visibleText(note.text),parts=text.match(/\S+\s*|\s+/gu)||[''];
  const pieces=[];
  for(const part of parts){
    let piece='';
    for(const character of part){
      if(piece.trim()&&measure((piece+character).trim())>maxWidth){pieces.push(piece);piece='';}
      piece+=character;
    }
    if(piece)pieces.push(piece);
  }
  if(pieces.length===1)return [{...note,text}];
  let offset=0;
  return pieces.map(textPart=>{
    const start=note.start+(note.end-note.start)*offset/Math.max(1,text.length);offset+=textPart.length;
    return {...note,text:textPart,start,end:note.start+(note.end-note.start)*offset/Math.max(1,text.length)};
  });
}

export function layoutLyrics(lines,{maxWidth,measure,maxDuration=7}){
  if(!(maxWidth>0))return [];
  const result=[];
  const emit=notes=>{if(notes.length)result.push({notes,start:notes[0].start,end:Math.max(...notes.map(note=>note.end)),text:lineText(notes)});};
  for(const source of lines){
    const words=[];let word=[];
    for(const note of source.notes){
      for(const fragment of fragments(note,maxWidth,measure)){
        const previous=word.at(-1);
        if(previous&&(/\s$/u.test(previous.text)||/^\s/u.test(fragment.text))){words.push(word);word=[];}
        word.push(fragment);
      }
    }
    if(word.length)words.push(word);
    let row=[];
    for(const word of words){
      // Prefer word boundaries; very long words may split between sung syllables.
      const groups=measure(lineText(word))>maxWidth?word.map(note=>[note]):[word];
      for(const group of groups){
        const candidate=[...row,...group],tooWide=measure(lineText(candidate))>maxWidth;
        const tooLong=group.at(-1).end-candidate[0].start>maxDuration;
        const pause=row.length&&group[0].start-row.at(-1).end>=.8;
        if(row.length&&(tooWide||tooLong||pause)){emit(row);row=[];}
        row.push(...group);
      }
    }
    emit(row);
  }
  return result;
}
