'use strict';
/* =========================================================
   FUTEBOL RPG — protótipo
   ========================================================= */

// ---------- Utilidades ----------
const rnd = Math.random;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const rint=(a,b,r=rnd)=>a+Math.floor(r()*(b-a+1));
const choice=(arr,r=rnd)=>arr[Math.floor(r()*arr.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function wpick(items,wf,r=rnd){let tot=0;const ws=items.map(i=>{const w=Math.max(0.0001,wf(i));tot+=w;return w;});let x=r()*tot;for(let i=0;i<items.length;i++){x-=ws[i];if(x<=0)return items[i];}return items[items.length-1];}
function shuffle(a,r=rnd){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const B=n=>`<b>${esc(n)}</b>`;

// ---------- Dados do jogo ----------
const CLASSES={
  GOL:{nome:'Goleiro',papel:'Tanker'},
  ZAG:{nome:'Zagueiro',papel:'Lutador'},
  VOL:{nome:'Volante',papel:'Suporte'},
  MEI:{nome:'Meia',papel:'Habilidade'},
  ATA:{nome:'Atacante',papel:'Assassino'},
};
// Peso de cada atributo por classe: fin=finalização, cri=criação, mar=marcação, gol=defesa no gol
const W={
  GOL:{fin:.15,cri:.25,mar:.35,gol:1},
  ZAG:{fin:.25,cri:.35,mar:1,gol:.15},
  VOL:{fin:.35,cri:.7,mar:.75,gol:.1},
  MEI:{fin:.6,cri:1,mar:.35,gol:.1},
  ATA:{fin:1,cri:.5,mar:.2,gol:.1},
};
const BASIC_STYLES=['Técnico','Força','Velocidade','Tático'];
const RARE_STYLES=['Craque','Raçudo'];
const STYLES=BASIC_STYLES.concat(RARE_STYLES);
const BEATS={'Técnico':'Força','Força':'Velocidade','Velocidade':'Tático','Tático':'Técnico','Craque':'Raçudo','Raçudo':'Craque'};
const STYLE_ICON={'Técnico':'🎯','Força':'💪','Velocidade':'⚡','Tático':'🧠','Craque':'🌟','Raçudo':'🔥'};
function styleMult(a,b){if(!b)return 1;if(BEATS[a]===b)return 1.2;if(BEATS[b]===a)return 0.83;return 1;}

const RAR=[
  {nome:'Comum',base:40,stars:1},
  {nome:'Raro',base:48,stars:2},
  {nome:'Épico',base:56,stars:3},
  {nome:'Lendário',base:64,stars:4},
];
const MAX_STARS=10;

const TRAITS={
  decisivo:{nome:'Decisivo',desc:'+30% finalização a partir dos 75\''},
  paredao:{nome:'Paredão',desc:'+15% defesa no gol',cls:['GOL']},
  penalti:{nome:'Pegador de pênalti',desc:'Muito mais chance de defender pênaltis',cls:['GOL']},
  lider:{nome:'Líder',desc:'+5% em tudo para o time inteiro'},
  pavio:{nome:'Pavio curto',desc:'+10% marcação, mas muito mais cartões'},
  motor:{nome:'Motor',desc:'Cansa na metade da velocidade'},
  driblador:{nome:'Driblador',desc:'+15% criação',cls:['VOL','MEI','ATA']},
  artilheiro:{nome:'Artilheiro nato',desc:'+15% finalização',cls:['MEI','ATA']},
  raca:{nome:'Raça',desc:'+15% em tudo quando o time está perdendo'},
  xerife:{nome:'Xerife',desc:'+15% marcação',cls:['ZAG','VOL']},
  vidro:{nome:'Vidro',desc:'3x mais chance de lesão'},
};

const TACTICS={
  'Equilibrado':{desc:'Sem bônus nem penalidade.'},
  'Ofensivo':{fin:1.12,cri:1.1,mar:.88,fat:1.15,desc:'+ataque, −defesa, cansa mais.'},
  'Defensivo':{fin:.85,cri:.9,mar:1.15,gol:1.05,desc:'+defesa, −ataque.'},
  'Posse de bola':{cri:1.12,fin:.95,fat:.95,desc:'Mais posse, finalização um pouco pior.'},
  'Contra-ataque':{fin:1.15,cri:.88,mar:1.05,desc:'Menos posse, mas chances mais perigosas.'},
};

const DIVS=[
  {nome:'Campeonato do Bairro',n:8,up:2,down:0},
  {nome:'Várzea',n:8,up:2,down:2},
  {nome:'Amador',n:10,up:3,down:3},
  {nome:'Municipal',n:10,up:3,down:3},
  {nome:'Semiprofissional',n:12,up:3,down:3},
  {nome:'Regional',n:12,up:3,down:3},
  {nome:'Profissional',n:16,up:4,down:4},
  {nome:'Estadual',n:16,up:4,down:4},
  {nome:'Série D',n:16,up:4,down:4},
  {nome:'Série C',n:16,up:4,down:4},
  {nome:'Série B',n:16,up:4,down:4},
  {nome:'Série A',n:16,up:0,down:4},
];
const divPower=d=>36+d*5.5;

const FIRST=['Zé','Tião','Biro','Dudu','Juninho','Marquinhos','Fábio','Rogério','Careca','Neném','Tuta','Cacá','Didi','Lulinha','Washington','Edmílson','Robson','Cléber','Wellington','Jairo','Nildo','Toninho','Betão','Gilberto','Rafa','Kauã','Davi','Pedrão','Alemão','Baiano','Paraíba','Mineiro','Gaúcho','Índio','Magrão','Tinga','Wesley','Everton','Ademir','Joel','Nenê','Serginho','Valdir','Fumaça','Chicão','Bigode','Caio','Thiago','Lucas','Matheus','Gustavo','Diego','Bruno','Léo','Vini','Gabigol','Pirata','Foguinho','Sapinho','Tatu','Cabeção','Russo','Nego','Guga','Jorginho','Renan','Adriano','Felipe','Otávio','Maicon','Jefferson','Anderson','Cristian','Hugo','Ítalo','Luan','Samuel','Yago'];
const LAST=['Silva','Souza','Ramalho','Carvalho','Pereira','Santos','Oliveira','Lima','Costa','Barbosa','Ferreira','Rocha','Almeida','Nogueira','Teixeira','Moura','Cardoso','Batista','Freitas','Mendes','Araújo','Pinto','Campos','Vieira','Monteiro','Duarte','Farias','Macedo','Siqueira','Prado','Paiva','Brandão','Coelho','Dantas','Gomes'];
function genName(r=rnd){return r()<0.5?choice(FIRST,r):`${choice(FIRST,r)} ${choice(LAST,r)}`;}

const T_PRE=['EC','SE','AA','GE','CA','União','Unidos do','Atlético','Esporte Clube','Grêmio','Real','Sport','Independente','Juventus do','Botafogo do','Vasquinho do','Estrela do','Operário do','Ferroviário do','Nacional do'];
const T_PLACE=['Vila Nova','Jardim América','Morro Alto','Parque das Flores','Boa Vista','São Jorge','Santa Rita','Bela Vista','Cidade Nova','Vila Rica','Campo Grande','Lagoa Seca','Serra Azul','Três Rios','Rio Claro','Pedra Branca','Monte Verde','Barra Funda','Vale do Sol','Alto da Serra','Porto Seguro','Ponte Velha','Areia Branca','Capão','Cachoeira','Brejo Grande','Santa Cruz','Vila Operária','Jardim Europa','Pinheiros','Ouro Preto','Baixada','Matinha','Coqueiral','Palmeiral','Quilombo','Mangueira','Ipiranga','Taquaral','Laranjeiras'];

// ---------- Estado ----------
const SAVE_KEY='futebolrpg_save_v1';
let S=null;

function newGame(clubName){
  S={v:1,clubName:clubName||'Meu Clube',fichas:150,trofeus:2,players:[],lineup:[null,null,null,null,null],bench:[null,null],
     tactic:'Equilibrado',div:0,season:1,round:0,teams:null,schedule:null,table:null,shop:[],pity:0,nextId:1,
     history:[],lastResults:[],bestDiv:0};
  // Elenco inicial
  ['GOL','ZAG','VOL','MEI','ATA'].forEach(c=>S.players.push(genPlayer({rar:0,cls:c})));
  S.players.push(genPlayer({rar:0}));
  S.players.push(genPlayer({rar:0,cls:'GOL'}));
  S.players.push(genPlayer({rar:1}));
  autoLineup();
  genShop();
  startSeason();
  save();
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}
function load(){try{const t=localStorage.getItem(SAVE_KEY);if(t){S=JSON.parse(t);return true;}}catch(e){}return false;}

// ---------- Jogadores ----------
function genVar(r=rnd){return{fin:0.9+r()*0.2,cri:0.9+r()*0.2,mar:0.9+r()*0.2,gol:0.9+r()*0.2};}
function genTraits(rar,cls,r=rnd){
  let n=rar===0?(r()<0.3?1:0):rar===1?1:rar===2?(r()<0.5?2:1):2;
  const pool=Object.keys(TRAITS).filter(k=>(!TRAITS[k].cls||TRAITS[k].cls.includes(cls))&&(k!=='vidro'||rar<=1));
  return shuffle(pool,r).slice(0,n);
}
function genPlayer({rar=0,cls=null,style=null}={}){
  cls=cls||wpick(Object.keys(CLASSES),c=>c==='GOL'?0.6:1);
  if(!style)style=(rar>=2&&rnd()<0.22)?choice(RARE_STYLES):choice(BASIC_STYLES);
  return{id:S.nextId++,name:genName(),cls,style,rar,stars:RAR[rar].stars,lvl:1,xp:0,base:RAR[rar].base+rint(0,6),
    var:genVar(),traits:genTraits(rar,cls),energy:100,injured:0,susp:0,jogos:0,gols:0};
}
function ovr(p){if(p.fixed!=null)return p.fixed;return Math.round(p.base+(p.lvl-1)*0.5+(p.stars-1)*4);}
const maxLvl=p=>10+p.stars*5;
const xpNeed=l=>40+l*15;
function gainXp(p,x){
  if(p.lvl>=maxLvl(p)){p.xp=0;return 0;}
  p.xp+=x;let up=0;
  while(p.lvl<maxLvl(p)&&p.xp>=xpNeed(p.lvl)){p.xp-=xpNeed(p.lvl);p.lvl++;up++;}
  if(p.lvl>=maxLvl(p))p.xp=0;
  return up;
}
const byId=id=>S.players.find(p=>p.id===id);
const available=p=>p&&p.injured<=0&&p.susp<=0;
const inSquad=id=>S.lineup.includes(id)||S.bench.includes(id);
const sellValue=p=>10+p.rar*25+(p.stars-RAR[p.rar].stars)*10+Math.floor(p.lvl/2);
const fuseNeed=p=>p.stars<5?2:3;

function autoLineup(){
  const av=S.players.filter(available).sort((a,b)=>ovr(b)*(0.6+0.4*b.energy/100)-ovr(a)*(0.6+0.4*a.energy/100));
  const gk=av.find(p=>p.cls==='GOL');
  const rest=av.filter(p=>p!==gk);
  // tenta 1 atacante + 1 zagueiro + melhores
  const pick=[];
  const take=c=>{const p=rest.find(x=>x.cls===c&&!pick.includes(x));if(p)pick.push(p);};
  take('ATA');take('ZAG');take('MEI');
  rest.forEach(p=>{if(pick.length<4&&!pick.includes(p))pick.push(p);});
  S.lineup=[gk?gk.id:null].concat([0,1,2,3].map(i=>pick[i]?pick[i].id:null));
  const benchCand=rest.filter(p=>!pick.includes(p));
  const bgk=benchCand.find(p=>p.cls==='GOL'&&ovr(p)>=ovr(benchCand[0]||p)-6);
  const b=[];
  if(benchCand[0])b.push(benchCand[0]);
  const second=benchCand.find(p=>!b.includes(p));
  if(second)b.push(second);
  S.bench=[b[0]?b[0].id:null,b[1]?b[1].id:null];
  void bgk;
}

// ---------- Times adversários (estáticos) ----------
const DIV_CACHE={};
function divTeams(d){
  if(DIV_CACHE[d])return DIV_CACHE[d];
  const dv=DIVS[d],r=mulberry32(1000+d*97);
  const places=shuffle(T_PLACE,r),pres=shuffle(T_PRE,r);
  const teams=[];
  for(let i=0;i<dv.n-1;i++){
    const power=divPower(d)+(r()*10-5);
    const pool=shuffle(['ZAG','ZAG','VOL','MEI','MEI','ATA','ATA','VOL'],r);
    const comp=['GOL'].concat(pool.slice(0,3)).concat(['ATA']).slice(0,5);
    if(!comp.includes('ZAG')&&r()<0.7)comp[1]='ZAG';
    const players=comp.map((c,k)=>({id:`ai${d}_${i}_${k}`,name:genName(r),cls:c,
      style:(d>=4&&r()<0.12)?choice(RARE_STYLES,r):choice(BASIC_STYLES,r),
      fixed:Math.round(power+rint(-3,3,r)),var:genVar(r),
      traits:r()<0.3?genTraits(1,c,r).slice(0,1):[],energy:100,rar:d>=8?2:d>=4?1:0,stars:1+Math.floor(d/2)}));
    teams.push({id:`t${d}_${i}`,name:`${pres[i%pres.length]} ${places[i]}`,players,
      tactic:choice(Object.keys(TACTICS),r),power:Math.round(power)});
  }
  DIV_CACHE[d]=teams;return teams;
}
function teamObj(idx){
  const t=S.teams[idx];
  if(t.id==='user')return null;
  return divTeams(S.div).find(x=>x.id===t.id);
}

// ---------- Temporada ----------
function roundRobin(n,r=rnd){
  const ids=shuffle([...Array(n).keys()],r);
  const rounds=[];
  for(let k=0;k<n-1;k++){
    const pairs=[];
    for(let i=0;i<n/2;i++){
      const a=ids[i],b=ids[n-1-i];
      pairs.push((k+i)%2?[a,b]:[b,a]);
    }
    rounds.push(pairs);
    ids.splice(1,0,ids.pop());
  }
  return rounds;
}
function startSeason(){
  const ai=divTeams(S.div);
  S.teams=[{id:'user',name:S.clubName}].concat(ai.map(t=>({id:t.id,name:t.name})));
  S.schedule=roundRobin(S.teams.length);
  S.table=S.teams.map(()=>({P:0,J:0,V:0,E:0,D:0,GP:0,GC:0}));
  S.round=0;S.lastResults=[];
}
function addResult(i,j,gi,gj){
  const a=S.table[i],b=S.table[j];
  a.J++;b.J++;a.GP+=gi;a.GC+=gj;b.GP+=gj;b.GC+=gi;
  if(gi>gj){a.V++;a.P+=3;b.D++;}else if(gi<gj){b.V++;b.P+=3;a.D++;}else{a.E++;b.E++;a.P++;b.P++;}
}
function standings(){
  return S.teams.map((t,i)=>({i,t,...S.table[i]})).sort((x,y)=>y.P-x.P||(y.GP-y.GC)-(x.GP-x.GC)||y.GP-x.GP||y.V-x.V);
}
const seasonOver=()=>S.round>=S.schedule.length;

// ---------- Motor da partida ----------
function eff(m,s,x,key){
  const p=x.p;const t=p.traits||[];
  let v=ovr(p)*W[p.cls][key]*(p.var?p.var[key]:1);
  v*=0.7+0.3*x.energy/100;
  if(key==='fin'){if(t.includes('artilheiro'))v*=1.15;if(t.includes('decisivo')&&m.minute>=75)v*=1.3;}
  if(key==='cri'&&t.includes('driblador'))v*=1.15;
  if(key==='mar'){if(t.includes('xerife'))v*=1.15;if(t.includes('pavio'))v*=1.1;}
  if(key==='gol'&&t.includes('paredao'))v*=1.15;
  if(t.includes('raca')&&s.goals<m.other(s).goals)v*=1.15;
  if(s.lider)v*=1.05;
  const tm=TACTICS[s.tactic][key];if(tm)v*=tm;
  return v;
}

const TXT={
  goal:[
    s=>`⚽ GOOOOL! ${s} solta a bomba e estufa a rede!`,
    s=>`⚽ GOOOOL! ${s} tira do goleiro com categoria!`,
    s=>`⚽ GOOOOL! ${s} aparece livre e não perdoa!`,
    s=>`⚽ GOOOOL! Chute colocado de ${s}, no cantinho!`,
    s=>`⚽ GOOOOL! ${s} de cabeça, sem chance pro goleiro!`,
  ],
  goalA:[
    (s,a)=>`⚽ GOOOOL! ${a} dá um passe açucarado e ${s} só empurra!`,
    (s,a)=>`⚽ GOOOOL! Tabela entre ${a} e ${s}, que finaliza com frieza!`,
    (s,a)=>`⚽ GOOOOL! ${a} cruza na medida e ${s} completa!`,
  ],
  save:[
    (s,g)=>`🧤 ${s} finaliza firme, mas ${g} faz grande defesa!`,
    (s,g)=>`🧤 ${g} voa e espalma o chute de ${s}!`,
    (s,g)=>`🧤 ${s} bate cruzado, ${g} segura firme.`,
  ],
  miss:[
    s=>`${s} arrisca de longe... pra fora!`,
    s=>`${s} finaliza por cima do gol.`,
    s=>`Que chance! ${s} pega mal na bola e manda pra fora.`,
    s=>`${s} chuta, a bola raspa a trave!`,
  ],
  tackle:[
    (a,d)=>`${d} chega firme e desarma ${a}.`,
    (a,d)=>`${a} tenta o drible, mas ${d} leva a melhor.`,
    (a,d)=>`${d} intercepta o passe de ${a}.`,
    (a,d)=>`Boa leitura de ${d}, que corta a jogada de ${a}.`,
  ],
  build:[
    (a,t)=>`${t} troca passes no meio, ${a} comanda a jogada.`,
    (a,t)=>`${a} carrega a bola pela ponta para o ${t}.`,
  ],
  foul:[(a,d)=>`Falta de ${d} em ${a}.`,(a,d)=>`${d} derruba ${a}. O juiz marca.`],
};

class Match{
  constructor(home,away){
    this.minute=0;this.log=[];this.done=false;this.half=false;
    this.sides=[home,away].map((t,idx)=>{
      const s={idx,name:t.name,user:!!t.user,tactic:t.tactic||'Equilibrado',field:[],bench:(t.bench||[]).slice(),
        goals:0,shots:0,onT:0,poss:0,fouls:0,yel:0,red:0,subs:1,all:[],lider:false};
      s.field=t.players.map((p,i)=>this.mkSlot(p,i));s.all=s.field.slice();
      return s;
    });
  }
  mkSlot(p,pos){return{p,pos,energy:p.energy==null?100:p.energy,yellow:0,out:false,goals:0,injured:false,red:false,enter:this.minute};}
  other(s){return this.sides[1-s.idx];}
  active(s,noGK){return s.field.filter(x=>!x.out&&(!noGK||x.pos!==0));}
  keeper(s){const k=s.field.find(x=>x.pos===0&&!x.out);if(k)return k;const a=this.active(s);if(!a.length)return null;return a.reduce((b,x)=>eff(this,s,x,'gol')>eff(this,s,b,'gol')?x:b);}
  add(text,type,s){this.log.push({min:this.minute,text,type:type||'',side:s?s.idx:null});}
  sub(s,outSlot,inP,auto){
    const i=s.field.indexOf(outSlot);if(i<0)return false;
    const ns=this.mkSlot(inP,outSlot.pos);s.field[i]=ns;s.all.push(ns);
    s.bench=s.bench.filter(p=>p!==inP);s.subs--;
    this.add(`🔄 ${s.name}: sai ${B(outSlot.p.name)}, entra ${B(inP.name)}${auto?' (forçado)':''}.`,'sub',s);
    return true;
  }
  injure(s,x){
    x.injured=true;
    this.add(`🚑 ${B(x.p.name)} (${esc(s.name)}) sente uma lesão e não pode continuar.`,'inj',s);
    let rep=null;
    if(s.subs>0&&s.bench.length){
      const cands=s.bench.filter(available);
      rep=x.pos===0?(cands.find(p=>p.cls==='GOL')||cands[0]):cands.sort((a,b)=>ovr(b)-ovr(a))[0];
    }
    if(rep)this.sub(s,x,rep,true);else{x.out=true;this.add(`${esc(s.name)} fica com um a menos.`,'info',s);}
  }
  card(s,x){
    const t=x.p.traits||[];
    const r=rnd();
    if(r<0.015){x.red=true;x.out=true;s.red++;this.add(`🟥 VERMELHO direto para ${B(x.p.name)} (${esc(s.name)})!`,'red',s);return;}
    if(r<(t.includes('pavio')?0.45:0.2)){
      x.yellow++;s.yel++;
      if(x.yellow>=2){x.red=true;x.out=true;s.red++;this.add(`🟨🟥 Segundo amarelo! ${B(x.p.name)} está expulso.`,'red',s);}
      else this.add(`🟨 Amarelo para ${B(x.p.name)}.`,'card',s);
    }
  }
  pick(list,f){return list.length?wpick(list,f):null;}
  tick(){
    if(this.done)return;
    this.minute++;const m=this.minute;
    for(const s of this.sides){
      s.lider=this.active(s).some(x=>x.p.traits.includes('lider'));
      const tf=TACTICS[s.tactic].fat||1;
      for(const x of this.active(s)){
        x.energy=Math.max(0,x.energy-0.45*tf*(x.p.traits.includes('motor')?0.5:1));
        const pinj=0.00035*(x.p.traits.includes('vidro')?3:1)*(1+(100-x.energy)/60);
        if(rnd()<pinj)this.injure(s,x);
      }
    }
    if(rnd()<0.45)this.action();
    if(m===45){this.half=true;this.add('⏸️ Fim do primeiro tempo.','half');this.sides.forEach(s=>{if(!s.user)this.aiHalftime(s);});}
    if(m>=90){this.done=true;const[a,b]=this.sides;this.add(`🏁 Fim de jogo! ${esc(a.name)} ${a.goals} x ${b.goals} ${esc(b.name)}`,'end');}
  }
  aiHalftime(s){
    const o=this.other(s);
    if(s.goals<o.goals)s.tactic='Ofensivo';else if(s.goals>o.goals)s.tactic='Defensivo';
  }
  possVal(s){
    let l=this.active(s,true);if(!l.length)l=this.active(s);
    return l.reduce((t,x)=>t+eff(this,s,x,'cri')*0.6+eff(this,s,x,'mar')*0.4,0)+1;
  }
  action(){
    const[A,Bs]=this.sides;
    const pa=this.possVal(A),pb=this.possVal(Bs);
    const S_=rnd()<pa/(pa+pb)?A:Bs;const D=this.other(S_);
    S_.poss++;
    let atkList=this.active(S_,true);if(!atkList.length)atkList=this.active(S_);
    const att=this.pick(atkList,x=>eff(this,S_,x,'fin')+eff(this,S_,x,'cri')*0.7);
    if(!att)return;
    const def=this.pick(this.active(D,true),x=>eff(this,D,x,'mar'));
    let a=eff(this,S_,att,'cri')*0.55+eff(this,S_,att,'fin')*0.45;
    const d=def?eff(this,D,def,'mar'):3;
    a*=styleMult(att.p.style,def?def.p.style:null);
    // falta
    if(def&&rnd()<0.13*(def.p.traits.includes('pavio')?1.6:1)){
      D.fouls++;
      if(rnd()<0.08){this.penalty(S_,D,att,def);return;}
      if(rnd()<0.5)this.add(choice(TXT.foul)(B(att.p.name),B(def.p.name)),'',D);
      this.card(D,def);return;
    }
    if(rnd()<a/(a+d*1.2)){
      this.shot(S_,D,att);
    }else if(rnd()<0.35){
      if(def){
        let t=choice(TXT.tackle)(B(att.p.name),B(def.p.name));
        const sm=styleMult(def.p.style,att.p.style);
        if(sm>1)t+=` <span class="muted small">(${STYLE_ICON[def.p.style]} ${def.p.style} vence ${att.p.style})</span>`;
        this.add(t,'',D);
      }else this.add(choice(TXT.build)(B(att.p.name),esc(S_.name)),'',S_);
    }
  }
  shot(S_,D,att){
    let shooter=att,assist=null;
    if(att.p.cls!=='ATA'&&rnd()<0.55){
      const atas=this.active(S_,true).filter(x=>x.p.cls==='ATA'&&x!==att);
      if(atas.length){assist=att;shooter=choice(atas);}
    }
    S_.shots++;
    const fin=eff(this,S_,shooter,'fin');
    const gk=this.keeper(D);const g=gk?eff(this,D,gk,'gol'):5;
    const pT=clamp(0.3+fin/(fin+g)*0.4,0.3,0.7);
    if(rnd()<pT){
      S_.onT++;
      if(rnd()<fin/(fin+g*1.8)){
        S_.goals++;shooter.goals++;
        let t=assist?choice(TXT.goalA)(B(shooter.p.name),B(assist.p.name)):choice(TXT.goal)(B(shooter.p.name));
        t+=` <span class="muted">— ${esc(S_.name)} ${S_.goals}</span>`;
        if(shooter.p.traits.includes('decisivo')&&this.minute>=75)t+=' <span class="tag trait">Decisivo!</span>';
        this.add(t,'goal',S_);
      }else this.add(choice(TXT.save)(B(shooter.p.name),B(gk?gk.p.name:'a defesa')),'save',S_);
    }else if(rnd()<0.6)this.add(choice(TXT.miss)(B(shooter.p.name)),'',S_);
  }
  penalty(S_,D,att,def){
    this.add(`❗ PÊNALTI! ${B(def.p.name)} derruba ${B(att.p.name)} na área!`,'card',D);
    this.card(D,def);
    const takers=this.active(S_,true);if(!takers.length)return;
    const tk=takers.reduce((b,x)=>eff(this,S_,x,'fin')>eff(this,S_,b,'fin')?x:b);
    const gk=this.keeper(D);
    const fin=eff(this,S_,tk,'fin'),g=gk?eff(this,D,gk,'gol'):5;
    let p=clamp(0.72+(fin-g)/250,0.55,0.9);
    if(gk&&gk.p.traits.includes('penalti'))p-=0.2;
    S_.shots++;S_.onT++;
    if(rnd()<p){S_.goals++;tk.goals++;this.add(`⚽ GOOOOL de pênalti! ${B(tk.p.name)} cobra com categoria. <span class="muted">— ${esc(S_.name)} ${S_.goals}</span>`,'goal',S_);}
    else this.add(`🧤 DEFENDEU! ${B(gk?gk.p.name:'O goleiro')} pega o pênalti de ${B(tk.p.name)}!`,'save',D);
  }
  runToEnd(){while(!this.done)this.tick();}
}

// ---------- Loja / pacotes ----------
const PACKS={
  basico:{nome:'Pacote Básico',cur:'fichas',price:60,n:3,w:[70,25,4.5,0.5]},
  posicao:{nome:'Pacote de Posição',cur:'fichas',price:90,n:2,w:[60,30,9,1]},
  estilo:{nome:'Pacote de Estilo',cur:'trofeus',price:3,n:2,w:[40,42,15,3]},
  premium:{nome:'Pacote Premium',cur:'trofeus',price:8,n:3,w:[0,55,35,10]},
  lendario:{nome:'Pacote Lendário',cur:'trofeus',price:18,n:1,w:[0,0,0,100]},
};
const PITY=40;
function genShop(){
  const items=[{type:'basico'}];
  const opts=['posicao','posicao','estilo','estilo','premium','basico'];
  for(let i=0;i<3;i++){
    const t=choice(opts);const it={type:t};
    if(t==='posicao')it.cls=choice(Object.keys(CLASSES));
    if(t==='estilo')it.style=choice(BASIC_STYLES);
    items.push(it);
  }
  if(rnd()<0.12)items.push({type:'lendario',style:choice(STYLES),special:true});
  S.shop=items.map((x,i)=>({...x,id:i,sold:false}));
}
function packLabel(it){
  const P=PACKS[it.type];
  if(it.type==='posicao')return`Pacote ${CLASSES[it.cls].nome}s`;
  if(it.type==='estilo')return`Pacote ${STYLE_ICON[it.style]} ${it.style}`;
  if(it.type==='lendario')return`Lendário ${STYLE_ICON[it.style]} ${it.style}`;
  return P.nome;
}
function buyPack(id){
  const it=S.shop.find(x=>x.id===id);if(!it||it.sold)return;
  const P=PACKS[it.type];
  if(S[P.cur]<P.price){toast('Saldo insuficiente');return;}
  S[P.cur]-=P.price;it.sold=true;
  const got=[];
  for(let i=0;i<P.n;i++){
    let rar=wpick([0,1,2,3],r=>P.w[r]);
    if(S.pity>=PITY-1)rar=3;
    if(rar===3)S.pity=0;else S.pity++;
    got.push(genPlayer({rar,cls:it.cls||null,style:it.style||null}));
  }
  S.players.push(...got);save();render();
  modal(`<h2>${esc(packLabel(it))}</h2><div class="reveal">${got.map(p=>pcard(p)).join('')}</div>
    <button class="pri" style="width:100%;margin-top:8px" onclick="closeModal()">Legal!</button>`);
}
function refreshShop(){if(S.fichas<20){toast('Precisa de 20 fichas');return;}S.fichas-=20;genShop();save();render();}

// ---------- Ações do elenco ----------
function sellPlayer(id){
  const p=byId(id);if(!p)return;
  if(inSquad(id)){toast('Tire o jogador da escalação antes');return;}
  modal(`<h2>Vender ${esc(p.name)}?</h2>${pcard(p)}<p>Você recebe <b>${sellValue(p)} 🪙</b>.</p>
   <div class="row"><button class="grow" onclick="closeModal()">Cancelar</button>
   <button class="grow danger" onclick="doSell(${id})">Vender</button></div>`);
}
function doSell(id){const p=byId(id);S.fichas+=sellValue(p);S.players=S.players.filter(x=>x.id!==id);save();closeModal();render();toast(`+${sellValue(p)} fichas`);}
function fuseMaterials(p){
  return S.players.filter(x=>x.id!==p.id&&x.style===p.style&&!inSquad(x.id)).sort((a,b)=>ovr(a)-ovr(b));
}
function fusePlayer(id){
  const p=byId(id);if(!p)return;
  if(p.stars>=MAX_STARS){toast('Estrelas no máximo');return;}
  const need=fuseNeed(p),mats=fuseMaterials(p);
  const use=mats.slice(0,need);
  modal(`<h2>Evoluir ${esc(p.name)}</h2>${pcard(p)}
    <p>Para subir de <span class="stars">${'★'.repeat(p.stars)}</span> para <b>${p.stars+1}★</b> é preciso sacrificar <b>${need} jogadores do estilo ${STYLE_ICON[p.style]} ${p.style}</b> (fora da escalação).</p>
    <p class="muted small">Ganho: +4 de força e +5 de nível máximo.</p>
    ${use.length<need?`<p style="color:var(--red)">Você só tem ${mats.length} disponível(is).</p>`:`<h3>Serão usados</h3>${use.map(x=>pcard(x)).join('')}`}
    <div class="row"><button class="grow" onclick="closeModal()">Cancelar</button>
    <button class="grow gold" ${use.length<need?'disabled':''} onclick="doFuse(${id})">Evoluir</button></div>`);
}
function doFuse(id){
  const p=byId(id);const need=fuseNeed(p);const use=fuseMaterials(p).slice(0,need);
  if(use.length<need)return;
  const ids=use.map(x=>x.id);S.players=S.players.filter(x=>!ids.includes(x.id));
  p.stars++;save();closeModal();render();toast(`${p.name} agora tem ${p.stars}★!`);
}

// ---------- Escalação ----------
function openSlot(kind,idx){
  const cur=kind==='l'?S.lineup[idx]:S.bench[idx];
  let list=S.players.slice();
  if(kind==='l'&&idx===0)list=list.filter(p=>p.cls==='GOL');
  list.sort((a,b)=>ovr(b)-ovr(a));
  const lbl=kind==='l'?(idx===0?'Goleiro (obrigatório)':`Linha ${idx}`):`Banco ${idx+1}`;
  modal(`<h2>${lbl}</h2>
   ${cur?`<button class="danger" style="width:100%;margin-bottom:10px" onclick="setSlot('${kind}',${idx},null)">Remover jogador</button>`:''}
   ${list.length?list.map(p=>{
     const where=S.lineup.includes(p.id)?'Titular':S.bench.includes(p.id)?'Banco':'';
     return pcard(p,{click:`setSlot('${kind}',${idx},${p.id})`,badge:where});
   }).join(''):'<p class="muted">Nenhum jogador disponível para essa vaga.</p>'}`);
}
function setSlot(kind,idx,id){
  if(id!=null){
    // tira de onde estava (troca)
    const li=S.lineup.indexOf(id),bi=S.bench.indexOf(id);
    const cur=kind==='l'?S.lineup[idx]:S.bench[idx];
    if(li>=0){if(li===0&&cur!=null&&byId(cur).cls!=='GOL')S.lineup[li]=null;else S.lineup[li]=cur;}
    if(bi>=0)S.bench[bi]=cur;
  }
  if(kind==='l')S.lineup[idx]=id;else S.bench[idx]=id;
  save();closeModal();render();
}
function lineupProblems(){
  const pr=[];
  if(S.lineup.some(x=>x==null))pr.push('Escale os 5 titulares.');
  const gk=byId(S.lineup[0]);if(!gk||gk.cls!=='GOL')pr.push('A vaga de goleiro precisa de um Goleiro.');
  S.lineup.forEach(id=>{const p=byId(id);if(p&&!available(p))pr.push(`${p.name} está ${p.injured>0?'lesionado':'suspenso'}.`);});
  return pr;
}

// ---------- Partida ao vivo ----------
let LIVE=null;
function userTeam(){
  return{name:S.clubName,user:true,tactic:S.tactic,players:S.lineup.map(byId),bench:S.bench.map(byId).filter(available)};
}
function nextFixture(){
  if(seasonOver())return null;
  const pair=S.schedule[S.round].find(p=>p[0]===0||p[1]===0);
  return{home:pair[0],away:pair[1],opp:pair[0]===0?pair[1]:pair[0],isHome:pair[0]===0};
}
function startMatch(){
  const pr=lineupProblems();if(pr.length){modal(`<h2>Escalação incompleta</h2><ul>${pr.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="pri" style="width:100%" onclick="closeModal();autoFix()">Escalar automaticamente</button>`);return;}
  const f=nextFixture();if(!f)return;
  const opp=teamObj(f.opp);
  const oppT={name:opp.name,players:opp.players,bench:[],tactic:opp.tactic};
  const u=userTeam();
  const m=f.isHome?new Match(u,oppT):new Match(oppT,u);
  LIVE={m,ui:f.isHome?0:1,fx:f,speed:2,timer:null,halfDone:false,finished:false,filter:'all',subOut:null};
  document.body.classList.add('in-match');
  document.getElementById('tabs').classList.add('hidden');
  renderMatch();setSpeed(2);
}
function autoFix(){autoLineup();save();render();}
const SPEEDS={1:700,2:300,3:90};
function setSpeed(s){
  if(!LIVE)return;LIVE.speed=s;
  clearInterval(LIVE.timer);LIVE.timer=null;
  if(s>0&&!LIVE.m.done&&!(LIVE.m.half&&!LIVE.halfDone))LIVE.timer=setInterval(liveStep,SPEEDS[s]);
  updMatch();
}
function liveStep(){
  const L=LIVE;if(!L)return;
  L.m.tick();
  if(L.m.half&&!L.halfDone){clearInterval(L.timer);L.timer=null;updMatch();showHalftime();return;}
  if(L.m.done){clearInterval(L.timer);L.timer=null;finishMatch();return;}
  updMatch();
}
function skipMatch(){
  const L=LIVE;clearInterval(L.timer);L.timer=null;L.halfDone=true;L.filter='key';
  L.m.runToEnd();finishMatch();
}
function showHalftime(){
  const L=LIVE,s=L.m.sides[L.ui];
  const outs=L.m.active(s);
  const ins=s.bench.filter(available);
  modal(`<h2>⏸️ Intervalo — ${L.m.sides[0].goals} x ${L.m.sides[1].goals}</h2>
   <h3>Tática</h3>
   <select id="htTac">${Object.keys(TACTICS).map(t=>`<option ${t===s.tactic?'selected':''}>${t}</option>`).join('')}</select>
   <p class="muted small" id="htTacD">${TACTICS[s.tactic].desc}</p>
   <h3>Substituição ${s.subs>0?'(1 disponível)':'(já usada)'}</h3>
   ${s.subs>0&&ins.length?`
     <label class="small muted">Sai</label>
     <select id="htOut"><option value="-1">— Ninguém —</option>${outs.map((x,i)=>`<option value="${i}">${esc(x.p.name)} — ${x.p.cls} · ${ovr(x.p)} · ⚡${Math.round(x.energy)}%</option>`).join('')}</select>
     <label class="small muted">Entra</label>
     <select id="htIn" style="margin-top:4px"><option value="-1">— Não substituir —</option>${ins.map((p,i)=>`<option value="${i}">${esc(p.name)} — ${p.cls} · ${ovr(p)} · ⚡${Math.round(p.energy)}%</option>`).join('')}</select>
     <p class="muted small">O goleiro só pode ser trocado por outro Goleiro.</p>`
     :`<p class="muted">${s.subs>0?'Nenhum reserva disponível.':'Substituição já foi usada.'}</p>`}
   <button class="pri" style="width:100%;margin-top:12px" onclick="endHalftime()">▶ Começar 2º tempo</button>`);
  const sel=document.getElementById('htTac');
  sel.onchange=()=>{document.getElementById('htTacD').textContent=TACTICS[sel.value].desc;};
}
function endHalftime(){
  const L=LIVE,m=L.m,s=m.sides[L.ui];
  const tac=document.getElementById('htTac').value;
  if(tac!==s.tactic){s.tactic=tac;m.add(`📋 ${esc(s.name)} muda para ${esc(tac)}.`,'info',s);}
  const o=document.getElementById('htOut'),i=document.getElementById('htIn');
  if(o&&i){
    const outs=m.active(s),ins=s.bench.filter(available);
    const out=+o.value>=0?outs[+o.value]:null,inn=+i.value>=0?ins[+i.value]:null;
    if((out&&!inn)||(!out&&inn)){toast('Escolha quem sai e quem entra (ou nenhum dos dois)');return;}
    if(out&&inn){
      if(out.pos===0&&inn.cls!=='GOL'){toast('Goleiro só sai para outro Goleiro');return;}
      if(out.p!==inn)m.sub(s,out,inn,false);
    }
  }
  L.halfDone=true;closeModal();setSpeed(L.speed||2);
}
function finishMatch(){
  const L=LIVE;if(L.finished)return;L.finished=true;
  const m=L.m,us=m.sides[L.ui],op=m.other(us);
  const res=us.goals>op.goals?'V':us.goals===op.goals?'E':'D';
  // jogadores do usuário
  const lv=[];
  for(const x of us.all){
    const p=x.p;p.energy=Math.round(x.energy);p.jogos++;p.gols+=x.goals;
    const up=gainXp(p,25+(res==='V'?15:res==='E'?5:0)+x.goals*10);
    if(up)lv.push(`${p.name} subiu para o nível ${p.lvl}`);
    if(x.injured){p.injured=rint(1,3)+1;}
    if(x.red)p.susp=2;
  }
  S.bench.map(byId).forEach(p=>{if(p&&!us.all.some(x=>x.p===p))gainXp(p,8);});
  // recompensas
  const mult=1+S.div*0.25;
  let fichas=Math.round((res==='V'?30:res==='E'?15:8)*mult);
  let trof=(res==='V'&&us.goals-op.goals>=3)?1:0;
  S.fichas+=fichas;S.trofeus+=trof;
  // resultado na tabela
  const f=L.fx;
  addResult(f.home,f.away,m.sides[0].goals,m.sides[1].goals);
  const results=[{h:f.home,a:f.away,gh:m.sides[0].goals,ga:m.sides[1].goals}];
  // outros jogos
  for(const pair of S.schedule[S.round]){
    if(pair[0]===0||pair[1]===0)continue;
    const ta=teamObj(pair[0]),tb=teamObj(pair[1]);
    const mm=new Match({name:ta.name,players:ta.players,tactic:ta.tactic},{name:tb.name,players:tb.players,tactic:tb.tactic});
    mm.runToEnd();
    addResult(pair[0],pair[1],mm.sides[0].goals,mm.sides[1].goals);
    results.push({h:pair[0],a:pair[1],gh:mm.sides[0].goals,ga:mm.sides[1].goals});
  }
  S.lastResults=results;
  endRound();
  L.summary={res,fichas,trof,lv};
  save();updMatch();
}
function endRound(){
  S.round++;
  for(const p of S.players){
    p.energy=Math.min(100,(p.energy||0)+25);
    if(p.injured>0)p.injured--;
    if(p.susp>0)p.susp--;
  }
  genShop();
}
function leaveMatch(){
  const over=seasonOver();
  LIVE=null;document.body.classList.remove('in-match');
  document.getElementById('tabs').classList.remove('hidden');
  // corrige escalação se alguém ficou indisponível
  if(lineupProblems().length&&S.players.filter(available).length>=5){/* mantém, usuário decide */}
  setTab('liga');
  if(over)endSeason();
}
function endSeason(){
  const st=standings();const pos=st.findIndex(x=>x.i===0)+1;const dv=DIVS[S.div];const n=dv.n;
  let move=0;
  if(dv.up&&pos<=dv.up)move=1;
  else if(dv.down&&pos>n-dv.down)move=-1;
  const champ=pos===1;
  const fichas=Math.round((n-pos+1)*10*(1+S.div*0.3));
  let trof=(champ?3+Math.floor(S.div/2):0)+(move===1?1:0)+(champ&&S.div===DIVS.length-1?10:0);
  S.fichas+=fichas;S.trofeus+=trof;
  S.history.push({season:S.season,div:dv.nome,pos,move});
  const prevDiv=dv.nome;
  S.div=clamp(S.div+move,0,DIVS.length-1);S.bestDiv=Math.max(S.bestDiv||0,S.div);S.season++;
  startSeason();save();render();
  const msg=champ&&S.div===DIVS.length-1&&move===0&&prevDiv==='Série A'?'🏆 CAMPEÃO BRASILEIRO!':
    move===1?`⬆️ ACESSO! Próxima temporada: ${DIVS[S.div].nome}`:move===-1?`⬇️ Rebaixado para ${DIVS[S.div].nome}`:`Permanece em ${DIVS[S.div].nome}`;
  modal(`<h2>Fim da temporada ${S.season-1}</h2>
   <p>${esc(prevDiv)}: <b>${pos}º lugar</b>${champ?' — CAMPEÃO! 🏆':''}</p>
   <p style="font-size:18px;font-weight:800">${msg}</p>
   <p>Prêmios: <b>${fichas} 🪙</b>${trof?` e <b>${trof} 🏆</b>`:''}</p>
   <button class="pri" style="width:100%" onclick="closeModal()">Nova temporada</button>`);
}

// ---------- Render ----------
let TAB='clube';
function setTab(t){TAB=t;document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));render();window.scrollTo(0,0);}
function hud(){
  document.getElementById('hud').innerHTML=`<span class="pill">🪙 ${S.fichas}</span><span class="pill">🏆 ${S.trofeus}</span>`;
}
function stars(p){return`<span class="stars">${'★'.repeat(p.stars)}</span>`;}
function ebar(e){const c=e>=70?'':e>=40?'mid':'low';return`<div class="ebar ${c}"><i style="width:${Math.round(e)}%"></i></div>`;}
function pcard(p,o={}){
  const st=p.injured>0?`🚑 ${p.injured} rod.`:p.susp>0?'🟥 suspenso':'';
  return`<div class="pcard r${p.rar||0} ${available(p)?'':'unavail'} ${o.click?'click':''}" ${o.click?`onclick="${o.click}"`:''}>
    <div class="ovr">${ovr(p)}<small>${p.cls}</small></div>
    <div class="pinfo">
      <div class="pname">${esc(p.name)} ${p.fixed==null?stars(p):''}</div>
      <div class="tags">
        <span class="tag cls-${p.cls}">${CLASSES[p.cls].papel}</span>
        <span class="tag">${STYLE_ICON[p.style]} ${p.style}</span>
        ${p.fixed==null?`<span class="tag">Nv ${p.lvl}/${maxLvl(p)}</span>`:''}
        ${(p.traits||[]).map(t=>`<span class="tag trait" title="${esc(TRAITS[t].desc)}">${TRAITS[t].nome}</span>`).join('')}
      </div>
      ${p.fixed==null?ebar(p.energy):''}
    </div>
    ${(o.badge||st)?`<span class="badge">${o.badge?`<span class="tag">${o.badge}</span>`:''} ${st}</span>`:''}
  </div>`;
}
function render(){
  if(LIVE)return;
  hud();
  const v=document.getElementById('view');
  if(TAB==='clube')v.innerHTML=viewClube();
  else if(TAB==='elenco')v.innerHTML=viewElenco();
  else if(TAB==='loja')v.innerHTML=viewLoja();
  else if(TAB==='liga')v.innerHTML=viewLiga();
  else v.innerHTML=viewAjuda();
}
function slotHtml(kind,i,lbl){
  const id=kind==='l'?S.lineup[i]:S.bench[i];const p=id!=null?byId(id):null;
  return`<div class="slotlbl">${lbl}</div><div class="slot ${p?'':'empty'}" onclick="openSlot('${kind}',${i})">${p?pcard(p):'+ Escolher jogador'}</div>`;
}
function teamPower(){
  const ps=S.lineup.map(byId).filter(Boolean);if(!ps.length)return 0;
  return Math.round(ps.reduce((t,p)=>t+ovr(p),0)/ps.length);
}
function viewClube(){
  const f=nextFixture();const pr=lineupProblems();
  const opp=f?teamObj(f.opp):null;
  return`<div class="box">
    <div class="row between"><div><div class="muted small">${DIVS[S.div].nome} · Temporada ${S.season}</div>
    <div style="font-weight:800;font-size:17px">${esc(S.clubName)}</div></div>
    <div class="ovr" title="Força média">${teamPower()}<small>FOR</small></div></div>
    ${f?`<div class="muted small" style="margin-top:8px">Próximo: ${f.isHome?'🏠':'✈️'} ${esc(opp.name)} (força ~${opp.power})</div>`:''}
    <button class="pri" style="width:100%;margin-top:10px" onclick="startMatch()">▶ Jogar rodada ${S.round+1}</button>
    ${pr.length?`<p class="small" style="color:var(--acc2);margin:8px 0 0">⚠️ ${esc(pr[0])}</p>`:''}
  </div>
  <div class="row"><div class="grow"><select onchange="S.tactic=this.value;save();render()">${Object.keys(TACTICS).map(t=>`<option ${t===S.tactic?'selected':''}>${t}</option>`).join('')}</select></div>
  <button onclick="autoFix()">Auto</button></div>
  <p class="muted small">${TACTICS[S.tactic].desc}</p>
  <div class="pitch">
    ${slotHtml('l',1,'Linha')}${slotHtml('l',2,'Linha')}${slotHtml('l',3,'Linha')}${slotHtml('l',4,'Linha')}
    ${slotHtml('l',0,'🧤 Goleiro')}
  </div>
  <h3>Banco</h3>
  ${slotHtml('b',0,'Reserva 1')}${slotHtml('b',1,'Reserva 2')}`;
}
let ELSORT='ovr';
function viewElenco(){
  const ps=S.players.slice().sort(ELSORT==='ovr'?(a,b)=>ovr(b)-ovr(a):ELSORT==='cls'?(a,b)=>a.cls.localeCompare(b.cls)||ovr(b)-ovr(a):(a,b)=>a.style.localeCompare(b.style)||ovr(b)-ovr(a));
  return`<h2>Elenco (${S.players.length})</h2>
   <div class="seg">${[['ovr','Força'],['cls','Posição'],['style','Estilo']].map(([k,l])=>`<button class="sm ${ELSORT===k?'on':''}" onclick="ELSORT='${k}';render()">${l}</button>`).join('')}</div>
   ${ps.map(p=>`${pcard(p,{badge:S.lineup.includes(p.id)?'Titular':S.bench.includes(p.id)?'Banco':''})}
     <div class="row" style="margin:-4px 0 12px;justify-content:flex-end">
       <span class="muted small grow">XP ${p.xp}/${p.lvl>=maxLvl(p)?'máx':xpNeed(p.lvl)} · ${p.jogos} jogos · ${p.gols} gols</span>
       <button class="sm gold" onclick="fusePlayer(${p.id})" ${p.stars>=MAX_STARS?'disabled':''}>★ Evoluir</button>
       <button class="sm" onclick="sellPlayer(${p.id})">Vender ${sellValue(p)}🪙</button>
     </div>`).join('')}`;
}
function viewLoja(){
  return`<div class="row between"><h2>Loja</h2><button class="sm" onclick="refreshShop()">🔄 Renovar (20🪙)</button></div>
  <p class="muted small">A loja muda a cada rodada jogada. Lendário garantido em ${PITY-S.pity} cartas.</p>
  <div class="shopgrid">${S.shop.map(it=>{
    const P=PACKS[it.type];const tot=P.w.reduce((a,b)=>a+b,0);
    const odds=P.w.map((w,i)=>w?`${RAR[i].nome} ${(w/tot*100).toFixed(w/tot<0.01?1:0)}%`:'').filter(Boolean).join(' · ');
    const can=S[P.cur]>=P.price;
    return`<div class="pack ${it.special?'special':''}">
      <div class="ptitle">${esc(packLabel(it))}</div>
      <div class="muted small">${P.n} jogador${P.n>1?'es':''}${it.cls?` · todos ${CLASSES[it.cls].nome}s`:''}${it.style?` · estilo ${it.style}`:''}</div>
      <div class="odds">${odds}</div>
      <button class="${P.cur==='trofeus'?'gold':'pri'}" ${it.sold||!can?'disabled':''} onclick="buyPack(${it.id})">${it.sold?'Comprado':`${P.price} ${P.cur==='fichas'?'🪙':'🏆'}`}</button>
    </div>`;}).join('')}</div>`;
}
function viewLiga(){
  const dv=DIVS[S.div];const st=standings();const n=dv.n;
  const f=nextFixture();
  return`<div class="box"><div class="muted small">Temporada ${S.season}</div>
   <div style="font-weight:800;font-size:17px">${dv.nome}</div>
   <div class="muted small">Rodada ${Math.min(S.round+1,n-1)}/${n-1} · ${dv.up?`sobem ${dv.up}`:'divisão máxima'} · ${dv.down?`caem ${dv.down}`:'ninguém cai'}</div>
   ${f?`<button class="pri" style="width:100%;margin-top:10px" onclick="startMatch()">▶ Jogar contra ${esc(teamObj(f.opp).name)}</button>`:''}
  </div>
  <div class="box" style="padding:6px"><table><tr><th>#</th><th style="text-align:left">Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr>
  ${st.map((r,k)=>`<tr class="${r.i===0?'me':''} ${dv.up&&k<dv.up?'up':''} ${dv.down&&k>=n-dv.down?'down':''}">
    <td>${k+1}</td><td class="tn">${esc(r.t.name)}</td><td><b>${r.P}</b></td><td>${r.J}</td><td>${r.V}</td><td>${r.E}</td><td>${r.D}</td><td>${r.GP-r.GC}</td></tr>`).join('')}
  </table></div>
  ${S.lastResults.length?`<h3>Última rodada</h3><div class="box">${S.lastResults.map(r=>`<div class="mini"><span class="grow">${esc(S.teams[r.h].name)}</span><b>${r.gh} x ${r.ga}</b><span class="grow" style="text-align:right">${esc(S.teams[r.a].name)}</span></div>`).join('')}</div>`:''}
  <h3>Caminho até a Série A</h3>
  <div class="ladder">${DIVS.map((d,i)=>`<div class="${i===S.div?'cur':i<=(S.bestDiv||0)?'done':''}">${i===S.div?'➤ ':''}${d.nome} <span class="small">(${d.n} times)</span></div>`).join('')}</div>
  ${S.history.length?`<h3>Histórico</h3>${S.history.slice().reverse().map(h=>`<div class="mini"><span>T${h.season} · ${esc(h.div)}</span><b>${h.pos}º ${h.move>0?'⬆️':h.move<0?'⬇️':''}</b></div>`).join('')}`:''}`;
}
function viewAjuda(){
  return`<div class="help"><h2>Como jogar</h2>
  <div class="box"><b>Time de 5:</b> 1 goleiro obrigatório + 4 vagas livres, além de 2 reservas. Monte a composição que quiser.</div>
  <div class="box"><b>Classes:</b><ul>
   <li>🧤 <b>Goleiro (Tanker)</b>: defende finalizações</li>
   <li>🛡️ <b>Zagueiro (Lutador)</b>: desarma e marca</li>
   <li>🔁 <b>Volante (Suporte)</b>: marca e cria, equilibra a posse</li>
   <li>🎩 <b>Meia (Habilidade)</b>: cria chances e dá assistências</li>
   <li>🎯 <b>Atacante (Assassino)</b>: finaliza</li></ul></div>
  <div class="box"><b>Estilos (ciclo):</b> 🎯 Técnico › 💪 Força › ⚡ Velocidade › 🧠 Tático › 🎯 Técnico. 🌟 Craque e 🔥 Raçudo (raros) levam vantagem um sobre o outro. Quem tem vantagem ganha +20% no duelo.</div>
  <div class="box"><b>Evolução:</b> jogando, o jogador ganha XP e nível. Para subir <span class="stars">★</span>, sacrifique outros jogadores do mesmo estilo (2 até 5★, depois 3). Cada estrela dá +4 de força e libera mais níveis.</div>
  <div class="box"><b>Cansaço e lesões:</b> a energia cai durante o jogo e recupera 25% por rodada. Jogador cansado rende menos e se machuca mais. Faça rodízio!</div>
  <div class="box"><b>Moedas:</b> 🪙 fichas (toda partida) e 🏆 troféus (títulos, acessos e goleadas). A loja muda a cada rodada.</div>
  <div class="box"><b>Liga:</b> turno único, pontos corridos. Suba do Campeonato do Bairro até a Série A.</div>
  <div class="box"><b>Partida:</b> acompanhe lance a lance ou pule para o resultado. No intervalo dá para mudar a tática e fazer 1 substituição.</div>
  <h3>Opções</h3>
  <div class="row"><input id="cname" value="${esc(S.clubName)}" maxlength="28" class="grow" style="flex:1"><button onclick="renameClub()">Renomear</button></div>
  <button class="danger" style="width:100%;margin-top:10px" onclick="askReset()">Apagar progresso e recomeçar</button></div>`;
}
function renameClub(){const v=document.getElementById('cname').value.trim();if(!v)return;S.clubName=v;S.teams[0].name=v;save();render();toast('Nome atualizado');}
function askReset(){modal(`<h2>Recomeçar?</h2><p>Todo o progresso será apagado.</p><div class="row"><button class="grow" onclick="closeModal()">Cancelar</button><button class="grow danger" onclick="closeModal();newGame(S.clubName);setTab('clube')">Apagar</button></div>`);}

// Partida — render
function renderMatch(){
  document.getElementById('hud').innerHTML='';
  const L=LIVE,m=L.m;
  document.getElementById('view').innerHTML=`
   <div class="score">
    <div class="teams">
      <div class="tname">${esc(m.sides[0].name)}${L.ui===0?' ⭐':''}</div>
      <div class="goals" id="mGoals">0 x 0</div>
      <div class="tname r">${esc(m.sides[1].name)}${L.ui===1?' ⭐':''}</div>
    </div>
    <div class="clock" id="mClock">0'</div>
    <div class="prog"><i id="mProg" style="width:0"></i></div>
    <div class="ctrls" id="mCtrls"></div>
   </div>
   <div id="mSummary"></div>
   <div class="cols">
    <div>
     <div class="seg"><button class="sm" id="fAll" onclick="LIVE.filter='all';updMatch()">Todos os lances</button><button class="sm" id="fKey" onclick="LIVE.filter='key';updMatch()">Principais</button></div>
     <div class="log" id="mLog"></div>
    </div>
    <div>
     <h3>Estatísticas</h3><div class="box" id="mStats"></div>
     <h3>Em campo</h3><div class="box" id="mField"></div>
    </div>
   </div>`;
  updMatch();
}
function updMatch(){
  const L=LIVE;if(!L)return;const m=L.m;const[a,b]=m.sides;
  const $=id=>document.getElementById(id);
  $('mGoals').textContent=`${a.goals} x ${b.goals}`;
  $('mClock').textContent=m.done?'Encerrado':m.half&&!L.halfDone?'Intervalo':`${m.minute}'`;
  $('mProg').style.width=`${m.minute/90*100}%`;
  $('mCtrls').innerHTML=m.done?
    `<button class="pri" style="grid-column:1/5" onclick="leaveMatch()">Continuar ▶</button>`:
    `<button class="${L.speed===1?'on':''}" onclick="setSpeed(1)">1x</button><button class="${L.speed===2?'on':''}" onclick="setSpeed(2)">2x</button><button class="${L.speed===3?'on':''}" onclick="setSpeed(3)">4x</button><button onclick="skipMatch()">⏭ Pular</button>`;
  $('fAll').classList.toggle('on',L.filter==='all');$('fKey').classList.toggle('on',L.filter==='key');
  const KEY=['goal','card','red','half','end','sub','inj','save'];
  const evs=m.log.filter(e=>L.filter==='all'||KEY.includes(e.type)).slice().reverse();
  $('mLog').innerHTML=evs.map(e=>{
    let cls=e.type;if(e.type==='goal'&&e.side!==L.ui)cls+=' opp';
    return`<div class="ev ${cls}"><span class="m">${e.min}'</span><span>${e.text}</span></div>`;}).join('')||'<p class="muted">A bola vai rolar...</p>';
  const tot=a.poss+b.poss||1;
  const stat=(lbl,x,y)=>{const t=x+y||1;return`<div class="stat"><div class="lbl">${lbl}</div><span class="v">${x}</span><div class="sbar"><i style="width:${x/t*100}%"></i><i style="width:${y/t*100}%"></i></div><span class="v">${y}</span></div>`;};
  $('mStats').innerHTML=`<div class="stat"><div class="lbl">Posse de bola</div><span class="v">${Math.round(a.poss/tot*100)}%</span><div class="sbar"><i style="width:${a.poss/tot*100}%"></i><i style="width:${b.poss/tot*100}%"></i></div><span class="v">${Math.round(b.poss/tot*100)}%</span></div>`+
    stat('Finalizações',a.shots,b.shots)+stat('No gol',a.onT,b.onT)+stat('Faltas',a.fouls,b.fouls)+stat('Cartões',a.yel+a.red,b.yel+b.red)+
    `<div class="muted small" style="text-align:center;margin-top:6px">${esc(a.tactic)} × ${esc(b.tactic)}</div>`;
  const us=m.sides[L.ui];
  $('mField').innerHTML=us.field.map(x=>`<div class="mini"><span class="grow">${x.pos===0?'🧤 ':''}${esc(x.p.name)} <span class="muted small">${x.p.cls} ${ovr(x.p)}</span>${x.goals?` ⚽${x.goals>1?'x'+x.goals:''}`:''}${x.yellow?' 🟨':''}${x.out?' ❌':''}</span><span class="e">${ebar(x.energy)}</span></div>`).join('')+
    (us.bench.length?`<div class="muted small" style="margin-top:6px">Banco: ${us.bench.map(p=>esc(p.name)).join(', ')}</div>`:'');
  if(L.summary){
    const s=L.summary;const t={V:'✅ Vitória!',E:'➖ Empate',D:'❌ Derrota'}[s.res];
    $('mSummary').innerHTML=`<div class="box"><div style="font-weight:800;font-size:17px">${t}</div>
     <div>+${s.fichas} 🪙${s.trof?` · +${s.trof} 🏆 (goleada!)`:''}</div>
     ${s.lv.length?`<div class="small muted" style="margin-top:4px">⬆️ ${s.lv.map(esc).join(' · ')}</div>`:''}</div>`;
  }
}

// ---------- Modal / toast ----------
function modal(html){document.getElementById('modalBox').innerHTML=html;document.getElementById('modal').classList.remove('hidden');}
function closeModal(){document.getElementById('modal').classList.add('hidden');}
let toastT=null;
function toast(t){let el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';document.body.appendChild(el);}el.textContent=t;el.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>el.style.display='none',2000);}

// ---------- Início ----------
function init(){
  document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
  document.getElementById('modal').addEventListener('click',e=>{if(e.target.id==='modal'&&!(LIVE&&LIVE.m.half&&!LIVE.halfDone))closeModal();});
  if(load()){render();return;}
  modal(`<h2>⚽ Bem-vindo ao Futebol RPG</h2>
   <p>Você assumiu um time do <b>Campeonato do Bairro</b>. Monte seu quinteto, abra pacotes, evolua os jogadores e suba até a <b>Série A</b>.</p>
   <label class="small muted">Nome do clube</label>
   <input id="newName" value="Unidos da Esquina" maxlength="28">
   <button class="pri" style="width:100%;margin-top:12px" onclick="newGame(document.getElementById('newName').value.trim()||'Meu Clube');closeModal();render()">Começar</button>`);
  // estado temporário para não quebrar o HUD antes de começar
  S={fichas:0,trofeus:0};document.getElementById('hud').innerHTML='';
}
if(typeof document!=='undefined')init();
