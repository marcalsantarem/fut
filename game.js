'use strict';
/* =========================================================
   VÁRZEA ATÉ A SÉRIE A — núcleo do jogo (regras, motor, economia)
   ========================================================= */

// ---------- Utilidades ----------
const rnd=Math.random;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hashStr(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
const rint=(a,b,r=rnd)=>a+Math.floor(r()*(b-a+1));
const choice=(arr,r=rnd)=>arr[Math.floor(r()*arr.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function wpick(items,wf,r=rnd){let tot=0;const ws=items.map(i=>{const w=Math.max(0.0001,wf(i));tot+=w;return w;});let x=r()*tot;for(let i=0;i<items.length;i++){x-=ws[i];if(x<=0)return items[i];}return items[items.length-1];}
function shuffle(a,r=rnd){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const B=n=>`<b>${esc(n)}</b>`;

// ---------- Dados ----------
const CLASSES={
  GOL:{nome:'Goleiro',papel:'Tanker',desc:'Defende as finalizações.'},
  ZAG:{nome:'Zagueiro',papel:'Lutador',desc:'Desarma e marca os atacantes.'},
  VOL:{nome:'Volante',papel:'Suporte',desc:'Rouba bolas e segura a posse.'},
  MEI:{nome:'Meia',papel:'Habilidade',desc:'Cria chances e dá assistências.'},
  ATA:{nome:'Atacante',papel:'Assassino',desc:'Finaliza. Decide jogos.'},
};
const CLS_ORDER=['GOL','ZAG','VOL','MEI','ATA'];
const W={
  GOL:{fin:.15,cri:.25,mar:.35,gol:1},
  ZAG:{fin:.25,cri:.35,mar:1,gol:.15},
  VOL:{fin:.35,cri:.7,mar:.75,gol:.1},
  MEI:{fin:.6,cri:1,mar:.35,gol:.1},
  ATA:{fin:1,cri:.5,mar:.2,gol:.1},
};
const ATTR_LBL={fin:'Finalização',cri:'Criação',mar:'Marcação',gol:'Defesa no gol'};
const BASIC_STYLES=['Técnico','Força','Velocidade','Tático'];
const RARE_STYLES=['Craque','Raçudo'];
const STYLES=BASIC_STYLES.concat(RARE_STYLES);
const STYLE_ABBR={'Técnico':'TÉC','Força':'FOR','Velocidade':'VEL','Tático':'TÁT','Craque':'CRQ','Raçudo':'RAÇ'};
const BEATS={'Técnico':'Força','Força':'Velocidade','Velocidade':'Tático','Tático':'Técnico','Craque':'Raçudo','Raçudo':'Craque'};
function styleMult(a,b){if(!b)return 1;if(BEATS[a]===b)return 1.2;if(BEATS[b]===a)return 0.83;return 1;}

// Raridade: base de força, estrelas iniciais
const RAR=[
  {nome:'Comum',min:38,max:44,stars:1},
  {nome:'Rara',min:45,max:51,stars:2},
  {nome:'Épica',min:52,max:58,stars:3},
  {nome:'Lendária',min:59,max:65,stars:4},
];
const MAX_STARS=6;
const STAR_BONUS=2, LVL_BONUS=0.35;

const TRAITS={
  decisivo:{nome:'Decisivo',desc:'+30% de finalização a partir dos 75 minutos.'},
  paredao:{nome:'Paredão',desc:'+15% de defesa no gol.',cls:['GOL']},
  penalti:{nome:'Pega-pênalti',desc:'Muito mais chance de defender pênaltis.',cls:['GOL']},
  lider:{nome:'Líder',desc:'+5% em tudo para o time inteiro.'},
  pavio:{nome:'Pavio curto',desc:'+10% de marcação, mas leva muito mais cartões.'},
  motor:{nome:'Motor',desc:'Cansa na metade da velocidade.'},
  driblador:{nome:'Driblador',desc:'+15% de criação.',cls:['VOL','MEI','ATA']},
  artilheiro:{nome:'Artilheiro nato',desc:'+15% de finalização.',cls:['MEI','ATA']},
  raca:{nome:'Raça',desc:'+15% em tudo quando o time está perdendo.'},
  xerife:{nome:'Xerife',desc:'+15% de marcação.',cls:['ZAG','VOL']},
  vidro:{nome:'Vidro',desc:'Três vezes mais chance de lesão.'},
};
const TACTICS={
  'Equilibrado':{desc:'Sem bônus nem penalidade.'},
  'Ofensivo':{fin:1.12,cri:1.1,mar:.88,fat:1.15,desc:'Mais ataque, menos defesa. Cansa mais.'},
  'Defensivo':{fin:.85,cri:.9,mar:1.15,gol:1.05,desc:'Fecha a casinha. Ataca pouco.'},
  'Posse de bola':{cri:1.12,fin:.95,fat:.95,desc:'Fica com a bola, mas finaliza pior.'},
  'Contra-ataque':{fin:1.15,cri:.88,mar:1.05,desc:'Menos posse, chances mais perigosas.'},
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
const divPower=d=>33+d*4.3;
const HOME_ADV=1.05;

const FIRST=['Zé','Tião','Biro','Dudu','Juninho','Marquinhos','Fábio','Rogério','Careca','Neném','Tuta','Cacá','Didi','Lulinha','Washington','Edmílson','Robson','Cléber','Wellington','Jairo','Nildo','Toninho','Betão','Gilberto','Rafa','Kauã','Davi','Pedrão','Alemão','Baiano','Paraíba','Mineiro','Gaúcho','Índio','Magrão','Tinga','Wesley','Everton','Ademir','Joel','Nenê','Serginho','Valdir','Fumaça','Chicão','Bigode','Caio','Thiago','Lucas','Matheus','Gustavo','Diego','Bruno','Léo','Vini','Pirata','Foguinho','Sapinho','Tatu','Cabeção','Russo','Guga','Jorginho','Renan','Adriano','Felipe','Otávio','Maicon','Jefferson','Anderson','Cristian','Hugo','Ítalo','Luan','Samuel','Yago','Dinho','Branco','Zinho','Mazinho','Romarinho','Edinho'];
const LAST=['Silva','Souza','Ramalho','Carvalho','Pereira','Santos','Oliveira','Lima','Costa','Barbosa','Ferreira','Rocha','Almeida','Nogueira','Teixeira','Moura','Cardoso','Batista','Freitas','Mendes','Araújo','Pinto','Campos','Vieira','Monteiro','Duarte','Farias','Macedo','Siqueira','Prado','Paiva','Brandão','Coelho','Dantas','Gomes'];
function genName(r=rnd){return r()<0.5?choice(FIRST,r):`${choice(FIRST,r)} ${choice(LAST,r)}`;}
const T_PRE=['EC','SE','AA','GE','CA','União','Unidos do','Atlético','Esporte Clube','Grêmio','Real','Sport','Independente','Juventus do','Botafogo do','Vasquinho do','Estrela do','Operário do','Ferroviário do','Nacional do'];
const T_PLACE=['Vila Nova','Jardim América','Morro Alto','Parque das Flores','Boa Vista','São Jorge','Santa Rita','Bela Vista','Cidade Nova','Vila Rica','Campo Grande','Lagoa Seca','Serra Azul','Três Rios','Rio Claro','Pedra Branca','Monte Verde','Barra Funda','Vale do Sol','Alto da Serra','Porto Seguro','Ponte Velha','Areia Branca','Capão','Cachoeira','Brejo Grande','Santa Cruz','Vila Operária','Jardim Europa','Pinheiros','Ouro Preto','Baixada','Matinha','Coqueiral','Palmeiral','Quilombo','Mangueira','Ipiranga','Taquaral','Laranjeiras'];
const KIT_COLORS=[['#C8102E','#FFFFFF'],['#0B3D91','#FFFFFF'],['#151515','#FFFFFF'],['#0A7A3B','#FFFFFF'],['#F2C200','#0B3D91'],['#6A1B9A','#FFFFFF'],['#E35205','#151515'],['#00843D','#F2C200'],['#8B0000','#F2C200'],['#1E88E5','#151515'],['#FFFFFF','#C8102E'],['#FFFFFF','#0A7A3B'],['#5D4037','#FFFFFF'],['#00695C','#FFFFFF'],['#151515','#C8102E'],['#AD1457','#FFFFFF']];
function teamCode(name){
  const skip=['do','da','de','dos','das','EC','SE','AA','GE','CA','Esporte','Clube'];
  const w=name.split(' ').filter(x=>!skip.includes(x));
  let c=w.length>=2?(w[0][0]+w[1].slice(0,2)):(w[0]||name).slice(0,3);
  return c.normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();
}

// ---------- Estado ----------
const SAVE_KEY='varzea_rpg_v2';
let S=null;
function newGame(opts){
  S={v:2,club:{name:opts.name||'Unidos da Esquina',c1:opts.c1||'#C8102E',c2:opts.c2||'#FFFFFF',pat:opts.pat||0},
     fichas:120,trofeus:0,players:[],lineup:[null,null,null,null,null],bench:[null,null],tactic:'Equilibrado',
     div:0,season:1,round:0,teams:null,schedule:null,table:null,shop:[],pity:0,nextId:1,
     history:[],lastResults:[],bestDiv:0,stats:{j:0,v:0,e:0,d:0,gp:0,gc:0,titles:0}};
  S.club.code=teamCode(S.club.name);
  ['GOL','ZAG','VOL','MEI','ATA','ZAG','MEI'].forEach(c=>S.players.push(genPlayer({rar:0,cls:c})));
  autoLineup();genShop();startSeason();save();
}
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}
function load(){try{const t=localStorage.getItem(SAVE_KEY);if(t){const s=JSON.parse(t);if(s&&s.v===2){S=s;return true;}}}catch(e){}return false;}

// ---------- Jogadores ----------
function genVar(r=rnd){return{fin:0.92+r()*0.16,cri:0.92+r()*0.16,mar:0.92+r()*0.16,gol:0.92+r()*0.16};}
function genTraits(rar,cls,r=rnd){
  const n=rar===0?(r()<0.25?1:0):rar===1?1:rar===2?(r()<0.4?2:1):2;
  const pool=Object.keys(TRAITS).filter(k=>(!TRAITS[k].cls||TRAITS[k].cls.includes(cls))&&(k!=='vidro'||rar<=1));
  return shuffle(pool,r).slice(0,n);
}
function genPlayer({rar=0,cls=null,style=null}={}){
  cls=cls||wpick(CLS_ORDER,c=>c==='GOL'?0.55:1);
  if(!style)style=(rar>=2&&rnd()<0.2)?choice(RARE_STYLES):choice(BASIC_STYLES);
  const R=RAR[rar];
  return{id:S.nextId++,name:genName(),cls,style,rar,stars:R.stars,lvl:1,xp:0,base:rint(R.min,R.max),
    var:genVar(),traits:genTraits(rar,cls),energy:100,injured:0,susp:0,jogos:0,gols:0,isNew:true,seed:Math.floor(rnd()*1e9)};
}
function ovr(p){if(p.fixed!=null)return p.fixed;return Math.round(p.base+(p.lvl-1)*LVL_BONUS+(p.stars-RAR[p.rar].stars)*STAR_BONUS);}
function attr(p,k){return clamp(Math.round(ovr(p)*W[p.cls][k]*(p.var?p.var[k]:1)),1,99);}
const maxLvl=p=>8+p.stars*4;
const xpNeed=l=>50+l*20;
function gainXp(p,x){
  if(p.lvl>=maxLvl(p)){p.xp=0;return 0;}
  p.xp+=x;let up=0;
  while(p.lvl<maxLvl(p)&&p.xp>=xpNeed(p.lvl)){p.xp-=xpNeed(p.lvl);p.lvl++;up++;}
  if(p.lvl>=maxLvl(p))p.xp=0;
  return up;
}
const byId=id=>S.players.find(p=>p.id===id);
const available=p=>!!p&&p.injured<=0&&p.susp<=0;
const inSquad=id=>S.lineup.includes(id)||S.bench.includes(id);
const sellValue=p=>[6,20,60,180][p.rar]+(p.stars-RAR[p.rar].stars)*[4,12,30,80][p.rar];
const fuseNeed=p=>[0,1,1,2,2,3][p.stars]||3;
function fuseMaterials(p){
  return S.players.filter(x=>x.id!==p.id&&x.style===p.style&&x.rar>=p.rar&&!inSquad(x.id)).sort((a,b)=>a.rar-b.rar||ovr(a)-ovr(b));
}
function canFuse(p){return p.stars<MAX_STARS&&fuseMaterials(p).length>=fuseNeed(p);}
function doFuse(id){
  const p=byId(id);if(!p||!canFuse(p))return false;
  const use=fuseMaterials(p).slice(0,fuseNeed(p)).map(x=>x.id);
  S.players=S.players.filter(x=>!use.includes(x.id));
  p.stars++;save();return true;
}
function sellPlayer(id){
  const p=byId(id);if(!p||inSquad(id))return 0;
  const v=sellValue(p);S.fichas+=v;S.players=S.players.filter(x=>x.id!==id);save();return v;
}
function autoLineup(){
  const sc=p=>ovr(p)*(0.55+0.45*p.energy/100);
  const av=S.players.filter(available).sort((a,b)=>sc(b)-sc(a));
  const gk=av.find(p=>p.cls==='GOL');
  const rest=av.filter(p=>p!==gk);
  const pick=[];
  const take=c=>{const p=rest.find(x=>x.cls===c&&!pick.includes(x));if(p)pick.push(p);};
  take('ATA');take('ZAG');take('MEI');
  rest.forEach(p=>{if(pick.length<4&&!pick.includes(p))pick.push(p);});
  S.lineup=[gk?gk.id:null].concat([0,1,2,3].map(i=>pick[i]?pick[i].id:null));
  const bc=rest.filter(p=>!pick.includes(p));
  S.bench=[bc[0]?bc[0].id:null,bc[1]?bc[1].id:null];
}
function lineupProblems(){
  const pr=[];
  if(S.lineup.some(x=>x==null))pr.push('Faltam titulares. Escale os 5.');
  const gk=byId(S.lineup[0]);if(!gk||gk.cls!=='GOL')pr.push('A vaga do gol precisa de um goleiro.');
  S.lineup.forEach(id=>{const p=byId(id);if(p&&!available(p))pr.push(`${p.name} está ${p.injured>0?'lesionado':'suspenso'}.`);});
  return pr;
}

// ---------- Adversários (fixos por divisão) ----------
const DIV_CACHE={};
function divTeams(d){
  if(DIV_CACHE[d])return DIV_CACHE[d];
  const dv=DIVS[d],r=mulberry32(1000+d*97);
  const places=shuffle(T_PLACE,r),pres=shuffle(T_PRE,r),kits=shuffle(KIT_COLORS,r);
  const teams=[];const n=dv.n-1;
  for(let i=0;i<n;i++){
    // ranking interno: do favorito ao saco de pancadas
    const power=divPower(d)+6-(i/(n-1))*11+(r()*2-1);
    const pool=shuffle(['ZAG','ZAG','VOL','MEI','MEI','ATA','VOL'],r);
    const comp=['GOL',pool[0],pool[1],pool[2],'ATA'];
    if(!comp.includes('ZAG'))comp[1]='ZAG';
    const name=`${pres[i%pres.length]} ${places[i]}`;
    const kit=kits[i%kits.length];
    const players=comp.map((c,k)=>({id:`ai${d}_${i}_${k}`,name:genName(r),cls:c,
      style:(d>=4&&r()<0.12)?choice(RARE_STYLES,r):choice(BASIC_STYLES,r),
      fixed:Math.round(power+rint(-3,3,r)),var:genVar(r),
      traits:r()<0.3?genTraits(1,c,r).slice(0,1):[],energy:100,
      rar:clamp(Math.floor((power-35)/12),0,3),stars:1,seed:Math.floor(r()*1e9)}));
    teams.push({id:`t${d}_${i}`,name,code:teamCode(name),c1:kit[0],c2:kit[1],pat:Math.floor(r()*5),
      players,tactic:choice(Object.keys(TACTICS),r),power:Math.round(power)});
  }
  DIV_CACHE[d]=teams;return teams;
}
function teamInfo(idx){
  const t=S.teams[idx];
  if(t.id==='user')return{id:'user',name:S.club.name,code:S.club.code,c1:S.club.c1,c2:S.club.c2,pat:S.club.pat,user:true};
  return divTeams(S.div).find(x=>x.id===t.id);
}

// ---------- Temporada ----------
function roundRobin(n,r=rnd){
  const ids=shuffle([...Array(n).keys()],r);const rounds=[];
  for(let k=0;k<n-1;k++){
    const pairs=[];
    for(let i=0;i<n/2;i++){const a=ids[i],b=ids[n-1-i];pairs.push((k+i)%2?[a,b]:[b,a]);}
    rounds.push(pairs);ids.splice(1,0,ids.pop());
  }
  return rounds;
}
function startSeason(){
  const ai=divTeams(S.div);
  S.teams=[{id:'user'}].concat(ai.map(t=>({id:t.id})));
  S.schedule=roundRobin(S.teams.length);
  S.table=S.teams.map(()=>({P:0,J:0,V:0,E:0,D:0,GP:0,GC:0,form:[]}));
  S.round=0;S.lastResults=[];
}
function addResult(i,j,gi,gj){
  const a=S.table[i],b=S.table[j];
  a.J++;b.J++;a.GP+=gi;a.GC+=gj;b.GP+=gj;b.GC+=gi;
  let ra,rb;
  if(gi>gj){a.V++;a.P+=3;b.D++;ra='V';rb='D';}else if(gi<gj){b.V++;b.P+=3;a.D++;ra='D';rb='V';}else{a.E++;b.E++;a.P++;b.P++;ra=rb='E';}
  a.form=(a.form||[]).concat(ra).slice(-5);b.form=(b.form||[]).concat(rb).slice(-5);
}
function standings(){
  return S.teams.map((t,i)=>({i,...S.table[i]})).sort((x,y)=>y.P-x.P||(y.GP-y.GC)-(x.GP-x.GC)||y.GP-x.GP||y.V-x.V||x.i-y.i);
}
const userPos=()=>standings().findIndex(x=>x.i===0)+1;
const seasonOver=()=>S.round>=S.schedule.length;
function nextFixture(){
  if(seasonOver())return null;
  const pair=S.schedule[S.round].find(p=>p[0]===0||p[1]===0);
  return{home:pair[0],away:pair[1],opp:pair[0]===0?pair[1]:pair[0],isHome:pair[0]===0};
}

// ---------- Motor da partida ----------
function eff(m,s,x,key){
  const p=x.p,t=p.traits||[];
  let v=ovr(p)*W[p.cls][key]*(p.var?p.var[key]:1);
  v*=0.7+0.3*x.energy/100;
  if(key==='fin'){if(t.includes('artilheiro'))v*=1.15;if(t.includes('decisivo')&&m.minute>=75)v*=1.3;}
  if(key==='cri'&&t.includes('driblador'))v*=1.15;
  if(key==='mar'){if(t.includes('xerife'))v*=1.15;if(t.includes('pavio'))v*=1.1;}
  if(key==='gol'&&t.includes('paredao'))v*=1.15;
  if(t.includes('raca')&&s.goals<m.other(s).goals)v*=1.15;
  if(s.lider)v*=1.05;
  if(s.idx===0)v*=HOME_ADV;
  const tm=TACTICS[s.tactic][key];if(tm)v*=tm;
  return v;
}
const TXT={
  goal:[s=>`${s} solta a bomba e estufa a rede!`,s=>`${s} tira do goleiro com categoria!`,s=>`${s} aparece livre e não perdoa!`,s=>`Chute colocado de ${s}, no cantinho!`,s=>`${s} sobe mais que todo mundo e testa pro fundo da rede!`,s=>`${s} pega de primeira. Que golaço!`],
  goalA:[(s,a)=>`${a} dá um passe açucarado e ${s} só empurra!`,(s,a)=>`Tabela entre ${a} e ${s}, que finaliza com frieza!`,(s,a)=>`${a} cruza na medida e ${s} completa!`,(s,a)=>`${a} enfia no meio da zaga, ${s} toca na saída do goleiro!`],
  save:[(s,g)=>`${s} finaliza firme, mas ${g} faz grande defesa!`,(s,g)=>`${g} voa e espalma o chute de ${s}!`,(s,g)=>`${s} bate cruzado, ${g} segura firme.`,(s,g)=>`${g} sai do gol e abafa ${s}.`],
  miss:[s=>`${s} arrisca de longe. Pra fora.`,s=>`${s} finaliza por cima do gol.`,s=>`${s} pega mal na bola e manda pra lateral.`,s=>`${s} chuta e a bola raspa a trave!`],
  tackle:[(a,d)=>`${d} chega firme e desarma ${a}.`,(a,d)=>`${a} tenta o drible, mas ${d} leva a melhor.`,(a,d)=>`${d} intercepta o passe de ${a}.`,(a,d)=>`Boa leitura de ${d}, que corta a jogada de ${a}.`],
  build:[(a,t)=>`${t} troca passes no meio, ${a} comanda a jogada.`,(a,t)=>`${a} carrega a bola pela ponta.`],
  foul:[(a,d)=>`Falta de ${d} em ${a}.`,(a,d)=>`${d} derruba ${a}. O juiz marca.`],
};
class Match{
  constructor(home,away){
    this.minute=0;this.log=[];this.done=false;this.half=false;this.zone=50;this.lastGoal=null;
    this.sides=[home,away].map((t,idx)=>{
      const s={idx,name:t.name,code:t.code,user:!!t.user,tactic:t.tactic||'Equilibrado',field:[],bench:(t.bench||[]).slice(),
        goals:0,shots:0,onT:0,poss:0,fouls:0,yel:0,red:0,subs:1,all:[],lider:false,info:t};
      s.field=t.players.map((p,i)=>this.mkSlot(p,i));s.all=s.field.slice();return s;
    });
  }
  mkSlot(p,pos){return{p,pos,energy:p.energy==null?100:p.energy,yellow:0,out:false,goals:0,injured:false,red:false};}
  other(s){return this.sides[1-s.idx];}
  active(s,noGK){return s.field.filter(x=>!x.out&&(!noGK||x.pos!==0));}
  keeper(s){const k=s.field.find(x=>x.pos===0&&!x.out);if(k)return k;const a=this.active(s);if(!a.length)return null;return a.reduce((b,x)=>eff(this,s,x,'gol')>eff(this,s,b,'gol')?x:b);}
  add(text,type,s){this.log.push({min:this.minute,text,type:type||'',side:s?s.idx:null});}
  goalZone(s){return s.idx===0?92:8;}
  sub(s,outSlot,inP,auto){
    const i=s.field.indexOf(outSlot);if(i<0)return false;
    const ns=this.mkSlot(inP,outSlot.pos);s.field[i]=ns;s.all.push(ns);
    s.bench=s.bench.filter(p=>p!==inP);s.subs--;
    this.add(`${esc(s.name)}: sai ${B(outSlot.p.name)}, entra ${B(inP.name)}${auto?' (troca forçada)':''}.`,'sub',s);
    return true;
  }
  injure(s,x){
    x.injured=true;
    this.add(`${B(x.p.name)} sente a coxa e pede para sair.`,'inj',s);
    let rep=null;
    if(s.subs>0&&s.bench.length){
      const c=s.bench.filter(available);
      rep=x.pos===0?(c.find(p=>p.cls==='GOL')||c[0]):c.sort((a,b)=>ovr(b)-ovr(a))[0];
    }
    if(rep)this.sub(s,x,rep,true);else{x.out=true;this.add(`${esc(s.name)} fica com um a menos.`,'info',s);}
  }
  card(s,x){
    const t=x.p.traits||[],r=rnd();
    if(r<0.015){x.red=true;x.out=true;s.red++;this.add(`Vermelho direto para ${B(x.p.name)}!`,'red',s);return;}
    if(r<(t.includes('pavio')?0.45:0.2)){
      x.yellow++;s.yel++;
      if(x.yellow>=2){x.red=true;x.out=true;s.red++;this.add(`Segundo amarelo. ${B(x.p.name)} está expulso.`,'red',s);}
      else this.add(`Amarelo para ${B(x.p.name)}.`,'card',s);
    }
  }
  tick(){
    if(this.done)return;
    this.minute++;const m=this.minute;
    for(const s of this.sides){
      s.lider=this.active(s).some(x=>x.p.traits.includes('lider'));
      const tf=TACTICS[s.tactic].fat||1;
      for(const x of this.active(s)){
        x.energy=Math.max(0,x.energy-0.38*tf*(x.p.traits.includes('motor')?0.5:1));
        const pinj=0.00035*(x.p.traits.includes('vidro')?3:1)*(1+(100-x.energy)/60);
        if(rnd()<pinj)this.injure(s,x);
      }
    }
    this.zone+=(50-this.zone)*0.15;
    if(rnd()<0.45)this.action();
    if(m===45){this.half=true;this.add('Fim do primeiro tempo.','half');this.sides.forEach(s=>{if(!s.user)this.aiHalftime(s);});}
    if(m>=90){this.done=true;const[a,b]=this.sides;this.add(`Fim de jogo. ${esc(a.name)} ${a.goals} x ${b.goals} ${esc(b.name)}.`,'end');}
  }
  aiHalftime(s){const o=this.other(s);if(s.goals<o.goals)s.tactic='Ofensivo';else if(s.goals>o.goals)s.tactic='Defensivo';}
  possVal(s){let l=this.active(s,true);if(!l.length)l=this.active(s);return l.reduce((t,x)=>t+eff(this,s,x,'cri')*0.6+eff(this,s,x,'mar')*0.4,0)+1;}
  action(){
    const[A,Bs]=this.sides;const pa=this.possVal(A),pb=this.possVal(Bs);
    const S_=rnd()<pa/(pa+pb)?A:Bs,D=this.other(S_);S_.poss++;
    let al=this.active(S_,true);if(!al.length)al=this.active(S_);
    const att=al.length?wpick(al,x=>eff(this,S_,x,'fin')+eff(this,S_,x,'cri')*0.7):null;if(!att)return;
    const dl=this.active(D,true);const def=dl.length?wpick(dl,x=>eff(this,D,x,'mar')):null;
    let a=eff(this,S_,att,'cri')*0.55+eff(this,S_,att,'fin')*0.45;
    const d=def?eff(this,D,def,'mar'):3;
    a*=styleMult(att.p.style,def?def.p.style:null);
    this.zone=S_.idx===0?65:35;
    if(def&&rnd()<0.13*(def.p.traits.includes('pavio')?1.6:1)){
      D.fouls++;
      if(rnd()<0.08){this.penalty(S_,D,att,def);return;}
      if(rnd()<0.5)this.add(choice(TXT.foul)(B(att.p.name),B(def.p.name)),'',D);
      this.card(D,def);return;
    }
    if(rnd()<a/(a+d*1.2))this.shot(S_,D,att);
    else if(rnd()<0.35){
      if(def){
        let t=choice(TXT.tackle)(B(att.p.name),B(def.p.name));
        if(styleMult(def.p.style,att.p.style)>1)t+=` <span class="adv">${def.p.style} vence ${att.p.style}</span>`;
        this.add(t,'',D);
      }else this.add(choice(TXT.build)(B(att.p.name),esc(S_.name)),'',S_);
    }
  }
  shot(S_,D,att){
    let shooter=att,assist=null;
    if(att.p.cls!=='ATA'&&rnd()<0.55){const at=this.active(S_,true).filter(x=>x.p.cls==='ATA'&&x!==att);if(at.length){assist=att;shooter=choice(at);}}
    S_.shots++;this.zone=this.goalZone(S_);
    const fin=eff(this,S_,shooter,'fin'),gk=this.keeper(D),g=gk?eff(this,D,gk,'gol'):5;
    const pT=clamp(0.3+fin/(fin+g)*0.4,0.3,0.7);
    if(rnd()<pT){
      S_.onT++;
      if(rnd()<fin/(fin+g*1.8)){
        S_.goals++;shooter.goals++;
        let t=assist?choice(TXT.goalA)(B(shooter.p.name),B(assist.p.name)):choice(TXT.goal)(B(shooter.p.name));
        if(shooter.p.traits.includes('decisivo')&&this.minute>=75)t+=' <span class="adv">Decisivo</span>';
        this.add(t,'goal',S_);this.lastGoal={side:S_.idx,name:shooter.p.name,min:this.minute};
      }else this.add(choice(TXT.save)(B(shooter.p.name),B(gk?gk.p.name:'a defesa')),'save',S_);
    }else if(rnd()<0.6)this.add(choice(TXT.miss)(B(shooter.p.name)),'',S_);
  }
  penalty(S_,D,att,def){
    this.add(`Pênalti! ${B(def.p.name)} derruba ${B(att.p.name)} dentro da área.`,'pen',D);
    this.card(D,def);
    const tk=this.active(S_,true);if(!tk.length)return;
    const t=tk.reduce((b,x)=>eff(this,S_,x,'fin')>eff(this,S_,b,'fin')?x:b);
    const gk=this.keeper(D),fin=eff(this,S_,t,'fin'),g=gk?eff(this,D,gk,'gol'):5;
    let p=clamp(0.72+(fin-g)/250,0.55,0.9);if(gk&&gk.p.traits.includes('penalti'))p-=0.2;
    S_.shots++;S_.onT++;this.zone=this.goalZone(S_);
    if(rnd()<p){S_.goals++;t.goals++;this.add(`${B(t.p.name)} cobra no canto. Gol de pênalti!`,'goal',S_);this.lastGoal={side:S_.idx,name:t.p.name,min:this.minute};}
    else this.add(`${B(gk?gk.p.name:'O goleiro')} pega o pênalti de ${B(t.p.name)}!`,'save',D);
  }
  runToEnd(){while(!this.done)this.tick();}
}

// ---------- Loja ----------
const PACKS={
  basico:{nome:'Pacotinho',cur:'fichas',price:90,n:3,w:[80,17,2.7,0.3],tier:0},
  posicao:{nome:'Pacote de posição',cur:'fichas',price:160,n:2,w:[70,24,5.5,0.5],tier:1},
  estilo:{nome:'Pacote de estilo',cur:'trofeus',price:4,n:2,w:[50,38,10.5,1.5],tier:1},
  premium:{nome:'Pacote de ouro',cur:'trofeus',price:10,n:3,w:[0,62,32,6],tier:2},
  lendario:{nome:'Figurinha brilhante',cur:'trofeus',price:25,n:1,w:[0,0,0,100],tier:3},
};
const PITY=80;
function genShop(){
  const items=[{type:'basico'}];
  const opts=['posicao','posicao','estilo','estilo','premium','basico'];
  for(let i=0;i<3;i++){
    const t=choice(opts),it={type:t};
    if(t==='posicao')it.cls=choice(CLS_ORDER);
    if(t==='estilo')it.style=choice(BASIC_STYLES);
    items.push(it);
  }
  if(rnd()<0.1)items.push({type:'lendario',style:choice(STYLES)});
  S.shop=items.map((x,i)=>({...x,id:i,sold:false}));
}
function packTitle(it){
  if(it.type==='posicao')return`${CLASSES[it.cls].nome}s`;
  if(it.type==='estilo')return`Estilo ${it.style}`;
  if(it.type==='lendario')return`Brilhante ${it.style}`;
  return PACKS[it.type].nome;
}
function buyPack(id){
  const it=S.shop.find(x=>x.id===id);if(!it||it.sold)return{err:'Esse pacote já foi comprado.'};
  const P=PACKS[it.type];
  if(S[P.cur]<P.price)return{err:P.cur==='fichas'?'Fichas insuficientes.':'Troféus insuficientes.'};
  S[P.cur]-=P.price;it.sold=true;
  const got=[];
  for(let i=0;i<P.n;i++){
    let rar=wpick([0,1,2,3],r=>P.w[r]);
    if(S.pity>=PITY-1)rar=3;
    if(rar===3)S.pity=0;else S.pity++;
    got.push(genPlayer({rar,cls:it.cls||null,style:it.style||null}));
  }
  S.players.push(...got);save();
  return{got,it};
}
function refreshShop(){if(S.fichas<30)return false;S.fichas-=30;genShop();save();return true;}

// ---------- Rodada ----------
function userTeamForMatch(){
  return{name:S.club.name,code:S.club.code,c1:S.club.c1,c2:S.club.c2,pat:S.club.pat,user:true,tactic:S.tactic,
    players:S.lineup.map(byId),bench:S.bench.map(byId).filter(available)};
}
function makeUserMatch(){
  const f=nextFixture();if(!f)return null;
  const o=teamInfo(f.opp);
  const ot={...o,players:o.players,bench:[],tactic:o.tactic};
  const u=userTeamForMatch();
  const m=f.isHome?new Match(u,ot):new Match(ot,u);
  return{m,ui:f.isHome?0:1,fx:f};
}
// Aplica o resultado da partida do usuário, simula o resto da rodada e devolve um resumo.
function completeRound(m,ui,fx){
  const us=m.sides[ui],op=m.other(us);
  const res=us.goals>op.goals?'V':us.goals===op.goals?'E':'D';
  const lv=[];
  for(const x of us.all){
    const p=x.p;p.energy=Math.round(x.energy);p.jogos++;p.gols+=x.goals;
    const up=gainXp(p,30+(res==='V'?15:res==='E'?6:0)+x.goals*10);
    if(up)lv.push({name:p.name,lvl:p.lvl});
    if(x.injured)p.injured=rint(1,3)+1;
    if(x.red)p.susp=2;
  }
  S.bench.map(byId).forEach(p=>{if(p&&!us.all.some(x=>x.p===p))gainXp(p,6);});
  const mult=1+S.div*0.15;
  const fichas=Math.round((res==='V'?35:res==='E'?18:10)*mult);
  S.fichas+=fichas;
  const st=S.stats;st.j++;st[res.toLowerCase()]++;st.gp+=us.goals;st.gc+=op.goals;
  addResult(fx.home,fx.away,m.sides[0].goals,m.sides[1].goals);
  const results=[{h:fx.home,a:fx.away,gh:m.sides[0].goals,ga:m.sides[1].goals}];
  for(const pair of S.schedule[S.round]){
    if(pair[0]===0||pair[1]===0)continue;
    const ta=teamInfo(pair[0]),tb=teamInfo(pair[1]);
    const mm=new Match({...ta},{...tb});mm.runToEnd();
    addResult(pair[0],pair[1],mm.sides[0].goals,mm.sides[1].goals);
    results.push({h:pair[0],a:pair[1],gh:mm.sides[0].goals,ga:mm.sides[1].goals});
  }
  S.lastResults=results;
  S.round++;
  for(const p of S.players){
    p.energy=Math.min(100,(p.energy||0)+30);
    if(p.injured>0)p.injured--;
    if(p.susp>0)p.susp--;
  }
  genShop();save();
  return{res,fichas,lv,gf:us.goals,ga:op.goals};
}
function endSeason(){
  const st=standings(),pos=st.findIndex(x=>x.i===0)+1,dv=DIVS[S.div],n=dv.n;
  let move=0;
  if(dv.up&&pos<=dv.up)move=1;else if(dv.down&&pos>n-dv.down)move=-1;
  const champ=pos===1;
  const fichas=Math.round((n-pos+1)*15*(1+S.div*0.2));
  const trof=(champ?2+Math.floor(S.div/3):0)+(move===1?1:0)+(pos<=Math.ceil(n/2)?1:0);
  S.fichas+=fichas;S.trofeus+=trof;if(champ)S.stats.titles++;
  const from=dv.nome;
  S.history.push({season:S.season,div:from,pos,move,champ});
  S.div=clamp(S.div+move,0,DIVS.length-1);S.bestDiv=Math.max(S.bestDiv,S.div);S.season++;
  startSeason();save();
  return{pos,move,champ,fichas,trof,from,to:DIVS[S.div].nome,n};
}

// Garoto da base: recurso grátis quando falta gente para escalar
function canCallYouth(){
  const av=S.players.filter(available);
  return av.length<7||!av.some(p=>p.cls==='GOL');
}
function callYouth(){
  const av=S.players.filter(available);
  const cls=!av.some(p=>p.cls==='GOL')?'GOL':null;
  const p=genPlayer({rar:0,cls});p.base=rint(33,37);p.traits=[];
  S.players.push(p);save();return p;
}

/* =========================================================
   INTERFACE
   ========================================================= */
const $=s=>document.querySelector(s);

// ---------- Ícones ----------
const I={
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  shirt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 3 3 6l2 5 3-1v11h8V10l3 1 2-5-5-3c0 2-1.8 3-4 3S8 5 8 3z"/></svg>',
  ball:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.2"/><path d="m12 7.2 4.3 3.1-1.6 5h-5.4l-1.6-5z" fill="currentColor"/><path d="M12 7.2V2.9M16.3 10.3l4.2-1.5M14.7 15.3l2.6 3.7M9.3 15.3l-2.6 3.7M7.7 10.3 3.5 8.8"/></svg>',
  bag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  table:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  coin:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#E8A916"/><circle cx="12" cy="12" r="7.5" fill="#FFC629" stroke="#C9930A" stroke-width="1.2"/><path d="M10 8h4.5M10 8v8M10 12h3.5" stroke="#8A5E00" stroke-width="2.2" stroke-linecap="round"/></svg>',
  trophy:'<svg viewBox="0 0 24 24"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#FFC629"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" fill="none" stroke="#FFC629" stroke-width="2"/><path d="M10 13h4l-.5 4h-3z" fill="#E8A916"/><rect x="7.5" y="17" width="9" height="3.5" rx="1" fill="#C9930A"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="m12 2 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6z" fill="#FFC629"/></svg>',
  starE:'<svg viewBox="0 0 24 24"><path d="m12 2 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6z" fill="rgba(255,255,255,.18)"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  cross:'<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#E5383B"/><path d="M12 6.5v11M6.5 12h11" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>',
  yel:'<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="2" fill="#FFC629" transform="rotate(10 12 12)"/></svg>',
  red:'<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="2" fill="#E5383B" transform="rotate(10 12 12)"/></svg>',
  swap:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v14M3 14l4 4 4-4" stroke="#E5383B"/><path d="M17 20V6M21 10l-4-4-4 4" stroke="#2BB673"/></svg>',
  glove:'<svg viewBox="0 0 24 24" fill="none" stroke="#3BA7FF" stroke-width="2" stroke-linejoin="round"><path d="M7 21v-8l-2-3a1.5 1.5 0 0 1 2.5-1.6L9 10V4.5a1.5 1.5 0 0 1 3 0V10V3.5a1.5 1.5 0 0 1 3 0V10V5a1.5 1.5 0 0 1 3 0v9c0 4-2 7-5 7z"/></svg>',
  whistle:'<svg viewBox="0 0 24 24" fill="none" stroke="#FFC629" stroke-width="2"><circle cx="9" cy="14" r="6"/><path d="M13 10h8v4h-4"/><circle cx="9" cy="14" r="1.5" fill="#FFC629"/></svg>',
  pen:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#E5383B"/><path d="M12 6.5v7" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="17.3" r="1.7" fill="#fff"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01" stroke-linecap="round"/></svg>',
  bolt:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  pack:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3"><circle cx="24" cy="24" r="19"/><path d="m24 14 9 6.5-3.4 10.5H18.4L15 20.5z" fill="currentColor"/></svg>',
};
const EV_ICON={goal:I.ball.replace('currentColor','#FFC629').replace('currentColor','#FFC629').replace('currentColor','#FFC629'),card:I.yel,red:I.red,sub:I.swap,inj:I.cross,save:I.glove,half:I.whistle,end:I.whistle,pen:I.pen};

// ---------- Escudos ----------
let CREST_N=0;
function crest(t,size=40){
  const id='cr'+(CREST_N++),c1=t.c1,c2=t.c2,pat=t.pat||0;
  const sh='M6 4h52v26c0 17-12 28-26 34C18 58 6 47 6 30z';
  const fills=[
    `<rect width="64" height="68" fill="${c1}"/>`,
    `<rect width="64" height="68" fill="${c1}"/><rect x="14" width="9" height="68" fill="${c2}"/><rect x="32" width="9" height="68" fill="${c2}"/><rect x="50" width="9" height="68" fill="${c2}"/>`,
    `<rect width="64" height="68" fill="${c1}"/><polygon points="0,8 12,0 64,54 64,68 52,68 0,16" fill="${c2}"/>`,
    `<rect width="64" height="68" fill="${c1}"/><rect x="32" width="32" height="68" fill="${c2}"/>`,
    `<rect width="64" height="68" fill="${c1}"/><rect y="22" width="64" height="16" fill="${c2}"/>`,
  ];
  const txt=size>=30?`<text x="32" y="${pat===4?35:37}" text-anchor="middle" dominant-baseline="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="900" font-size="17" fill="#fff" stroke="#0A1229" stroke-width="3" paint-order="stroke">${esc(t.code||'')}</text>`:'';
  return`<svg width="${size}" height="${Math.round(size*68/64)}" viewBox="0 0 64 68" aria-hidden="true"><defs><clipPath id="${id}"><path d="${sh}"/></clipPath></defs>
  <g clip-path="url(#${id})">${fills[pat%5]}<rect width="64" height="12" y="4" fill="rgba(255,255,255,.15)"/></g>
  <path d="${sh}" fill="none" stroke="#0A1229" stroke-width="3.5"/>${txt}</svg>`;
}

// ---------- Rostos ----------
const SKINS=['#F3CDA8','#E5B48A','#C98E5E','#A46A3F','#7A4B2A','#5A3520'];
const HAIRS=['#1A1410','#2E1F14','#5B3A1E','#9A6A35','#D8B36A','#C9C9C9'];
function portrait(p,shirt,trim){
  const r=mulberry32(p.seed||hashStr(p.id));
  const skin=choice(SKINS,r),hc=choice(HAIRS,r),hs=Math.floor(r()*7),beard=r()<0.25,band=r()<0.1,stache=!beard&&r()<0.12;
  let back='',front='';
  if(hs===0)front=`<path d="M31 41C31 25 40 21 50 21s19 4 19 20c-3-8-9-11-19-11s-16 3-19 11z" fill="${hc}"/>`;
  if(hs===1)front=`<path d="M30 43C27 22 42 16 52 17c13 1 21 9 18 26-3-10-9-15-20-15-10 0-17 5-20 15z" fill="${hc}"/>`;
  if(hs===2)back=`<circle cx="50" cy="33" r="24" fill="${hc}"/>`;
  if(hs===3)front=`<path d="M33 37c1-10 7-14 17-14s16 4 17 14c-4-5-10-7-17-7s-13 2-17 7z" fill="${hc}" opacity=".55"/><path d="M45 31c-1-14 9-17 13-10 2 4 0 9-2 10z" fill="${hc}"/>`;
  if(hs===5){back=`<path d="M30 42C28 20 72 20 70 42v20c-6-4-34-4-40 0z" fill="${hc}"/>`;front=`<path d="M31 40c2-14 10-19 19-19s17 5 19 19c-5-7-11-9-19-9s-14 2-19 9z" fill="${hc}"/>`;}
  if(hs===6)front=`<path d="M31 39c0-13 8-19 19-19s19 6 19 19" fill="none" stroke="${hc}" stroke-width="5" stroke-dasharray="3 3"/>`;
  return`<svg viewBox="0 0 100 100" aria-hidden="true">${back}
   <path d="M12 100c2-19 17-28 38-28s36 9 38 28z" fill="${shirt}"/>
   <path d="M12 100c2-19 17-28 38-28" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
   <rect x="43" y="58" width="14" height="17" rx="5" fill="${skin}"/><rect x="43" y="58" width="14" height="8" fill="rgba(0,0,0,.15)"/>
   <path d="M40 73l10 10 10-10" fill="none" stroke="${trim}" stroke-width="4" stroke-linejoin="round"/>
   <circle cx="31" cy="46" r="5" fill="${skin}"/><circle cx="69" cy="46" r="5" fill="${skin}"/>
   <ellipse cx="50" cy="44" rx="19" ry="22" fill="${skin}"/>
   ${beard?`<path d="M32 47c1 16 9 20 18 20s17-4 18-20c-3 9-9 12-18 12s-15-3-18-12z" fill="${hc}" opacity=".9"/>`:''}
   ${front}${band?`<rect x="31" y="33" width="38" height="5" rx="2" fill="${trim}"/>`:''}
   <path d="M38 40l7-1M55 39l7 1" stroke="${hc==='#C9C9C9'?'#777':hc}" stroke-width="2.4" stroke-linecap="round"/>
   <circle cx="42.5" cy="46" r="2.1" fill="#16110D"/><circle cx="57.5" cy="46" r="2.1" fill="#16110D"/>
   ${stache?`<path d="M43 53c4-2 10-2 14 0" stroke="${hc}" stroke-width="3" fill="none" stroke-linecap="round"/>`:''}
   <path d="M45 56q5 3 10 0" stroke="rgba(0,0,0,.45)" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// ---------- Figurinha ----------
function enClass(e){return e>=70?'':e>=40?'mid':'low';}
function card(p,o={}){
  const shirt=o.shirt||S.club.c1,trim=o.trim||S.club.c2;
  const isAI=p.fixed!=null;
  const off=!isAI&&!available(p);
  const flag=isAI?'':p.injured>0?`Lesionado`:p.susp>0?'Suspenso':'';
  const tag=o.act?'button':'div';
  const st=isAI?'':`<div class="c-stars">${Array.from({length:MAX_STARS},(_,i)=>i<p.stars?I.star:I.starE).join('')}</div>`;
  const en=isAI||o.noEnergy?'':`<div class="c-en ${enClass(p.energy)}"><i style="width:${p.energy}%"></i></div>`;
  return`<${tag} class="card r${p.rar||0} ${o.size||''} ${off?'off':''}" ${o.act?`data-act="${o.act}" data-id="${p.id}" ${o.extra||''}`:''} aria-label="${esc(p.name)}, ${p.cls}, força ${ovr(p)}">
   <div class="card-in">
    <div class="c-ovr"><b>${ovr(p)}</b><i>${p.cls}</i></div>
    <div class="c-sty s-${p.style}">${STYLE_ABBR[p.style]}</div>
    <div class="c-face">${portrait(p,shirt,trim)}</div>
    <div class="c-foot"><div class="c-name">${esc(p.name)}</div>${st}${en}</div>
    ${flag?`<div class="c-flag">${flag}</div>`:''}
   </div>
   ${o.showNew&&p.isNew?'<span class="c-new">Nova</span>':''}
   ${o.tag?`<span class="c-tag">${o.tag}</span>`:''}
  </${tag}>`;
}

// ---------- Infra de UI ----------
let TAB='home',TIME_SEG='esc',ALB='all',ALB_SORT='ovr';
function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,2200);}
function openSheet(html,opts={}){$('#sheetBody').innerHTML=html;$('#sheet').hidden=false;$('#sheet').dataset.lock=opts.lock?'1':'';$('.sheet-panel').scrollTop=0;}
function closeSheet(force){if(!force&&$('#sheet').dataset.lock==='1')return;$('#sheet').hidden=true;}
function showOverlay(html){const o=$('#overlay');o.innerHTML=html;o.hidden=false;}
function hideOverlay(){const o=$('#overlay');o.hidden=true;o.innerHTML='';}
const teamPower=()=>{const ps=S.lineup.map(byId).filter(Boolean);return ps.length?Math.round(ps.reduce((t,p)=>t+ovr(p),0)/ps.length):0;};
const fusable=()=>S.players.filter(canFuse).length;

function renderTop(){
  $('#top').innerHTML=`
   <button class="club-id" data-act="tab" data-k="liga" aria-label="Ver tabela">${crest(S.club,34)}<span style="min-width:0"><div class="nm">${esc(S.club.name)}</div><div class="dv">${DIVS[S.div].nome}</div></span></button>
   <div class="wallet"><span class="coin" title="Fichas">${I.coin}${S.fichas}</span><span class="coin" title="Troféus">${I.trophy}${S.trofeus}</span></div>
   <button class="gear" data-act="settings" aria-label="Ajustes">${I.gear}</button>`;
}
function renderNav(){
  const b=(k,ic,l)=>`<button class="nb ${TAB===k?'on':''}" data-act="tab" data-k="${k}">${ic}<span>${l}</span></button>`;
  $('#nav').innerHTML=b('home',I.home,'Início')+b('time',I.shirt,'Time')+
   `<button class="nb play" data-act="play" aria-label="Jogar a próxima partida"><span>${I.ball}</span><em>Jogar</em></button>`+
   b('loja',I.bag,'Loja')+b('liga',I.table,'Tabela');
}
function render(){
  if(!S||!S.club)return;
  renderTop();renderNav();
  const v=$('#screen');
  v.innerHTML=TAB==='home'?vHome():TAB==='time'?vTime():TAB==='loja'?vLoja():vLiga();
}
function setTab(k){TAB=k;render();window.scrollTo(0,0);}

// ---------- Início ----------
function formHtml(f){return`<div class="form">${(f||[]).map(x=>`<i class="${x}">${x}</i>`).join('')}</div>`;}
function vHome(){
  const f=nextFixture();const pr=lineupProblems();
  const st=standings();const pos=userPos();
  const inj=S.players.filter(p=>p.injured>0||p.susp>0).length;
  const tired=S.lineup.map(byId).filter(p=>p&&p.energy<50).length;
  const shopN=S.shop.filter(x=>!x.sold).length;
  let hero='';
  if(f){
    const o=teamInfo(f.opp),me=teamInfo(0);
    const H=f.isHome?me:o,A=f.isHome?o:me;
    const pw=t=>t.user?teamPower():t.power;
    const tf=t=>t.user?S.table[0].form:S.table[S.teams.findIndex(x=>x.id===t.id)].form;
    hero=`<div class="matchup">
      <div class="rd"><span>Rodada ${S.round+1} de ${S.schedule.length}</span><span>${f.isHome?'Em casa':'Fora de casa'}</span></div>
      <div class="vs">
        <div class="tm">${crest(H,74)}<div class="tn">${esc(H.name)}</div><div class="tp">Força ${pw(H)}</div>${formHtml(tf(H))}</div>
        <div class="x">x</div>
        <div class="tm">${crest(A,74)}<div class="tn">${esc(A.name)}</div><div class="tp">Força ${pw(A)}</div>${formHtml(tf(A))}</div>
      </div>
      <button class="btn y big" data-act="play">${I.ball} Jogar</button>
    </div>`;
  }
  const alert=pr.length?`<div class="alert">${I.alert}<span class="grow">${esc(pr[0])}</span>
     ${canCallYouth()&&S.players.filter(available).length<5||(!S.players.some(p=>available(p)&&p.cls==='GOL'))?`<button class="btn sm y" data-act="youth">Chamar da base</button>`:`<button class="btn sm y" data-act="autofix">Resolver</button>`}</div>`:'';
  return`${hero}${alert}
   <div class="tiles">
    <button class="tile" data-act="tab" data-k="liga"><span class="ic">${I.table}</span><span><div class="big">${pos}º</div><div class="lb">${S.table[0].P} pontos na tabela</div></span></button>
    <button class="tile" data-act="tab" data-k="loja">${shopN?`<span class="dot">${shopN}</span>`:''}<span class="ic">${I.bag}</span><span><div class="big">${shopN}</div><div class="lb">pacotes na loja</div></span></button>
    <button class="tile" data-act="album">${fusable()?`<span class="dot">${fusable()}</span>`:''}<span class="ic">${I.up}</span><span><div class="big">${fusable()}</div><div class="lb">${fusable()===1?'figurinha pode evoluir':'figurinhas podem evoluir'}</div></span></button>
    <button class="tile" data-act="tab" data-k="time"><span class="ic" style="color:${inj||tired?'var(--vermelho)':'var(--apagado)'}">${I.bolt}</span><span><div class="big">${inj}<span style="font-size:18px;color:var(--apagado)"> / ${tired}</span></div><div class="lb">fora / titulares cansados</div></span></button>
   </div>`;
}

// ---------- Time ----------
function vTime(){
  return`<div class="seg2"><button class="${TIME_SEG==='esc'?'on':''}" data-act="seg" data-k="esc">Escalação</button><button class="${TIME_SEG==='alb'?'on':''}" data-act="seg" data-k="alb">Álbum (${S.players.length})</button></div>
  ${TIME_SEG==='esc'?vEsc():vAlbum()}`;
}
function slotHtml(k,i,label){
  const id=k==='l'?S.lineup[i]:S.bench[i],p=id!=null?byId(id):null;
  const inner=p?card(p,{act:'slot',extra:`data-k="${k}" data-i="${i}"`,size:'sm'}):
    `<button class="empty-slot" data-act="slot" data-k="${k}" data-i="${i}" style="--w:86px">${I.plus}<span>${i===0&&k==='l'?'Goleiro':'Escolher'}</span></button>`;
  return`<div class="slot">${inner}<span class="lbl">${p?CLASSES[p.cls].papel:label}</span></div>`;
}
function vEsc(){
  return`<div class="power"><div class="pw"><b>${teamPower()}</b><span>força</span></div>
    <div style="flex:1"><div style="font-weight:600">Toque numa vaga para trocar</div><div class="sub">O gol só aceita goleiros. As outras 4 vagas são livres.</div></div>
    <button class="btn sm" data-act="autofix">Auto</button></div>
  <div class="pitch">
    <div class="prow">${slotHtml('l',1,'Linha')}${slotHtml('l',2,'Linha')}</div>
    <div class="prow">${slotHtml('l',3,'Linha')}${slotHtml('l',4,'Linha')}</div>
    <div class="prow">${slotHtml('l',0,'Gol')}</div>
  </div>
  <div class="h2">Tática</div>
  <div class="chips">${Object.keys(TACTICS).map(t=>`<button class="chip ${S.tactic===t?'on':''}" data-act="tactic" data-k="${t}">${t}</button>`).join('')}</div>
  <p class="tac-desc">${TACTICS[S.tactic].desc}</p>
  <div class="h2">Banco</div>
  <div class="benchrow">${slotHtml('b',0,'Reserva')}${slotHtml('b',1,'Reserva')}</div>
  <p class="tac-desc">Os reservas podem entrar no intervalo. Se alguém se machucar, o primeiro reserva disponível entra.</p>`;
}
function vAlbum(){
  let ps=S.players.slice();
  if(ALB!=='all')ps=ps.filter(p=>p.cls===ALB);
  const sorts={ovr:(a,b)=>ovr(b)-ovr(a),rar:(a,b)=>b.rar-a.rar||ovr(b)-ovr(a),style:(a,b)=>a.style.localeCompare(b.style)||ovr(b)-ovr(a)};
  ps.sort(sorts[ALB_SORT]);
  return`<div class="chips">${[['all','Todos'],...CLS_ORDER.map(c=>[c,CLASSES[c].nome+'s'])].map(([k,l])=>`<button class="chip ${ALB===k?'on':''}" data-act="alb" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="chips" style="margin:6px 0 14px">${[['ovr','Mais fortes'],['rar','Raridade'],['style','Estilo']].map(([k,l])=>`<button class="chip ${ALB_SORT===k?'on':''}" data-act="albsort" data-k="${k}">${l}</button>`).join('')}</div>
  ${ps.length?`<div class="grid">${ps.map(p=>card(p,{act:'detail',showNew:true,tag:S.lineup.includes(p.id)?'Titular':S.bench.includes(p.id)?'Reserva':canFuse(p)?'Pode evoluir':''})).join('')}</div>`:'<p class="empty">Nenhuma figurinha dessa posição ainda. Os pacotes de posição da loja garantem uma.</p>'}`;
}
function openSlot(k,i){
  i=+i;const cur=k==='l'?S.lineup[i]:S.bench[i];
  let list=S.players.slice();if(k==='l'&&i===0)list=list.filter(p=>p.cls==='GOL');
  list.sort((a,b)=>available(b)-available(a)||ovr(b)-ovr(a));
  const title=k==='l'?(i===0?'Escolher goleiro':'Escolher titular'):'Escolher reserva';
  openSheet(`<div class="h1">${title}</div>
   ${cur!=null?`<button class="btn r sm" data-act="assign" data-k="${k}" data-i="${i}" data-id="" style="margin-bottom:14px">Deixar a vaga vazia</button>`:''}
   ${list.length?`<div class="grid">${list.map(p=>card(p,{act:'assign',extra:`data-k="${k}" data-i="${i}"`,tag:S.lineup.includes(p.id)?'Titular':S.bench.includes(p.id)?'Reserva':''})).join('')}</div>`:'<p class="empty">Você não tem goleiro. Chame um garoto da base na tela inicial ou compre um pacote de goleiros.</p>'}`);
}
function assign(k,i,id){
  i=+i;id=id===''?null:+id;
  if(id!=null){
    const p=byId(id);if(!available(p)){toast(`${p.name} não pode jogar agora.`);return;}
    const cur=k==='l'?S.lineup[i]:S.bench[i];
    const li=S.lineup.indexOf(id),bi=S.bench.indexOf(id);
    if(li>=0)S.lineup[li]=(li===0&&cur!=null&&byId(cur).cls!=='GOL')?null:cur;
    if(bi>=0)S.bench[bi]=cur;
  }
  if(k==='l')S.lineup[i]=id;else S.bench[i]=id;
  save();closeSheet();render();
}

// ---------- Detalhe da figurinha ----------
function beatsText(st){
  const loses=Object.keys(BEATS).find(k=>BEATS[k]===st);
  return`Vence ${BEATS[st]}. Perde para ${loses}.`;
}
function openDetail(id){
  const p=byId(+id);if(!p)return;
  if(p.isNew){p.isNew=false;save();}
  const need=fuseNeed(p),mats=fuseMaterials(p).length;
  const squad=inSquad(p.id);
  const status=p.injured>0?`Lesionado por mais ${p.injured} rodada${p.injured>1?'s':''}.`:p.susp>0?'Suspenso na próxima rodada.':'';
  openSheet(`<div class="pd">${card(p,{size:'lg'})}
    <div class="meta">
      <div class="h1" style="margin:0;font-size:28px">${esc(p.name)}</div>
      <div class="rar rar${p.rar}">${RAR[p.rar].nome}</div>
      <div class="role">${CLASSES[p.cls].nome}, ${CLASSES[p.cls].papel.toLowerCase()}</div>
      <div class="sub">${CLASSES[p.cls].desc}</div>
      <div><span class="c-sty s-${p.style}" style="position:static;display:inline-block;font-size:12px">${STYLE_ABBR[p.style]}</span> <span class="sub">${p.style}. ${beatsText(p.style)}</span></div>
    </div></div>
    ${status?`<div class="alert">${I.cross}<span class="grow">${status}</span></div>`:''}
    <div style="margin-top:14px">
      <div class="kv"><span>Nível</span><b>${p.lvl} de ${maxLvl(p)}</b></div>
      <div class="bar" style="margin:6px 0 4px"><i style="width:${p.lvl>=maxLvl(p)?100:p.xp/xpNeed(p.lvl)*100}%"></i></div>
      <div class="sub">${p.lvl>=maxLvl(p)?'Nível máximo. Evolua a estrela para liberar mais níveis.':`${p.xp} de ${xpNeed(p.lvl)} XP para o próximo nível`}</div>
      <div class="kv"><span>Energia</span><b>${p.energy}%</b></div>
      <div class="kv"><span>Jogos e gols</span><b>${p.jogos} jogos, ${p.gols} gols</b></div>
    </div>
    <div class="attrs">${['fin','cri','mar','gol'].map(k=>`<div class="attr"><span>${ATTR_LBL[k]}</span><div class="bar"><i style="width:${attr(p,k)}%"></i></div><span class="v">${attr(p,k)}</span></div>`).join('')}</div>
    ${p.traits.length?`<div class="h2" style="margin-top:16px">Características</div>${p.traits.map(t=>`<div class="trait"><b>${TRAITS[t].nome}</b><span>${TRAITS[t].desc}</span></div>`).join('')}`:''}
    <div class="actions">
      <button class="btn y" data-act="fuseAsk" data-id="${p.id}" ${p.stars>=MAX_STARS?'disabled':''}>${I.up} Evoluir</button>
      <button class="btn" data-act="sellAsk" data-id="${p.id}" ${squad?'disabled':''}>Vender ${I.coin}${sellValue(p)}</button>
    </div>
    <p class="note">${p.stars>=MAX_STARS?'Estrelas no máximo.':`Evoluir pede ${need} figurinha${need>1?'s':''} ${RAR[p.rar].nome.toLowerCase()} ou melhor do estilo ${p.style}, fora do time. Você tem ${mats}.`}${squad?' Para vender, tire do time primeiro.':''}</p>`);
}
function fuseAsk(id){
  const p=byId(+id);const need=fuseNeed(p),mats=fuseMaterials(p);const use=mats.slice(0,need);
  const ok=use.length>=need;
  openSheet(`<div class="h1">Evoluir ${esc(p.name)}</div>
   <div style="display:flex;gap:16px;align-items:center;justify-content:center;margin:6px 0 10px">${card(p,{size:'sm'})}<span style="width:28px;color:var(--album)">${I.up}</span>
   <div style="text-align:center"><div class="num" style="font-size:44px;line-height:1">${ok?ovr(p)+STAR_BONUS:ovr(p)}</div><div class="sub">${p.stars+1} estrelas, nível máximo ${maxLvl({stars:p.stars+1})}</div></div></div>
   <p class="note">${ok?`Estas ${need} figurinhas serão coladas por cima e saem do álbum:`:`Faltam figurinhas. É preciso ${need} ${RAR[p.rar].nome.toLowerCase()} ou melhor do estilo ${p.style}, fora do time. Você tem ${mats.length}.`}</p>
   ${ok?`<div class="mat">${use.map(x=>card(x,{size:'sm'})).join('')}</div>`:''}
   <div class="actions"><button class="btn" data-act="detail" data-id="${p.id}">Voltar</button><button class="btn y" data-act="fuseDo" data-id="${p.id}" ${ok?'':'disabled'}>Evoluir</button></div>`);
}
function sellAsk(id){
  const p=byId(+id);
  openSheet(`<div class="h1">Vender ${esc(p.name)}?</div><div style="display:flex;justify-content:center;margin:8px 0">${card(p,{size:'lg'})}</div>
   <p class="note" style="text-align:center">A figurinha sai do álbum e você recebe ${sellValue(p)} fichas.</p>
   <div class="actions"><button class="btn" data-act="detail" data-id="${p.id}">Voltar</button><button class="btn r" data-act="sellDo" data-id="${p.id}">Vender por ${sellValue(p)}</button></div>`);
}

// ---------- Loja ----------
function oddsText(P){const t=P.w.reduce((a,b)=>a+b,0);return P.w.map((w,i)=>w?`${RAR[i].nome} ${(w/t*100).toFixed(w/t<0.01?1:0).replace('.',',')}%`:'').filter(Boolean).join(', ');}
function packArt(it){
  const P=PACKS[it.type];
  const sub=it.cls?`${P.n} ${CLASSES[it.cls].nome.toLowerCase()}s`:it.style?`${P.n} do estilo ${it.style}`:`${P.n} figurinha${P.n>1?'s':''}`;
  return`<div class="pack-art t${P.tier}"><span class="pk-logo">${I.pack}</span><div class="pk-t">${esc(packTitle(it))}</div><div class="pk-n">${sub}</div></div>`;
}
function vLoja(){
  return`<div class="shop-head"><div class="h1">Loja</div>
    <button class="btn sm" data-act="refresh">Trocar ${I.coin}30</button></div>
  <p class="sub" style="margin:0 0 12px">Novos pacotes chegam a cada rodada jogada.</p>
  <div class="pity"><div class="row"><span>Lendária garantida</span><b>${PITY-S.pity} figurinhas</b></div><div class="bar"><i style="width:${S.pity/PITY*100}%"></i></div></div>
  <div class="packs">${S.shop.map(it=>{
    const P=PACKS[it.type],can=S[P.cur]>=P.price;
    return`<div class="pack ${it.sold?'sold':''}">${packArt(it)}
     <div class="odds">${oddsText(P)}</div>
     <button class="btn ${P.cur==='trofeus'?'':'y'} wide" data-act="buy" data-id="${it.id}" ${it.sold||!can?'disabled':''}>${it.sold?'Comprado':`<span class="price">${P.cur==='fichas'?I.coin:I.trophy}${P.price}</span>`}</button></div>`;}).join('')}</div>
  <p class="sub" style="margin-top:16px">Fichas vêm de todas as partidas. Troféus vêm de títulos, acessos e de terminar na metade de cima da tabela.</p>`;
}
let OPEN=null;
function buy(id){
  const r=buyPack(+id);if(r.err){toast(r.err);return;}
  OPEN={got:r.got,it:r.it,step:0};render();
  showOverlay(`<div class="open-stage"><div class="open-title">${esc(packTitle(r.it))}</div>
    <button class="open-pack" data-act="tear" aria-label="Abrir pacote">${packArt(r.it)}</button>
    <div class="open-msg">Toque no pacote para abrir</div></div>`);
}
function tear(){
  if(!OPEN||OPEN.step)return;OPEN.step=1;
  const el=$('.open-pack');el.classList.add('shake');
  setTimeout(()=>{el.classList.remove('shake');el.classList.add('tear');},500);
  setTimeout(()=>{
    const best=Math.max(...OPEN.got.map(p=>p.rar));
    showOverlay(`<div class="open-stage"><div class="open-title" id="opT">${best>=3?'Tem coisa boa aí...':best===2?'Opa!':'Vamos ver'}</div>
      <div class="reveal">${OPEN.got.map((p,i)=>`<div class="flip in ${p.rar>=2?'glow'+p.rar:''}" style="animation-delay:${i*0.12}s" data-i="${i}"><div class="back">${'<div class="card-back">'+I.pack+'</div>'}</div><div class="face">${card(p)}</div></div>`).join('')}</div>
      <div id="opBtn" style="width:100%;max-width:300px"><button class="btn wide" data-act="flipAll">Virar todas</button></div></div>`);
    OPEN.timers=OPEN.got.map((p,i)=>setTimeout(()=>flipOne(i),900+i*750));
  },900);
}
function flipOne(i){
  const el=document.querySelector(`.flip[data-i="${i}"]`);if(!el||el.classList.contains('open'))return;
  el.classList.add('open');
  if(OPEN&&[...document.querySelectorAll('.flip')].every(x=>x.classList.contains('open'))){
    const best=Math.max(...OPEN.got.map(p=>p.rar));
    $('#opT').textContent=best>=3?'Figurinha brilhante!':best===2?'Figurinha épica!':best===1?'Veio rara':'Para o álbum';
    $('#opBtn').innerHTML=`<button class="btn y wide" data-act="closeOpen">Colar no álbum</button>`;
  }
}
function flipAll(){if(!OPEN)return;(OPEN.timers||[]).forEach(clearTimeout);OPEN.got.forEach((_,i)=>flipOne(i));}

// ---------- Tabela ----------
function vLiga(){
  const dv=DIVS[S.div],st=standings(),n=dv.n;
  return`<div class="h1">${dv.nome}</div>
  <div class="ladder">${DIVS.map((d,i)=>`<i class="${i===S.div?'cur':i<S.div?'done':''}" title="${d.nome}"></i>`).join('')}</div>
  <p class="sub" style="margin:4px 0 14px">Divisão ${S.div+1} de ${DIVS.length}. Rodada ${Math.min(S.round+1,n-1)} de ${n-1}. ${dv.up?`Sobem ${dv.up}`:'Divisão máxima'}${dv.down?`, caem ${dv.down}.`:', ninguém cai.'}</p>
  <div class="tbl"><div class="tr hd"><span class="p">#</span><span></span><span>Time</span><span class="c">J</span><span class="c">SG</span><span class="c">Pts</span></div>
  ${st.map((r,k)=>{const t=teamInfo(r.i);return`<div class="tr ${r.i===0?'me':''} ${dv.up&&k<dv.up?'up':''} ${dv.down&&k>=n-dv.down?'down':''}">
    <span class="p">${k+1}</span>${crest(t,20)}<span class="n">${esc(t.name)}</span><span class="c">${r.J}</span><span class="c">${r.GP-r.GC>0?'+':''}${r.GP-r.GC}</span><span class="pts">${r.P}</span></div>`;}).join('')}</div>
  <div class="legend">${dv.up?'<span class="u">Acesso</span>':''}${dv.down?'<span class="d">Rebaixamento</span>':''}</div>
  ${S.lastResults.length?`<div class="h2">Última rodada</div><div class="tbl">${S.lastResults.map(r=>{const h=teamInfo(r.h),a=teamInfo(r.a);
    return`<div class="res ${r.h===0||r.a===0?'me':''}"><span class="l">${esc(h.name)}</span>${crest(h,20)}<span class="sc">${r.gh} x ${r.ga}</span>${crest(a,20)}<span class="rr">${esc(a.name)}</span></div>`;}).join('')}</div>`:''}
  ${S.history.length?`<div class="h2">Temporadas anteriores</div><div class="tbl">${S.history.slice().reverse().map(h=>`<div class="tr" style="grid-template-columns:1fr auto"><span class="n">Temporada ${h.season}, ${esc(h.div)}</span><b>${h.pos}º ${h.champ?'(campeão)':h.move>0?'(acesso)':h.move<0?'(rebaixado)':''}</b></div>`).join('')}</div>`:''}
  <p class="sub" style="margin-top:14px">Campanha: ${S.stats.j} jogos, ${S.stats.v} vitórias, ${S.stats.e} empates, ${S.stats.d} derrotas. ${S.stats.titles} título${S.stats.titles===1?'':'s'}.</p>`;
}

// ---------- Partida ----------
let LIVE=null,HT=null;
const SPEED_MS={1:650,2:280,3:90};
function play(){
  if(LIVE)return;
  if(seasonOver()){showSeasonEnd(endSeason());return;}
  const pr=lineupProblems();
  if(pr.length){
    autoLineup();save();
    const pr2=lineupProblems();
    if(pr2.length){render();toast(pr2[0]);setTab('home');return;}
    toast('Escalação ajustada automaticamente.');
  }
  const mm=makeUserMatch();
  LIVE={...mm,speed:2,timer:null,halfDone:false,finished:false,tab:'nar',keyOnly:false,seen:0,summary:null};
  const root=document.createElement('div');root.className='mx';root.id='mx';document.body.appendChild(root);
  document.body.style.overflow='hidden';
  mxRender();setSpeed(2);
}
function mxRender(){
  const L=LIVE,m=L.m,[a,b]=m.sides;
  $('#mx').innerHTML=`
   <div class="bug" id="bug">
     <div class="t">${crest(a.info,30)}<span class="cd">${esc(a.code)}</span>${L.ui===0?'<span class="you">VOCÊ</span>':''}</div>
     <div class="sc"><b id="mSc">0-0</b><span id="mClk">0'</span></div>
     <div class="t r">${crest(b.info,30)}<span class="cd">${esc(b.code)}</span>${L.ui===1?'<span class="you">VOCÊ</span>':''}</div>
   </div>
   <div class="field"><span class="bx a"></span><span class="bx b"></span><span class="ln"></span><span class="cc"></span><span class="ball" id="mBall" style="left:50%"></span></div>
   <div class="poss" id="mPoss"><i style="width:50%"></i><i style="width:50%"></i></div>
   <div class="mtabs">${[['nar','Narração'],['est','Estatísticas'],['esc','Escalações']].map(([k,l])=>`<button data-act="mtab" data-k="${k}" class="${L.tab===k?'on':''}">${l}</button>`).join('')}</div>
   <div class="mbody" id="mBody"></div>
   <div class="mfoot" id="mFoot"></div>`;
  mxUpdate(true);
}
function evHtml(e,ui){
  let cls='k-'+(e.type||'n');if(e.type==='goal'&&e.side!==ui)cls+=' opp';
  return`<div class="ev ${cls}"><span class="mn">${e.min}'</span><span class="ic">${EV_ICON[e.type]||''}</span><span>${e.text}</span></div>`;
}
function mxUpdate(full){
  const L=LIVE;if(!L)return;const m=L.m,[a,b]=m.sides;
  $('#mSc').textContent=`${a.goals}-${b.goals}`;
  $('#mClk').textContent=m.done?'Fim':m.half&&!L.halfDone?'Intervalo':`${m.minute}'`;
  $('#mBall').style.left=`${clamp(m.zone,4,96)}%`;
  const tot=a.poss+b.poss||1;
  $('#mPoss').innerHTML=`<i style="width:${a.poss/tot*100}%"></i><i style="width:${b.poss/tot*100}%"></i>`;
  document.querySelectorAll('.mtabs button').forEach(x=>x.classList.toggle('on',x.dataset.k===L.tab));
  const body=$('#mBody');
  if(L.tab==='nar'){
    const KEY=['goal','card','red','half','end','sub','inj','save','pen'];
    const evs=m.log.filter(e=>!L.keyOnly||KEY.includes(e.type));
    const end=L.summary?endCard():'';
    if(full||L.summary||L.keyOnly){body.innerHTML=end+(L.keyOnly?'<div class="h2" style="margin-top:4px">Melhores momentos</div>':'')+evs.slice().reverse().map(e=>evHtml(e,L.ui)).join('')||'<p class="empty">A bola vai rolar.</p>';L.seen=m.log.length;}
    else if(m.log.length>L.seen){
      const nw=m.log.slice(L.seen).reverse().map(e=>evHtml(e,L.ui)).join('');
      if(L.seen===0)body.innerHTML='';
      body.insertAdjacentHTML('afterbegin',nw);L.seen=m.log.length;
    }else if(!m.log.length)body.innerHTML='<p class="empty">A bola vai rolar.</p>';
  }else if(L.tab==='est'){
    const row=(l,x,y,pct)=>{const t=x+y||1;return`<div class="st"><div class="lb"><b>${pct?Math.round(x/t*100)+'%':x}</b><span>${l}</span><b>${pct?Math.round(y/t*100)+'%':y}</b></div><div class="sb"><i style="flex:${x||0.001}"></i><i style="flex:${y||0.001}"></i></div></div>`;};
    body.innerHTML=(L.summary?endCard():'')+row('Posse de bola',a.poss,b.poss,true)+row('Finalizações',a.shots,b.shots)+row('No gol',a.onT,b.onT)+row('Faltas',a.fouls,b.fouls)+row('Cartões',a.yel+a.red,b.yel+b.red)+
      `<p class="sub" style="text-align:center;margin-top:14px">${esc(a.tactic)} contra ${esc(b.tactic)}</p>`;
  }else{
    const side=(s)=>`<div class="h2" style="margin-top:6px;display:flex;align-items:center;gap:8px">${crest(s.info,24)}${esc(s.name)}</div>`+
      s.field.map(x=>`<div class="lp ${x.out?'out':''}"><span class="ps">${x.pos===0?'GOL':x.p.cls}</span><span>${esc(x.p.name)}${x.goals?` <b style="color:var(--album)">${x.goals>1?x.goals+' gols':'gol'}</b>`:''}${x.yellow?' <span style="display:inline-block;width:9px;height:12px;background:#FFC629;border-radius:1px;vertical-align:-1px"></span>':''}</span><span class="o">${ovr(x.p)}</span><span class="enbar ${enClass(x.energy)}"><i style="width:${x.energy}%"></i></span></div>`).join('')+
      (s.bench.length?`<p class="sub">Banco: ${s.bench.map(p=>esc(p.name)).join(', ')}</p>`:'');
    const us=m.sides[L.ui];body.innerHTML=side(us)+side(m.other(us));
  }
  const ft=$('#mFoot');
  if(m.done){ft.className='mfoot one';ft.innerHTML=`<button class="btn y wide" data-act="leaveMatch">Continuar</button>`;}
  else{ft.className='mfoot';ft.innerHTML=[1,2,3].map(s=>`<button class="spd ${L.speed===s?'on':''}" data-act="speed" data-k="${s}">${s===3?'4x':s+'x'}</button>`).join('')+`<button class="btn" data-act="skip">Pular</button>`;}
}
function endCard(){
  const s=LIVE.summary;const t={V:'Vitória',E:'Empate',D:'Derrota'}[s.res];
  return`<div class="endcard"><div class="rs ${s.res}">${t}</div><div class="sub" style="margin-top:4px">${s.gf} a ${s.ga}</div>
   <div class="reward">${I.coin}+${s.fichas}</div>
   ${s.lv.length?`<div class="lvup">Subiram de nível: ${s.lv.map(x=>`${esc(x.name)} (${x.lvl})`).join(', ')}</div>`:''}</div>`;
}
function setSpeed(s){
  const L=LIVE;if(!L)return;L.speed=+s;clearInterval(L.timer);L.timer=null;
  if(!L.m.done&&!(L.m.half&&!L.halfDone)&&!L.anim)L.timer=setInterval(liveStep,SPEED_MS[L.speed]);
  mxUpdate();
}
function liveStep(){
  const L=LIVE;if(!L)return;const before=L.m.log.length;
  L.m.tick();
  const g=L.m.log.slice(before).find(e=>e.type==='goal');
  if(g){goalFx(g);}
  if(L.m.half&&!L.halfDone&&!L.anim){clearInterval(L.timer);L.timer=null;mxUpdate();openHalftime();return;}
  if(L.m.done&&!L.anim){clearInterval(L.timer);L.timer=null;finish();return;}
  mxUpdate();
}
function goalFx(g){
  const L=LIVE;clearInterval(L.timer);L.timer=null;L.anim=true;
  const s=L.m.sides[g.side];let c=s.info.c1;if(c.toUpperCase()==='#FFFFFF'||c==='#151515')c=s.info.c2==='#FFFFFF'||s.info.c2==='#151515'?'#FFC629':s.info.c2;
  const lg=L.m.lastGoal;
  $('#bug').classList.remove('flash');void $('#bug').offsetWidth;$('#bug').classList.add('flash');
  const fx=document.createElement('div');fx.className='goalfx';fx.style.setProperty('--c',c);
  fx.innerHTML=`<b>GOL</b><span>${esc(lg?lg.name:'')} ${lg?lg.min+"'":''}</span>`;document.body.appendChild(fx);
  mxUpdate();
  setTimeout(()=>{fx.remove();L.anim=false;if(LIVE!==L)return;
    if(L.m.half&&!L.halfDone){mxUpdate();openHalftime();return;}
    if(L.m.done){finish();return;}
    setSpeed(L.speed);},1500);
}
function skip(){
  const L=LIVE;clearInterval(L.timer);L.timer=null;L.halfDone=true;L.keyOnly=true;L.tab='nar';
  L.m.runToEnd();finish();
}
function finish(){
  const L=LIVE;if(L.finished)return;L.finished=true;
  L.summary=completeRound(L.m,L.ui,L.fx);
  mxUpdate(true);
}
function openHalftime(){
  const L=LIVE,s=L.m.sides[L.ui];
  HT={tac:s.tactic,out:null,inn:null};
  htRender();
}
function htRender(){
  const L=LIVE,m=L.m,s=m.sides[L.ui],ins=s.bench.filter(available);
  const row=(x,k,sel)=>`<button class="pick ${sel?'on':''}" data-act="${k}" data-id="${x.id}"><span class="ps">${x.pos===0?'GOL':x.cls}</span><span>${esc(x.name)}</span><span class="o">${x.ovr}</span><span class="enbar ${enClass(x.e)}"><i style="width:${x.e}%"></i></span></button>`;
  const outs=m.active(s).map((x,i)=>({id:i,name:x.p.name,cls:x.p.cls,pos:x.pos,ovr:ovr(x.p),e:Math.round(x.energy)}));
  const inl=ins.map((p,i)=>({id:i,name:p.name,cls:p.cls,pos:-1,ovr:ovr(p),e:Math.round(p.energy)}));
  openSheet(`<div class="h1">Intervalo, ${m.sides[0].goals} a ${m.sides[1].goals}</div>
   <div class="h2" style="margin-top:4px">Tática</div>
   <div class="chips">${Object.keys(TACTICS).map(t=>`<button class="chip ${HT.tac===t?'on':''}" data-act="htTac" data-k="${t}">${t}</button>`).join('')}</div>
   <p class="tac-desc">${TACTICS[HT.tac].desc}</p>
   ${s.subs>0&&ins.length?`<div class="h2">Substituição</div><p class="sub" style="margin-top:-4px">Escolha quem sai e quem entra. O goleiro só sai para outro goleiro.</p>
     <div class="sub" style="margin:8px 0 4px;font-weight:600">Sai</div>${outs.map(x=>row(x,'htOut',HT.out===x.id)).join('')}
     <div class="sub" style="margin:10px 0 4px;font-weight:600">Entra</div>${inl.map(x=>row(x,'htIn',HT.inn===x.id)).join('')}`
   :`<p class="note">${s.subs>0?'Sem reservas disponíveis.':'A substituição já foi usada.'}</p>`}
   <button class="btn y big" style="margin-top:16px" data-act="htGo">Começar o 2º tempo</button>`,{lock:true});
}
function htGo(){
  const L=LIVE,m=L.m,s=m.sides[L.ui];
  if((HT.out==null)!==(HT.inn==null)){toast('Escolha quem sai e quem entra, ou nenhum dos dois.');return;}
  if(HT.out!=null){
    const out=m.active(s)[HT.out],inn=s.bench.filter(available)[HT.inn];
    if(out.pos===0&&inn.cls!=='GOL'){toast('O goleiro só pode sair para outro goleiro.');return;}
    m.sub(s,out,inn,false);
  }
  if(HT.tac!==s.tactic){s.tactic=HT.tac;m.add(`${esc(s.name)} muda para ${esc(HT.tac)}.`,'info',s);}
  L.halfDone=true;closeSheet(true);mxUpdate(true);setSpeed(L.speed);
}
function leaveMatch(){
  const over=seasonOver();
  $('#mx').remove();document.body.style.overflow='';LIVE=null;
  TAB='home';render();window.scrollTo(0,0);
  if(over)showSeasonEnd(endSeason());
}
function showSeasonEnd(r){
  render();
  const kind=r.champ?'champ':r.move>0?'up':r.move<0?'down':'stay';
  const head={champ:r.move>0?'Campeão e acesso!':'Campeão!',up:'Acesso!',down:'Rebaixado',stay:'Fica na divisão'}[kind];
  showOverlay(`<div class="big-msg">${crest(S.club,110)}
   <div class="k ${kind}">${head}</div>
   <p style="font-size:17px;margin:0 0 4px">Você terminou em <b>${r.pos}º</b> no ${esc(r.from)}.</p>
   <p class="sub" style="margin:0 0 14px">${r.move!==0?`Próxima temporada: ${esc(r.to)}.`:`A próxima temporada também será no ${esc(r.to)}.`}</p>
   <div style="display:flex;gap:16px;justify-content:center;margin-bottom:20px"><span class="reward">${I.coin}+${r.fichas}</span>${r.trof?`<span class="reward">${I.trophy}+${r.trof}</span>`:''}</div>
   <button class="btn y big" data-act="closeOverlay">Começar a temporada ${S.season}</button></div>`);
}

// ---------- Ajustes / novo jogo ----------
function openSettings(){
  openSheet(`<div class="h1">Ajustes</div>
   <label class="lbl2" for="rn">Nome do clube</label>
   <div style="display:flex;gap:8px"><input class="field-in" id="rn" value="${esc(S.club.name)}" maxlength="26"><button class="btn sm" data-act="rename">Salvar</button></div>
   <div class="help">
    <h4>Como funciona</h4>
    <p>Seu time tem 5 jogadores: um goleiro obrigatório e quatro vagas livres, mais dois reservas.</p>
    <h4>Classes</h4>
    <p>Goleiro (tanker) defende. Zagueiro (lutador) desarma. Volante (suporte) rouba bolas e segura a posse. Meia (habilidade) cria. Atacante (assassino) finaliza.</p>
    <h4>Estilos</h4>
    <p>Técnico vence Força, que vence Velocidade, que vence Tático, que vence Técnico. Craque e Raçudo vencem um ao outro. Quem tem vantagem ganha 20% no duelo.</p>
    <h4>Evolução</h4>
    <p>Jogando, a figurinha ganha nível. Para ganhar estrela, cole por cima figurinhas do mesmo estilo e da mesma raridade ou melhor. Cada estrela dá +2 de força e libera mais 4 níveis. O máximo é 6 estrelas.</p>
    <h4>Cansaço</h4>
    <p>A energia cai durante o jogo e volta 30% por rodada. Jogador cansado rende menos e se machuca mais. Faça rodízio.</p>
    <h4>Liga</h4>
    <p>Turno único, pontos corridos. São 12 divisões, do Campeonato do Bairro à Série A.</p>
   </div>
   <button class="btn r wide" style="margin-top:18px" data-act="resetAsk">Apagar o progresso</button>`);
}
let NG={c:0,pat:1};
function showNewGame(){
  const k=KIT_COLORS[NG.c];
  const nm=($('#ngName')&&$('#ngName').value)||'Unidos da Esquina';
  const prev={c1:k[0],c2:k[1],pat:NG.pat,code:teamCode(nm)};
  showOverlay(`<div style="width:100%;max-width:400px;text-align:center">
    <div class="logo">Da Várzea<span>à Série A</span></div>
    <p class="sub" style="margin:12px 0 10px">Monte um quinteto, cole figurinhas e suba 12 divisões.</p>
    <div id="ngCrest">${crest(prev,96)}</div>
    <label class="lbl2" for="ngName">Nome do clube</label>
    <input class="field-in" id="ngName" value="${esc(nm)}" maxlength="26">
    <label class="lbl2">Cores</label>
    <div class="swatches">${KIT_COLORS.map((c,i)=>`<button class="sw ${i===NG.c?'on':''}" data-act="ngC" data-k="${i}" aria-label="Cores ${i+1}"><i style="background:${c[0]}"></i><i style="background:${c[1]}"></i></button>`).join('')}</div>
    <label class="lbl2">Escudo</label>
    <div class="pats">${[0,1,2,3,4].map(p=>`<button class="${p===NG.pat?'on':''}" data-act="ngP" data-k="${p}">${crest({c1:k[0],c2:k[1],pat:p,code:''},36)}</button>`).join('')}</div>
    <button class="btn y big" data-act="found">Fundar o clube</button></div>`);
}

// ---------- Ações ----------
const ACT={
  tab:d=>setTab(d.k),
  play:()=>play(),
  album:()=>{TIME_SEG='alb';setTab('time');},
  seg:d=>{TIME_SEG=d.k;render();},
  alb:d=>{ALB=d.k;render();},
  albsort:d=>{ALB_SORT=d.k;render();},
  tactic:d=>{S.tactic=d.k;save();render();},
  autofix:()=>{autoLineup();save();render();const pr=lineupProblems();toast(pr.length?pr[0]:'Time escalado.');},
  youth:()=>{const p=callYouth();autoLineup();save();render();toast(`${p.name} subiu da base.`);},
  slot:d=>openSlot(d.k,d.i),
  assign:d=>assign(d.k,d.i,d.id),
  detail:d=>openDetail(d.id),
  fuseAsk:d=>fuseAsk(d.id),
  fuseDo:d=>{const p=byId(+d.id);if(doFuse(+d.id)){render();openDetail(d.id);toast(`${p.name} agora tem ${p.stars} estrelas.`);}},
  sellAsk:d=>sellAsk(d.id),
  sellDo:d=>{const p=byId(+d.id);const v=sellPlayer(+d.id);if(v){closeSheet();render();toast(`${p.name} vendido por ${v} fichas.`);}},
  closeSheet:()=>closeSheet(),
  buy:d=>buy(d.id),
  refresh:()=>{if(refreshShop()){render();toast('Pacotes trocados.');}else toast('São precisas 30 fichas.');},
  tear:()=>tear(),
  flipAll:()=>flipAll(),
  closeOpen:()=>{OPEN=null;hideOverlay();render();},
  closeOverlay:()=>{hideOverlay();render();},
  mtab:d=>{LIVE.tab=d.k;mxUpdate(true);},
  speed:d=>setSpeed(d.k),
  skip:()=>skip(),
  leaveMatch:()=>leaveMatch(),
  htTac:d=>{HT.tac=d.k;htRender();},
  htOut:d=>{HT.out=HT.out===+d.id?null:+d.id;htRender();},
  htIn:d=>{HT.inn=HT.inn===+d.id?null:+d.id;htRender();},
  htGo:()=>htGo(),
  settings:()=>openSettings(),
  rename:()=>{const v=$('#rn').value.trim();if(!v)return;S.club.name=v;S.club.code=teamCode(v);save();closeSheet();render();toast('Nome salvo.');},
  resetAsk:()=>openSheet(`<div class="h1">Apagar o progresso?</div><p class="note">O clube, o álbum e todas as temporadas serão apagados. Não dá para desfazer.</p><div class="actions"><button class="btn" data-act="closeSheet">Cancelar</button><button class="btn r" data-act="resetDo">Apagar</button></div>`),
  resetDo:()=>{try{localStorage.removeItem(SAVE_KEY);}catch(e){}closeSheet(true);S=null;$('#top').innerHTML='';$('#screen').innerHTML='';$('#nav').innerHTML='';showNewGame();},
  ngC:d=>{NG.c=+d.k;showNewGame();},
  ngP:d=>{NG.pat=+d.k;showNewGame();},
  found:()=>{const nm=$('#ngName').value.trim()||'Unidos da Esquina';const k=KIT_COLORS[NG.c];newGame({name:nm,c1:k[0],c2:k[1],pat:NG.pat});hideOverlay();TAB='home';render();toast('Clube fundado!');},
};
function init(){
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]');if(!el)return;
    const fn=ACT[el.dataset.act];if(fn){e.preventDefault();fn(el.dataset);}
  });
  document.addEventListener('input',e=>{if(e.target.id==='ngName'){const k=KIT_COLORS[NG.c];$('#ngCrest').innerHTML=crest({c1:k[0],c2:k[1],pat:NG.pat,code:teamCode(e.target.value||'')},96);}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();});
  if(load()){render();return;}
  showNewGame();
}
if(typeof document!=='undefined')init();
