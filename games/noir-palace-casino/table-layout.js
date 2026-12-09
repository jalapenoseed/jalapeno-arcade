import {bets,roulettePicks,symbols} from './play.js';
import {redNums} from './engine.js';

export const isWheel=id=>id==='euro'||id==='american';
export const ticketTotal=ticket=>ticket.reduce((sum,bet)=>sum+bet.amount,0);
const numeral=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
export function rack(wager,balance){
 return '<fieldset class="rack"><legend>Chip value</legend>'+bets.map((n,i)=>'<button class="chip c'+i+'" data-chip="'+n+'" aria-pressed="'+(n===wager)+'" '+(n>balance?'disabled':'')+'>'+n+'</button>').join('')+'</fieldset>';
}
export function bettingLayout(id,ticket,wager,balance){
 const total=ticketTotal(ticket),disabled=total+wager>balance||ticket.length>=100;
 const cell=(pick,num,color='')=>{
  const at=ticket.filter(b=>b.pick===pick&&(pick!=='Straight up'||String(b.num)===String(num))).reduce((s,b)=>s+b.amount,0);
  const number=pick==='Straight up',label=number?num:pick;
  return '<button class="cell '+color+(at?' marked':'')+'" data-place="'+pick+'" '+(number?'data-pocket="'+num+'" ':'')+'aria-label="'+label+(at?', '+at+' on table':'')+'" '+(disabled?'disabled':'')+'>'+label+(at?'<small>'+numeral(at)+'</small>':'')+'</button>';
 };
 const numbers=Array.from({length:36},(_,i)=>i+1).map(n=>cell('Straight up',n,redNums.includes(n)?'red-pocket':'black-pocket')).join('');
 return '<div class="bet-grid" aria-label="Inside bets"><div class="zeros">'+cell('Straight up',0,'zero')+(id==='american'?cell('Straight up','00','zero'):'')+'</div><div class="numbers">'+numbers+'</div></div><div class="outside">'+roulettePicks.slice(0,-1).map(p=>cell(p,null,p==='Red'?'red-pocket':p==='Black'?'black-pocket':'')).join('')+'</div>';
}
export function payStrip(g){
 const rows=g.id==='royal'?[['7 7 7','40×'],['Other triple','12×'],['Any pair','2×']]:g.id==='fruit'?[[symbols.fruit[0]+' ×3','40×'],['Other triple','12×'],['Left cherries','2–4×']]:[['Three wilds','40×'],['Matching line','5×']];
 return '<div class="paystrip">'+rows.map(([a,b])=>'<span>'+a+'<b>'+b+'</b></span>').join('')+'</div>';
}
export function receipt(r){
 const payout=r.payout??Math.round((r.net+r.spent)*100)/100;
 return '<div class="receipt"><span>Wagered<b>'+numeral(r.spent)+'</b></span><span>Returned<b>'+numeral(payout)+'</b></span><span>Net<b class="'+(r.net>0?'win':r.net<0?'loss':'')+'">'+(r.net>0?'+':'')+numeral(r.net)+'</b></span></div>';
}
