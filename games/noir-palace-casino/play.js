import {deck,rand,rank,face,cmp,best,five,bj,baccarat,bankerDraw,redNums} from './engine.js';
import {findGame} from './catalog.js';
export const bets=[5,10,25,50,100,250];
export const roulettePicks=['Red','Black','Odd','Even','1–18','19–36','1st dozen','2nd dozen','3rd dozen','Straight up'];
export const sicPicks=['Small','Big','Any triple','Exact total'];
export const symbols={royal:['7','♛','♠','★','♦','♣'],neon:['♦','♠','♥','★','♣','☾'],fruit:['🍒','🍋','🍊','🍇','🍉','🔔']};
const drawModes=['draw','a5','deuce','triple','badugi'],studModes=['stud','stud8','razz'];
export const hasDraw=id=>drawModes.includes(id),isStud=id=>studModes.includes(id);
const horse=['holdem','omaha8','razz','stud','stud8'];
export function fresh(){return {version:1,balance:10000,rounds:{},history:[],favorites:[],sound:false,horse:0};}
export function options(g){
 if(['euro','american'].includes(g.id))return roulettePicks;
 if(g.id==='sicbo')return sicPicks;
 if(g.id==='craps')return ['Pass','Don’t pass'];
 if(g.id==='hiroll')return ['Under 7','Exactly 7','Over 7'];
 if(g.id==='baccarat')return ['Player','Banker','Tie'];
 return [];
}
export function stakes(s,r,n){if(n>s.balance||n<0)return false;s.balance-=n;r.spent+=n;return true;}
function done(s,r,payout,note){
 r.payout=Math.round(payout*100)/100;
 s.balance=Math.round((s.balance+payout)*100)/100;r.phase='done';r.net=Math.round((payout-r.spent)*100)/100;r.note=note;if(r.net>0)globalThis.CabinetRecords?.score();
 s.history.unshift({id:r.id,net:r.net,at:Date.now(),note,...(r.number!==undefined?{number:r.number}:{})});s.history=s.history.slice(0,100);return r;
}
function rouletteReturn(bet,n){
 const live=Number(n)>0, index=roulettePicks.indexOf(bet.pick);
 const wins=[redNums.includes(n),live&&!redNums.includes(n),live&&n%2===1,live&&n%2===0,live&&n<=18,live&&n>=19,live&&n<=12,n>=13&&n<=24,n>=25,String(n)===String(bet.num)];
 return wins[index]?bet.amount*(index===9?36:index>=6?3:2):0;
}
export function validTicket(ticket,id){
 return Array.isArray(ticket)&&ticket.length>0&&ticket.length<=100&&ticket.every(b=>b&&bets.includes(b.amount)&&roulettePicks.includes(b.pick)&&(b.pick!=='Straight up'||/^(?:0|[1-9]|[12][0-9]|3[0-6])$/.test(String(b.num))||(id==='american'&&b.num==='00')));
}
export function start(s,id,wager,pick='',num=0,ticket=null){
 const g=findGame(id);if(!g||!bets.includes(wager)||(!ticket&&s.balance<wager)||s.rounds[id]&&s.rounds[id].phase!=='done')return;
 const wheel=id==='euro'||id==='american';
 if(wheel){
  ticket=ticket??[{pick:pick||'Red',num,amount:wager}];
  if(!validTicket(ticket,id)||ticket.reduce((sum,b)=>sum+b.amount,0)>s.balance)return;
 }
 const r={id,wager,spent:0,phase:'play',pick:options(g).includes(pick)?pick:options(g)[0],num,selected:[],note:''};s.rounds[id]=r;stakes(s,r,wheel?ticket.reduce((sum,b)=>sum+b.amount,0):wager);
 if(g.group==='Poker'){r.mode=id==='horse'?horse[s.horse++%horse.length]:id; initPoker(r);return r;}
 if(g.group==='Slots'){
   r.reels=Array.from({length:3},()=>rand(6));let mult=0;
   if(id==='neon'){const fixed=r.reels.filter(x=>x!==0);if(new Set(fixed).size<=1)mult=fixed.length===0?40:5;}
   else if(r.reels.every(x=>x===r.reels[0]))mult=r.reels[0]===0?40:12;
   else if(id==='fruit'&&r.reels[0]===0)mult=r.reels[1]===0?4:2;
   else if(id==='royal'&&new Set(r.reels).size===2)mult=2;
   return done(s,r,wager*mult,mult?'Winning line · '+mult+'× stake':'No winning line');
 }
 if(g.id==='euro'||g.id==='american'){
   const index=rand(id==='euro'?37:38),n=index===37?'00':index;r.number=n;
   r.ticket=ticket.map(b=>({...b}));const payout=ticket.reduce((sum,bet)=>sum+rouletteReturn(bet,n),0);
   const color=Number(n)===0?'green':redNums.includes(n)?'red':'black';
   return done(s,r,payout,'Ball landed on '+n+' '+color);

 }
 if(g.group==='Dice')return roll(s,r);
 r.deck=deck();const take=()=>r.deck.pop();
 if(g.group==='Video poker'){r.hand=Array.from({length:5},take);r.phase='hold';r.note='Tap cards to hold, then draw once.';return r;}
 if(id==='blackjack'){r.hands=[{cards:[take(),take()],stake:wager}];r.dealer=[take(),take()];r.index=0;
 const p=bj(r.hands[0].cards)===21,d=bj(r.dealer)===21;
 if(p||d)return done(s,r,p?(d?wager:2.5*wager):0,p?(d?'Both have blackjack · push':'Blackjack pays 3:2'):'Dealer blackjack');r.note='Hit, stand, or choose an available table action.';return r;}
 if(id==='baccarat'){r.player=[take(),take()];r.dealer=[take(),take()];let p=baccarat(r.player),b=baccarat(r.dealer);
 if(p<8&&b<8){let third=null;if(p<=5){r.player.push(take());third=baccarat(r.player.slice(-1));}if(bankerDraw(b,third))r.dealer.push(take());}
 p=baccarat(r.player);b=baccarat(r.dealer);const side=p>b?'Player':b>p?'Banker':'Tie';
 return done(s,r,side===r.pick?wager*({Player:2,Banker:1.95,Tie:9})[side]:side==='Tie'&&r.pick!=='Tie'?wager:0,side+' · Player '+p+' / Banker '+b);}
 if(id==='war'){r.player=[take()];r.dealer=[take()];let k=rank(r.player[0])-rank(r.dealer[0]);if(!k){r.phase='war';r.note='A tie. Go to war with a matching stake or surrender half.';return r;}
 return done(s,r,k>0?2*wager:0,k>0?'Your card wins':'Dealer wins');}
}
function roll(s,r){
 r.dice=Array.from({length:r.id==='sicbo'?3:2},()=>1+rand(6));let n=r.dice.reduce((a,b)=>a+b),m=0;const w=r.wager;
 if(r.id==='craps'){
   let outcome='';
   if(!r.point){if(n===7||n===11)outcome='Pass';else if([2,3,12].includes(n))outcome=r.pick==='Don’t pass'&&n===12?'Push':'Don’t pass';else{r.point=n;r.note='Point is '+n+'. Roll until the point or a seven.';return r;}}
   else if(n===r.point)outcome='Pass';else if(n===7)outcome='Don’t pass';else{r.note='Rolled '+n+' · Point is '+r.point;return r;}
   return done(s,r,outcome==='Push'?w:outcome===r.pick?2*w:0,'Rolled '+n+' · '+(outcome==='Push'?'Push':outcome+' wins'));
 }
 if(r.id==='sicbo'){
   let triple=new Set(r.dice).size===1;
   if(r.pick==='Any triple'&&triple)m=25;
   if(r.pick==='Small'&&!triple&&n<=10||r.pick==='Big'&&!triple&&n>=11)m=2;
   if(r.pick==='Exact total'&&n===Number(r.num))m=({4:51,5:19,6:15,7:13,8:9,9:7,10:7,11:7,12:7,13:9,14:13,15:15,16:19,17:51})[n]||0;
 }else if(r.pick==='Under 7'&&n<7||r.pick==='Over 7'&&n>7)m=2;else if(r.pick==='Exactly 7'&&n===7)m=5;
 return done(s,r,m*w,'Rolled '+n+(m?' · '+m+'× stake':' · '+r.pick+' loses'));
}
function nextBlackjack(s,r){
 r.index++;while(r.index<r.hands.length&&bj(r.hands[r.index].cards)===21)r.index++;if(r.index<r.hands.length){r.note='Play hand '+(r.index+1);return r;}
 if(r.hands.some(h=>bj(h.cards)<=21))while(bj(r.dealer)<17)r.dealer.push(r.deck.pop());
 const d=bj(r.dealer);let payout=0;
 const results=r.hands.map(h=>{const p=bj(h.cards);let m=p>21?0:d>21||p>d?2:p===d?1:0;payout+=m*h.stake;return p+' · '+['Lost','Push','Won'][m];});
 return done(s,r,payout,'Dealer '+d+' / '+results.join(' / '));
}
function initPoker(r){
 const m=r.mode;r.deck=deck(m==='short');r.pot=2*r.wager;r.street=0;r.board=[];r.up=isStud(m);r.accountedBets=true;r.toCall=0;r.cpuBet=false;r.phase='bet';
 const n=isStud(m)?3:hasDraw(m)?m==='badugi'?4:5:m.startsWith('omaha')?4:['crazy','pine'].includes(m)?3:2;
 r.hand=[];r.bot=[];for(let i=0;i<n;i++){r.hand.push(r.deck.pop());r.bot.push(r.deck.pop());}
 r.note='Both players ante '+r.wager+'. Your action.';if(m==='pine'){r.phase='discard';r.note='Choose one hole card to discard before betting.';}
}
export function streetName(r){return isStud(r.mode)?['Third street','Fourth street','Fifth street','Sixth street','Seventh street'][r.street]:hasDraw(r.mode)?['Opening round','After first draw','After second draw','After third draw'][r.street]:['Preflop','Flop','Turn','River'][r.street];}
function replace(r,hand,indices){for(const i of indices)hand[i]=r.deck.pop();}
function botDiscards(r){
 const cs=r.bot;if(r.mode==='draw'){let high=five(cs);if(high.score[0]>=4)return [];
 const repeats=cs.filter(c=>cs.filter(x=>x[0]===c[0]).length>1);let keep=repeats.length?repeats:cs.slice().sort((a,b)=>rank(b)-rank(a)).slice(0,2);
 return cs.map((c,i)=>keep.includes(c)?-1:i).filter(i=>i>=0);}
 const sorted=cs.map((c,i)=>({c,i,v:c[0]==='A'&&!['deuce','triple'].includes(r.mode)?1:rank(c)})).sort((x,y)=>x.v-y.v);
 const rs=new Set(),ss=new Set(),drop=[];
 for(const {c,i,v} of sorted){if(rs.has(v)||v>9||(r.mode==='badugi'&&ss.has(c[1])))drop.push(i);else{rs.add(v);ss.add(c[1]);}}return drop;
}
function confidence(r){
 const m=r.mode,h=r.bot;
 if(m==='badugi'){const v=best(h,[],m);return (v.score[0]-1)/3;}
 if(['razz','a5','deuce','triple'].includes(m)){
   const low=h.map(rank).map(x=>x===14&&['razz','a5'].includes(m)?1:x).filter(x=>x<=8);
   return Math.min(1,new Set(low).size/Math.min(h.length,5));
 }
 if(h.length+r.board.length>=5&&(!m.startsWith('omaha')||r.board.length>=3)){
   const v=best(h,r.board,m);return Math.min(.95,.12+.19*v.score[0]+.014*v.score[1]);
 }
 const rs=h.map(rank);return Math.min(.95,.09+Math.max(...rs)/35+(new Set(rs).size<rs.length?.33:0));
}
function showdownName(v){
 const [,high,next]=v.score;
 if(high<0)return v.name;
 if(['One pair','Three of a kind','Four of a kind'].includes(v.name))return v.name+' ('+face(high)+')';
 if(v.name==='Two pair'||v.name==='Full house')return v.name+' ('+face(high)+' / '+face(next)+')';
 if(['High card','Flush','Straight','Straight flush'].includes(v.name))return v.name+' ('+face(high)+' high)';
 return v.name;
}
function showPoker(s,r){
 const a=best(r.hand,r.board,r.mode),b=best(r.bot,r.board,r.mode),h=cmp(a.score,b.score);
 let part=(h+1)/2,desc=showdownName(a)+' vs '+showdownName(b)+' · '+(h>0?'You win':h<0?'House wins':'Tie');
 if(r.mode==='omaha8'||r.mode==='stud8'){const l=best(r.hand,r.board,r.mode,true),k=best(r.bot,r.board,r.mode,true);
 if(l||k){const lc=l&&k?cmp(l.score,k.score):l?1:-1;part=(part+(lc+1)/2)/2;desc+=' high · '+(lc>0?'You win':lc<0?'House wins':'Tie')+' low';}else desc+=' high · No qualifying low';}
 r.reveal=true;return done(s,r,r.pot*part,desc);
}
function advance(s,r){
 r.toCall=0;r.cpuBet=false;
 if(hasDraw(r.mode)){if(r.street>=(['badugi','triple'].includes(r.mode)?3:1))return showPoker(s,r);r.phase='draw';r.selected=[];r.note='Select cards to replace, or keep them all.';return r;}
 if(isStud(r.mode)){if(r.street===4)return showPoker(s,r);r.hand.push(r.deck.pop());r.bot.push(r.deck.pop());}
 else {if(r.street===3)return showPoker(s,r);if(r.mode==='crazy'&&r.street===1&&r.hand.length===3){r.phase='discard';r.note='Choose one hole card to discard.';return r;}
 r.board.push(...Array.from({length:r.street===0?3:1},()=>r.deck.pop()));}
 r.street++;r.note=streetName(r)+' · Your action.';return r;
}
export function upgradeRound(r){
 if(r?.mode&&r.phase!=='done'&&!r.accountedBets){
  r.pot=2*r.spent+(r.toCall||0);
  r.accountedBets=true;
 }
}
export function act(s,r,action,arg){
 upgradeRound(r);
 if(!r||r.phase==='done')return;
 if(action==='select'&&['hold','draw','discard'].includes(r.phase)&&Number.isInteger(arg)&&arg>=0&&arg<r.hand.length){
   if(r.selected.includes(arg))r.selected=r.selected.filter(i=>i!==arg);else r.selected=r.phase==='discard'?[arg]:[...r.selected,arg];return r;}
 if(r.id==='craps'&&action==='roll')return roll(s,r);
 if(r.phase==='war'){
 if(action==='surrender')return done(s,r,r.wager/2,'Surrendered half the stake');
 if(action==='war'&&stakes(s,r,r.wager)){r.deck.splice(-3);r.player.push(r.deck.pop());r.dealer.push(r.deck.pop());const k=rank(r.player[1])-rank(r.dealer[1]);return done(s,r,k>=0?r.wager*(k===0?4:3):0,k>=0?'You won the war':'Dealer won the war');}return;}
 if(r.phase==='hold'&&action==='draw'){
 replace(r,r.hand,r.hand.map((_,i)=>i).filter(i=>!r.selected.includes(i)));const v=five(r.hand),cat=v.score[0];
 let mult=cat===8?(v.score[1]===14?250:50):cat===7?(r.id==='bonus'?(v.score[1]===14?80:v.score[1]<=4?40:25):25):cat===6?(r.id==='bonus'?8:9):cat===5?(r.id==='bonus'?5:6):cat===4?4:cat===3?3:cat===2?2:cat===1&&v.score[1]>=11?1:0;
 return done(s,r,r.wager*mult,v.name+(mult?' · '+mult+'× stake':' · No payout'));}
 if(r.id==='blackjack'){
 const h=r.hands[r.index];
 if(action==='hit'){h.cards.push(r.deck.pop());return bj(h.cards)>=21?nextBlackjack(s,r):r;}
 if(action==='stand')return nextBlackjack(s,r);
 if(action==='double'&&h.cards.length===2&&stakes(s,r,h.stake)){h.stake*=2;h.cards.push(r.deck.pop());return nextBlackjack(s,r);}
 if(action==='split'&&r.hands.length===1&&h.cards.length===2&&rank(h.cards[0])===rank(h.cards[1])&&stakes(s,r,h.stake)){
 const c=h.cards.pop();h.cards.push(r.deck.pop());r.hands.push({cards:[c,r.deck.pop()],stake:h.stake});
 if(c[0]==='A'){r.index=1;return nextBlackjack(s,r);}if(bj(h.cards)===21)return nextBlackjack(s,r);r.note='Playing the first split hand.';return r;}return;}
 if(r.mode){
 if(r.phase==='discard'&&action==='discard'&&r.selected.length===1){r.hand.splice(r.selected[0],1);
 const bottom=Math.min(...r.bot.map(rank));r.bot.splice(r.bot.findIndex(c=>rank(c)===bottom),1);r.selected=[];r.phase='bet';r.note='Preflop · Your action.';return r.mode==='crazy'?advance(s,r):r;}
 if(r.phase==='draw'&&action==='draw'){replace(r,r.hand,r.selected);replace(r,r.bot,botDiscards(r));r.selected=[];r.street++;r.phase='bet';r.note=streetName(r)+' · Your action.';return r;}
 if(r.phase!=='bet')return;
 if(action==='fold')return done(s,r,0,'You folded');
 if(action==='raise'&&r.toCall&&!r.cpuBet&&stakes(s,r,2*r.wager)){
 r.pot+=2*r.wager;if(rand(100)<30*(1-confidence(r)))return done(s,r,r.pot,'House folded to your raise');
 r.pot+=r.wager;return advance(s,r);}
 if(action==='call'&&r.toCall&&stakes(s,r,r.toCall)){r.pot+=r.toCall;return advance(s,r);}
 if(action==='check'&&!r.toCall){if(s.balance>=r.wager&&rand(100)<12+confidence(r)*40){r.pot+=r.wager;r.toCall=r.wager;r.note='House bets '+r.wager+'. Call or fold.';return r;}return advance(s,r);}
 if(action==='bet'&&!r.toCall&&stakes(s,r,r.wager)){r.pot+=r.wager;
 if(rand(100)<25*(1-confidence(r)))return done(s,r,r.pot,'House folded · You win the pot');
 r.pot+=r.wager;if(s.balance>=r.wager&&confidence(r)>.65&&rand(4)===0){r.pot+=r.wager;r.toCall=r.wager;r.cpuBet=true;r.note='House raised. Call one more stake or fold.';return r;}return advance(s,r);}
 }
}
