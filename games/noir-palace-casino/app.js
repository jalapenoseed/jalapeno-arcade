import {isWheel,rack,bettingLayout,ticketTotal,receipt,payStrip} from './table-layout.js';
import {fresh,bets,options,start,act,streetName,isStud,symbols,upgradeRound} from './play.js';
import {games,findGame,featured} from './catalog.js';
import {bj,rank,face,redNums,baccarat} from './engine.js';
import {wheel,reels,dice} from './visuals.js';
import {getRules} from './rules.js';
const $=s=>document.querySelector(s);
const paths={Lobby:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',Favorites:'<path d="M12 20.2 4.6 13C-1 7.3 6.4.1 12 7c5.6-6.9 13 .3 7.4 6Z"/>',History:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',Slots:'<rect x="2" y="6" width="18" height="13" rx="3"/><path d="M6 10h2l-1.5 5m4-5h2L11 15m4-5h2l-1.5 5M20 13h2V5"/>',Poker:'<path d="M12 2c-2 3.5-8 6.7-8 11 0 4 5.6 6 8 1 2.4 5 8 3 8-1 0-4.3-6-7.5-8-11Z"/><path d="m12 15-2.5 6h5L12 15"/>',Tables:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="m5.5 5.5 4.3 4.3m4.4 4.4 4.3 4.3m-13 0 4.3-4.3m4.4-4.4 4.3-4.3"/>',Dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 7.5h.1m4.4 4.5h.1m4.4 4.5h.1" stroke-width="3"/>','Video poker':'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8m-4-3v3m0-13 2.5 3-2.5 3-2.5-3z"/>',volume:'<path d="m3 9 4 0 5-4v14l-5-4H3zm13-1a5 5 0 0 1 0 8m2-11a9 9 0 0 1 0 14"/>',mute:'<path d="m3 9 4 0 5-4v14l-5-4H3zm13 0 5 6m0-6-5 6"/>',spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',play:'<path d="m6 3 14 9-14 9z"/>',close:'<path d="m6 6 12 12m0-12L6 18"/>'};
const icon=n=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">'+paths[n]+'</svg>';
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
let state=fresh();try{const x=JSON.parse(localStorage.getItem('noir-palace-v1'));if(x?.version===1&&Number.isFinite(x.balance))state=x;}catch{}
Object.values(state.rounds||{}).forEach(upgradeRound);
let ticket=[],reveal=null,revealTimer;
let nav='Lobby',filter='All games',hero=0,current=null,wager=25,pick='',num=0,rulesOpen=false,timer,audio;
const rnow=()=>state.rounds[current];
function save(){try{localStorage.setItem('noir-palace-v1',JSON.stringify(state));}catch{toast('Device storage unavailable. This session is temporary.');}}
function toast(t){clearTimeout(timer);$('#notice').textContent=t;$('#notice').className='show';timer=setTimeout(()=>$('#notice').className='',1900);}
function tone(kind){if(!state.sound)return;try{audio||=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const t=audio.currentTime;const f=kind==='win'?[440,554,660]:kind==='deal'?[310,380]:[245];f.forEach((hz,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t+i*.07);g.gain.exponentialRampToValueAtTime(.055,t+i*.07+.014);g.gain.exponentialRampToValueAtTime(.0001,t+i*.07+.13);o.connect(g);g.connect(audio.destination);o.start(t+i*.07);o.stop(t+i*.07+.14);});}catch{}}
function updateHeader(){$('#balance').textContent=fmt(state.balance);$('#sound').innerHTML=icon(state.sound?'volume':'mute');$('#sound').setAttribute('aria-label',state.sound?'Mute sound':'Enable sound');document.querySelectorAll('nav').forEach(n=>n.innerHTML=['Lobby','Favorites','History'].map(x=>'<button class="navitem '+(x===nav?'active':'')+'" data-nav="'+x+'">'+icon(x)+x+'</button>').join(''));}
function renderHero(){const f=featured[hero];return '<section class="hero"><img class="heroimg" alt="" src="./art/'+f.art+'.webp"><div class="herocontent"><div class="eyebrow">'+icon('spark')+f.tag+'</div><h1>'+f.a+' <em>'+f.b+'</em></h1><p>'+(hero===0?'Triple sevens return 40× your stake.':f.copy)+'</p><button class="cta" data-open="'+f.id+'">'+icon('play')+'Play now</button></div><div class="dots">'+featured.map((_,i)=>'<button class="dot '+(hero===i?'active':'')+'" data-hero="'+i+'" aria-label="Featured game '+(i+1)+'"></button>').join('')+'</div><div class="heronum">0'+(hero+1)+' <span>/ 03</span></div></section>';}
function tiles(list){return '<div class="grid">'+list.map(g=>{const fav=state.favorites.includes(g.id);return '<article class="tile"><img class="tileimg" loading="lazy" alt="" src="./art/'+g.art+'.webp"><button class="tileopen" data-open="'+g.id+'"><span class="catlabel">'+g.group+'</span><h3>'+g.name+'</h3><small class="variant">'+(state.rounds[g.id]&&state.rounds[g.id].phase!=='done'?'Resume round':g.sub)+'</small></button><button class="fav '+(fav?'on':'')+'" data-fav="'+g.id+'" aria-label="'+(fav?'Unfavorite ':'Favorite ')+g.name+'" aria-pressed="'+fav+'">'+icon('Favorites')+'</button></article>';}).join('')+'</div>';}
function render(){
 updateHeader();let html='';
 if(nav==='Lobby'){
 let list=games.filter(g=>filter==='All games'||g.group===filter);
 html=renderHero()+'<section class="section"><div class="titleline"><h2>Casino floor</h2><span class="count">'+list.length+' games</span></div><div class="filters" aria-label="Game categories">'+['All games','Slots','Poker','Tables','Dice','Video poker'].map(v=>'<button class="filter '+(v===filter?'active':'')+'" data-filter="'+v+'" aria-pressed="'+(v===filter)+'">'+icon(v==='All games'?'Lobby':v)+v+'</button>').join('')+'</div>'+tiles(list)+'</section>';
 }else if(nav==='Favorites'){let list=games.filter(x=>state.favorites.includes(x.id));html='<div class="pagehead"><h1>Favorites</h1></div>'+(list.length?tiles(list):'<div class="empty"><h3>Your favorite tables live here</h3><p>Tap the heart on a game to save it.</p><button class="primary" data-nav="Lobby">Explore games</button></div>');}
 else{html='<div class="pagehead"><h1>Play history</h1><p>Your last 100 completed rounds.</p></div>'+(state.history.length?state.history.map(h=>{let g=findGame(h.id);return '<div class="historyrow"><img alt="" src="./art/'+g.art+'.webp"><div>'+g.name+'<small>'+new Date(h.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'</small></div><strong class="'+(h.net>0?'win':h.net<0?'loss':'')+'">'+(h.net>0?'+':'')+fmt(h.net)+'</strong></div>';}).join(''):'<div class="empty">Your first completed round will appear here.</div>');}
 $('#main').innerHTML=html+'<footer>Play chips only · No cash value</footer>';
}
function chipDisplay(){return '<span class="wallet"><i class="coin">♠</i><strong>'+fmt(state.balance)+'</strong></span>';}
function card(c,idx,select,r){if(c==='?')return '<span class="card back" aria-label="Face-down card"></span>';
 const tag=select?'button':'span',sel=r?.selected?.includes(idx),suit={'♠':'spades','♥':'hearts','♦':'diamonds','♣':'clubs'}[c[1]];
 return '<'+tag+' '+(select?'data-act="select" data-index="'+idx+'" aria-pressed="'+!!sel+'" ':'')+'aria-label="'+face(rank(c))+' of '+suit+'" class="card '+('♥♦'.includes(c[1])?'red ':'')+(select&&sel?'selected':'')+'">'+face(rank(c))+'<i>'+c[1]+'</i>'+(select?'<small class="cardflag">'+(r.phase==='hold'?(sel?'HELD':'HOLD'):(sel?'OUT':'KEEP'))+'</small>':'')+'</'+tag+'>';}
const hand=(label,cs,select=false,r=null)=>'<span class="minor">'+label+'</span><div class="hand">'+cs.map((c,i)=>card(c,i,select,r)).join('')+'</div>';
const btn=(action,label,primary=false,disabled=false)=>'<button class="'+(primary?'primary':'secondary')+'" data-act="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function surface(g,r){
 if(!r&&g.group==='Slots')return reels(g.id)+payStrip(g);
 if(isWheel(g.id)){
  const recent=state.history.filter(h=>h.id===g.id&&h.number!==undefined).slice(reveal?1:0,reveal?5:4);
  const pending=!!reveal,number=r?.number;
  const detail=pending?'Spinning…':number===undefined?'Bets open':number+' '+(Number(number)===0?'green':redNums.includes(number)?'red':'black');
  return '<div class="felt wheel-stage">'+wheel(g.id,number,pending)+'<div class="wheel-readout"><small>'+ (r?'Last spin':'Wheel')+'</small><strong>'+detail+'</strong>'+(r&&!pending?'<div>'+((r.net>=0?'+':'')+fmt(r.net))+' chips</div>':'')+(recent.length?'<small>Last pockets</small><div class="recent">'+recent.map(h=>'<span>'+h.number+'</span>').join('')+'</div>':'')+'</div></div>';
 }
 if(!r&&g.group==='Dice')return '<div class="felt">'+dice(g.id==='sicbo'?[2,4,6]:[3,5])+'</div>';
 if(!r){
  const deal=g.id==='blackjack'?'Dealer stands on 17':g.id==='baccarat'?'Player · Banker · Tie':g.id==='war'?'High card wins':g.group==='Video poker'?'Five cards · One draw':g.sub;
  return '<div class="felt ready-felt"><div class="shoe" aria-hidden="true"><i></i><i></i><i></i></div><strong>'+deal+'</strong><span>Ready to deal</span></div>';
 }
 const complete=r.phase==='done';let h='';
 if(g.group==='Slots')return reels(g.id,r.reels)+payStrip(g);
 if(g.group==='Dice')h=(g.id==='craps'&&!reveal?'<div class="pointline"><span>PASS LINE</span><strong>'+(r.point?'POINT '+r.point:'COME-OUT')+'</strong></div>':'')+'<div class="minor">'+r.pick+(r.pick==='Exact total'?' '+r.num:'')+'</div>'+dice(r.dice)+(reveal?'':'<strong>Total '+r.dice.reduce((a,b)=>a+b,0)+'</strong>');
 if(g.group==='Poker'){const status=streetName(r);h='<div class="statline"><span>'+status+'</span><span>Pot '+fmt(r.pot)+'</span></div>'+hand('House',r.bot.map((c,i)=>r.reveal||isStud(r.mode)&&i>=2&&i<=5?c:'?'));
 if(r.board.length)h+=hand('Community cards',r.board);
 h+=hand('Your hand',r.hand,['draw','discard'].includes(r.phase),r);}
 if(g.group==='Video poker')h=hand(r.phase==='hold'?'Tap to hold · '+r.selected.length+' held':'Final hand',r.hand,r.phase==='hold',r);
 if(g.id==='blackjack')h=hand('Dealer · '+(complete?bj(r.dealer):bj(r.dealer.slice(0,1))),r.dealer.map((c,i)=>i===1&&!complete?'?':c))+r.hands.map((x,i)=>hand((r.hands.length>1?'Hand '+(i+1):'You')+' · '+bj(x.cards)+(r.hands.length>1&&!complete&&i===r.index?' · Playing':''),x.cards)).join('');
 if(['baccarat','war'].includes(g.id))h=hand(g.id==='baccarat'?'Banker · '+baccarat(r.dealer):'Dealer',r.dealer)+hand(g.id==='baccarat'?'Player · '+baccarat(r.player):'You',r.player);
 return '<div class="felt '+(g.group==='Poker'||g.group==='Tables'?'green':'')+'">'+h+'</div>';
}
function controls(g,r){
 if(reveal)return '<div class="'+(isWheel(g.id)?'wheel-dock ':'')+'dealing" role="status"><i></i>'+reveal.label+'</div>';
 if(!r||r.phase==='done'){
 if(isWheel(g.id)){
  const total=ticketTotal(ticket);
  return '<div class="wheel-dock">'+rack(wager,state.balance-total)+'<div class="ticketsum"><strong>On felt · '+fmt(total)+'</strong><button data-ticket="undo" '+(!ticket.length?'disabled':'')+'>Undo chip</button>'+(r?.ticket?.length&&!ticket.length?'<button data-ticket="repeat" '+(r.spent>state.balance?'disabled':'')+'>Repeat bet</button>':'')+'</div>'+btn('start','Spin wheel',true,!total||total>state.balance)+(state.balance<5?btn('refill','Refill play chips'):'')+'</div>';
 }
 const opts=options(g);if(!opts.includes(pick))pick=opts[0]||'';
 let html=opts.length?'<div class="tags">'+opts.map(p=>'<button class="choice '+(p===pick?'active':'')+'" data-pick="'+p+'">'+p+'</button>').join('')+'</div>':'';
 if(pick==='Straight up'||pick==='Exact total'){const ns=pick==='Exact total'?Array.from({length:14},(_,i)=>i+4):Array.from({length:37},(_,i)=>i).concat(g.id==='american'?['00']:[]);if(!ns.some(n=>String(n)===String(num)))num=ns[0];html+='<label class="number">Choose number <select id="num">'+ns.map(n=>'<option '+(String(n)===String(num)?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';}
 if(state.balance<5)html+=btn('refill','Refill 10,000 play chips',true);
 const label=g.group==='Slots'?'Spin reels':g.group==='Dice'?'Roll dice':g.id==='american'||g.id==='euro'?'Spin wheel':'Deal hand';
 return rack(wager,state.balance)+html+'<div class="bar"><span>Stake <b>'+fmt(wager)+'</b></span>'+btn('start',label,true,wager>state.balance)+'</div>';
 }
 let b='';if(r.id==='blackjack'){const h=r.hands[r.index],fund=state.balance>=h.stake;b=btn('hit','Hit',true)+btn('stand','Stand');if(h.cards.length===2){b+=btn('double','Double',false,!fund);if(r.hands.length===1&&rank(h.cards[0])===rank(h.cards[1]))b+=btn('split','Split',false,!fund);}}
 if(r.phase==='war')b=btn('war','Go to war',true,state.balance<r.wager)+btn('surrender','Surrender');
 if(r.phase==='hold')b=btn('draw','Draw cards',true);
 if(r.phase==='discard')b=btn('discard','Discard selected',true,r.selected.length!==1);
 if(r.phase==='draw')b=btn('draw',r.selected.length?'Replace '+r.selected.length:'Stand pat',true);
 if(r.phase==='bet')b=r.toCall?btn('call','Call '+r.toCall,true,state.balance<r.toCall)+(!r.cpuBet?btn('raise','Raise',false,state.balance<r.wager*2):'')+btn('fold','Fold'):btn('check','Check',true)+btn('bet','Bet '+r.wager,false,state.balance<r.wager)+btn('fold','Fold');
 if(r.id==='craps')b=btn('roll','Roll again',true);
 return '<div class="actions">'+b+'</div>';
}
function table(){
 const g=findGame(current),r=rnow(),detail=r?.mode&&g.id==='horse'?' · '+findGame(r.mode).name:'';
 const wheelGame=isWheel(g.id),busy=!!reveal,settled=r?.phase==='done';
 $('#table').classList.toggle('wheel-table',wheelGame);
 const board=wheelGame?bettingLayout(g.id,ticket,wager,state.balance):'';
 const title=busy?'In play':!r?'Place your bet':settled?'Round settled':'Your move';
 const result=busy?'':r?'<div class="result" role="status">'+r.note+'</div>':'';
 const help=wheelGame?'Pick a chip, then tap one or more bets.':g.group==='Video poker'?'Deal five cards. Tap the cards you want to keep.':g.group==='Slots'?'Choose a chip and spin the reels.':g.group==='Poker'?'Both players ante one stake to deal.':'Choose your stake to play.';
 const balance=busy?reveal.balance:state.balance;
 $('#tablebody').innerHTML='<div class="tablehead"><div><span class="catlabel">'+g.group+detail+'</span><h2>'+g.name+'</h2></div><span class="bank"><small>Play chips</small><b>'+fmt(balance)+'</b></span><button class="close" data-close aria-label="Back to lobby">'+icon('close')+'</button></div><div class="tableinner floor-layout"><section class="arena '+(busy?'motion':'')+'">'+surface(g,r)+board+'</section><section class="station"><div class="roundstate">'+title+'</div>'+result+(settled&&!busy?receipt(r):!busy&&r?'<div class="livebet">In play <b>'+fmt(r.spent)+' chips</b></div>':'')+(!r?'<p class="tablehelp">'+help+'</p>':'')+controls(g,r)+'<details class="rule" '+(rulesOpen?'open':'')+'><summary>Rules &amp; payouts</summary><p>'+getRules(g.id,r?.mode)+'</p></details></section></div>';
 $('#tablebody details').ontoggle=e=>{if(e.target.isConnected)rulesOpen=e.target.open;};
}
function openGame(id){
 ticket=[];current=id;const old=rnow();wager=old?.wager||bets.filter(v=>v<=state.balance&&v<=25).pop()||5;pick=old?.pick||'';num=old?.num??0;rulesOpen=false;table();$('#table').showModal();$('#table').scrollTop=0;
}
function closeGame(){clearTimeout(revealTimer);reveal=null;ticket=[];$('#table').close();current=null;render();}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b){if(e.target===$('#table')){const a=e.target.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)closeGame();}return;}
 const d=b.dataset;
 if(d.nav){nav=d.nav;render();window.scrollTo(0,0);}
 else if(d.hero!==undefined){hero=Number(d.hero);render();}
 else if(d.filter){filter=d.filter;render();document.querySelector('.filter.active')?.scrollIntoView({block:'nearest',inline:'nearest'});}
 else if(d.open)openGame(d.open);
 else if(d.fav){state.favorites=state.favorites.includes(d.fav)?state.favorites.filter(i=>i!==d.fav):[...state.favorites,d.fav];save();render();}
 else if(b.id==='sound'){state.sound=!state.sound;save();updateHeader();tone('deal');}
 else if('close' in d)closeGame();
 else if(d.chip){if(!reveal){wager=Number(d.chip);table();}}
 else if(d.place){if(!reveal&&ticket.length<100&&ticketTotal(ticket)+wager<=state.balance){ticket.push({pick:d.place,num:d.pocket??0,amount:wager});table();}}
 else if(d.ticket){if(reveal)return;if(d.ticket==='undo')ticket.pop();else if(d.ticket==='repeat'&&!ticket.length&&rnow()?.spent<=state.balance)ticket=rnow().ticket.map(b=>({...b}));table();}
 else if(d.pick){pick=d.pick;table();}
 else if(d.act){
  if(reveal)return;
  const g=findGame(current),instant=d.act==='start'||d.act==='roll';
  if(d.act==='refill'){if(state.balance<5)state.balance+=10000;}
  else if(d.act==='start'){
   if(!start(state,current,wager,pick,num,isWheel(current)?ticket:null))return;
   ticket=[];
  }else act(state,rnow(),d.act,d.index===undefined?null:Number(d.index));
  const r=rnow();
  if(instant&&(isWheel(current)||g.group==='Slots'||g.group==='Dice')){
   const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?120:g.group==='Dice'?600:g.group==='Slots'?980:1050;
   reveal={balance:state.balance-(r.payout||0),label:g.group==='Dice'?'Rolling dice…':g.group==='Slots'?'Reels spinning…':'Wheel spinning…'};
   revealTimer=setTimeout(()=>{reveal=null;table();updateHeader();tone(r.net>0?'win':'deal')},duration);
  }
  save();table();if(!reveal)updateHeader();
  if(d.act==='select')document.querySelector('[data-index="'+d.index+'"]')?.focus({preventScroll:true});
  else if(!reveal){tone(r?.net>0?'win':'deal');document.querySelector('.arena .felt')?.classList.add('motion');}
 }
});
document.addEventListener('change',e=>{if(e.target.id==='stake'){wager=Number(e.target.value);table();}if(e.target.id==='num')num=e.target.value;});
$('#table').addEventListener('cancel',e=>{e.preventDefault();closeGame();});
render();

if (globalThis.CabinetRecords?.circuit) openGame('blackjack');
