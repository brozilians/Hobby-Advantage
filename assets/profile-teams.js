// Team forms (/profile/teams/): create a code, follow the form, close it, read and download the report.
{
const {ENDPOINT,PART,DIM,ORDER,PERS,ITEMS,PROFILES,profileOf,api,when,left}=window.HAP;
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const views=['create','manage','offline'];
const show=id=>views.forEach(v=>$(v).hidden=v!==id);
const partSpread=sd=>sd<12?'Similar answers':sd<=22?'Some variation':'Wide variation';
// "Where to start" for the whole team, by the team's focus (the same rule as a personal profile).
const START={
  rec:'Recovery is the lowest dimension for this team. Talk about recovery before adding anything new: what would help people switch off properly after work, and what gets in the way?',
  mas:'Mastery is the lowest dimension for this team. People rest outside work but rarely stretch themselves. Ask what each person would like to get better at, and how the team could make room for it.',
  cre:'Creativity is the lowest dimension for this team. Life outside work rarely gives people a new angle. Encourage small experiments, inside and outside work, and share what comes out of them.',
  con:'Confidence and identity is the lowest dimension for this team. Many people do not yet count what they do outside work as part of who they are. Make room for people to talk about it.',
  soc:'Connection is the lowest dimension for this team. Outside work, people have few chances to belong to a group or lead one. Talk about the groups people are part of, and what they learn there.',
  tra:'Transfer is the lowest dimension for this team. People build real capability outside work, but it rarely reaches the job. Give people a regular moment to share one approach they borrowed and how it went.',
  cli:'Workplace climate is the lowest score for this team. This is about the environment, not about individuals. Discuss how the team defines success, whether it is safe to try something unproven, and whether time off is respected.',
  int:'All six personal dimensions are strong, and the climate lets that capability in. Talk about what makes this possible, so the team can protect it and share it.'};
let KEY='',F=null,clock=null,poll=null;

/* ---------- create ---------- */
const val=n=>document.querySelector('input[name="'+n+'"]:checked').value;
const pad=n=>String(n).padStart(2,'0');
const local=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
function sync(){
  $('opensat').hidden=val('open')!=='at';
  $('closesat').hidden=val('close')!=='at';$('closesafter').hidden=val('close')!=='after';
  $('linksbox').hidden=val('share')!=='personal';
}
$('form').addEventListener('change',sync);
const msg=t=>{$('formerror').textContent=t;$('formerror').hidden=!t};
$('form').addEventListener('submit',async e=>{
  e.preventDefault();msg('');
  const f=e.currentTarget,body={type:'create',team:$('team').value.trim(),email:$('email').value.trim(),min:$('min').value,code:$('code').value.trim(),
    open:val('open'),close:val('close'),website:f.website.value,zone:Intl.DateTimeFormat().resolvedOptions().timeZone||''};
  if(!body.team){msg('Enter your company or team name.');$('team').focus();return}
  if(!body.email){msg('Enter your email address, so we can send you the private link and the report.');$('email').focus();return}
  if(!(Number(body.min)>=5)){msg('The minimum number of answers must be 5 or more.');$('min').focus();return}
  if(body.open==='at'){body.opens=new Date($('opens').value).getTime();if(!body.opens){msg('Choose when the form opens.');$('opens').focus();return}}
  if(body.close==='at'){body.closes=new Date($('closes').value).getTime();if(!body.closes){msg('Choose when the form closes.');$('closes').focus();return}}
  else body.minutes=Number($('amount').value)*Number($('unit').value);
  if(val('share')==='personal')body.links=$('links').value;
  const b=$('make');b.disabled=true;b.textContent='Creating…';
  const out=await api(body);
  b.disabled=false;b.textContent='Create my team form';
  if(!out.ok){msg(out.error||'Something went wrong. Please try again.');return}
  KEY=out.key;history.replaceState(null,'','#'+KEY);
  draw(out);
  $('created').textContent=out.emailed?'Your form is ready. We emailed your private link to '+body.email+'.':'Your form is ready, but we could not send the email. Save the address of this page now: it is the only way back to your results.';
  $('created').hidden=false;window.scrollTo(0,0);
});

/* ---------- manage ---------- */
const teamLink=()=>location.origin+'/profile/?c='+F.code;
const STATES={waiting:'Not started',soon:'Scheduled',open:'Open',closed:'Closed'};
async function load(){
  clearTimeout(poll);
  const out=await api({type:'manage',k:KEY},3);
  if(!out.ok){
    if(F){poll=setTimeout(load,20000);return}
    show('offline');$('offtitle').textContent=out.reason==='unknown'?'This private link is not valid':'We could not load your form';$('offtext').textContent=out.reason==='unknown'?'Open the link from the email again, and check that it was copied completely.':out.error;return}
  draw(out);
}
function draw(out){
  F=out;show('manage');
  const st=F.state,closed=st==='closed';
  $('mteam').textContent=F.team;$('mstate').textContent=STATES[st];$('mstate').dataset.state=st;
  $('mcount').textContent=F.count;$('mword').textContent=(F.count===1?'answer':'answers')+(closed?'':' so far');$('mmin').textContent='Minimum for a report: '+F.min+(F.links?' · '+F.links+' personal links':'');
  const length=F.minutes?(F.minutes%1440===0?F.minutes/1440+(F.minutes===1440?' day':' days'):F.minutes%60===0?F.minutes/60+(F.minutes===60?' hour':' hours'):F.minutes+' minutes'):'';
  clearInterval(clock);
  const tick=()=>{
    const now=Date.now()+api.skew;
    $('mtime').textContent=closed?'Closed '+when(F.closes):st==='waiting'?(length?'Will stay open for '+length+' once you start it':'Closes '+when(F.closes)):st==='soon'?'Opens '+when(F.opens)+', closes '+when(F.closes):'Closes in '+left(F.closes)+' ('+when(F.closes)+')';
    if(st==='open'&&now>=F.closes||st==='soon'&&now>=F.opens){clearInterval(clock);load()}
  };
  tick();if(!closed)clock=setInterval(tick,1000);
  $('start').hidden=st!=='waiting';$('closebox').hidden=closed;$('sharebox').hidden=closed;$('confirm').hidden=true;$('closenow').hidden=false;
  if(!closed){
    $('shared').hidden=!!F.links;$('personal').hidden=!F.links;
    if(F.links)$('tokens').value=(F.tokens||[]).map(t=>teamLink()+'#'+t).join('\n');
    else{$('mcode').textContent=F.code;$('mlink').value=teamLink();qr()}
  }
  $('few').hidden=!closed||!!F.report;
  if(closed&&!F.report)$('fewtext').textContent='This form closed with '+F.count+(F.count===1?' answer':' answers')+', and your minimum is '+F.min+'. To protect the people who answered, there is no report. You can create a new form and invite people again.';
  $('report').hidden=!F.report;if(F.report)drawReport();
  clearTimeout(poll);if(!closed)poll=setTimeout(load,20000);
}
function qr(){
  if($('qr').dataset.code===F.code||!window.qrcode)return;
  const q=window.qrcode(0,'M');q.addData(teamLink());q.make();
  $('qr').innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true});$('qr').dataset.code=F.code;
}
const copy=async(text,button)=>{const t=button.textContent;try{await navigator.clipboard.writeText(text);button.textContent='Copied'}catch(e){button.textContent='Select and copy it by hand'}setTimeout(()=>button.textContent=t,2000)};
$('copylink').addEventListener('click',e=>copy(teamLink(),e.currentTarget));
$('copytokens').addEventListener('click',e=>copy($('tokens').value,e.currentTarget));
$('copykey').addEventListener('click',e=>copy(location.origin+'/profile/teams/#'+KEY,e.currentTarget));
async function act(type,button){
  button.disabled=true;$('merror').hidden=true;
  const out=await api({type,k:KEY});button.disabled=false;
  if(out.ok)draw(out);else{$('merror').textContent=out.error;$('merror').hidden=false;load()}
}
$('start').addEventListener('click',e=>act('start',e.currentTarget));
$('closenow').addEventListener('click',()=>{
  $('confirmtext').textContent=F.count<F.min?'You have '+F.count+(F.count===1?' answer':' answers')+' and need '+F.min+'. If you close now, there will be no report. A closed form cannot be opened again.':'A closed form cannot be opened again. Anyone still answering will not be included.';
  $('confirm').hidden=false;$('closenow').hidden=true;$('closeyes').focus();
});
$('closeno').addEventListener('click',()=>{$('confirm').hidden=true;$('closenow').hidden=false;$('closenow').focus()});
$('closeyes').addEventListener('click',e=>act('close',e.currentTarget));

/* ---------- report ---------- */
const REV=ITEMS.map(it=>!!it[2]);
// Statements are sorted by what they mean for the team: for a reversed statement, agreeing is the low end.
const scored=(R,i)=>REV[i]?6-R.statements[i].avg:R.statements[i].avg;
function facts(){
  const R=F.report,d=R.dims,avgs={};ORDER.forEach(k=>avgs[k]=d[k].avg);
  const focus=profileOf(avgs),ranked=PERS.slice().sort((a,b)=>d[b].avg-d[a].avg),high=ranked[0],low=ranked[ranked.length-1];
  const idx=ITEMS.map((_,i)=>i),by=f=>[...idx].sort(f);
  const lead='Team Hobby Advantage Index: '+R.index.avg+' out of 100. '+(d[high].avg===d[low].avg?'All six personal dimensions score '+d[low].avg+'.':DIM[high].name+' is the strongest dimension, with '+d[high].avg+'. '+DIM[low].name+' is the lowest, with '+d[low].avg+'.')+' Workplace climate scores '+d.cli.avg+'.';
  return {R,d,focus,lead,start:START[focus],
    top:by((a,b)=>scored(R,b)-scored(R,a)).slice(0,3),bottom:by((a,b)=>scored(R,a)-scored(R,b)).slice(0,3),
    mixed:by((a,b)=>R.statements[b].sd-R.statements[a].sd).slice(0,3).filter(i=>R.statements[i].sd>0)};
}
const pname=k=>k==='other'?'Other profiles':PROFILES[k].name;
const revNote=i=>REV[i]?' (agreeing is a warning sign)':'';
const avgText=(s,i)=>'Average '+s.avg.toFixed(1)+' of 5'+revNote(i);
function drawReport(){
  const x=facts(),R=x.R;
  $('rtitle').textContent=F.team;$('rmeta').textContent=R.n+' answers · closed '+when(F.closes);$('rlead').textContent=x.lead;$('rstart').textContent=x.start;$('ridx').textContent=R.index.avg;
  const groups=[['R',['rec']],['D',['mas','cre','con','soc']],['T',['tra']],['C',['cli']]];
  $('rparts').replaceChildren(...groups.map(([g,ks])=>{
    const box=el('div','pf-grp'),h=el('h4',null,PART[g].name);h.style.color=PART[g].col;box.append(h);
    ks.forEach(k=>{const v=x.d[k],row=el('div','pf-row pf-row-dim'),name=el('span',null,DIM[k].name);name.append(el('i','pf-weak',partSpread(v.sd)));
      const t=el('div','pf-track pf-range'),f=el('div','pf-fill');f.style.cssText='background:'+PART[g].col+';width:'+v.avg+'%';
      const a=Math.max(0,v.avg-v.sd),b=Math.min(100,v.avg+v.sd),w=el('div','pf-sd');w.style.cssText='left:'+a+'%;width:'+(b-a)+'%';
      t.append(f,w);row.append(name,t,el('span','pf-num',v.avg));box.append(row)});
    return box}));
  $('rprofiles').replaceChildren(...R.profiles.map(q=>{
    const row=el('div','pf-row pf-row-wide'),t=el('div','pf-track'),f=el('div','pf-fill');f.style.width=q.n/R.n*100+'%';t.append(f);
    row.append(el('span',null,pname(q.k)),t,el('span','pf-num',q.n));return row}));
  $('rother').hidden=!R.profiles.some(q=>q.k==='other');
  const list=(id,ids,f)=>$(id).replaceChildren(...ids.map(i=>{const li=el('li',null,ITEMS[i][1]);li.append(el('small',null,f(R.statements[i],i)));return li}));
  list('rtop',x.top,avgText);list('rbottom',x.bottom,avgText);
  list('rmixed',x.mixed,(s,i)=>'Average '+s.avg.toFixed(1)+', variation '+s.sd.toFixed(1));$('rmixedbox').hidden=!x.mixed.length;
  const detail=R.statements[0].agr!=null;$('rdetail').hidden=detail;$('rdetail').textContent='With fewer than '+F.detailFrom+' answers, the report leaves out how many people agreed or disagreed, which makes it harder to guess who answered what.';
  $('rtable').replaceChildren(...ORDER.map(k=>{
    const box=el('div','pf-block'),h=el('h4',null,DIM[k].name);h.style.color=PART[DIM[k].p].col;box.append(h);
    ITEMS.forEach((it,i)=>{if(it[0]!==k)return;const s=R.statements[i],row=el('div','pf-st');row.append(el('p',null,it[1]),el('span','pf-stnum',s.avg.toFixed(1)));
      row.append(el('small',null,'Variation '+s.sd.toFixed(1)+(detail?' · '+s.agr+'% agree, '+s.neu+'% neutral, '+s.dis+'% disagree':'')+(REV[i]?' · Reverse-scored: agreeing lowers the score':'')));
      if(detail){const bar=el('div','pf-stack');[['agr',s.agr],['neu',s.neu],['dis',s.dis]].forEach(([c,v])=>{const y=el('i','pf-'+c);y.style.width=v+'%';bar.append(y)});row.append(bar)}
      box.append(row)});return box}));
}

function buildPdf(){
  const {jsPDF}=window.jspdf,doc=new jsPDF({unit:'mm',format:'a4'}),x=facts(),R=x.R,L=18,W=174,ink=[13,24,50],mute=[78,90,114];
  let y=0;
  const font=(b,s,c)=>{doc.setFont('helvetica',b?'bold':'normal');doc.setFontSize(s);doc.setTextColor(...c)};
  // The PDF's built-in font covers Western European letters; anything else is simplified so the name stays readable.
  const safe=t=>String(t).replace(/[\u2018\u2019]/g,"'").replace(/[ŁłĐđıŒœ]/g,c=>({'Ł':'L','ł':'l','Đ':'D','đ':'d','ı':'i','Œ':'OE','œ':'oe'}[c])).replace(/[^\u0000-\u00ff]/g,c=>{const d=c.normalize('NFD').replace(/[\u0300-\u036f]/g,'');return /^[\u0000-\u00ff]+$/.test(d)?d:'?'});
  const room=h=>{if(y+h>278){doc.addPage();y=22}};
  const para=(t,s,c,lh,w=W,at=L)=>{doc.setFont('helvetica','normal');doc.setFontSize(s);const ls=doc.splitTextToSize(safe(t),w);ls.forEach(l=>{room(lh);doc.setFontSize(s);doc.setTextColor(...c);doc.text(l,at,y);y+=lh})};
  const head=t=>{room(26);y+=5;font(true,13,ink);doc.text(t,L,y);y+=7};
  const bar=(v,c,h=4.6,at=L+50,w=W-64)=>{doc.setFillColor(232,236,242);doc.roundedRect(at,y-3.6,w,h,1.6,1.6,'F');if(v>0){doc.setFillColor(...c);doc.roundedRect(at,y-3.6,Math.max(3.2,w*v/100),h,1.6,1.6,'F')}};
  doc.setFillColor(13,24,50);doc.rect(0,0,210,40,'F');
  font(false,10,[174,184,203]);doc.text('The Hobby Advantage Assessment: team report',L,13);
  font(true,9,[217,174,85]);doc.text('thehobbyadvantage.com/profile',L+W,13,{align:'right'});
  let size=20;font(true,size,[255,255,255]);while(doc.getTextWidth(safe(F.team))>W-40&&size>10)doc.setFontSize(--size);doc.text(safe(F.team),L,24);
  font(true,26,[255,255,255]);doc.text(String(R.index.avg),L+W,25,{align:'right'});font(false,8,[174,184,203]);doc.text('Team Index',L+W,31,{align:'right'});
  font(false,10,[174,184,203]);doc.text(R.n+' answers  |  closed '+new Date(F.closes).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),L,32);
  y=52;para(x.lead,12,ink,6);
  head('The seven dimensions');
  ORDER.forEach(k=>{const v=x.d[k],c=PART[DIM[k].p].rgb;room(13);font(true,10.5,ink);doc.text(DIM[k].short,L,y);bar(v.avg,c);
    const at=L+50,w=W-64,a=at+w*Math.max(0,v.avg-v.sd)/100,b=at+w*Math.min(100,v.avg+v.sd)/100;doc.setDrawColor(13,24,50);doc.setLineWidth(.5);doc.line(a,y-1.3,b,y-1.3);doc.line(a,y-2.5,a,y-.1);doc.line(b,y-2.5,b,y-.1);
    font(true,12,ink);doc.text(String(v.avg),L+W,y,{align:'right'});font(false,8.5,mute);doc.text(partSpread(v.sd),L,y+4.2);y+=11});
  font(false,9,mute);para('Scores run from 0 to 100. The dark line shows how far answers typically spread around the average. The Team Index averages the six personal dimensions; Climate describes the workplace and is scored separately.',9,mute,4.4);
  y+=4;doc.setFontSize(11);doc.setFont('helvetica','normal');const sl=doc.splitTextToSize(x.start,W-12),sh=14+sl.length*5.4;room(sh+4);
  doc.setFillColor(243,231,204);doc.rect(L,y,W,sh,'F');font(true,11,ink);doc.text('Where to start',L+6,y+8);font(false,11,ink);sl.forEach((l,i)=>doc.text(l,L+6,y+14+i*5.4));y+=sh+4;
  head('Profiles in the team');
  R.profiles.forEach(q=>{room(8);font(false,10.5,ink);doc.text(pname(q.k),L,y);bar(q.n/R.n*100,[184,134,42]);font(true,11,ink);doc.text(String(q.n),L+W,y,{align:'right'});y+=7.5});
  if(R.profiles.some(q=>q.k==='other')){para('A profile that only one person has is listed under Other profiles.',9,mute,4.4)}
  doc.addPage();y=16;
  [['Strongest points',x.top,avgText],['Weakest points',x.bottom,avgText],['Where answers differ most',x.mixed,(s,i)=>'Average '+s.avg.toFixed(1)+', variation '+s.sd.toFixed(1)]].forEach(([t,ids,f])=>{
    if(!ids.length)return;head(t);ids.forEach(i=>{room(13);para(ITEMS[i][1],10.5,ink,5);font(false,9,mute);doc.text(f(R.statements[i],i),L,y);y+=6.5})});
  y+=4;head('All 35 statements');
  para('Average from 1 (strongly disagree) to 5 (strongly agree). Variation shows how much people differ: 0 means everyone gave the same answer. For statements marked "reverse-scored", agreeing lowers the score.',9,mute,4.4);
  const detail=R.statements[0].agr!=null;
  ORDER.forEach(k=>{room(30);y+=4;font(true,12,PART[DIM[k].p].rgb);doc.text(DIM[k].name,L,y);y+=6.5;
    ITEMS.forEach((it,i)=>{if(it[0]!==k)return;const s=R.statements[i];doc.setFontSize(10);const n=doc.splitTextToSize(it[1],W-22).length;room(n*4.8+7);
      font(true,12,ink);doc.text(s.avg.toFixed(1),L+W,y,{align:'right'});font(false,10,ink);para(it[1],10,ink,4.8,W-22);
      font(false,8.5,mute);doc.text('Variation '+s.sd.toFixed(1)+(detail?'   |   '+s.agr+'% agree, '+s.neu+'% neutral, '+s.dis+'% disagree':'')+(REV[i]?'   |   reverse-scored':''),L,y);y+=6.8})});
  y+=3;para((detail?'':$('rdetail').textContent+' ')+'This is a reflective development tool, not a validated psychological test. It shows totals only and should not be used to assess individuals or for hiring, selection or promotion decisions.',8.5,mute,4.2);
  const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);font(false,8.5,mute);doc.text(i+' / '+pages,L+W,290,{align:'right'})}
  return doc;
}
$('rpdf').addEventListener('click',()=>{try{buildPdf().save('Hobby Advantage team report.pdf');$('rsaved').textContent='PDF downloaded'}catch(e){$('rsaved').textContent='The PDF could not be created here. Please try another browser.'}});
$('again').addEventListener('click',()=>{location.hash=''});
window.addEventListener('hashchange',route);

function route(){
  KEY=location.hash.slice(1);F=null;clearTimeout(poll);clearInterval(clock);$('created').hidden=true;
  if(!ENDPOINT){show('offline');return}
  if(/^[a-f0-9]{40,}$/.test(KEY)){show('offline');$('offtitle').textContent='Loading your team form…';$('offtext').textContent='';load()}
  else{show('create');sync()}
}
const d=new Date();$('opens').value=local(new Date(d.getTime()+36e5));const e=new Date(d.getTime()+7*864e5);e.setHours(23,59);$('closes').value=local(e);
route();
}
