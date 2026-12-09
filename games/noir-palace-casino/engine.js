export const ranks = '23456789TJQKA', suits = '♠♥♦♣';
export const rank = c => ranks.indexOf(c[0])+2;
export function rand(n) {
  const a = new Uint32Array(1), limit = 4294967296 - 4294967296 % n;
  do { crypto.getRandomValues(a); } while(a[0]>=limit);
  return a[0]%n;
}
export function deck(short=false) {
  const cards=[...(short?ranks.slice(4):ranks)].flatMap(r=>[...suits].map(s=>r+s));
  for(let i=cards.length-1;i>0;i--){const j=rand(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}
  return cards;
}
export function choose(a,n) {
  if(n===0)return [[]];
  return a.flatMap((x,i)=>choose(a.slice(i+1),n-1).map(rest=>[x,...rest]));
}
export function cmp(a,b) {
  for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??0)-(b[i]??0);if(d)return Math.sign(d);}
  return 0;
}
export const highNames=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
export function five(cards,short=false) {
  const rs=cards.map(rank).sort((a,b)=>b-a), u=[...new Set(rs)], flush=cards.every(c=>c[1]===cards[0][1]);
  const straight=u.length===5?(u[0]-u[4]===4?u[0]:u.join()===(short?'14,9,8,7,6':'14,5,4,3,2')?(short?9:5):0):0;
  const groups=u.map(r=>[rs.filter(x=>x===r).length,r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const ns=groups.map(x=>x[0]), keys=groups.map(x=>x[1]);
  let cat=straight&&flush?8:ns[0]===4?7:ns[0]===3&&ns[1]===2?6:flush?5:straight?4:ns[0]===3?3:ns[0]===2&&ns[1]===2?2:ns[0]===2?1:0;
  const name=highNames[cat],tie=(cat===8||cat===4)?[straight]:keys;
  if(short){if(cat===6)cat=5;else if(cat===5)cat=6;}
  return {score:[cat,...tie],name};
}
function low5(cards,deuce){
  if(deuce){
    let a=five(cards);
    if(a.score[0]===4&&a.score[1]===5)a={score:[0,14,5,4,3,2],name:'High card'};
    if(a.score[0]===8&&a.score[1]===5)a={score:[5,14,5,4,3,2],name:'Flush'};
    return {score:a.score.map(v=>-v),name:a.score[0]===0?face(a.score[1])+'-low':a.name};
  }
  const rs=cards.map(rank).map(x=>x===14?1:x),u=[...new Set(rs)];
  const groups=u.map(x=>[rs.filter(v=>v===x).length,x]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const g=groups.map(x=>x[0]).join(''),cat=({'11111':0,'2111':1,'221':2,'311':3,'32':4,'41':5})[g];
  return {score:[-cat,...groups.map(x=>-x[1])],name:cat?['','Pair','Two pair','Trips','Full house','Quads'][cat]:face(groups[0][1])+'-low'};
}
export function face(v){return ({1:'A',10:'10',11:'J',12:'Q',13:'K',14:'A'})[v]||String(v);}
export function best(hand,board=[],mode='holdem',low=false){
  if(mode==='badugi'){
    for(let n=4;n>=1;n--){const legal=choose(hand,n).filter(cs=>new Set(cs.map(c=>c[0])).size===n&&new Set(cs.map(c=>c[1])).size===n);
      if(legal.length)return legal.map(cs=>({score:[n,...cs.map(rank).map(x=>x===14?1:x).sort((a,b)=>b-a).map(x=>-x)],name:n===4?'Badugi':n+'-card hand'})).sort((a,b)=>cmp(b.score,a.score))[0];}
  }
  const sets=mode.startsWith('omaha')?choose(hand,2).flatMap(h=>choose(board,3).map(b=>h.concat(b))):choose(hand.concat(board),5);
  const isLow=low||['razz','a5','deuce','triple'].includes(mode);
  return sets.map(cs=>isLow?low5(cs,mode==='deuce'||mode==='triple'):five(cs,mode==='short')).filter(v=>!low||(v.score[0]===0&&v.score[1]>=-8)).sort((a,b)=>cmp(b.score,a.score))[0];
}
export const redNums=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
export function bj(cards){let n=cards.reduce((s,c)=>s+Math.min(rank(c),10),0),aces=cards.filter(c=>rank(c)===14).length;n-=9*aces; if(aces&&n+10<=21)n+=10;return n;}
export function baccarat(cards){return cards.reduce((s,c)=>s+(c[0]==='A'?1:Math.min(10,rank(c))),0)%10;}
export function bankerDraw(score,third){
  if(third===null)return score<=5;
  return score<=2||(score===3&&third!==8)||(score===4&&third>=2&&third<=7)||(score===5&&third>=4&&third<=7)||(score===6&&third>=6&&third<=7);
}
