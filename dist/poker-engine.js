/* Pure no-limit Hold'em tournament engine; no network or real-money operations. */
(function(root){
const styles={
 balanced:{label:'Balanced',description:'Plays a mix of hands, calls selectively, and raises for value with occasional bluffs.',discipline:.18,raiseAt:.7,bluff:.07,size:.55,noise:.23},
 tight:{label:'Tight player',description:'Waits for stronger cards, folds marginal hands, and raises with strong holdings.',discipline:.34,raiseAt:.78,bluff:.02,size:.6,noise:.12},
 calling_station:{label:'Calling station',description:'Calls frequently, folds less often, and rarely raises or bluffs.',discipline:-.08,raiseAt:.96,bluff:.005,size:.4,noise:.12},
 grinder:{label:'Grinder',description:'Selective and consistent, with measured value bets and fewer speculative calls.',discipline:.25,raiseAt:.66,bluff:.035,size:.45,noise:.08},
 aggressor:{label:'Aggressor',description:'Bets and raises more often, applies pressure, and uses larger bets.',discipline:.12,raiseAt:.5,bluff:.18,size:.85,noise:.2},
 fish:{label:'Fish',description:'Plays too many hands and makes inconsistent calls and bet sizes.',discipline:-.04,raiseAt:.69,bluff:.1,size:.4,noise:.6},
 maniac:{label:'Maniac',description:'Very loose and aggressive, with frequent bluffs and oversized raises.',discipline:-.08,raiseAt:.38,bluff:.32,size:1.2,noise:.35},
 rock:{label:'Rock',description:'Extremely cautious; folds often and generally raises only very strong hands.',discipline:.43,raiseAt:.88,bluff:0,size:.55,noise:.06}
};
function profileBehavior(player){
 const source={style:player.style||'',description:player.description||'',achievements:player.achievements||''};
 const text=(source.style+' '+source.description).toLowerCase(),notes=[];
 const result={kind:'player-profile',label:'Personal profile',discipline:.18,raiseAt:.7,bluff:.07,size:.55,noise:.23,source};
 const apply=(pattern,change,note)=>{if(pattern.test(text)){for(const [key,value] of Object.entries(change))result[key]+=value;notes.push(note)}};
 apply(/tight|selective|patient|cautious|strong hands|premium hands/,{discipline:.13,raiseAt:.05,noise:-.04},'Waits for stronger hands');
 apply(/loose|wide range|many hands/,{discipline:-.13},'Enters more hands');
 apply(/passive|rarely raises|avoids raising|not aggressive/,{raiseAt:.16,size:-.1},'Raises less often');
 const aggressive=text.replace(/not aggressive|rarely aggressive|never aggressive/g,'');
 if(/aggress|applies pressure|frequent raises|raises often/.test(aggressive)){result.raiseAt-=.14;result.size+=.15;notes.push('Raises more often and uses larger bets')}
 apply(/calls often|calls frequently|calling station|rarely folds|likes to call/,{discipline:-.12,raiseAt:.12},'Calls more readily');
 if(/never bluffs|rarely bluffs|does not bluff|avoids bluff/.test(text)){result.bluff=.005;notes.push('Very few bluffs')}else apply(/bluffs often|frequent bluff|likes to bluff|bluffing|bluffer/,{bluff:.12},'More frequent bluff attempts');
 apply(/small bets|small raises|small pots/,{size:-.15},'Prefers smaller bets');
 apply(/large bets|big bets|large raises|big raises/,{size:.2},'Prefers larger bets');
 apply(/consistent|disciplined|grinder|experienced/,{noise:-.08},'More consistent decisions');
 apply(/beginner|inconsistent|erratic/,{noise:.2},'More varied decisions');
 // Results describe experience, not a specific betting tendency.
 if(/winner|won|champion|final table|cash(?:ed|es)|title|trophy/i.test(source.achievements)&&!/no (?:wins|titles|achievements)|never (?:won|cashed)/i.test(source.achievements)){result.noise-=.03;notes.push('Recorded results modestly reduce decision variability')}
 for(const [k,lo,hi] of [['discipline',-.08,.43],['raiseAt',.38,.96],['bluff',0,.25],['size',.3,1.05],['noise',.06,.6]])result[k]=Math.max(lo,Math.min(hi,result[k]));
 result.description=notes.length?notes.join(' · '):'No recognizable playing tendencies in this profile yet; conservative baseline behavior.';
 return result;
}
function styleFor(value){if(value&&typeof value==='object'&&value.kind==='player-profile')return value;return styles[value]||styles[['tight','balanced','aggressor'][Number(value)]]||styles.balanced}
const rankName=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
function compare(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){let d=(a[i]||0)-(b[i]||0);if(d)return d}return 0}
function five(cards){const ranks=cards.map(c=>c%13+2).sort((a,b)=>b-a),flush=cards.every(c=>Math.floor(c/13)===Math.floor(cards[0]/13)),unique=[...new Set(ranks)];if(unique[0]===14)unique.push(1);let straight=0;for(let i=0;i<=unique.length-5;i++)if(unique[i]-unique[i+4]===4){straight=unique[i];break}const counts={};for(const r of ranks)counts[r]=(counts[r]||0)+1;const groups=Object.entries(counts).map(([r,n])=>[n,+r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);if(flush&&straight)return[8,straight];if(groups[0][0]===4)return[7,groups[0][1],groups[1][1]];if(groups[0][0]===3&&groups[1][0]===2)return[6,groups[0][1],groups[1][1]];if(flush)return[5,...ranks];if(straight)return[4,straight];if(groups[0][0]===3)return[3,groups[0][1],...groups.slice(1).map(g=>g[1])];if(groups[0][0]===2&&groups[1][0]===2)return[2,...groups.slice(0,2).map(g=>g[1]),groups[2][1]];if(groups[0][0]===2)return[1,groups[0][1],...groups.slice(1).map(g=>g[1])];return[0,...ranks]}
function evaluate(cards){let best=null;for(let a=0;a<cards.length-4;a++)for(let b=a+1;b<cards.length-3;b++)for(let c=b+1;c<cards.length-2;c++)for(let d=c+1;d<cards.length-1;d++)for(let e=d+1;e<cards.length;e++){const v=five([cards[a],cards[b],cards[c],cards[d],cards[e]]);if(!best||compare(v,best)>0)best=v}return best}
function shuffle(){const a=Array.from({length:52},(_,i)=>i);for(let i=51;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
class Engine{
 constructor(count,stack){this.players=Array.from({length:count},(_,i)=>({id:i,name:i===0?'You':['Avery','Blake','Casey','Drew','Emery','Finley','Harper','Jordan'][i-1],chips:stack,style:(i%3),cards:[],out:false,folded:false,bet:0,total:0}));this.dealer=-1;this.hand=0;this.phase='idle';this.log=[];this.totalChips=count*stack;this.pending=[];this.actor=-1;this.board=[];this.result='';this.finishOrder=[];}
 static restore(data){return Object.assign(Object.create(Engine.prototype),data)}
 note(s){this.log.unshift(s);this.log=this.log.slice(0,12)}
 nextSeat(from,test){for(let n=1;n<=this.players.length;n++){const i=(from+n+this.players.length)%this.players.length;if(test(this.players[i]))return i}return -1}
 pay(p,n,street=true){n=Math.max(0,Math.min(p.chips,Math.floor(n)));p.chips-=n;p.total+=n;if(street)p.bet+=n;return n}
 live(){return this.players.filter(p=>!p.out&&!p.folded)}
 start(level){if(this.players.filter(p=>p.chips>0).length<2){this.phase='complete';return}this.hand++;this.blind={...level};this.phase='preflop';this.board=[];this.deck=shuffle();this.result='';this.awards=[];this.reveal=false;this.actedAt={};this.streetRaises=0;for(const p of this.players){p.out=p.chips<=0;p.folded=p.out;p.bet=0;p.total=0;p.cards=p.out?[]:[this.deck.pop(),this.deck.pop()];p.last='';p.startChips=p.chips}this.dealer=this.nextSeat(this.dealer,p=>!p.out);const heads=this.live().length===2;this.sbSeat=heads?this.dealer:this.nextSeat(this.dealer,p=>!p.out);this.bbSeat=this.nextSeat(this.sbSeat,p=>!p.out);this.pay(this.players[this.sbSeat],level.sb);this.pay(this.players[this.bbSeat],level.bb);if(level.ante)this.pay(this.players[this.bbSeat],level.ante,false);this.currentBet=level.bb;this.minRaise=level.bb;this.pending=this.live().filter(p=>p.chips>0).map(p=>p.id);this.note('Hand '+this.hand+' · '+level.sb+' / '+level.bb);this.advance(this.bbSeat)}
 options(id=this.actor){const p=this.players[id];if(!p)return{};const call=Math.min(p.chips,Math.max(0,this.currentBet-p.bet));const max=p.bet+p.chips;const allowed=this.actedAt[id]===undefined||this.currentBet-this.actedAt[id]>=this.minRaise;return{call,max,min:this.currentBet+this.minRaise,canRaise:allowed&&max>this.currentBet&&this.live().some(q=>q.id!==id&&q.chips>0)}}
 act(type,target){const p=this.players[this.actor];if(!p||!this.pending.includes(p.id))throw Error('No action due');const o=this.options();if(type==='fold'){p.folded=true;p.last='Fold';this.note(p.name+' folds')}else if(type==='call'){const n=this.pay(p,o.call);p.last=n?'Call '+n:'Check';this.note(p.name+' '+(n?'calls '+n:'checks'));this.actedAt[p.id]=this.currentBet}else if(type==='raise'){target=Math.floor(target);if(!o.canRaise||!Number.isFinite(target)||target>o.max||target<=this.currentBet||(target<o.min&&target!==o.max))throw Error('Invalid raise');this.streetRaises=(this.streetRaises||0)+1;const increase=target-this.currentBet;this.pay(p,target-p.bet);if(increase>=this.minRaise)this.minRaise=increase;this.currentBet=target;this.actedAt[p.id]=target;this.pending=this.live().filter(q=>q.id!==p.id&&q.chips>0&&q.bet<this.currentBet).map(q=>q.id);p.last='Raise to '+target;this.note(p.name+' raises to '+target)}else throw Error('Unknown action');this.pending=this.pending.filter(id=>id!==p.id);this.advance(p.id)}
 advance(after){if(this.live().length===1){const p=this.live()[0],pot=this.players.reduce((s,q)=>s+q.total,0);p.chips+=pot;this.awards=[{id:p.id,amount:pot}];this.result=p.name+' wins '+pot+' uncontested';this.finish();return}this.pending=this.pending.filter(id=>{const p=this.players[id];return !p.folded&&!p.out&&p.chips>0});const actionable=this.live().filter(p=>p.chips>0);if(actionable.length<=1&&actionable.every(p=>p.bet>=this.currentBet||!this.pending.includes(p.id)))this.pending=[];if(this.pending.length){this.actor=this.nextSeat(after,p=>this.pending.includes(p.id));return}this.actor=-1;if(this.phase==='river'){this.showdown();return}if(actionable.length<=1){while(this.board.length<5)this.board.push(this.deck.pop());this.showdown();return}this.phase=this.phase==='preflop'?'flop':this.phase==='flop'?'turn':'river';for(let i=0;i<(this.phase==='flop'?3:1);i++)this.board.push(this.deck.pop());for(const p of this.players)p.bet=0;this.currentBet=0;this.minRaise=this.blind.bb;this.actedAt={};this.streetRaises=0;this.pending=actionable.map(p=>p.id);this.actor=this.nextSeat(this.dealer,p=>this.pending.includes(p.id));}
 showdown(){this.reveal=true;const active=this.live();const scores=Object.fromEntries(active.map(p=>[p.id,evaluate([...p.cards,...this.board])]));const levels=[...new Set(this.players.map(p=>p.total).filter(n=>n>0))].sort((a,b)=>a-b);let previous=0;const winnings={};for(const cap of levels){const contributors=this.players.filter(p=>p.total>=cap),amount=(cap-previous)*contributors.length;previous=cap;const eligible=contributors.filter(p=>!p.folded&&!p.out);if(!eligible.length){for(const p of contributors)p.chips+=amount/contributors.length;continue}let winners=[eligible[0]];for(const p of eligible.slice(1)){const cmp=compare(scores[p.id],scores[winners[0].id]);if(cmp>0)winners=[p];else if(cmp===0)winners.push(p)}winners.sort((a,b)=>((a.id-this.dealer-1+this.players.length)%this.players.length)-((b.id-this.dealer-1+this.players.length)%this.players.length));const each=Math.floor(amount/winners.length),extra=amount%winners.length;winners.forEach((p,i)=>{const n=each+(i<extra?1:0);p.chips+=n;winnings[p.id]=(winnings[p.id]||0)+n})}this.awards=Object.entries(winnings).map(([id,amount])=>({id:+id,amount}));this.result=this.awards.map(w=>this.players[w.id].name+' wins '+w.amount+' ('+rankName[scores[w.id][0]]+')').join(' · ');this.finish()}
 finish(){this.phase='finished';this.actor=-1;this.pending=[];this.note(this.result);const eliminated=this.players.filter(p=>!p.out&&p.chips===0).sort((a,b)=>a.startChips-b.startChips);for(const p of eliminated){p.out=true;this.finishOrder.push(p.id)}if(this.players.filter(p=>!p.out).length===1){this.phase='complete';this.result=this.players.find(p=>!p.out).name+' wins the tournament!';this.note(this.result)}}
 botAction(){
  const p=this.players[this.actor],o=this.options(),profile=styleFor(p.style),bb=this.blind.bb;
  const ranks=p.cards.map(c=>c%13+2),paired=ranks[0]===ranks[1],high=Math.max(...ranks),low=Math.min(...ranks),preflop=this.board.length===0;
  let strength,monster=false;
  if(!preflop){const e=evaluate([...p.cards,...this.board]);strength=[.18,.4,.59,.72,.8,.86,.94,.98,1][e[0]]+(e[1]||0)/220;monster=e[0]>=4;
    // A strong shared board is not a strong private hand.
    if(this.board.length===5&&compare(e,evaluate(this.board))===0){strength=.28;monster=false;}
  }else{strength=paired?.43+high*.025:(high+low)/44+(Math.floor(p.cards[0]/13)===Math.floor(p.cards[1]/13)?.06:0)+(high-low===1?.025:0);monster=paired&&high>=12;}
  const pot=this.players.reduce((s,q)=>s+q.total,0),odds=o.call/(pot+o.call||1),start=p.startChips||p.chips+p.total,depth=(p.chips+p.bet)/bb;
  const score=strength+(Math.random()-.5)*profile.noise*.65,raises=this.streetRaises||0;
  const pressure=o.call/Math.max(1,p.chips),deep=depth>25;
  // Deep-stacked tournaments reward preserving chips: weak holdings do not
  // call escalating raises just because a large multiway pot offers good odds.
  const riskPremium=deep?Math.min(.42,pressure*.7):pressure*.18;
  if(o.call>0&&((!monster&&deep&&o.call>start*.18)||(score<odds+profile.discipline+riskPremium)))return{type:'fold'};
  const mayBluff=Math.random()<profile.bluff*.45&&raises===0;
  const raiseLimit=monster?3:preflop?2:1;
  if(o.canRaise&&raises<raiseLimit&&(score>profile.raiseAt||mayBluff)){
    // Shoves are a short-stack decision, not the default at 100 big blinds.
    if(depth<=12&&score>(preflop?.62:.73))return{type:'raise',target:o.max};
    const fraction=Math.min(.7,Math.max(.3,profile.size));
    let target=preflop?(raises===0?Math.round(bb*(2.2+Math.min(.8,profile.size*.5))):Math.round(this.currentBet*2.5)):this.currentBet+Math.round(Math.max(bb,pot*fraction));
    target=Math.max(o.min,target);
    const budget=deep?Math.floor(start*(monster?.25:.12)):Math.floor(start*.35);
    const totalCost=target-p.bet+p.total;
    if(target<o.max&&totalCost<=budget)return{type:'raise',target};
  }
  return{type:'call'};
 }

}
const api={Engine,evaluate,compare,rankName,styles,styleFor,profileBehavior};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Poker=api;
})(typeof globalThis!=='undefined'?globalThis:this);
