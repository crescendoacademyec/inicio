(function () {
  'use strict';
  const api=window.CrescendoPianoVoicings, patterns=window.CrescendoChordPatterns;
  const panel=document.getElementById('chordBank'), host=document.getElementById('chordBankContent');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const options=items=>items.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('');
  host.innerHTML=`<div class="bank-tabs" aria-label="Tipo de práctica">
    <button data-tab="build" aria-pressed="true">Construir acordes</button><button data-tab="jazz" aria-pressed="false">Voicings jazz</button><button data-tab="drop2" aria-pressed="false">Drop 2 melódico</button><button data-tab="progression" aria-pressed="false">Progresiones</button><button data-tab="lines" aria-pressed="false">Líneas jazz</button></div>
    <div class="bank-controls">
      <label>Fundamental / tonalidad<select id="bankRoot">${options(api.roots.map((r,i)=>[i,r]))}</select></label>
      <label data-for="build">Familia del detector<select id="bankPattern">${options(patterns.map((p,i)=>[i,p.name||'Mayor']))}</select></label>
      <label data-for="build">Notas a construir<select id="bankFormula">${options([['pattern','Patrón del detector'],['full','Fórmula extendida completa']])}</select></label>
      <label data-for="jazz">Voicing<select id="bankVoicing">${options(api.presets.map(p=>[p.id,p.label]))}</select></label>
      <label data-for="build jazz">Inversión<select id="bankInversion"></select></label>
      <label data-for="build jazz drop2 lines">Registro<select id="bankRegister">${options([[-1,'Una octava abajo'],[0,'Registro central'],[1,'Una octava arriba']])}</select></label>
      <label data-for="jazz">Disposición de sextas y disminuidos<select id="bankOpen">${options([[0,'Cerrada'],[1,'Abierta · drop 2']])}</select></label>
      <label data-for="jazz">Rootless: reparto<select id="bankHands">${options([['both','Dos manos'],['left','Mano izquierda']])}</select></label>
      <label data-for="progression">Modo<select id="bankMinor">${options([[0,'Mayor'],[1,'Menor']])}</select></label>
      <label data-for="progression">Familia<select id="bankStyle">${options([['rootless','Rootless general'],['baga-a','Baga A · ii–V–I mayor'],['baga-b','Baga B · ii–V–I mayor'],['shell','Shells / estructura básica'],['sixth','Sextas y disminuidos']])}</select></label>
      <label data-for="progression">Registro del enlace<select id="bankSmooth">${options([[1,'Acercar registros'],[0,'Registro de partida']])}</select></label>
      <label data-for="drop2">Disposición<select id="bankDropLayout">${options([['close','4 voces cerradas'],['shearing','Estilo Shearing'],['drop2','Drop 2 tradicional'],['modern','Drop 2 modernizado']])}</select></label>
      <label data-for="drop2">Dirección<select id="bankDropDirection">${options([['up','Ascendente'],['down','Descendente']])}</select></label>
      <label data-for="lines">Práctica melódica<select id="bankLineType">${options([['major-course','Curso de escala mayor · 12 tonalidades'],['scale-running','Scale running sobre ii–V–I'],['gravity','Gravedad hacia notas objetivo'],['independence','Independencia: escala + shell'],['patterns','Cinco patrones de escala'],['ii-v-i','Línea ii–V–I'],['guide','Notas guía'],['approach','Aproximaciones cromáticas'],['bebop','Alineación bebop'],['pentatonic','Superposiciones pentatónicas']])}</select></label>
      <label data-for="lines" data-major-course>Familia<select id="bankCourseFamily">${options([['basics','Fundamentos'],['approach','Aproximación y pivote'],['pentatonic','Pentatónica mayor']])}</select></label>
      <label data-for="lines" data-major-course>Dirección<select id="bankCourseDirection">${options([['updown','Ascendente y descendente'],['up','Ascendente'],['down','Descendente']])}</select></label>
      <label data-for="lines" data-major-course>Ritmo<select id="bankCourseRhythm">${options([['straight','Corcheas rectas'],['swing','Swing'],['three-over-four','3 sobre 4']])}</select></label>
      <label data-for="lines">Patrón<select id="bankLinePattern">${options([['0','1 · Escala completa'],['1','2 · Hasta la quinta y regreso'],['2','3 · Escala por terceras'],['3','4 · Arpegio hasta la novena'],['4','5 · Arpegio y escala']])}</select></label>
      <label>Tempo de práctica (BPM)<input id="bankTempo" type="number" min="30" max="180" value="70"></label>
    </div>
    <div class="bank-steps" id="bankSteps"></div>
    <div class="bank-course-progress" id="bankCourseProgress" data-major-course aria-label="Progreso en las doce tonalidades"></div>
    <div class="bank-display"><div class="bank-score" id="bankScore" role="img" aria-label="Voicing en gran pentagrama"><div data-live-score></div><div data-live-labels></div></div>
      <div class="bank-details"><h2 id="bankTitle"></h2><p class="bank-help" id="bankHelp"></p><ul class="bank-note-list" id="bankNotes"></ul>
      <p class="bank-note">Azul: mano izquierda · Dorado: mano derecha · Verde: sonando. Reparto sugerido, ajustable a tu mano. El cifrado objetivo se mantiene aunque el detector encuentre un nombre equivalente.</p>
      <div class="bank-actions"><button class="bank-primary" data-action="play">Escuchar acorde</button><button data-action="arpeggio" data-for="build jazz drop2 progression">Escuchar arpegio</button><button data-action="stop">Detener</button>
      <button data-action="add" data-for="build">Añadir siguiente nota</button><button data-action="clear" data-for="build">Empezar desde cero</button><button data-action="all" data-for="build">Mostrar completo</button>
      <button data-action="sequence" data-for="progression drop2 lines">Escuchar secuencia</button><button data-action="check">Comprobar lo que toco</button><button data-action="complete-key" data-for="lines" data-major-course>Marcar tonalidad practicada</button></div>
      <p class="bank-status" id="bankStatus" role="status" aria-live="polite"></p><a href="../armonia-jazz/index.html">Estudiar la explicación en Armonía Jazz →</a></div></div>`;
  const $=id=>document.getElementById('bank'+id);
  $('Pattern').value='1';$('Register').value='0';
  const state={tab:'build',step:0,count:Infinity};
  const courseDone=new Set(JSON.parse(localStorage.getItem('crescendo-major-course-keys')||'[]'));
  let current,sequence=[],staff=null,timers=[],voices=[],generation=0;
  const sounding=new Set(), pressed=new Set();
  function status(t){$('Status').textContent=t;}
  function highlight(){
    const open=!panel.hidden,notes=open?(current?.notes||[]):[];
    document.querySelectorAll('#keyboard [data-midi]').forEach(k=>{
      const midi=Number(k.dataset.midi),n=notes.find(n=>n.midi===midi);
      k.classList.toggle('bank-left',n?.hand==='left');k.classList.toggle('bank-right',n?.hand==='right');k.classList.toggle('bank-sounding',open&&sounding.has(midi));
    });
  }
  function stop(){generation++;timers.forEach(clearTimeout);timers=[];voices.forEach(v=>{try{v.stop();}catch(_){}});voices=[];sounding.clear();highlight();}
  function later(fn,ms){timers.push(setTimeout(fn,ms));}
  const pc=n=>((n%12)+12)%12;
  function closeBelow(top,pcs){
    const out=[];for(let midi=top;midi>=top-24&&out.length<4;midi--)if(pcs.includes(pc(midi)))out.push(midi);
    return out.sort((a,b)=>a-b);
  }
  function drop2Step(root,offset,layout,register){
    const tonic=60+root+register*12,top=tonic+12+offset,main=[0,4,7,9].map(x=>pc(tonic+x)),passing=[11,2,5,8].map(x=>pc(tonic+x));
    const structural=[0,4,7,9].includes(offset%12),source=closeBelow(top,structural?main:passing);let midis=source.slice();
    if(layout==='shearing')midis=[top-12].concat(source);
    if(layout==='drop2'||layout==='modern'){midis[source.length-2]-=12;midis.sort((a,b)=>a-b);}
    if(layout==='modern'){
      const protectedPc=pc(top),candidates=midis.map((m,i)=>({m,i,rel:pc(m-tonic)})).filter(x=>pc(x.m)!==protectedPc);
      let chosen=structural?candidates.find(x=>x.rel===0)||candidates.find(x=>x.rel===7):candidates[candidates.length>1?1:0];
      if(chosen)midis[chosen.i]+=2;midis.sort((a,b)=>a-b);
    }
    const names={close:'4-way close',shearing:'Shearing',drop2:'Drop 2',modern:'Drop 2 modernizado'},symbol=structural?api.roots[root]+(layout==='modern'?'6/9 · color moderno':'6'):api.roots[pc(root+11)]+'°7 · paso';
    const notes=midis.map((m,i)=>{const info=midiToInfo(m),letter=info.name.charAt(0),alter=info.name.includes('#')?1:0;return {midi:m,letter,alter,acc:alter?'sharp':'',octave:info.octave,label:info.name+info.octave,degree:i===midis.length-1?'Melodía':structural?'Voz del acorde':'Paso disminuido',hand:i===0?'left':'right'};});
    return {symbol,notes,help:`${names[layout]} · melodía ${midiToInfo(top).name}${midiToInfo(top).octave}. ${structural?'Nota estructural: armonización de sexta.':'Nota de paso: acorde disminuido de enlace.'} La voz superior permanece fija.`};
  }
  function drop2Sequence(){
    const root=Number($('Root').value),layout=$('DropLayout').value,register=Number($('Register').value),up=$('DropDirection').value==='up';let steps=[0,2,4,5,7,8,9,11,12];
    if(!up)steps=steps.slice().reverse();return steps.map(offset=>drop2Step(root,offset,layout,register));
  }
  function lineNote(midi,role,chord,preferFlats=false){
    const info=midiToInfo(midi),name=preferFlats?['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'][pc(midi)]:info.name,alter=name.includes('#')?1:name.includes('b')?-1:0;
    return {symbol:chord||name,notes:[{midi,letter:name.charAt(0),alter,acc:alter>0?'sharp':alter<0?'flat':'',octave:info.octave,label:name+info.octave,degree:role,hand:midi<60?'left':'right'}],help:`${chord?chord+' · ':''}${role}. Escucha la posición métrica y conecta esta nota con la siguiente.`};
  }
  function jazzLineSequence(){
    const root=Number($('Root').value),register=Number($('Register').value),tonic=60+root+register*12,type=$('LineType').value;
    const make=(midi,role,chord)=>lineNote(midi,role,chord,api.roots[root].includes('b'));
    let material=[];
    if(type==='major-course'){
      const family=$('CourseFamily').value,direction=$('CourseDirection').value,rhythm=$('CourseRhythm').value;
      const degree=d=>[0,2,4,5,7,9,11][((d%7)+7)%7]+12*Math.floor(d/7);
      const basics={
        scale:[0,1,2,3,4,5,6,7],
        thirds:[0,2,1,3,2,4,3,5,4,6,5,7],
        triads:[0,2,4,1,3,5,2,4,6,3,5,7,4,6,8,5,7,9,6,8,10],
        sevenths:[0,2,4,6,1,3,5,7,2,4,6,8,3,5,7,9,4,6,8,10,5,7,9,11,6,8,10,12]
      };
      let name,degrees;
      if(family==='basics'){
        const choices=[['Escala lineal',basics.scale],['Terceras diatónicas',basics.thirds],['Tríadas por grado',basics.triads],['Tétradas por grado',basics.sevenths]];
        const selected=choices[Number($('LinePattern').value)||0]||choices[0];name=selected[0];degrees=selected[1].map(degree);
      }else if(family==='approach'){
        const targets=[0,2,4,5,7,9,11,12];
        const choices=[['Aproximación inferior',targets.flatMap(x=>[x-1,x])],['Aproximación superior',targets.flatMap(x=>[x+1,x])],['Envolvente',targets.flatMap(x=>[x+1,x-1,x])],['Pivote 1–3–2–4',[0,4,2,5,2,5,4,7,4,7,5,9,5,9,7,11]]];
        const selected=choices[Number($('LinePattern').value)||0]||choices[0];name=selected[0];degrees=selected[1];
      }else{
        const p=[0,2,4,7,9,12];
        const choices=[['Pentatónica lineal',p],['Saltos pentatónicos',[0,4,2,7,4,9,7,12]],['Tríadas pentatónicas',[0,4,7,2,7,9,4,9,12]],['Pentatónica 3 sobre 4',[0,2,4,2,4,7,4,7,9,7,9,12]]];
        const selected=choices[Number($('LinePattern').value)||0]||choices[0];name=selected[0];degrees=selected[1];
      }
      if(direction==='down')degrees=degrees.slice().reverse();else if(direction==='updown')degrees=degrees.concat(degrees.slice(0,-1).reverse());
      material=degrees.map((iv,i)=>make(tonic+iv,`${name} · ${rhythm==='three-over-four'?'grupo '+(Math.floor(i/3)+1):rhythm==='swing'?'swing':'corcheas'}`,'Escala mayor'));
      material.forEach(v=>v.course={name,rhythm});
    }else if(type==='scale-running'){
      const chords=[{name:api.roots[pc(root+2)]+'m7',base:2,scale:[2,4,5,7,9,11,12,14]},{name:api.roots[pc(root+7)]+'7',base:7,scale:[7,9,11,12,14,16,17,19]},{name:api.roots[root]+'maj7',base:0,scale:[12,11,9,7,5,4,2,0]}];
      material=chords.flatMap((chord,bar)=>chord.scale.map((iv,i)=>make(tonic+iv,`${i===0?'Inicio':'Conexión'} · compás ${bar+1}`,chord.name)));
    }else if(type==='gravity'){
      const ii=api.roots[pc(root+2)]+'m7',v=api.roots[pc(root+7)]+'7',one=api.roots[root]+'maj7';
      const cells=[[9,7,5,ii,'♭3 del ii'],[14,12,11,v,'3 del V'],[7,5,4,one,'3 del I'],[2,1,0,one,'fundamental del I']];
      material=cells.flatMap(([a,b,target,chord,label])=>[make(tonic+a,'Salida',chord),make(tonic+b,'Preparación',chord),make(tonic+target,`Objetivo: ${label}`,chord)]);
    }else if(type==='independence'){
      const right=[0,2,4,5,7,9,11,12,11,9,7,5,4,2,0],left=[tonic-12,tonic-8,tonic-1];
      material=right.map((iv,i)=>{
        const step=make(tonic+iv,`Mano derecha · grado ${i<8?i+1:15-i}`,'Imaj7 · escala + shell');
        step.notes=left.map((m,j)=>lineNote(m,['Fundamental','3','7'][j],'').notes[0]).concat(step.notes);step.notes.forEach((n,j)=>n.hand=j<3?'left':'right');step.help='Mantén o repite fundamental–3ª–7ª con la mano izquierda mientras la derecha recorre la escala. Empieza lento y conserva el pulso.';return step;
      });
    }else if(type==='patterns'){
      const groups=[
        ['1 · Escala completa',[0,2,4,5,7,9,11,12,11,9,7,5,4,2,0]],
        ['2 · Hasta la quinta y regreso',[0,2,4,5,7,5,4,2,0]],
        ['3 · Escala por terceras',[0,4,2,5,4,7,5,9,7,11,9,12,11,14,12]],
        ['4 · Arpegio hasta la novena',[0,4,7,11,14,11,7,4,0]],
        ['5 · Arpegio y escala',[0,4,7,11,14,12,11,9,7,5,4,2,0,2,4,5,7,9,11,12,14,11,7,4,0]]
      ];
      const selected=groups[Number($('LinePattern').value)||0];
      material=selected[1].map(iv=>make(tonic+iv,selected[0],'Patrones'));
    }else if(type==='ii-v-i'){
      const ii=api.roots[pc(root+2)]+'m7',v=api.roots[pc(root+7)]+'7',one=api.roots[root]+'maj7';
      const cells=[[2,ii,'1 del ii'],[5,ii,'♭3 del ii'],[9,ii,'5 del ii'],[0,ii,'♭7 del ii'],[7,v,'1 del V'],[11,v,'3 del V'],[5,v,'♭7 del V'],[1,v,'aproximación cromática'],[0,one,'1 del I'],[4,one,'3 del I'],[7,one,'5 del I'],[11,one,'7 del I']];
      material=cells.map(([iv,chord,role])=>make(tonic+iv,role,chord));
    }else if(type==='guide'){
      const ii=api.roots[pc(root+2)]+'m7',v=api.roots[pc(root+7)]+'7',one=api.roots[root]+'maj7';
      material=[[5,ii,'♭3'],[5,v,'♭7'],[4,one,'3'],[0,one,'1'],[0,ii,'♭7'],[11,v,'3'],[11,one,'7'],[7,one,'5']].map(([iv,chord,d])=>make(tonic+iv,`Nota guía ${d}`,chord));
    }else if(type==='approach'){
      material=[[1,'Aproximación inferior'],[3,'Aproximación superior'],[2,'Objetivo: 1 del ii'],[6,'Aproximación inferior'],[8,'Aproximación superior'],[7,'Objetivo: 1 del V'],[11,'Sensible'],[0,'Objetivo: 1 del I']].map(([iv,role])=>make(tonic+iv,role,'Enclosure'));
    }else if(type==='bebop'){
      material=[0,2,4,5,7,8,9,11,12].map((iv,i)=>make(tonic+iv,[0,2,4,6,8].includes(i)?'Tiempo fuerte · nota estructural':'Tiempo débil · paso','Bebop mayor'));
    }else{
      material=[2,4,5,7,9,11,12,14].map((iv,i)=>make(tonic+iv,i<5?'Pentatónica de ii: 9, 11, ♭3, 5, 13':'Continuación y resolución','Pentatónica superpuesta'));
    }
    return material;
  }
  function display(v){
    current=v;$('Title').textContent=v.symbol;$('Help').textContent=v.help;
    $('Notes').innerHTML=v.notes.map(n=>`<li data-hand="${n.hand}">${esc(n.label)} · ${esc(n.degree)} · ${n.hand==='left'?'MI':'MD'}</li>`).join('');
    if(!staff)staff=new CrescendoLiveStaff($('Score'));
    staff.update(v.notes.map(n=>({...n,staff:n.hand==='left'?2:1})),'grand',0);
    highlight();
  }
  function render(){
    stop();const root=Number($('Root').value),preset=api.presets.find(p=>p.id===$('Voicing').value);
    host.querySelectorAll('[data-for]').forEach(el=>el.hidden=!el.dataset.for.split(' ').includes(state.tab));
    const isCourse=state.tab==='lines'&&$('LineType').value==='major-course';
    $('LinePattern').parentElement.hidden=state.tab!=='lines'||(!isCourse&&$('LineType').value!=='patterns');
    host.querySelectorAll('[data-major-course]').forEach(el=>el.hidden=!isCourse);
    if(isCourse){
      const names=$('CourseFamily').value==='basics'?['Escala lineal','Terceras diatónicas','Tríadas por grado','Tétradas por grado']:$('CourseFamily').value==='approach'?['Aproximación inferior','Aproximación superior','Envolvente','Pivote 1–3–2–4']:['Pentatónica lineal','Saltos pentatónicos','Tríadas pentatónicas','Pentatónica 3 sobre 4'];
      const keep=Math.min(Number($('LinePattern').value)||0,names.length-1);$('LinePattern').innerHTML=options(names.map((n,i)=>[i,`${i+1} · ${n}`]));$('LinePattern').value=String(keep);
      $('CourseProgress').innerHTML=api.roots.map((name,i)=>`<button type="button" data-course-root="${i}" aria-pressed="${courseDone.has(i)}">${courseDone.has(i)?'✓ ':''}${esc(name)}</button>`).join('');
    }
    host.querySelector('[data-action="play"]').textContent=state.tab==='lines'?'Escuchar nota':'Escuchar acorde';
    host.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===state.tab)));
    const pattern=patterns[Number($('Pattern').value)],full=api.fullFormulas[pattern.name];
    $('Formula').disabled=!full;if(!full)$('Formula').value='pattern';
    const selectedPattern=$('Formula').value==='full'?{name:pattern.name,intervals:full}:pattern;
    const invCount=state.tab==='build'?selectedPattern.intervals.length:state.tab==='jazz'&&preset.kind==='shape'?4:1;
    const inv=Math.min(Number($('Inversion').value)||0,invCount-1);
    $('Inversion').innerHTML=options(Array.from({length:invCount},(_,i)=>[i,i?`${i}ª inversión`:'Fundamental']));$('Inversion').value=String(inv);
    $('Inversion').disabled=invCount===1;$('Open').disabled=preset.kind!=='shape';$('Hands').disabled=preset.kind!=='rootless';
    if(state.tab==='jazz'){
      $('Inversion').parentElement.hidden=preset.kind!=='shape';
      $('Open').parentElement.hidden=preset.kind!=='shape';
      $('Hands').parentElement.hidden=preset.kind!=='rootless';
    }
    $('Steps').innerHTML='';
    if(state.tab==='lines'){
      sequence=jazzLineSequence();state.step=Math.min(state.step,sequence.length-1);
      sequence.forEach((v,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+v.notes[0].label;b.setAttribute('aria-pressed',String(i===state.step));b.onclick=()=>{stop();state.step=i;display(v);$('Steps').querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));};$('Steps').appendChild(b);});
      display(sequence[state.step]);status(isCourse?'Curso de escala mayor: transpón el patrón por las 12 tonalidades y completa las tres familias.':'Practica patrones, notas guía, cromatismo, bebop y superposiciones pentatónicas.');
    } else if(state.tab==='drop2'){
      sequence=drop2Sequence();state.step=Math.min(state.step,sequence.length-1);
      sequence.forEach((v,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+v.notes[v.notes.length-1].label;b.setAttribute('aria-pressed',String(i===state.step));b.onclick=()=>{stop();state.step=i;display(v);$('Steps').querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));};$('Steps').appendChild(b);});
      display(sequence[state.step]);status('Compara posición cerrada, Shearing, Drop 2 tradicional y modernizado. La melodía permanece arriba.');
    } else if(state.tab==='progression') {
      if($('Style').value.startsWith('baga-')&&$('Minor').value==='1'){$('Minor').value='0';status('Las Bagas A/B de este banco corresponden al ii–V–I mayor.');}
      sequence=api.progression(root,$('Minor').value==='1',$('Style').value,$('Smooth').value==='1');
      sequence.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v.roman+' · '+v.symbol;b.setAttribute('aria-pressed',String(i===state.step));b.onclick=()=>{stop();state.step=i;display(v);$('Steps').querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));};$('Steps').appendChild(b);});
      display(sequence[state.step]);
    } else if(state.tab==='jazz') display(api.voice(preset.id,root,{inversion:inv,register:Number($('Register').value),open:$('Open').value==='1',hands:$('Hands').value}));
    else {const v=api.construct(selectedPattern,root,inv,4+Number($('Register').value));if($('Formula').value==='full')v.help='Fórmula teórica extendida: incluye las voces intermedias. No todas se tocan juntas en un voicing; la 11 natural puede rozar con la tercera mayor. Compara con el patrón del detector.';v.notes=v.notes.slice(0,state.count);display(v);}
    status('Selecciona Escuchar o toca las notas indicadas.');
  }
  async function play(arpeggio=false,all=false){
    stop();const token=generation,ctx=ensureCtx();
    if(!sfPlayer){initSoundFont();status('Cargando el sonido del piano…');}
    // Cancellable wait: no delayed playback after changing the selection or closing.
    for(let i=0;!sfPlayer&&sfLoading&&i<150&&token===generation;i++) await new Promise(r=>setTimeout(r,100));
    if(token!==generation)return;
    if(!sfPlayer){status('No se pudo cargar SoundFont. Revisa la conexión y vuelve a escuchar.');return;}
    if(ctx.state==='suspended')await ctx.resume();
    if(token!==generation)return;
    const bpm=Math.min(180,Math.max(30,Number($('Tempo').value)||70));$('Tempo').value=bpm;
    const beat=60/bpm, list=all?sequence:[current],stepBeats=state.tab==='lines'?.5:4;
    list.forEach((v,i)=>{
      const at=i*stepBeats*beat;
      later(()=>{if(token!==generation)return;if(all){state.step=i;display(v);$('Steps').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}status('Escuchando '+v.symbol);},at*1000);
      v.notes.forEach((n,j)=>{
        const start=at+(arpeggio?j*beat*.5:0),duration=state.tab==='lines'?beat*.46:arpeggio?beat*.8:beat*3.6;
        later(()=>{if(token!==generation)return;try{const v=sfPlayer.play(n.midi,ctx.currentTime,{gain:.65,duration});if(v)voices.push(v);sounding.add(n.midi);highlight();}catch(error){stop();status('No se pudo reproducir el sonido. Vuelve a intentarlo.');console.warn(error);}},start*1000);
        later(()=>{sounding.delete(n.midi);highlight();},(start+duration)*1000);
      });
    });
    const end=all?list.length*stepBeats*beat:state.tab==='lines'?beat*.55:arpeggio?(current.notes.length*.5+.8)*beat:4*beat;
    later(()=>{stop();status('Reproducción terminada.');},end*1000);
  }
  host.addEventListener('change',e=>{if(e.target.id==='bankTempo')return;state.count=Infinity;render();});
  host.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.tab){state.tab=b.dataset.tab;state.count=Infinity;state.step=0;render();return;}
    switch(b.dataset.action){
      case 'play':play();break;case 'arpeggio':play(true);break;case 'sequence':play(false,true);break;
      case 'stop':stop();status('Reproducción detenida.');break;
      case 'add':state.count=Number.isFinite(state.count)?state.count+1:1;render();break;
      case 'clear':state.count=0;render();break;case 'all':state.count=Infinity;render();break;
      case 'check':{const expected=current.notes.map(n=>n.midi),missing=expected.filter(n=>!pressed.has(n)),extra=[...pressed].filter(n=>!expected.includes(n));status(!expected.length?'Añade primero alguna nota.':!missing.length&&!extra.length?'¡Correcto! Coinciden las notas y sus octavas.':`Faltan ${missing.length} notas; sobran ${extra.length}. Mantén las teclas pulsadas al comprobar.`);break;}
      case 'complete-key':{const key=Number($('Root').value);courseDone.has(key)?courseDone.delete(key):courseDone.add(key);localStorage.setItem('crescendo-major-course-keys',JSON.stringify([...courseDone]));render();status(`${courseDone.size}/12 tonalidades practicadas.`);break;}
    }
    if(b.dataset.courseRoot!==undefined){$('Root').value=b.dataset.courseRoot;state.step=0;render();}
  });
  document.addEventListener('piano-input',e=>{if(e.detail.on)pressed.add(e.detail.midi);else pressed.delete(e.detail.midi);});
  document.addEventListener('piano-panic',()=>{pressed.clear();stop();});
  new MutationObserver(highlight).observe(keyboardEl,{childList:true});
  const launcher=document.getElementById('openChordBank');
  function setPanelOpen(open){
    panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));launcher.setAttribute('aria-pressed',String(open));
    if(open){
      // El teclado principal es el único mapa visual: amplía el registro si venía del modo principiante.
      if(currentMode==='beginner')modeProBtn.click();
      render();
    }else{stop();highlight();}
  }
  launcher.onclick=()=>{const open=panel.hidden;setPanelOpen(open);if(open)panel.scrollIntoView({behavior:'smooth',block:'start'});};
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  const params=new URLSearchParams(location.search);
  if(params.get('bank')) {
    const tab=params.get('bank');state.tab=['build','jazz','drop2','progression','lines'].includes(tab)?tab:'build';
    const root=Number(params.get('root'));if(Number.isInteger(root)&&root>=0&&root<12)$('Root').value=String(root);
    if(api.presets.some(p=>p.id===params.get('voicing')))$('Voicing').value=params.get('voicing');
    if(params.get('minor')==='1')$('Minor').value='1';
    if(['rootless','baga-a','baga-b','shell','sixth'].includes(params.get('style')))$('Style').value=params.get('style');
    setPanelOpen(true);requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}));
  }
})();
