// The Hobby Advantage Profile: the quiz, the personal result and its PDF. Texts and sending live in profile-data.js.
{
const {ENDPOINT,SCALE,PARTS,ITEMS,PROFILES,ORDER,api,when,left,store}=window.HAP;
const $=id=>document.getElementById(id);
let S={i:0,a:Array(ITEMS.length).fill(null),done:false};

const toCard=()=>$('pf-card').scrollIntoView();
const scores=()=>{const o={};for(const k of ORDER){const v=ITEMS.map((it,j)=>it[0]===k?S.a[j]:null).filter(x=>x!=null);o[k]=Math.round((v.reduce((s,x)=>s+x,0)/v.length-1)/4*100)}return o};
const band=n=>n>=70?'high':n>=45?'mid':'low';
const bandName={high:'Strong',mid:'Developing',low:'Low'};
const profileOf=sc=>{if(ORDER.every(k=>sc[k]>=65))return'I';let w=ORDER[0];for(const k of ORDER)if(sc[k]<sc[w])w=k;return w};

function drawQ(){
  show('quiz');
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
  else if(S.a.every(x=>x!=null)){S.done=true;drawR();send()}
  else{S.i=S.a.findIndex(x=>x==null);drawQ()}
}
function drawR(){
  const sc=scores(),p=profileOf(sc),P=PROFILES[p];
  const weakest=p==='I'?null:p;
  show('result');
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
  if($('quiz').hidden||S.done||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^[1-5]$/.test(e.key)){e.preventDefault();answer(+e.key)}
  else if(e.key==='Backspace'&&S.i>0){e.preventDefault();S.i--;drawQ()}
});
$('redo').addEventListener('click',()=>{S={i:0,a:Array(ITEMS.length).fill(null),done:false};sending=null;status('');begin();toCard()});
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


/* ---------- saving the answers, and team codes ---------- */
const show=id=>['intro','quiz','result'].forEach(x=>$(x).hidden=x!==id);
const begin=()=>{drawQ()};
const nonce=()=>{const b=new Uint8Array(16);crypto.getRandomValues(b);return [...b].map(x=>x.toString(16).padStart(2,'0')).join('')};
const PUBLIC_KEY='hap-profile-sent';
let sending=null;
const status=(t,retry)=>{$('saved').textContent=t;$('resend').hidden=!retry};

async function send(){
  if(!ENDPOINT)return;
  if(!TEAM&&store.get(PUBLIC_KEY)){status('You have already taken part on this device, so this round was not stored again.');return}
  sending=sending||Object.assign({type:'answer',a:S.a.join(','),n:nonce()},TEAM?{code:TEAM.code,t:TOKEN}:{});
  status(TEAM?'Adding your answers to the team result…':'Saving your answers anonymously…');
  const out=await api(sending,6);
  if(out.ok){sending=null;store.set(TEAM?'hap-team-'+TEAM.code:PUBLIC_KEY,'1');
    status(TEAM?'Your answers were added anonymously to the result for '+TEAM.team+'. Only you can see this page, so download your PDF if you want to keep it.':'Your answers were saved anonymously. Thank you.');return}
  if(out.reason==='closed'){sending=null;status('The form for '+TEAM.team+' closed before you finished, so your answers were not added. Your own profile is below.');return}
  if(out.reason==='used'){sending=null;status('This personal link was already used, so these answers were not added.');return}
  status(TEAM?'Your answers have not reached the team result yet. '+(out.error||''):'Your answers could not be saved, but your profile is complete.',!!TEAM);
}
$('resend').addEventListener('click',send);

const PARAMS=new URLSearchParams(location.search),CODE=(PARAMS.get('c')||'').toUpperCase().replace(/[^A-Z0-9]/g,''),TOKEN=location.hash.slice(1);
let TEAM=null,clock=null;
const intro=(title,text,start)=>{show('intro');$('ititle').textContent=title;$('itext').textContent=text;$('istart').hidden=!start;$('inote').hidden=!start;$('isolo').hidden=!!start};
$('istart').addEventListener('click',()=>{begin();toCard()});

async function openTeam(){
  const out=await api({type:'lookup',code:CODE,t:TOKEN},3);
  if(!out.ok){
    if(out.reason==='unknown')return intro('We could not find that code','Check the code with the person who shared it with you. It may have been typed differently.');
    intro('We could not load your team’s form',out.error||'Please reload the page to try again.');return;
  }
  TEAM=out;
  $('iteam').textContent=out.team;
  if(out.state==='closed')return intro('This form has closed','It is no longer taking answers. You can still take the profile just for yourself.');
  if(out.personal&&out.link==='bad')return intro('This form needs a personal link','Each person in this team has their own link. Please open the one that was sent to you.');
  if(out.personal&&out.link==='used')return intro('This personal link has already been used','Each link works once, so every person is counted one time.');
  if(!out.personal&&store.get('hap-team-'+out.code))return intro('You have already answered','Your answers are already in the team result, and each person is counted once.');
  if(out.state!=='open'){
    intro(out.state==='soon'?'Opens '+when(out.opens):'Almost ready','Keep this page open. It will start by itself as soon as the form opens.');
    const ms=out.state==='soon'?Math.max(2000,Math.min(6e4,out.opens-Date.now()-api.skew+1000)):12000+Math.random()*6000;
    setTimeout(openTeam,ms);return;
  }
  intro('Ready when you are','20 statements, about five minutes. '+(out.closes?'The form closes '+when(out.closes)+'.':''),true);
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
else render();
}
