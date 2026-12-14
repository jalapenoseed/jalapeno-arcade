const $=id=>document.getElementById(id);
  const fishTypes = [
    { name:"Bluegill", weight:[.2,1.1], color:"#3b6bff", depth:[20,90], fight:.55, base:7, rare:false },
    { name:"Perch", weight:[.4,1.6], color:"#a6d93b", depth:[35,130], fight:.8, base:9, rare:false },
    { name:"Trout", weight:[.7,2.6], color:"#a86a35", depth:[60,230], fight:1.05, base:14, rare:false },
    { name:"Bass", weight:[1.2,5.2], color:"#2e9960", depth:[80,300], fight:1.55, base:20, rare:false },
    { name:"Catfish", weight:[2.0,9.0], color:"#707070", depth:[110,420], fight:2.2, base:26, rare:false },
    { name:"Salmon", weight:[2.5,7.5], color:"#ff7f72", depth:[150,460], fight:2.45, base:35, rare:false },
    { name:"Golden Carp", weight:[5,12], color:"#ffd700", depth:[180,520], fight:3.4, base:105, rare:true },
    { name:"Ancient Boot", weight:[.6,1.8], color:"#4b3427", depth:[10,500], fight:.25, base:3, rare:false }
  ];

  const spots = {
    lake:{name:"Lake", bias:["Bluegill","Perch","Trout","Bass"], bite:1.05, rare:.01, tint:"#138bd7"},
    river:{name:"River", bias:["Trout","Bass","Salmon","Catfish"], bite:1.0, rare:.02, tint:"#0f91c7"},
    dock:{name:"Dock", bias:["Bluegill","Bass","Perch","Ancient Boot"], bite:1.15, rare:.005, tint:"#1688bd"},
    swamp:{name:"Swamp", bias:["Catfish","Bass","Bluegill","Ancient Boot"], bite:1.25, rare:.015, tint:"#226b55"},
    ice:{name:"Ice Hole", bias:["Perch","Trout","Salmon"], bite:.82, rare:.035, tint:"#6cc8e8"}
  };

  const weatherData = {
    Clear:{bite:1, wind:5, waves:5, sky:["#8adeff","#2d83b8"]},
    Cloudy:{bite:1.08, wind:10, waves:8, sky:["#b8c9d6","#557085"]},
    Rainy:{bite:1.3, wind:15, waves:12, sky:["#5e91b3","#28455e"]},
    Windy:{bite:.9, wind:22, waves:16, sky:["#a9dbef","#426c86"]},
    Stormy:{bite:1.45, wind:30, waves:22, sky:["#344c5c","#111f2a"]}
  };
  const seasons = {
    Spring:{bite:1.1, rare:.02}, Summer:{bite:1, rare:.01}, Fall:{bite:1.2, rare:.03}, Winter:{bite:.82, rare:.015}
  };

  const equipment = {
    rods:{
      starter:{name:"Starter Rod", owned:true, equipped:true, power:1, durability:1, cost:0, desc:"Basic but reliable."},
      cedar:{name:"Cedar Rod", owned:false, equipped:false, power:1.18, durability:1.25, cost:160, desc:"Better flex and durability."},
      graphite:{name:"Graphite Rod", owned:false, equipped:false, power:1.42, durability:1.55, cost:420, desc:"Fast, strong, tournament-ready."}
    },
    lines:{
      twine:{name:"Twine Line", owned:true, equipped:true, strength:1, cost:0, desc:"Weak starter line."},
      braid:{name:"Braided Line", owned:false, equipped:false, strength:1.35, cost:120, desc:"Handles tension better."},
      fluorocarbon:{name:"Fluorocarbon", owned:false, equipped:false, strength:1.7, cost:290, desc:"Stealthy and strong."}
    },
    reels:{
      rusty:{name:"Rusty Reel", owned:true, equipped:true, speed:1, cost:0, desc:"It spins. Barely."},
      smooth:{name:"Smooth Reel", owned:false, equipped:false, speed:1.32, cost:145, desc:"Faster retrieve."},
      turbo:{name:"Turbo Reel", owned:false, equipped:false, speed:1.72, cost:360, desc:"Cranks big fish hard."}
    },
    lures:{
      worm:{name:"Worm", owned:true, equipped:true, bite:.04, rare:0, cost:0, desc:"Simple classic bait."},
      spinner:{name:"Spinner", owned:false, equipped:false, bite:.10, rare:.01, cost:95, desc:"More bites."},
      golden:{name:"Golden Lure", owned:false, equipped:false, bite:.08, rare:.055, cost:300, desc:"Tempts rare fish."}
    }
  };

  let state;
  function defaultState(){
    return {
      score:0, credits:75, level:1, xp:0, selectedSpot:"lake", weather:"Clear", season:"Spring", time:0,
      lineLength:0, casting:false, fishBite:false, hooked:false, hookedFish:null,
      reelEffort:0, reelTarget:100, tension:0, rodHealth:100, rodsOwned:1, caught:[], leaderboard:[],
      gyro:false
    };
  }

  function equipped(cat){ return Object.values(equipment[cat]).find(x=>x.equipped); }
  function money(n){ return Math.round(n) + " C"; }
  function rand(a,b){ return a + Math.random()*(b-a); }
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }

  function save(){
    try{ localStorage.setItem("fishingFrenzyDeluxeState", JSON.stringify({state, equipment})); }catch{ log('Storage full or disabled. This trip will not save.') }
  }
  function load(){
    try{
      const saved = JSON.parse(localStorage.getItem("fishingFrenzyDeluxeState")||"null");
      state = saved?.state ? {...defaultState(), ...saved.state} : defaultState();
      if(saved?.equipment){
        for(const cat in equipment) for(const key in equipment[cat]) Object.assign(equipment[cat][key], saved.equipment[cat]?.[key] || {});
      }
    }catch{ state = defaultState(); }
  }

  function chooseFish(accuracy=0){
    const spot=spots[state.selectedSpot], lure=equipped("lures"), season=seasons[state.season];
    const rareChance = spot.rare + accuracy*.024 + lure.rare + season.rare + state.level*.002;
    let pool = fishTypes.filter(f => spot.bias.includes(f.name));
    const nearBank=aim<.31 || aim>.69;
    const targetDepth=castRange*(nearBank?3:7);
    const local=pool.filter(f=>targetDepth>=f.depth[0] && targetDepth<=f.depth[1]);
    if(local.length && Math.random()<.85) pool=local;
    if(Math.random()<rareChance) pool = fishTypes.filter(f=>f.rare);
    if(!pool.length) pool = fishTypes;
    let f = {...pool[Math.floor(Math.random()*pool.length)]};
    f.weightKg = +(rand(f.weight[0]+accuracy*.24*(f.weight[1]-f.weight[0]), f.weight[1]) * (1 + state.level*.035)).toFixed(2);
    f.value = Math.max(1, Math.round(f.base * f.weightKg * (f.rare?1.7:1)));
    f.currentFight = f.fight;
    f.id = Date.now()+Math.random();
    return f;
  }

  function sellFish(id){
    const idx = state.caught.findIndex(f=>String(f.id)===String(id));
    if(idx<0) return;
    const fish=state.caught.splice(idx,1)[0];
    state.credits += fish.value;
    log(`Sold ${fish.name} for ${money(fish.value)}.`);
    beep("sell"); renderBackpack(); renderShop(); updateUI(); save();
  }

  function buy(category,key){
    const item = equipment[category][key];
    if(item.owned) return;
    if(state.credits < item.cost){ beep("bad"); return log("Not enough credits."); }
    state.credits -= item.cost; item.owned=true;
    equip(category,key);
    log(`Bought and equipped ${item.name}.`);
    beep("buy"); renderShop(); renderBackpack(); updateUI(); save();
  }
  function equip(category,key){
    const item=equipment[category][key];
    if(!item.owned) return;
    Object.values(equipment[category]).forEach(x=>x.equipped=false);
    item.equipped=true;
    log(`Equipped ${item.name}.`);
    renderBackpack(); updateUI(); save();
  }
  function repair(){
    const cost = Math.ceil((100-state.rodHealth)*.75);
    if(state.rodHealth>=100) return log("Rod already fully repaired.");
    if(state.credits<cost){ beep("bad"); return log("Not enough credits to repair."); }
    state.credits-=cost; state.rodHealth=100; log(`Repaired rod for ${money(cost)}.`); beep("buy"); renderShop(); renderBackpack(); updateUI(); save();
  }
  function buySpare(){
    const cost=125*state.rodsOwned;
    if(state.rodsOwned>=3) return log("Maximum spare rods reached.");
    if(state.credits<cost){ beep("bad"); return log("Not enough credits for a spare rod."); }
    state.credits-=cost; state.rodsOwned++; log(`Bought spare rod. Rods owned: ${state.rodsOwned}.`); beep("buy"); renderShop(); renderBackpack(); updateUI(); save();
  }

  window.sellFish = sellFish; window.buy = buy; window.equip = equip; window.repair = repair; window.buySpare = buySpare;
  window.newGame = () => { localStorage.removeItem("fishingFrenzyDeluxeState"); location.reload(); };

  function renderBackpack(){
    const cats = [["rods","Rods"],["lines","Lines"],["reels","Reels"],["lures","Lures"]];
    const fishHtml = state.caught.length ? state.caught.map(f=>`
      <div class="fish-entry">
        <div class="fish-icon" style="background:${f.color};color:${f.color}"></div>
        <div><b>${f.rare?"⭐ ":""}${f.name}</b><div class="mini">${f.weight}kg · ${money(f.value)}</div></div>
        <button class="sellbtn" onclick="sellFish('${f.id}')">Sell</button>
      </div>`).join("") : `<p class="mini">No fish yet. Go get bit.</p>`;

    const equipHtml = cats.map(([cat,title])=>`
      <div class="card"><h3>${title}</h3>
        ${Object.entries(equipment[cat]).map(([key,item])=>`
          <div class="equip-entry">
            <div>🎣</div>
            <div><b>${item.name}</b><div class="mini">${item.desc || ""}${item.owned?"":" · Not owned"}</div></div>
            <button class="equipbtn ${item.equipped?"on":"off"}" ${!item.owned?"disabled":""} onclick="equip('${cat}','${key}')">${item.equipped?"Equipped":"Equip"}</button>
          </div>`).join("")}
      </div>`).join("");

    const leaders = state.leaderboard.length ? state.leaderboard.map((f,i)=>`<div class="mini">${i+1}. ${f.name} — ${f.weight}kg</div>`).join("") : `<p class="mini">No records yet.</p>`;
    bagContent.innerHTML = `
      <div class="card"><h3>Wallet & Rod</h3><div><b>${money(state.credits)}</b> · Rod Health <b>${Math.round(state.rodHealth)}%</b> · Rods <b>${state.rodsOwned}</b></div></div>
      <div class="card"><h3>Caught Fish</h3>${fishHtml}</div>
      ${equipHtml}
      <div class="card"><h3>Leaderboard</h3>${leaders}</div>`;
  }

  function renderShop(){
    const cats = [["rods","Rods"],["lines","Fishing Line"],["reels","Reels"],["lures","Lures"]];
    const repairCost = Math.ceil((100-state.rodHealth)*.75);
    shopContent.innerHTML = `
      <div class="card"><h3>Credits</h3><b>${money(state.credits)}</b></div>
      <div class="card"><h3>Maintenance</h3>
        <div class="shop-entry"><div>🔧</div><div><b>Repair Rod</b><div class="mini">Current health ${Math.round(state.rodHealth)}%</div></div><button class="buybtn" onclick="repair()" ${state.rodHealth>=100||state.credits<repairCost?"disabled":""}>${money(repairCost)}</button></div>
        <div class="shop-entry"><div>🎣</div><div><b>Spare Rod</b><div class="mini">Own ${state.rodsOwned}/3</div></div><button class="buybtn" onclick="buySpare()" ${state.rodsOwned>=3||state.credits<125*state.rodsOwned?"disabled":""}>${money(125*state.rodsOwned)}</button></div>
      </div>
      ${cats.map(([cat,title])=>`
        <div class="card"><h3>${title}</h3>
          ${Object.entries(equipment[cat]).map(([key,item])=>`
            <div class="shop-entry">
              <div>${cat==="lures"?"🪱":"🎣"}</div>
              <div><b>${item.name}</b><div class="mini">${item.desc || ""}</div></div>
              ${item.owned ? `<button class="buybtn" disabled>Owned</button>` : `<button class="buybtn" onclick="buy('${cat}','${key}')" ${state.credits<item.cost?"disabled":""}>${money(item.cost)}</button>`}
            </div>`).join("")}
        </div>`).join("")}`;
  }
