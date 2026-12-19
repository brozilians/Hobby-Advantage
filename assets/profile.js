// The Hobby Advantage Profile: questions, scoring, results and PDF. Nothing is stored or sent.
{
const SCALE=['Strongly disagree','Disagree','Neutral','Agree','Strongly agree'];
const PARTS={
  R:{name:'Restore',col:'var(--pf-r)',rgb:[28,154,156],def:'How well time outside work refills your energy and attention.',
     low:'Your energy is not coming back fully. Choose one activity absorbing enough to crowd out work thoughts, and book it like a meeting.',
     mid:'Recovery is working some of the time. Look at which activities leave you genuinely fresher, and protect those first.',
     high:'Your time outside work is doing its most basic job well: you come back with energy.'},
  D:{name:'Develop',col:'var(--pf-d)',rgb:[233,162,59],def:'How far your activities outside work build real skill and judgement.',
     low:'Your free time rests you but rarely stretches you. Pick one pursuit to take seriously and find honest feedback on it.',
     mid:'You are growing in places. A clearer learning goal or a coach could turn steady practice into real progress.',
     high:'You are actively getting better at something outside work, which is the raw material for everything else.'},
  T:{name:'Transfer',col:'var(--pf-t)',rgb:[242,100,58],def:'Whether you carry what you gain outside work back into how you work.',
     low:'What you learn outside work tends to stay there. After a good session, ask where else that pattern shows up at work.',
     mid:'Some lessons cross over. Try one deliberate experiment a week: borrow an approach and test it on a real work problem.',
     high:'You regularly bring ways of thinking from outside work into your job, and others can see it.'},
  C:{name:'Climate',col:'var(--pf-c)',rgb:[61,111,182],def:'Whether your workplace lets that capability in, or quietly shuts it out.',
     low:'Your workplace makes it hard to try new things or bring outside ideas in. This is mostly about the environment, not you.',
     mid:'There is some room to experiment. Notice where it is safe to try something new and start there.',
     high:'Your workplace values learning and lets fresh ideas in, wherever they come from.'}
};
const ITEMS=[
  ['R','My time outside work leaves me with more energy for work, not less.'],
  ['D','I am noticeably better at something outside work than I was a year ago.'],
  ['T','I have used something I learned outside work to handle a situation at work.'],
  ['C','In my team, trying a new approach and getting it wrong is treated as learning.'],
  ['R','When I am doing something I enjoy outside work, I stop thinking about my job.'],
  ['D','Outside work, I regularly take on challenges that stretch me.'],
  ['T','I notice similarities between challenges in my activities outside work and challenges at work.'],
  ['C','My team defines success by improvement and effort, not only by beating others.'],
  ['R','At least one activity in my week fully absorbs my attention.'],
  ['D','I get honest feedback on how I am doing in my activities outside work, from a coach, a score, a clock or other people.'],
  ['T','I take time to reflect on what my experiences outside work have taught me.'],
  ['C','Colleagues share what they know openly, including ideas that come from outside work.'],
  ['R','I protect time for the things I do outside work, rather than fitting them in only if time is left.'],
  ['D','I am comfortable failing at something outside work and trying again.'],
  ['T','When I am stuck at work, I sometimes borrow an approach from an activity outside work.'],
  ['C','My workplace respects time outside work; being always available is not expected.'],
  ['R','After an evening or weekend off, I come back to work feeling refreshed.'],
  ['D','I pursue at least one activity outside work seriously, aiming to improve rather than just pass time.'],
  ['T','People I work with have seen me apply something I learned outside work.'],
  ['C','My manager encourages me to bring fresh ideas, wherever they came from.']
];
const PROFILES={
  I:{name:'The Integrator',sum:'All four parts are strong. Your life outside work visibly feeds your work, and your workplace lets it in.',help:'Share how you do it. Your examples can help colleagues make the same connections, and you may be well placed to mentor others.'},
  R:{name:'The Depleted Achiever',sum:'Restore is your lowest part. Your activities outside work may exist on paper, but there is not enough energy left to get their full benefit.',help:'Protect recovery before adding anything new. Choose one activity absorbing enough to crowd out work thoughts, and put it in your calendar like a meeting.'},
  D:{name:'The Recharger',sum:'Develop is your lowest part. Your time outside work helps you rest, but it rarely stretches you.',help:'Pick one pursuit to take seriously, find a source of honest feedback for it, and set a learning goal rather than a result goal.'},
  T:{name:'The Hidden Expert',sum:'Transfer is your lowest part. You are building real capability outside work, but it mostly stays there.',help:'After a meaningful experience, ask where else the same pattern shows up. Then run one small experiment at work the following week.'},
  C:{name:'The Blocked Translator',sum:'Climate is your lowest part. You have energy, skill and ideas from outside work, but your workplace makes them hard to use.',help:'This is mostly about the environment, not you. Raise it as a team conversation: how does your team define success, and is it safe to try something unproven?'}
};
const ORDER=['R','D','T','C'];
const $=id=>document.getElementById(id);
let S={i:0,a:Array(ITEMS.length).fill(null),done:false};

const toCard=()=>$('pf-card').scrollIntoView();
const scores=()=>{const o={};for(const k of ORDER){const v=ITEMS.map((it,j)=>it[0]===k?S.a[j]:null).filter(x=>x!=null);o[k]=Math.round((v.reduce((s,x)=>s+x,0)/v.length-1)/4*100)}return o};
const band=n=>n>=70?'high':n>=45?'mid':'low';
const bandName={high:'Strong',mid:'Developing',low:'Low'};
const profileOf=sc=>{if(ORDER.every(k=>sc[k]>=65))return'I';let w=ORDER[0];for(const k of ORDER)if(sc[k]<sc[w])w=k;return w};

function drawQ(){
  $('quiz').hidden=false;$('result').hidden=true;
  const n=ITEMS.length,i=S.i;
  $('count').textContent=(i+1)+' of '+n;
  $('bar').style.width=(S.a.filter(x=>x!=null).length/n*100)+'%';
  $('qtext').textContent=ITEMS[i][1];
  $('opts').innerHTML=SCALE.map((s,j)=>'<button type="button" class="pf-opt'+(S.a[i]===j+1?' on':'')+'" id="opt'+(j+1)+'" data-v="'+(j+1)+'" aria-pressed="'+(S.a[i]===j+1)+'"><b>'+(j+1)+'</b>'+s+'</button>').join('');
  $('back').disabled=i===0;
}
function answer(v){
  S.a[S.i]=v;
  if(S.i<ITEMS.length-1){S.i++;drawQ();$('qtext').focus({preventScroll:true})}
  else if(S.a.every(x=>x!=null)){S.done=true;drawR()}
  else{S.i=S.a.findIndex(x=>x==null);drawQ()}
}
function drawR(){
  const sc=scores(),p=profileOf(sc),P=PROFILES[p];
  const weakest=p==='I'?null:p;
  $('quiz').hidden=true;$('result').hidden=false;
  $('pname').textContent=P.name;$('psum').textContent=P.sum;$('phelp').textContent=P.help;
  $('bars').innerHTML=ORDER.map(k=>'<div class="pf-row"><span>'+PARTS[k].name+(k===weakest?'<i class="pf-weak">weakest link</i>':'')+'</span><div class="pf-track"><div class="pf-fill" style="background:'+PARTS[k].col+';width:0" data-w="'+sc[k]+'"></div></div><span class="pf-num">'+sc[k]+'</span></div>').join('');
  setTimeout(()=>document.querySelectorAll('#bars .pf-fill').forEach(f=>f.style.width=f.dataset.w+'%'),40);
  $('parts').innerHTML=ORDER.map(k=>{const b=band(sc[k]);return'<div class="pf-part"><h3>'+PARTS[k].name+'<small>'+bandName[b]+'</small></h3><p class="pf-def">'+PARTS[k].def+'</p><p>'+PARTS[k][b]+'</p></div>'}).join('');
  $('copied').textContent='';
  toCard();
}
function render(){S.done&&S.a.every(x=>x!=null)?drawR():drawQ()}

$('opts').addEventListener('click',e=>{const b=e.target.closest('.pf-opt');if(b)answer(+b.dataset.v)});
$('back').addEventListener('click',()=>{if(S.i>0){S.i--;drawQ()}});
document.addEventListener('keydown',e=>{
  if(S.done||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^[1-5]$/.test(e.key)){e.preventDefault();answer(+e.key)}
  else if(e.key==='Backspace'&&S.i>0){e.preventDefault();S.i--;drawQ()}
});
$('redo').addEventListener('click',()=>{S={i:0,a:Array(ITEMS.length).fill(null),done:false};drawQ();toCard()});
$('copy').addEventListener('click',async()=>{
  const sc=scores(),P=PROFILES[profileOf(sc)];
  const txt='My Hobby Advantage Profile: '+P.name+'\n'+ORDER.map(k=>PARTS[k].name+' '+sc[k]+'/100').join(', ')+'\nWhat helps first: '+P.help;
  try{await navigator.clipboard.writeText(txt);$('copied').textContent='Copied to your clipboard'}catch(err){$('copied').textContent='Copy is not available here'}
});

function buildPdf(){
  const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});
  const sc=scores(),P=PROFILES[profileOf(sc)],L=18,W=174,ink=[13,24,50],mute=[78,90,114];
  let y=0;
  const text=(t,x,yy,o)=>doc.text(t,x,yy,o||{});
  const wrap=(t,size,col,lh)=>{doc.setFontSize(size);doc.setTextColor(...col);const ls=doc.splitTextToSize(t,W);ls.forEach(l=>{if(y>280){doc.addPage();y=20}text(l,L,y);y+=lh});};
  doc.setFillColor(13,24,50);doc.rect(0,0,210,34,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(20);doc.setTextColor(255,255,255);text('The Hobby Advantage Profile',L,17);
  doc.setFontSize(9);doc.setTextColor(217,174,85);text('thehobbyadvantage.com/profile',L+W,17,{align:'right'});
  doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(174,184,203);
  text('Restore, Develop, Transfer, Climate  |  '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),L,26);
  y=48;doc.setFontSize(10);doc.setTextColor(...mute);text('Your profile',L,y);y+=9;
  doc.setFont('helvetica','bold');doc.setFontSize(22);doc.setTextColor(...ink);text(P.name,L,y);y+=8;
  doc.setFont('helvetica','normal');wrap(P.sum,11,ink,5.4);y+=5;
  ORDER.forEach(k=>{const c=PARTS[k].rgb;
    doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(...ink);text(PARTS[k].name,L,y+3.6);
    doc.setFillColor(238,241,246);doc.roundedRect(L+30,y,W-46,5,2.5,2.5,'F');
    if(sc[k]>0){doc.setFillColor(...c);doc.roundedRect(L+30,y,Math.max(5,(W-46)*sc[k]/100),5,2.5,2.5,'F')}
    doc.setFontSize(13);text(String(sc[k]),L+W,y+4,{align:'right'});y+=10;});
  y+=2;doc.setFont('helvetica','normal');doc.setFontSize(11);
  const hl=doc.splitTextToSize(P.help,W-10),hh=14+hl.length*5.4;
  doc.setFillColor(238,241,246);doc.rect(L,y,W,hh,'F');doc.setFillColor(184,134,42);doc.rect(L,y,1.5,hh,'F');
  doc.setFont('helvetica','bold');doc.setTextColor(...ink);text('What helps first',L+6,y+8);
  doc.setFont('helvetica','normal');doc.setTextColor(...ink);hl.forEach((l,i)=>text(l,L+6,y+14+i*5.4));y+=hh+10;
  ORDER.forEach(k=>{const b=band(sc[k]);if(y>255){doc.addPage();y=20}
    doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(...PARTS[k].rgb);text(PARTS[k].name,L,y);
    doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(...mute);text(bandName[b]+'  |  '+sc[k]+'/100',L+W,y,{align:'right'});y+=5.5;
    wrap(PARTS[k].def,10,mute,4.8);wrap(PARTS[k][b],10.5,ink,5);y+=5;});
  if(y>270){doc.addPage();y=20}
  doc.setFontSize(8.5);doc.setTextColor(...mute);
  doc.splitTextToSize('This is a reflective development tool, not a validated psychological test. It does not diagnose anything and should not be used for hiring or promotion decisions.',W).forEach((l,i)=>text(l,L,287+i*4-4));
  return doc.output('arraybuffer');
}
$('pdf').hidden=!window.jspdf;
$('pdf').addEventListener('click',()=>{
  try{const {jsPDF}=window.jspdf;const buf=buildPdf();const blob=new Blob([buf],{type:'application/pdf'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Hobby Advantage Profile.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);$('copied').textContent='PDF downloaded'}
  catch(err){$('copied').textContent='PDF download is not available here'}
});

render();
}
