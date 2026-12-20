// The Hobby Advantage Assessment: the questions, the personal report and its PDF, saving, and team codes.
// The statements and texts live in profile-data.js.
{
const {ENDPOINT,SCALE,PART,DIM,ORDER,PERS,ITEMS,N,PROFILES,REFL,scores,indexOf,band,bandName,ranked,profileOf,planOf,api,when,left,store}=window.HAP;
const YOU=ITEMS.filter(it=>it[0]!=='cli').length;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S={i:0,a:Array(N).fill(null),done:false};
// First name and main activity: only ever shown on this screen and in the PDF. Never sent or stored.
let ME={fname:'',hobby:''};

const toCard=()=>$('pf-card').scrollIntoView();
const show=id=>['intro','quiz','result'].forEach(x=>$(x).hidden=x!==id);

function drawQ(){
  show('quiz');
  const i=S.i,work=i>=YOU;
  $('count').textContent=(i+1)+' of '+N;
  $('bar').style.width=(S.a.filter(x=>x!=null).length/N*100)+'%';
  $('sect').innerHTML=work?'Part 2 of 2: <b>your workplace</b>. Think about your current team.':'Part 1 of 2: <b>you</b> and your life outside work';
  $('qtext').textContent=ITEMS[i][1];
  $('opts').innerHTML=SCALE.map((s,j)=>'<button type="button" class="pf-opt" id="opt'+(j+1)+'" data-v="'+(j+1)+'" aria-pressed="'+(S.a[i]===j+1)+'"><b>'+(j+1)+'</b>'+s+'</button>').join('');
}
function answer(v){
  S.a[S.i]=v;
  if(S.i<N-1){S.i++;drawQ();$('qtext').focus({preventScroll:true})}
  else if(S.a.every(x=>x!=null)){S.done=true;drawR();send()}
  else{S.i=S.a.findIndex(x=>x==null);drawQ()}
}
function back(){if(S.i>0){S.i--;drawQ()}else{show('intro');toCard()}}

function drawR(){
  show('result');
  const sc=scores(S.a),p=profileOf(sc),P=PROFILES[p],r=ranked(sc);
  $('kick').textContent=ME.fname?ME.fname+', your profile is':'Your profile is';
  $('pname').textContent=P.name;
  $('psum').textContent=P.sum+(ME.hobby?' Your report draws on your main activity: '+ME.hobby+'.':'');
  $('idx').textContent=indexOf(sc);
  const groups=[['R',['rec']],['D',['mas','cre','con','soc']],['T',['tra']],['C',['cli']]];
  $('bars').innerHTML=groups.map(([g,ks])=>'<div class="pf-grp"><h4 style="color:'+PART[g].col+'">'+PART[g].name+'</h4>'+ks.map(k=>'<div class="pf-row pf-row-dim"><span>'+DIM[k].name+(k===p?'<span class="pf-tag">focus</span>':'')+'</span><div class="pf-track"><div class="pf-fill" style="background:'+PART[g].col+';width:0" data-w="'+sc[k]+'"></div></div><span class="pf-num">'+sc[k]+'</span></div>').join('')+'</div>').join('');
  setTimeout(()=>document.querySelectorAll('#bars .pf-fill').forEach(f=>f.style.width=f.dataset.w+'%'),40);
  $('str').innerHTML=r.slice(0,2).map(k=>'<li><b>'+DIM[k].short+'</b> ('+sc[k]+'). '+DIM[k][band(sc[k])]+'</li>').join('');
  const edges=r.slice(-2).reverse();if(sc.cli<45)edges.push('cli');
  $('gro').innerHTML=edges.map(k=>'<li><b>'+DIM[k].short+'</b> ('+sc[k]+'). '+DIM[k].act[0]+'</li>').join('');
  $('phelp').textContent=P.help;
  $('plan').innerHTML=planOf(sc).map(s=>'<div class="pf-step"><span class="pf-wk">'+s.wk+'</span><p><b>'+esc(s.t)+'</b>'+esc(s.d)+'</p></div>').join('');
  $('dims').innerHTML=ORDER.map(k=>{const b=band(sc[k]),a=DIM[k].act,acts=b==='high'?[a[2]]:[a[0],a[1]];
    return'<div class="pf-dim" style="--c:'+PART[DIM[k].p].col+'"><h4>'+DIM[k].name+'<small>'+bandName[b]+' · '+sc[k]+'/100</small></h4><p class="pf-def">'+DIM[k].def+'</p><p>'+DIM[k][b]+'</p><p class="pf-try">'+(b==='high'?'Keep it going':'Try next')+'</p><ul>'+acts.map(x=>'<li>'+x+'</li>').join('')+'</ul></div>'}).join('');
  $('refl').innerHTML=REFL.map(x=>'<li>'+x+'</li>').join('');
  $('copied').textContent='';
  toCard();
}

$('opts').addEventListener('click',e=>{const b=e.target.closest('.pf-opt');if(b)answer(+b.dataset.v)});
$('back').addEventListener('click',back);
document.addEventListener('keydown',e=>{
  if($('quiz').hidden||S.done||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^[1-5]$/.test(e.key)){e.preventDefault();answer(+e.key)}
  else if(e.key==='Backspace'){e.preventDefault();back()}
});
$('fname').addEventListener('input',e=>ME.fname=e.target.value.slice(0,40));
$('hobby').addEventListener('input',e=>ME.hobby=e.target.value.slice(0,60));
$('redo').addEventListener('click',()=>{S={i:0,a:Array(N).fill(null),done:false};sending=null;status('');show('intro');toCard()});

const summaryText=()=>{
  const sc=scores(S.a),P=PROFILES[profileOf(sc)];
  return 'My Hobby Advantage Assessment'+(ME.fname?' ('+ME.fname+')':'')+'\nProfile: '+P.name+'\nHobby Advantage Index: '+indexOf(sc)+'/100\n'+ORDER.map(k=>DIM[k].short+' '+sc[k]).join(', ')+'\nWhat helps first: '+P.help+'\n30-day plan:\n'+planOf(sc).map(s=>'- '+s.wk+': '+s.t+'. '+s.d).join('\n');
};
$('copy').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(summaryText());$('copied').textContent='Copied to your clipboard'}catch(err){$('copied').textContent='Copy is not available here'}
});

function buildPdf(){
  const {jsPDF}=window.jspdf,doc=new jsPDF({unit:'mm',format:'a4'});
  const sc=scores(S.a),p=profileOf(sc),P=PROFILES[p],L=18,W=174,ink=[15,36,48],mute=[79,95,104],sand=[244,240,232];
  // The PDF's built-in font covers Western European letters; anything else is simplified.
  const safe=t=>String(t).replace(/[\u2018\u2019]/g,"'").replace(/[ŁłĐđıŒœ]/g,c=>({'Ł':'L','ł':'l','Đ':'D','đ':'d','ı':'i','Œ':'OE','œ':'oe'}[c])).replace(/[^\u0000-\u00ff]/g,c=>{const d=c.normalize('NFD').replace(/[\u0300-\u036f]/g,'');return /^[\u0000-\u00ff]+$/.test(d)?d:'?'});
  let y=0;
  const T=(t,x,yy,o)=>doc.text(safe(t),x,yy,o||{});
  const need=h=>{if(y+h>280){doc.addPage();y=20}};
  const wrap=(t,size,col,lh,ind)=>{doc.setFontSize(size);doc.setTextColor(...col);doc.splitTextToSize(safe(t),W-(ind||0)).forEach(l=>{need(lh);doc.setFontSize(size);doc.setTextColor(...col);doc.text(l,L+(ind||0),y);y+=lh})};
  const head=t=>{need(18);y+=4;doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(...ink);T(t,L,y);y+=7;doc.setFont('helvetica','normal')};
  doc.setFillColor(15,36,48);doc.rect(0,0,210,36,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(20);doc.setTextColor(...sand);T('The Hobby Advantage Assessment',L,17);
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(201,211,214);T('thehobbyadvantage.com/profile',L+W,27,{align:'right'});
  doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(201,211,214);
  T((ME.fname?ME.fname+'  |  ':'')+(ME.hobby?ME.hobby+'  |  ':'')+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),L,27);
  y=50;doc.setFontSize(10);doc.setTextColor(...mute);T('Your profile',L,y);y+=9;
  doc.setFont('helvetica','bold');doc.setFontSize(22);doc.setTextColor(...ink);T(P.name,L,y);
  doc.setFontSize(26);T(String(indexOf(sc)),L+W,y,{align:'right'});doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...mute);T('Hobby Advantage Index',L+W,y+5,{align:'right'});y+=11;
  wrap(P.sum+(ME.hobby?' Your report draws on your main activity: '+ME.hobby+'.':''),11,ink,5.4);y+=4;
  ORDER.forEach(k=>{const c=PART[DIM[k].p].rgb;need(10);
    doc.setFont('helvetica','bold');doc.setFontSize(10.5);doc.setTextColor(...ink);T(DIM[k].short,L,y+3.6);
    doc.setFillColor(235,229,217);doc.roundedRect(L+30,y,W-44,5,2.5,2.5,'F');
    if(sc[k]>0){doc.setFillColor(...c);doc.roundedRect(L+30,y,Math.max(5,(W-44)*sc[k]/100),5,2.5,2.5,'F')}
    doc.setFontSize(12);T(String(sc[k]),L+W,y+4,{align:'right'});y+=9;});
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...mute);T('Teal: Restore   Amber: Develop   Coral: Transfer   Blue: Climate (scored separately from the Index)',L,y+1);y+=8;
  doc.setFontSize(11);const hl=doc.splitTextToSize(P.help,W-12),hh=14+hl.length*5.4;need(hh);
  doc.setFillColor(15,36,48);doc.rect(L,y,W,hh,'F');
  doc.setFont('helvetica','bold');doc.setTextColor(...sand);T('What helps first',L+6,y+8);
  doc.setFont('helvetica','normal');hl.forEach((l,i)=>T(l,L+6,y+14+i*5.4));y+=hh+4;
  const r=ranked(sc),edges=r.slice(-2).reverse();if(sc.cli<45)edges.push('cli');
  head('Strengths and growth edges');
  r.slice(0,2).forEach(k=>wrap('Strength - '+DIM[k].short+' ('+sc[k]+'): '+DIM[k][band(sc[k])],10.5,ink,5));y+=1;
  edges.forEach(k=>wrap('Growth edge - '+DIM[k].short+' ('+sc[k]+'): '+DIM[k].act[0],10.5,ink,5));
  head('Your 30-day plan');
  planOf(sc).forEach(s=>{need(12);doc.setFont('helvetica','bold');doc.setFontSize(10.5);doc.setTextColor(232,88,58);T(s.wk,L,y);doc.setTextColor(...ink);T(s.t,L+28,y);y+=5;doc.setFont('helvetica','normal');wrap(s.d,10.5,ink,5,28);y+=3});
  head('Dimension by dimension');
  ORDER.forEach(k=>{const b=band(sc[k]),a=DIM[k].act;need(30);
    doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(...PART[DIM[k].p].rgb);T(DIM[k].name,L,y);
    doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(...mute);T(bandName[b]+'  |  '+sc[k]+'/100',L+W,y,{align:'right'});y+=5.5;
    wrap(DIM[k].def,9.5,mute,4.6);wrap(DIM[k][b],10.5,ink,5);
    (b==='high'?[a[2]]:[a[0],a[1]]).forEach(x=>wrap('-  '+x,10,ink,4.8,3));y+=5;});
  head('Questions to reflect on');
  REFL.forEach((q,i)=>{wrap((i+1)+'.  '+q,10.5,ink,5);y+=2});
  need(14);y+=4;
  wrap('This is a reflective development tool, not a validated psychological test. It does not diagnose anything and should not be used for hiring, selection or promotion decisions. The Hobby Advantage Assessment v2, built on the Hobby Advantage Framework.',8.5,mute,4);
  return doc.output('arraybuffer');
}
$('pdf').hidden=!window.jspdf;
$('pdf').addEventListener('click',()=>{
  try{const blob=new Blob([buildPdf()],{type:'application/pdf'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='Hobby Advantage Assessment.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);$('copied').textContent='PDF downloaded'}
  catch(err){$('copied').textContent='PDF download is not available here'}
});

/* ---------- saving the answers, and team codes ---------- */
const nonce=()=>{const b=new Uint8Array(16);crypto.getRandomValues(b);return [...b].map(x=>x.toString(16).padStart(2,'0')).join('')};
const PUBLIC_KEY='hap-assessment2-sent';
let sending=null,busy=false;
// While answers are on their way, warn before the page is closed, so nobody loses them by leaving too early.
window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue=''}});
const status=(t,retry)=>{$('saved').textContent=t;$('resend').hidden=!retry};

async function send(){
  if(!ENDPOINT)return;
  if(!TEAM&&store.get(PUBLIC_KEY)){status('You have already taken part on this device, so this round was not stored again.');return}
  // Only the answers are sent. Your first name and activity stay on this page.
  sending=sending||Object.assign({type:'answer',a:S.a.join(','),n:nonce()},TEAM?{code:TEAM.code,t:TOKEN}:{});
  status(TEAM?'Adding your answers to the team result… Please keep this page open for a moment.':'Saving your answers anonymously… Please keep this page open for a moment.');
  busy=true;
  // Up to 9 tries, about 2 minutes in all: enough when a whole room finishes in the same second.
  const out=await api(sending,9);
  busy=false;
  if(out.ok){sending=null;store.set(TEAM?'hap-team-'+TEAM.code:PUBLIC_KEY,'1');
    status(TEAM?'Your answers were added anonymously to the result for '+TEAM.team+'. Only you can see this page, so download your PDF if you want to keep it.':'Your answers were saved anonymously. Thank you.');return}
  if(out.reason==='closed'){sending=null;status('The form for '+TEAM.team+' closed before you finished, so your answers were not added. Your own report is below.');return}
  if(out.reason==='used'){sending=null;status('This personal link was already used, so these answers were not added.');return}
  status(TEAM?'Your answers have not reached the team result yet. '+(out.error||''):'Your answers could not be saved, but your report is complete.',!!TEAM);
}
$('resend').addEventListener('click',send);

const PARAMS=new URLSearchParams(location.search),CODE=(PARAMS.get('c')||'').toUpperCase().replace(/[^A-Z0-9]/g,''),TOKEN=location.hash.slice(1);
let TEAM=null,clock=null;
// The first card: the plain start screen, or a team's state (loading, waiting, closed, ready).
const intro=(title,text,start)=>{show('intro');$('ititle').textContent=title;$('itext').textContent=text;$('istart').hidden=!start;$('ifields').hidden=!start;$('inote').hidden=!(start&&TEAM);$('isolo').hidden=!!start};
$('istart').addEventListener('click',()=>{S.i=Math.max(0,S.a.findIndex(x=>x==null));drawQ();toCard()});

async function openTeam(){
  const out=await api({type:'lookup',code:CODE,t:TOKEN},3);
  if(!out.ok){
    if(out.reason==='unknown')return intro('We could not find that code','Check the code with the person who shared it with you. It may have been typed differently.');
    intro('We could not load your team’s form',out.error||'Please reload the page to try again.');return;
  }
  TEAM=out;
  $('iteam').textContent=out.team;
  if(out.state==='closed')return intro('This form has closed','It is no longer taking answers. You can still take the assessment just for yourself.');
  if(out.personal&&out.link==='bad')return intro('This form needs a personal link','Each person in this team has their own link. Please open the one that was sent to you.');
  if(out.personal&&out.link==='used')return intro('This personal link has already been used','Each link works once, so every person is counted one time.');
  if(!out.personal&&store.get('hap-team-'+out.code))return intro('You have already answered','Your answers are already in the team result, and each person is counted once.');
  if(out.state!=='open'){
    intro(out.state==='soon'?'Opens '+when(out.opens):'Almost ready','Keep this page open. It will start by itself as soon as the form opens.');
    const ms=out.state==='soon'?Math.max(2000,Math.min(6e4,out.opens-Date.now()-api.skew+1000)):12000+Math.random()*6000;
    setTimeout(openTeam,ms);return;
  }
  intro('Ready when you are','35 statements, about seven minutes. '+(out.closes?'The form closes '+when(out.closes)+'.':''),true);
  $('imin').textContent=out.min;
  $('timer').hidden=false;clearInterval(clock);
  const tick=()=>{const gone=out.closes<=Date.now()+api.skew;$('timer').textContent=gone?'Closed':'Closes in '+left(out.closes);
    if(gone){clearInterval(clock);if(!$('intro').hidden)openTeam()}};
  tick();clock=setInterval(tick,1000);
}

$('codeform').addEventListener('submit',e=>{e.preventDefault();const c=$('codein').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c)location.href='/profile/?c='+c});
const TEAMLINK=CODE&&ENDPOINT;
$('note-off').hidden=!!ENDPOINT;$('note-on').hidden=!ENDPOINT||!!TEAMLINK;$('note-team').hidden=!TEAMLINK;
$('codebox').hidden=!ENDPOINT||!!TEAMLINK;$('redo').hidden=!!TEAMLINK;
if(TEAMLINK){intro('Loading…','Looking up your team’s form.');$('isolo').hidden=true;openTeam()}
else intro('Seven dimensions, one framework','The assessment looks at recovery, mastery, creativity, confidence, connection, transfer into work and the climate of your workplace. Answer honestly about how things are now, not how you would like them to be.',true);
}
