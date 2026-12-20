// Shared by the assessment (/profile/) and the team page (/profile/teams/): texts, and the connection to the storage script.
window.HAP=(()=>{
// The web app address of google-apps-script/Profile.gs. While it is empty, nothing is stored and team codes are off.
const ENDPOINT='https://script.google.com/macros/s/AKfycbzfV72BT5vkihWRj6FKQR3Vqbm2eC51LPmI7ZgIMrSPuu-PqTleGW-kncF1yX_vVkbq/exec';
// The assessment itself, version 2 (35 statements). The same lists are in google-apps-script/Profile.gs.
const SCALE=['Strongly disagree','Disagree','Neutral','Agree','Strongly agree'];
const PART={R:{name:'Restore',col:'var(--pf-r)',rgb:[28,154,156]},D:{name:'Develop',col:'var(--pf-d)',rgb:[217,144,42]},T:{name:'Transfer',col:'var(--pf-t)',rgb:[232,88,58]},C:{name:'Climate',col:'var(--pf-c)',rgb:[61,111,182]}};
const DIM={
  rec:{p:'R',name:'Recovery and restoration',short:'Recovery',def:'How well time outside work refills your energy, attention and mood.',
    low:'Your energy is not coming back fully. Activities may be on the calendar, but they are not giving you the reset you need, and that limits every other dimension.',
    mid:'Recovery works some of the time. Some activities leave you genuinely fresher; others feel like another obligation.',
    high:'Your time outside work does its most basic job well. You come back with energy and a clearer head.',
    act:['Choose one activity absorbing enough to crowd out work thoughts, and book it in your calendar like a meeting.','For two weeks, rate your energy after each activity from 1 to 5. Keep the ones that score highest and drop one that scores lowest.','Protect what works when work gets busy. That is exactly when recovery matters most.']},
  mas:{p:'D',name:'Mastery and learning',short:'Mastery',def:'How far your activities outside work build real skill through practice, feedback and challenge.',
    low:'Your free time rests you but rarely stretches you. Without challenge and feedback, there is little new capability to bring back.',
    mid:'You are improving in places. A clearer goal or a better source of feedback could turn steady practice into real progress.',
    high:'You are actively getting better at something outside work. That is the raw material for everything else in this framework.',
    act:['Pick one pursuit to take seriously and set a learning goal for the next 30 days, such as a technique rather than a result.','Find one source of honest feedback: a coach, a timer, a recording or a more experienced friend.','Teach a beginner. Explaining what you know is the fastest way to deepen it.']},
  cre:{p:'D',name:'Creativity and cognitive flexibility',short:'Creativity',def:'Whether life outside work puts you in unfamiliar situations that loosen fixed thinking and spark new ideas.',
    low:'Your life outside work mostly follows familiar patterns. That is comfortable, but it rarely gives your thinking a new angle.',
    mid:'You get fresh ideas from outside work some of the time. More variety and more deliberate experimenting would increase them.',
    high:'Time outside work regularly gives you new angles and ideas. You are comfortable when your usual approach stops working.',
    act:['Try one new variation of your activity this month: a new route, piece, style, format or partner.','Keep a note on your phone for ideas that arrive away from work, and review it every Friday.','Once a quarter, try something you are a complete beginner at.']},
  con:{p:'D',name:'Confidence and identity',short:'Confidence',def:'Whether your activities outside work give you a sense of competence and identity beyond your job title.',
    low:'Most of your sense of who you are rests on work. That makes setbacks at work feel larger than they need to.',
    mid:'Your life outside work supports your confidence, but you may not yet see it as part of who you are.',
    high:'You have a secure identity outside work, and the confidence you build there carries over to other areas.',
    act:['Write down one setback you overcame in an activity outside work and what it showed you about yourself.','Mention your activity once at work this month, in an introduction, a check-in or a conversation.','Use what you have overcome outside work as evidence the next time a work challenge feels too big.']},
  soc:{p:'D',name:'Social connection and teamwork',short:'Connection',def:'How far life outside work connects you with others, builds belonging and gives you practice working as a team.',
    low:'Your life outside work offers few chances to belong to a group or work with others towards a shared goal.',
    mid:'You have some connection through your activities. A role with more shared responsibility would build more.',
    high:'Your life outside work gives you belonging, a wider network and real practice at teamwork and leadership.',
    act:['Join a group, class or club connected to an activity you already enjoy.','Take on one small responsibility in a group: organising, coaching, welcoming new members or keeping score.','Notice how leadership works in your group outside work, and compare it with your team at work.']},
  tra:{p:'T',name:'Transfer of skills into work',short:'Transfer',def:'Whether you deliberately carry what you gain outside work into how you think and act at work.',
    low:'What you build outside work tends to stay there. The capability is real, but your job is not benefiting from it yet.',
    mid:'Some lessons cross over. Making the link on purpose, rather than by chance, would multiply the effect.',
    high:'You regularly bring skills and ways of thinking from outside work into your job, and others can see it.',
    act:['After a good session, ask yourself one question: where else does this pattern show up at work?','Run one small experiment a week: borrow an approach from your activity and test it on a real work problem.','Tell your manager or team about one approach you borrowed and how it went.']},
  cli:{p:'C',name:'Workplace climate',short:'Climate',def:'Whether your workplace lets capability from outside work in, or quietly shuts it out.',
    low:'Your workplace makes it hard to try new things or bring outside ideas in. This is mostly about the environment, not you.',
    mid:'There is some room to experiment. Notice where it is safe to try something new and start there.',
    high:'Your workplace values learning, respects time outside work and welcomes ideas wherever they come from.',
    act:['Start small where it is safe: share one idea from outside work with the colleague most likely to welcome it.','Raise it as a team conversation: how does the team define success, and is it safe to try something unproven?','Use your influence to make it normal for others too, for example by protecting your team\'s time off.']}
};
const ORDER=['rec','mas','cre','con','soc','tra','cli'];
const PERS=ORDER.slice(0,6);
// [dimension, statement, reversed]
const YOU=[
  ['rec','My time outside work leaves me with more energy for work, not less.'],
  ['mas','I am noticeably better at something outside work than I was a year ago.'],
  ['cre','My life outside work regularly puts me in situations where my usual approach does not work.'],
  ['con','Being good at something outside work makes me more confident in other parts of my life.'],
  ['soc','Through my activities outside work, I belong to a group, club or community.'],
  ['tra','I have used something I learned outside work to handle a situation at work.'],
  ['rec','At least one activity in my week absorbs me so fully that work drops out of my mind.'],
  ['mas','I deliberately practise the hard parts of my activities, not only the parts I already enjoy.'],
  ['cre','I enjoy experimenting with new ways of doing things in my activities outside work.'],
  ['con','My activities outside work are an important part of who I am, not just a way to pass time.'],
  ['soc','Outside work, I regularly work with others towards a shared goal.'],
  ['tra','When I am stuck at work, I sometimes borrow an approach from an activity outside work.'],
  ['rec','Even on my days off, I rarely feel properly rested.',1],
  ['mas','I get honest feedback on my progress outside work, from a coach, a clock, a score or other people.'],
  ['cre','Time away from work often brings me fresh ideas or solutions to problems.'],
  ['con','I have faced and overcome a real setback in an activity outside work.'],
  ['soc','My activities outside work have put me in roles where others relied on me, such as captain, organiser or teacher.'],
  ['tra','I take time to reflect on what my experiences outside work have taught me.'],
  ['rec','I protect time for my activities outside work instead of fitting them in only when work allows.'],
  ['mas','My activities outside work have settled into routine, and I am not really trying to improve.',1],
  ['cre','Outside work, I mostly stick with what is familiar.',1],
  ['con','If my job went badly, I would feel I had little else to be proud of.',1],
  ['soc','Outside work, I rarely spend time with people beyond my family and colleagues.',1],
  ['tra','What I learn outside work tends to stay there; I rarely connect it to my job.',1],
  ['rec','After an evening or weekend doing what I enjoy, I start work with a clearer head.'],
  ['mas','I set myself goals outside work that I am not yet sure I can reach.'],
  ['cre','My interests outside work expose me to people, places or ideas very different from my job.'],
  ['con','I am comfortable telling colleagues about what I do outside work.'],
  ['soc','My activities outside work have helped me get on with people very different from me.'],
  ['tra','People I work with have seen me apply a skill or habit I developed outside work.']
];
const WORK=[
  ['cli','In my team, trying a new approach and getting it wrong is treated as learning.'],
  ['cli','My workplace respects time outside work; being always available is not expected.'],
  ['cli','My manager is genuinely interested in good ideas, wherever they come from.'],
  ['cli','At my workplace, talking about life outside work can make people seem less committed.',1],
  ['cli','Colleagues openly share what they know, including what they learn outside work.']
];
const ITEMS=YOU.concat(WORK);
const N=ITEMS.length;
const PROFILES={
  int:{name:'The Integrator',sum:'Your life outside work is visibly building you as a professional, and you carry that capability into your job.',help:'Keep the engine running and share how you do it. Your examples can help colleagues make the same connections, and you are well placed to mentor others.'},
  rec:{name:'The Depleted Achiever',sum:'Recovery is your lowest dimension. Your activities outside work may exist on paper, but there is not enough energy left to get their full benefit.',help:'Protect recovery before adding anything new. Choose one activity absorbing enough to crowd out work thoughts, and put it in your calendar like a meeting.'},
  mas:{name:'The Recharger',sum:'Mastery is your lowest dimension. Your time outside work helps you rest, but it rarely stretches you or builds new skill.',help:'Pick one pursuit to take seriously, find a source of honest feedback for it, and set a learning goal rather than a result goal.'},
  cre:{name:'The Creature of Habit',sum:'Creativity is your lowest dimension. Your life outside work is steady and familiar, so it rarely gives your thinking a new angle.',help:'Add variety on purpose. Change one thing about how you do your activity this month, and try one thing you are a complete beginner at.'},
  con:{name:'The Quiet Practitioner',sum:'Confidence and identity is your lowest dimension. You do things outside work, but you do not yet count them as part of who you are.',help:'Claim it. Write down one setback you overcame outside work, and mention your activity once at work this month.'},
  soc:{name:'The Solo Climber',sum:'Connection is your lowest dimension. Your life outside work builds you as an individual, but offers few chances to belong to a group or lead one.',help:'Find your people. Join a group connected to something you already enjoy, and take on one small role in it.'},
  tra:{name:'The Hidden Expert',sum:'Transfer is your lowest dimension. You are building real capability outside work, but it mostly stays there.',help:'After a meaningful experience, ask where else the same pattern shows up. Then run one small experiment at work the following week.'},
  cli:{name:'The Blocked Translator',sum:'Workplace climate is your lowest score. You have energy, skill and ideas from outside work, but your workplace makes them hard to use.',help:'This is mostly about the environment, not you. Start where it is safe, and raise it as a team conversation: how does your team define success, and is it safe to try something unproven?'}
};
const REFL=[
  'Which moment outside work in the last month made you feel most capable? What exactly were you doing?',
  'What is one challenge at work right now that someone from your activity outside work would approach differently?',
  'If you had one more protected hour a week outside work, what would you use it for, and what would it give back to your work?'
];

// Scoring: the same rules run in Profile.gs for team reports.
const scores=A=>{const o={};for(const k of ORDER){const v=ITEMS.map((it,j)=>it[0]===k&&A[j]!=null?(it[2]?6-A[j]:A[j]):null).filter(x=>x!=null);o[k]=Math.round((v.reduce((s,x)=>s+x,0)/v.length-1)/4*100)}return o};
const indexOf=sc=>Math.round(PERS.reduce((s,k)=>s+sc[k],0)/PERS.length);
const band=n=>n>=70?'high':n>=45?'mid':'low';
const bandName={high:'Strong',mid:'Developing',low:'Emerging'};
const ranked=sc=>PERS.slice().sort((a,b)=>sc[b]-sc[a]);
const profileOf=sc=>{
  if(PERS.every(k=>sc[k]>=65))return sc.cli<45?'cli':'int';
  const low=ranked(sc).pop();
  if(sc.cli<45&&sc.cli<sc[low])return'cli';
  return low;
};
const planOf=sc=>{
  const p=profileOf(sc),r=ranked(sc),low=r[r.length-1];
  const first=p==='int'?r[0]:p==='cli'?low:p;
  const second=first==='tra'?r[r.length-2]:'tra';
  return[
    {wk:'Week 1',t:'Close your biggest gap: '+DIM[first].short,d:DIM[first].act[p==='int'?2:0]},
    {wk:'Weeks 2 to 3',t:second==='tra'?'Bring it into work':'Build the next dimension: '+DIM[second].short,d:DIM[second].act[1]},
    {wk:'Week 4',t:'Shape your environment',d:DIM.cli.act[sc.cli>=70?2:sc.cli>=45?0:1]}
  ];
};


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
return {ENDPOINT,SCALE,PART,DIM,ORDER,PERS,ITEMS,N,PROFILES,REFL,scores,indexOf,band,bandName,ranked,profileOf,planOf,api,when,left,store,wait};
})();
