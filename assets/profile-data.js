// Shared by the quiz (/profile/) and the team page (/profile/teams/): texts, and the connection to the storage script.
window.HAP=(()=>{
// The web app address of google-apps-script/Profile.gs. While it is empty, nothing is stored and team codes are off.
const ENDPOINT='https://script.google.com/macros/s/AKfycbzfV72BT5vkihWRj6FKQR3Vqbm2eC51LPmI7ZgIMrSPuu-PqTleGW-kncF1yX_vVkbq/exec';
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

const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Sends a request. Retries when the connection or the server is busy; answers that were refused are returned as they are.
async function api(body,tries=1){
  let last={ok:false,offline:true,error:'We could not connect. Check your connection and try again.'};
  for(let i=0;i<tries;i++){
    if(i)await wait(1500*i+Math.random()*2500);
    try{
      const res=await fetch(ENDPOINT,{method:'POST',body:new URLSearchParams(body)});
      const out=await res.json();
      if(out.now)api.skew=out.now-Date.now();
      if(!out.retry)return out;
      last=out;
    }catch(e){}
  }
  return last;
}
api.skew=0;
const when=ms=>new Date(ms).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
const left=ms=>{const s=Math.max(0,Math.round((ms-Date.now()-api.skew)/1000)),p=n=>String(n).padStart(2,'0');
  return s>=172800?Math.floor(s/86400)+' days':s>=3600?Math.floor(s/3600)+'h '+p(Math.floor(s%3600/60))+'m':Math.floor(s/60)+':'+p(s%60)};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
return {ENDPOINT,SCALE,PARTS,ITEMS,PROFILES,ORDER,api,when,left,store,wait};
})();
