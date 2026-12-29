/* Draftboard — rendering engine.
   Every builder is a pure function of (params, style) → layered SVG in millimetres. */
(function(){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=v=>Math.round(v*100)/100;
const PT=0.3528;

/* ---------- path transformer (absolute commands only) ---------- */
function tpath(d,ox,oy,k){return d.replace(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/g,(m,c,a)=>{const n=(a.match(/-?\d*\.?\d+(?:e-?\d+)?/g)||[]).map(Number);let o;
 if(c==='H')o=n.map(v=>r2(ox+v*k));else if(c==='V')o=n.map(v=>r2(oy+v*k));
 else if(c==='A')o=n.map((v,i)=>{const j=i%7;return j===0||j===1?r2(v*k):j<5?v:j===5?r2(ox+v*k):r2(oy+v*k)});
 else o=n.map((v,i)=>r2(i%2?oy+v*k:ox+v*k));return c+o.join(' ')})}

/* ---------- vector numerals ---------- */
const GL={'0':'M2 0C0.6 0 0 1.4 0 3S0.6 6 2 6S4 4.6 4 3S3.4 0 2 0Z','1':'M0.9 1.1L2.3 0V6M0.9 6H3.7',
'2':'M0.3 1.3C0.6 0.4 1.3 0 2.1 0C3.2 0 3.9 0.7 3.9 1.7C3.9 2.6 3.3 3.2 2.4 3.9L0.2 6H3.9','3':'M0.4 0H3.6L1.8 2.5C3.1 2.5 3.9 3.3 3.9 4.3C3.9 5.4 3.1 6 2 6C1.2 6 0.5 5.6 0.2 5',
'4':'M2.9 6V0L0 4.2H4','5':'M3.6 0H0.8L0.5 2.8C0.9 2.5 1.5 2.3 2.1 2.3C3.2 2.3 3.9 3.1 3.9 4.1C3.9 5.3 3.1 6 2 6C1.2 6 0.5 5.6 0.2 5',
'6':'M3.4 0.3C3 0.1 2.6 0 2.2 0C0.9 0 0.1 1.4 0.1 3.4C0.1 5.1 0.8 6 2 6C3.2 6 3.9 5.2 3.9 4.1C3.9 3 3.2 2.3 2.1 2.3C1.2 2.3 0.5 2.8 0.2 3.6','7':'M0.2 0H3.9L1.4 6',
'8':'M2 2.8C1 2.8 0.4 2.2 0.4 1.4S1 0 2 0S3.6 0.6 3.6 1.4S3 2.8 2 2.8C0.9 2.8 0.1 3.4 0.1 4.4S0.9 6 2 6S3.9 5.4 3.9 4.4S3.1 2.8 2 2.8Z',
'9':'M0.6 5.7C1 5.9 1.4 6 1.8 6C3.1 6 3.9 4.6 3.9 2.6C3.9 0.9 3.2 0 2 0C0.8 0 0.1 0.8 0.1 1.9C0.1 3 0.8 3.7 1.9 3.7C2.8 3.7 3.5 3.2 3.8 2.4',
'+':'M2 1.2V4.8M0.2 3H3.8','-':'M0.4 3H3.6','×':'M0.7 1.7L3.3 4.3M3.3 1.7L0.7 4.3','=':'M0.4 2.2H3.6M0.4 3.8H3.6','÷':'M0.4 3H3.6M2 1.3H2.25M2 4.7H2.25',
'/':'M3.4 0L0.6 6','≥':'M0.6 0.9L3.4 2.5L0.6 4.1M0.6 5.4H3.4','≤':'M3.4 0.9L0.6 2.5L3.4 4.1M0.6 5.4H3.4','?':'M0.6 1.3C0.8 0.5 1.4 0 2.1 0C3.1 0 3.8 0.7 3.8 1.6C3.8 2.8 2 3 2 4.3M2 5.8H2.25','.':'M2 5.8H2.25',' ':''};
const ALIAS={'−':'-','–':'-','x':'×','X':'×','*':'×'};
const gch=c=>ALIAS[c]||c;
const vecOK=s=>[...s].every(c=>gch(c) in GL);

/* ---------- icon library (24-unit box; f = fill (evenodd), s = ink stroke, d = paper detail stroke) ---------- */
const starPath=(cx,cy,R,ri,n=5)=>{let d='';for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,r=i%2?ri:R;d+=(i?'L':'M')+r2(cx+r*Math.cos(a))+' '+r2(cy+r*Math.sin(a))}return d+'Z'};
const gearPath=()=>{let d='';const n=8;for(let i=0;i<n*4;i++){const a=i/(n*4)*Math.PI*2-Math.PI/2,r=(i%4<2)?10.5:7.8;d+=(i?'L':'M')+r2(12+r*Math.cos(a))+' '+r2(12+r*Math.sin(a))}return d+'Z M8.6 12A3.4 3.4 0 1 0 15.4 12A3.4 3.4 0 1 0 8.6 12Z'};
const ICONS={
 fire:{f:'M12 2.5C13.2 6.2 18 8.6 18 14.2A6 6 0 0 1 6 14.2C6 10.9 7.8 9 8.9 7.2C9.4 9 10.3 10.1 11.4 10.5C11.1 7.7 11 5.1 12 2.5Z',d:'M12 14.4C12.7 15.7 13.9 16.4 13.9 17.9A1.9 1.9 0 0 1 10.1 17.9C10.1 16.5 11.4 15.8 12 14.4Z'},
 wheat:{s:'M12 21.5V8',f:'M12 9.6C9.6 9.6 8 8 7.8 5.8C10.2 5.8 11.8 7.4 12 9.6Z M12 9.6C14.4 9.6 16 8 16.2 5.8C13.8 5.8 12.2 7.4 12 9.6Z M12 14C9.6 14 8 12.4 7.8 10.2C10.2 10.2 11.8 11.8 12 14Z M12 14C14.4 14 16 12.4 16.2 10.2C13.8 10.2 12.2 11.8 12 14Z M12 18.4C9.6 18.4 8 16.8 7.8 14.6C10.2 14.6 11.8 16.2 12 18.4Z M12 18.4C14.4 18.4 16 16.8 16.2 14.6C13.8 14.6 12.2 16.2 12 18.4Z M12 6.4C10.9 5.3 10.9 3.6 12 2C13.1 3.6 13.1 5.3 12 6.4Z',w:2.2},
 fish:{f:'M5 12C7.4 8.2 10.6 6.5 14 6.5C17.6 6.5 20.3 8.8 21.6 12C20.3 15.2 17.6 17.5 14 17.5C10.6 17.5 7.4 15.8 5 12Z M5.6 12L2 7.6V16.4Z',d:'M17.2 10.6V10.8M10.5 9V15'},
 pickaxe:{s:'M3.8 20.2L15.2 8.8',w:2.6,f:'M6.6 3.2C13.8 1.9 21.9 10 20.8 17.4C18.6 11.6 12.4 5.4 6.6 3.2Z'},
 log:{f:'M7.2 6.5H18A3.8 5.5 0 0 1 18 17.5H7.2A3.8 5.5 0 0 0 7.2 6.5Z M2.6 12A3.6 5.3 0 1 0 9.8 12A3.6 5.3 0 1 0 2.6 12Z',d:'M6.2 10.4A1.6 1.6 0 1 0 6.2 13.6A1.6 1.6 0 1 0 6.2 10.4Z'},
 brick:{f:'M2.5 13.2H11.2V19.5H2.5Z M12.8 13.2H21.5V19.5H12.8Z M7.4 5.5H16.6V11.6H7.4Z'},
 scroll:{f:'M7 3.5H17.5A2.6 2.6 0 0 1 17.5 8.7V17.8A2.7 2.7 0 0 1 14.8 20.5H5.6A2.6 2.6 0 0 1 5.6 15.3H7Z',d:'M10 9H14.6M10 12.2H14.6M7.2 17.9H11.4'},
 potion:{f:'M9.4 2.8H14.6V8.1C17.4 9.2 19.2 11.9 19.2 14.8A7.2 7.2 0 0 1 4.8 14.8C4.8 11.9 6.6 9.2 9.4 8.1Z',d:'M7.4 14H16.6M9.6 17.4H10'},
 bomb:{f:'M3.2 14.2A7.2 7.2 0 1 0 17.6 14.2A7.2 7.2 0 1 0 3.2 14.2Z M12.4 5.6L15.6 8.8L13.4 11L10.2 7.8Z',s:'M14.5 6.7C15.6 4.6 17.6 3.6 20 4.2',d:'M7 12.8A3.8 3.8 0 0 1 9.4 10.4',w:1.8},
 anchor:{s:'M12 7.4V20.6M8 10.6H16M4.4 13.4C4.9 17.6 8 20.6 12 20.6C16 20.6 19.1 17.6 19.6 13.4M12 2.6A2.4 2.4 0 1 0 12 7.4A2.4 2.4 0 1 0 12 2.6Z',w:2.2},
 tower:{f:'M5 21.5V3.5H8.3V6.6H10.3V3.5H13.7V6.6H15.7V3.5H19V21.5Z',d:'M10 21.5V16.8A2 2 0 0 1 14 16.8V21.5M12 10.2V11.8'},
 apple:{f:'M12 7.8C9.4 6 4.4 6.8 4.4 12.2C4.4 17.2 7.9 21.2 10 21.2C11 21.2 11.3 20.6 12 20.6C12.7 20.6 13 21.2 14 21.2C16.1 21.2 19.6 17.2 19.6 12.2C19.6 6.8 14.6 6 12 7.8Z M13.4 5.6C14 3.5 16 2.6 18 3C17.4 5 15.4 6 13.4 5.6Z',s:'M12 7.6C11.9 5.8 11.4 4.5 10.4 3.4',w:1.8},
 barrel:{f:'M7 3H17C18.9 6.6 18.9 17.4 17 21H7C5.1 17.4 5.1 6.6 7 3Z',d:'M5.8 8.2H18.2M5.8 15.8H18.2'},
 leaf:{f:'M3.8 20.2C3.8 10.4 10 4 20.2 3.8C20.2 13.6 13.8 20.2 3.8 20.2Z',d:'M6.6 17.4L15.6 8.4'},
 paw:{f:'M7.4 15.6C7.4 12.9 9.5 11 12 11C14.5 11 16.6 12.9 16.6 15.6C16.6 18.2 14.7 19.8 12 19.8C9.3 19.8 7.4 18.2 7.4 15.6Z M3.6 10.4A2 2.4 0 1 0 7.6 10.4A2 2.4 0 1 0 3.6 10.4Z M16.4 10.4A2 2.4 0 1 0 20.4 10.4A2 2.4 0 1 0 16.4 10.4Z M7.6 5.6A2 2.4 0 1 0 11.6 5.6A2 2.4 0 1 0 7.6 5.6Z M12.4 5.6A2 2.4 0 1 0 16.4 5.6A2 2.4 0 1 0 12.4 5.6Z'},
 cloud:{f:'M7 19.2H17.6A4.1 4.1 0 0 0 18.2 11A6.1 6.1 0 0 0 6.6 9.6A4.8 4.8 0 0 0 7 19.2Z'},
 hammer:{f:'M3.2 4.2H14.4L18.4 7.4H14.4V10.4H3.2Z',s:'M9 10.6V21',w:2.8},
 ship:{f:'M2.8 15.2H21.2L18.2 20.4H5.8Z M13 2.8L19.4 13.4H13Z M11.2 5.4L5.8 13.4H11.2Z'},
 horse:{f:'M5 21H19V18.6H5Z M7 17.6C7 14.1 9.5 12.5 10.6 10.4C9 11.3 7.3 11.5 5.9 10.7L4.9 8.7L9.5 4.5L10 2.6L11.6 4C16.7 4.4 19.1 8.6 18.4 17.6Z',d:'M10.4 6.9V7.1'},
 trophy:{f:'M7 3H17V9.2A5 5 0 0 1 7 9.2Z M10.6 14.6H13.4V17.4H10.6Z M7.4 18.2H16.6V21.2H7.4Z',s:'M7 5.2H4.4V7.6A3 3 0 0 0 7.2 10.6M17 5.2H19.6V7.6A3 3 0 0 1 16.8 10.6',w:1.6},
 star:{f:starPath(12,12.6,10.5,4.4)},heart:{f:'M12 21C12 21 3 15 3 8.8C3 6 5.1 4 7.6 4C9.4 4 11 5 12 6.6C13 5 14.6 4 16.4 4C18.9 4 21 6 21 8.8C21 15 12 21 12 21Z'},
 coin:{f:'M2.5 12A9.5 9.5 0 1 0 21.5 12A9.5 9.5 0 1 0 2.5 12Z M5.8 12A6.2 6.2 0 1 0 18.2 12A6.2 6.2 0 1 0 5.8 12Z M8.6 12A3.4 3.4 0 1 0 15.4 12A3.4 3.4 0 1 0 8.6 12Z'},
 gem:{f:'M7 4H17L21 9L12 21L3 9Z',d:'M3 9H21M9.2 4L7.6 9L12 21L16.4 9L14.8 4'},
 skull:{f:'M12 3C7.6 3 4.5 6.1 4.5 10.2C4.5 12.8 5.8 14.6 7.5 15.7V20H16.5V15.7C18.2 14.6 19.5 12.8 19.5 10.2C19.5 6.1 16.4 3 12 3Z M7.1 10.3A1.9 1.9 0 1 0 10.9 10.3A1.9 1.9 0 1 0 7.1 10.3Z M13.1 10.3A1.9 1.9 0 1 0 16.9 10.3A1.9 1.9 0 1 0 13.1 10.3Z',d:'M10.5 17.2V20M13.5 17.2V20'},
 shield:{f:'M12 2.5L20 5.5V11C20 16 16.6 19.8 12 21.5C7.4 19.8 4 16 4 11V5.5Z'},
 sword:{f:'M19.5 3L21 4.5L11 14.5L9.5 13Z M5 11.5L6.2 10.3L13.7 17.8L12.5 19Z',s:'M8.4 15.6L3.8 20.2'},
 lock:{f:'M5 10.5H19V21H5Z',s:'M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5',d:'M12 14.3V17.2'},
 flag:{f:'M6.5 3.5H19L16 8L19 12.5H6.5Z',s:'M6 3V21.5'},
 arrow:{f:'M3 10H14V5.5L21 12L14 18.5V14H3Z'},
 cross:{s:'M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5',w:3},check:{s:'M4.5 12.5L9.5 17.5L19.5 6.5',w:3},plus:{s:'M12 4.5V19.5M4.5 12H19.5',w:3},
 reroll:{s:'M19 12A7 7 0 1 1 16.9 7',f:'M14.2 3.6L20.6 4.3L18.7 10.2Z'},
 hourglass:{f:'M6 3H18V7L13.5 12L18 17V21H6V17L10.5 12L6 7Z'},
 house:{f:'M12 3L21 11H18.5V21H5.5V11H3Z',d:'M12 21V16'},
 tree:{f:'M12 2.5L18 10.5H15L19.5 16.5H4.5L9 10.5H6Z',s:'M12 16.5V21.5'},
 wave:{s:'M2.5 9.5Q5 7 7.5 9.5T12.5 9.5T17.5 9.5T22.5 9.5M2.5 15Q5 12.5 7.5 15T12.5 15T17.5 15T22.5 15'},
 mountain:{f:'M1.5 20L9 6.5L13 13L15.5 9.5L22.5 20Z'},
 gear:{f:gearPath()},bolt:{f:'M13.5 2L5 13.5H11L10 22L19 10H13Z'},
 die:{f:'M5 3H19A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3Z',d:'M8 8H8.25M16 16H16.25M12 12H12.25M16 8H16.25M8 16H8.25',w:2.8},
 person:{f:'M8.5 6.5A3.5 3.5 0 1 0 15.5 6.5A3.5 3.5 0 1 0 8.5 6.5Z M5 21C5 15.5 8 12.5 12 12.5C16 12.5 19 15.5 19 21Z'},
 clock:{f:'M2.5 12A9.5 9.5 0 1 0 21.5 12A9.5 9.5 0 1 0 2.5 12Z',d:'M12 6.5V12L15.5 14.2'},
 drop:{f:'M12 2.5C12 2.5 5 10.5 5 15A7 7 0 0 0 19 15C19 10.5 12 2.5 12 2.5Z'},
 eye:{f:'M1.5 12C4 7.5 7.8 5 12 5C16.2 5 20 7.5 22.5 12C20 16.5 16.2 19 12 19C7.8 19 4 16.5 1.5 12Z M8.3 12A3.7 3.7 0 1 0 15.7 12A3.7 3.7 0 1 0 8.3 12Z M10.4 12A1.6 1.6 0 1 0 13.6 12A1.6 1.6 0 1 0 10.4 12Z'},
 crown:{f:'M3 8L7.5 12L12 5L16.5 12L21 8L19 19H5Z'},
 moon:{f:'M15 3A9 9 0 1 0 21 15A7 7 0 0 1 15 3Z'},
 sun:{f:'M7 12A5 5 0 1 0 17 12A5 5 0 1 0 7 12Z',s:'M12 1.5V4M12 20V22.5M1.5 12H4M20 12H22.5M4.6 4.6L6.3 6.3M17.7 17.7L19.4 19.4M4.6 19.4L6.3 17.7M17.7 6.3L19.4 4.6'},
 key:{f:'M2.5 12A5.5 5.5 0 1 0 13.5 12A5.5 5.5 0 1 0 2.5 12Z M6 12A2 2 0 1 0 10 12A2 2 0 1 0 6 12Z',s:'M12.6 12H21.5M18.5 12V15.5M21 12V14.5'}};
/* Built-ins are drawn from Phosphor Icons (MIT) when icons/core.js is loaded: fill / regular / bold / duotone weights.
   The hand-drawn paths above remain as fallbacks and for the three glyphs Phosphor lacks (pickaxe, apple, barrel). */
const PH=(typeof window!=='undefined'&&window.RW_PH)||{};const ICON_ORIG=new Set(Object.keys(ICONS));for(const k in PH)ICONS[k]={...(ICONS[k]||{}),ph:PH[k]};
const ICON_NEW=new Set(['meeple','fire','wheat','fish','pickaxe','log','brick','scroll','potion','bomb','anchor','tower','apple','barrel','leaf','paw','cloud','hammer','ship','trophy','horse']);const iconRank=n=>ICON_NEW.has(n)?1:ICON_ORIG.has(n)?0:2;const ICON_NAMES=Object.keys(ICONS).sort((a,b)=>iconRank(a)-iconRank(b));
/* Custom icons (per project). Each is normalised once on import: flattened to leaf shapes in source units, fitted into the
   24-unit icon box by a uniform scale (never stretched), and split into ink / detail parts so it follows the style's colours and icon mode. */
let CUST={},iconV=0;const isIcon=n=>!!(ICONS[n]||CUST[n]);
const allIconNames=()=>[...Object.keys(CUST),...ICON_NAMES];
const GEO_ATTR={path:['d'],circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],rect:['x','y','width','height','rx','ry'],line:['x1','y1','x2','y2'],polyline:['points'],polygon:['points']};
function customIcon(L,c,x,y,k,col,o,lay){const s=c.tf[2],u=1/s,mode=o.outline?'outline':S.iconStyle==='duotone'&&!o.solid?'duo':'fill',det=o.detail||S.paper,tint=mix(col,.35,S.paper);
 const ue=e=>1/(s*(e.sc||1)),sw=e=>Math.max(.8,Math.min(3,(e.sw||1)*(e.sc||1)*s))*ue(e),cap=` stroke-linecap="${S.cellSkin==='pixel'?'square':'round'}" stroke-linejoin="round"`;let out='';
 for(const e of c.els){const g=GEO_ATTR[e.t].map(a=>e.a[a]!=null?` ${a}="${esc(e.a[a])}"`:'').join('')+(e.m?` transform="matrix(${e.m.join(' ')})"`:'')+(e.fr?` fill-rule="${e.fr}"`:'');
  const F=e.f,K=e.k,line=e.t==='line'||e.t==='polyline';
  if(mode==='outline'){// thin shapes stay solid (an outline would swallow them); cut-outs become outlined holes
   const thin=F==='i'&&(e.mn||9)*s<4.5;if(thin){out+=`<${e.t}${g} fill="${col}"/>`;continue}
   const w=K?sw(e):1.6*ue(e);if(F||K)out+=`<${e.t}${g} fill="${F==='d'?S.paper:'none'}" stroke="${col}" stroke-width="${r2(F==='d'&&!K?1.2*ue(e):w)}"${cap}/>`;continue}
  const thinD=(e.mn||9)*s<4.5,fill=F==='i'?(mode==='duo'&&!thinD?tint:col):F==='d'?det:'none';
  let st='',w=0;if(K){st=K==='i'?col:det;w=sw(e)}else if(mode==='duo'&&F==='i'&&!thinD){st=col;w=1.4*ue(e)}
  out+=`<${e.t}${g} fill="${line?'none':fill}"${st?` stroke="${st}" stroke-width="${r2(w)}"${cap}`:''}/>`}
 lay.push(`<g transform="translate(${r2(x)} ${r2(y)}) scale(${r2(k)}) translate(${c.tf[0]} ${c.tf[1]}) scale(${c.tf[2]})">${out}</g>`)}

/* ---------- style ---------- */
const STYLE_DEF={numSmall:'',ink:'#1b1b1f',paper:'#ffffff',accent:'#e4572e',accent2:'#2b63c6',a1:'#d9412f',a2:'#e0a000',a3:'#2f8f4e',a4:'#2b63c6',a5:'#7b4bb3',a6:'#ec7a1c',
 font:'Archivo',weight:700,fontStyle:'normal',labelFont:'Archivo',labelWeight:700,labelStyle:'normal',labelCase:'upper',labelTracking:0.04,titleFont:'',titleWeight:'',titleStyle:'',titleCase:'',titleTracking:'',bodyFont:'Archivo',bodyWeight:500,bodyStyle:'normal',textMode:'live',
 cellSkin:'plain',frameSkin:'plain',numStyle:'plain',panelTitle:'tab',divider:'rule',page:'plain',
 stroke:0.6,outer:1.8,radius:0.8,border:'single',dgap:0.7,
 cellShape:'square',write:1,room:0,textScale:1,fill:'paper',tint:14,texture:'none',texScale:1.2,
 badge:'circle',badgeFill:'accent',tab:'tab',container:'band',iconStyle:'filled',
 shadow:'none',sx:0.7,sy:0.7,wobble:0,wash:'none',brush:'none',crackle:'none',relief:'none',tooth:0.5,mapInks:'cartographic',terrainMark:'fill+pattern',unitSymbol:'boxed'};
/* Starting game styles. Each is a different combination of drawing treatments, not a recolour. */
const STYLES=[
 {name:'Clean Euro',blurb:'Geometric sans, tinted bands, tab labels. The legible modern-Euro default.',style:{}},
 {name:'Ledger & Ink',blurb:'Accounting book: thick-thin frames, mono numerals, underlined slab labels, dotted leaders on ruled cream stock.',style:{ink:'#1f3a2e',paper:'#fbf7ec',accent:'#b3261e',accent2:'#1f4f8f',a1:'#b3261e',a2:'#9a6b14',a3:'#1f6b45',a4:'#1f4f8f',a5:'#5b3a7a',a6:'#3d3d3d',font:'IBM Plex Mono',weight:600,labelFont:'Roboto Slab',labelWeight:700,labelCase:'upper',labelTracking:0.08,bodyFont:'IBM Plex Serif',cellSkin:'plain',frameSkin:'thickthin',numStyle:'underline',panelTitle:'rules',divider:'leader',page:'ruled',stroke:0.4,outer:1.6,radius:0,cellShape:'square',fill:'paper',badge:'seal',badgeFill:'outline',tab:'underline',container:'frame',iconStyle:'outline'}},
 {name:'Blueprint',blurb:'Drafting print: blue lines on white, the diazo print that took over from the blueprint. Corner-bracket cells, registration marks, ruler ticks, boxed labels.',style:{ink:'#1b4a8a',paper:'#fafcff',accent:'#2a6fc0',accent2:'#c23b2e',a1:'#1b4a8a',a2:'#d08a1c',a3:'#2f8a5b',a4:'#c23b2e',a5:'#6a53a3',a6:'#4a5a70',font:'Space Mono',weight:700,labelFont:'Space Grotesk',labelWeight:700,labelCase:'upper',labelTracking:0.14,bodyFont:'Space Grotesk',cellSkin:'brackets',frameSkin:'registration',numStyle:'plain',panelTitle:'inline',divider:'dashed',page:'blueprint',stroke:0.5,outer:1.4,radius:0,cellShape:'square',room:1,fill:'paper',badge:'diamond',badgeFill:'outline',tab:'boxed',container:'frame',iconStyle:'outline',mapInks:'palette',terrainMark:'pattern'}},
 {name:'Riso Pop',blurb:'Two-drum risograph: pink misregistered under blue, clear cells on flat tints, starburst badges, flag tabs, grainy stock.',style:{ink:'#3255a4',paper:'#fffdf6',accent:'#ff48b0',accent2:'#ffe800',a1:'#ff48b0',a2:'#ffb000',a3:'#00a95c',a4:'#0078bf',a5:'#765ba7',a6:'#ff6c2f',font:'Oswald',weight:600,labelFont:'Bebas Neue',labelWeight:400,labelCase:'upper',labelTracking:0.06,bodyFont:'Oswald',cellSkin:'plain',frameSkin:'plain',numStyle:'shadow',panelTitle:'band',divider:'zigzag',page:'riso',stroke:0.7,outer:1.6,radius:0.4,cellShape:'square',room:1,fill:'paper',tint:16,texture:'none',texScale:1,badge:'burst',badgeFill:'accent',tab:'flag',container:'band',iconStyle:'filled',shadow:'accent',sx:0.8,sy:0.8,mapInks:'palette'}},
 {name:'Dungeon Scrawl',blurb:'Hand-drawn on parchment: double pencil strokes, torn-paper panels, blackletter titles over old-style small caps, flourished dividers.',style:{ink:'#2e2118',paper:'#f4ead2',accent:'#8c1c13',accent2:'#3d5a3d',a1:'#8c1c13',a2:'#a86b12',a3:'#3d5a3d',a4:'#2f4a6b',a5:'#5c3a5e',a6:'#5a4a3a',font:'Cinzel',weight:600,labelFont:'IM Fell English SC',labelWeight:400,labelCase:'none',labelTracking:0.03,bodyFont:'IM Fell English',cellSkin:'sketch',frameSkin:'torn',numStyle:'plain',panelTitle:'rules',divider:'flourish',page:'parchment',stroke:0.9,outer:1.4,radius:1,cellShape:'square',fill:'paper',badge:'shield',badgeFill:'accent',tab:'ribbon',container:'frame',iconStyle:'filled',wobble:0.5,titleFont:'Pirata One',titleWeight:400,titleStyle:'normal',titleCase:'none',titleTracking:0.02}},
 {name:'Swiss Grid',blurb:'International style: clear square cells, one heavy rule, solid title bands, red and black, lower-case grotesk set flush left.',style:{ink:'#111111',paper:'#ffffff',accent:'#e30613',accent2:'#0057b8',a1:'#e30613',a2:'#ffb300',a3:'#00965e',a4:'#0057b8',a5:'#111111',a6:'#ff6a13',font:'Inter Tight',weight:700,labelFont:'Inter Tight',labelWeight:800,labelCase:'none',labelTracking:0.01,bodyFont:'Inter Tight',cellSkin:'plain',frameSkin:'plain',numStyle:'plain',panelTitle:'band',divider:'thickthin',page:'plain',stroke:0.6,outer:3,radius:0,cellShape:'square',fill:'paper',badge:'square',badgeFill:'ink',tab:'plain',container:'frame',iconStyle:'filled'}},
 {name:'Playground',blurb:'Family weight: bevelled pill cells, stitched panels, circled numbers, wavy dividers, dotted paper.',style:{ink:'#2d2a32',paper:'#ffffff',accent:'#ff6b35',accent2:'#00a6a6',a1:'#ff595e',a2:'#ffca3a',a3:'#8ac926',a4:'#1982c4',a5:'#6a4c93',a6:'#ff924c',font:'Baloo 2',weight:800,labelFont:'Baloo 2',labelWeight:800,labelCase:'none',labelTracking:0,bodyFont:'Baloo 2',cellSkin:'inset',frameSkin:'stitched',numStyle:'circled',panelTitle:'tab',divider:'wave',page:'dotgrid',stroke:1.1,outer:1.4,radius:3,cellShape:'rounded',room:1,textScale:1.1,fill:'tint',tint:10,badge:'burst',badgeFill:'accent',tab:'pill',container:'band',iconStyle:'duotone',shadow:'ink',sx:0.5,sy:0.6}},
 {name:'Deco Gold',blurb:'Art deco: stepped-corner frames with diamonds, octagon cells with double rules, Limelight titles over spaced capitals.',style:{ink:'#1a1a1a',paper:'#ffffff',accent:'#a67c2e',accent2:'#2f4f4f',a1:'#a67c2e',a2:'#8a3b3b',a3:'#2f4f4f',a4:'#2b3a67',a5:'#5b4a6e',a6:'#1a1a1a',font:'Josefin Sans',weight:600,labelFont:'Josefin Sans',labelWeight:700,labelCase:'upper',labelTracking:0.12,bodyFont:'Josefin Sans',cellSkin:'plain',frameSkin:'deco',numStyle:'plain',panelTitle:'inline',divider:'diamond',page:'plain',stroke:0.5,outer:1.6,radius:0,border:'double',dgap:0.7,cellShape:'octagon',fill:'paper',badge:'diamond',badgeFill:'outline',tab:'rules',container:'frame',iconStyle:'outline',relief:'emboss',titleFont:'Limelight',titleWeight:400,titleStyle:'normal',titleCase:'upper',titleTracking:0.1}},
 {name:'Woodcut Folk',blurb:'Block print: engraved corner shading, brushed-ink frames, seal badges, small-caps serif, grainy paper.',style:{ink:'#26211c',paper:'#fbf8f1',accent:'#b5442c',accent2:'#2c4a6e',a1:'#b5442c',a2:'#c89211',a3:'#4f6b3a',a4:'#2c4a6e',a5:'#6b3d5a',a6:'#26211c',font:'Fraunces',weight:800,labelFont:'Alegreya SC',labelWeight:800,labelCase:'none',labelTracking:0.04,bodyFont:'Alegreya',cellSkin:'engraved',frameSkin:'brush',numStyle:'plain',panelTitle:'band',divider:'stars',page:'grain',stroke:1.1,outer:1.3,radius:0.2,cellShape:'square',fill:'paper',badge:'seal',badgeFill:'ink',tab:'ribbon',container:'frame',iconStyle:'filled',brush:'dry',tooth:.55}},
 {name:'Garden Soft',blurb:'Botanical calm: rounded tinted cells, circled numerals, warm serif labels, duotone icons, soft waves.',style:{ink:'#2f3b2f',paper:'#ffffff',accent:'#5b8c51',accent2:'#d98c5f',a1:'#5b8c51',a2:'#d9a441',a3:'#8fb3a3',a4:'#6d8fbf',a5:'#b07aa1',a6:'#d98c5f',font:'Nunito',weight:700,labelFont:'Fraunces',labelWeight:600,labelCase:'none',labelTracking:0,bodyFont:'Nunito',cellSkin:'plain',frameSkin:'plain',numStyle:'circled',panelTitle:'inline',divider:'wave',page:'plain',stroke:0.5,outer:1.3,radius:2.4,cellShape:'rounded',room:1,fill:'tint',tint:10,badge:'seal',badgeFill:'accent',tab:'pill',container:'band',iconStyle:'duotone',wash:'watercolour',tooth:.5}},
 {name:'Sci-fi Console',blurb:'Terminal HUD: hazard-striped panels, chamfered cells, arrow tabs, scanlines.',style:{ink:'#0f1b2d',paper:'#ffffff',accent:'#00a6a6',accent2:'#ff7a00',a1:'#00a6a6',a2:'#ff7a00',a3:'#7bc043',a4:'#3d5afe',a5:'#c51162',a6:'#0f1b2d',font:'Chakra Petch',weight:700,labelFont:'Chakra Petch',labelWeight:700,labelCase:'upper',labelTracking:0.08,bodyFont:'Chakra Petch',cellSkin:'plain',frameSkin:'hazard',numStyle:'plain',panelTitle:'band',divider:'arrow',page:'scanlines',stroke:0.6,outer:1.5,radius:0,cellShape:'octagon',fill:'paper',badge:'hexagon',badgeFill:'accent',tab:'arrow',container:'frame',iconStyle:'outline'}},
 {name:'8-bit Arcade',blurb:'Pixel art: every cell and frame drawn on a pixel grid, pixel type, hard shadows, NES-style palette.',style:{ink:'#222034',paper:'#ffffff',accent:'#d95763',accent2:'#5b6ee1',a1:'#ac3232',a2:'#fbf236',a3:'#6abe30',a4:'#5b6ee1',a5:'#76428a',a6:'#df7126',font:'VT323',weight:400,labelFont:'Press Start 2P',labelWeight:400,labelCase:'upper',labelTracking:0,bodyFont:'VT323',cellSkin:'pixel',frameSkin:'pixel',numStyle:'plain',panelTitle:'band',divider:'pixel',page:'checker',stroke:0.8,outer:1.4,radius:0,cellShape:'square',room:1,fill:'paper',badge:'square',badgeFill:'accent',tab:'plain',container:'frame',iconStyle:'filled',shadow:'ink',sx:0.6,sy:0.6}},
 {name:'Wild West Bounty',blurb:'Wanted poster: ticket-notched cells, ornate scroll frames, slab-serif Rye labels, sheriff stars, aged paper.',style:{ink:'#3b2416',paper:'#f3e2c3',accent:'#a4321f',accent2:'#2f4a5a',a1:'#a4321f',a2:'#b8862b',a3:'#5d6b3a',a4:'#2f4a5a',a5:'#6b4a6b',a6:'#3b2416',font:'Special Elite',weight:400,labelFont:'Rye',labelWeight:400,labelCase:'upper',labelTracking:0.04,bodyFont:'Special Elite',cellSkin:'ticket',frameSkin:'ornate',numStyle:'plain',panelTitle:'rules',divider:'stars',page:'parchment',stroke:0.8,outer:1.4,radius:0,cellShape:'square',fill:'paper',badge:'star',badgeFill:'accent',tab:'ribbon',container:'frame',iconStyle:'filled'}},
 {name:'Comic Pop',blurb:'Comic book: chunky black outlines with hard shadows, starbursts, sound-effect labels over lettered numerals, halftone backdrop.',style:{ink:'#111111',paper:'#ffffff',accent:'#e4002b',accent2:'#ffd400',a1:'#e4002b',a2:'#ffd400',a3:'#00a651',a4:'#0072ce',a5:'#8e44ad',a6:'#ff7f00',font:'Comic Neue',weight:700,numSmall:'',labelFont:'Bangers',labelWeight:400,labelCase:'upper',labelTracking:0.05,bodyFont:'Patrick Hand',cellSkin:'plain',frameSkin:'plain',numStyle:'plain',panelTitle:'band',divider:'zigzag',page:'halftone',stroke:1.5,outer:1.6,radius:0.6,cellShape:'square',room:1,fill:'paper',badge:'burst',badgeFill:'accent',tab:'flag',container:'frame',iconStyle:'filled',shadow:'ink',sx:0.9,sy:0.9}},
 {name:'Field Notes',blurb:'Pocket notebook: pencil-sketched cells, printed-hand labels, pen-outlined headings, blue-pen accents, ruled pages.',style:{ink:'#3d3d3d',paper:'#fdfcf7',accent:'#2a5db0',accent2:'#c8372d',a1:'#2a5db0',a2:'#c8372d',a3:'#3b7d4f',a4:'#c28a1a',a5:'#6b4f9e',a6:'#3d3d3d',font:'Patrick Hand',weight:400,labelFont:'Patrick Hand',labelWeight:400,labelCase:'none',labelTracking:0,bodyFont:'Patrick Hand',cellSkin:'sketch',frameSkin:'none',numStyle:'plain',panelTitle:'rules',divider:'wave',page:'ruled',stroke:0.6,outer:1.2,radius:0.8,cellShape:'square',fill:'none',badge:'circle',badgeFill:'outline',tab:'underline',container:'none',iconStyle:'outline',wobble:0.35,titleFont:'Caveat',titleWeight:700,titleStyle:'normal',titleCase:'none',titleTracking:0}},
 {name:'Field Ops',blurb:'Military kit: stamped-ink cells, riveted plate frames, stencil labels, olive drab and rust, grainy card.',style:{ink:'#2b2b22',paper:'#ece7d4',accent:'#b5651d',accent2:'#4b5a2a',a1:'#4b5a2a',a2:'#b5651d',a3:'#7d7a4a',a4:'#3d4f5c',a5:'#6b4a3a',a6:'#2b2b22',font:'Space Mono',weight:700,labelFont:'Stardos Stencil',labelWeight:700,labelCase:'upper',labelTracking:0.1,bodyFont:'Space Mono',cellSkin:'stamp',frameSkin:'riveted',numStyle:'plain',panelTitle:'band',divider:'dashed',page:'grain',stroke:0.8,outer:1.4,radius:0,cellShape:'square',fill:'paper',badge:'hexagon',badgeFill:'ink',tab:'stamp',container:'frame',iconStyle:'filled'}},
 {name:'Ink Saver',blurb:'Home-printer friendly: hairlines, no fills, outlined headings, greys only, condensed labels, bracketed frames.',style:{ink:'#000000',paper:'#ffffff',accent:'#5a5a5a',accent2:'#000000',a1:'#000000',a2:'#3a3a3a',a3:'#5a5a5a',a4:'#7a7a7a',a5:'#9a9a9a',a6:'#000000',font:'Barlow',weight:600,labelFont:'Barlow Condensed',labelWeight:700,labelCase:'upper',labelTracking:0.04,bodyFont:'Barlow',cellSkin:'plain',frameSkin:'bracket',numStyle:'plain',panelTitle:'inline',divider:'rule',page:'plain',stroke:0.35,outer:2.2,radius:0,cellShape:'square',fill:'none',badge:'circle',badgeFill:'outline',tab:'underline',container:'none',iconStyle:'outline',terrainMark:'pattern',mapInks:'spot'}},
 {name:'Zen Minimal',blurb:'Quiet editorial: hairline cells, no frames, wide-tracked labels between rules, vermilion seal badges.',style:{ink:'#222222',paper:'#ffffff',accent:'#d7402b',accent2:'#2d4a6b',a1:'#d7402b',a2:'#c9a227',a3:'#5d7d5b',a4:'#2d4a6b',a5:'#7a5c8a',a6:'#222222',font:'Zen Kaku Gothic New',weight:500,labelFont:'Zen Kaku Gothic New',labelWeight:700,labelCase:'none',labelTracking:0.16,bodyFont:'Shippori Mincho',cellSkin:'plain',frameSkin:'none',numStyle:'plain',panelTitle:'rules',divider:'rule',page:'plain',stroke:0.4,outer:1.2,radius:0,cellShape:'square',room:1,fill:'paper',badge:'seal',badgeFill:'accent',tab:'rules',container:'none',iconStyle:'outline',brush:'ink'}},
 {name:'Talavera',blurb:'Puebla tin-glaze tile: cobalt brushwork on white glaze, petal friezes, ochre dots pooled in the cell corners.',style:{ink:'#1f3a8f',paper:'#fbfcfa',accent:'#c46a1a',accent2:'#2f7a4a',a1:'#1f3a8f',a2:'#e3a325',a3:'#2f7a4a',a4:'#d2602b',a5:'#5a3426',a6:'#7da4d9',font:'Fraunces',weight:600,labelFont:'Young Serif',labelWeight:400,labelCase:'none',labelTracking:0.01,bodyFont:'Alegreya',bodyWeight:500,cellSkin:'glaze',frameSkin:'tile',numStyle:'plain',panelTitle:'rules',divider:'talavera',page:'plain',stroke:0.55,outer:1.3,radius:1.2,cellShape:'square',fill:'paper',badge:'circle',badgeFill:'ink',tab:'pill',container:'frame',iconStyle:'duotone',shadow:'none',wobble:0.15}},
 {name:'Lotería',blurb:'Mexican bingo card: heavy black borders with a fine inner rule, slab titles, papel picado strings, bright inks.',style:{ink:'#000000',paper:'#ffffff',accent:'#d7263d',accent2:'#1d5fb0',a1:'#d7263d',a2:'#f6b800',a3:'#1f9e4a',a4:'#1d5fb0',a5:'#e0418f',a6:'#f07b1d',font:'Alfa Slab One',weight:400,labelFont:'Alfa Slab One',labelWeight:400,labelCase:'upper',labelTracking:0.03,bodyFont:'Archivo',bodyWeight:500,cellSkin:'plain',frameSkin:'loteria',numStyle:'plain',panelTitle:'band',divider:'papel',page:'plain',stroke:0.7,outer:1.6,radius:0,cellShape:'square',fill:'paper',badge:'circle',badgeFill:'accent',tab:'plain',container:'frame',iconStyle:'filled',shadow:'none'}},
 {name:'Survey Map',blurb:'Topographic sheet: contour lines in the paper, graduated neatlines, hairline cells, railway rules, spaced capitals.',style:{ink:'#2e3136',paper:'#ffffff',accent:'#2b74b8',accent2:'#4d8a3c',a1:'#2b74b8',a2:'#b9793a',a3:'#4d8a3c',a4:'#c0392b',a5:'#7d5ba6',a6:'#2e3136',font:'Fira Sans Condensed',weight:600,labelFont:'Fira Sans Condensed',labelWeight:600,labelCase:'upper',labelTracking:0.14,bodyFont:'Fira Sans Condensed',bodyWeight:400,cellSkin:'plain',frameSkin:'survey',numStyle:'plain',panelTitle:'inline',divider:'rail',page:'contours',stroke:0.35,outer:1.1,radius:0,cellShape:'square',fill:'paper',badge:'circle',badgeFill:'outline',tab:'boxed',container:'none',iconStyle:'outline',shadow:'none'}},
 {name:'Greenbar Printout',blurb:'Continuous-feed computer paper: green bands, sprocket margins, dot-matrix type, dotted boxes, tear-off perforations.',style:{ink:'#3b3b3b',paper:'#ffffff',accent:'#c4342d',accent2:'#3d7a4f',a1:'#c4342d',a2:'#3b3b3b',a3:'#5f9e6e',a4:'#3a5f8f',a5:'#7a5a8a',a6:'#a07b2e',font:'DotGothic16',weight:400,labelFont:'DotGothic16',labelWeight:400,labelCase:'upper',labelTracking:0.06,bodyFont:'IBM Plex Mono',bodyWeight:400,cellSkin:'plain',border:'dotted',frameSkin:'perforated',numStyle:'plain',panelTitle:'inline',divider:'perforation',page:'greenbar',stroke:0.45,outer:1,radius:0,cellShape:'square',fill:'paper',badge:'square',badgeFill:'outline',tab:'boxed',container:'none',iconStyle:'outline',shadow:'none'}},
 {name:'Leaded Glass',blurb:'Church window: grisaille panes left clear between heavy lead cames, jewel-coloured borders, uncial titles.',style:{ink:'#26272c',paper:'#ffffff',accent:'#a8192e',accent2:'#1f4f9c',a1:'#a8192e',a2:'#d89a1c',a3:'#1c7a4c',a4:'#1f4f9c',a5:'#6b3d91',a6:'#26272c',font:'Cinzel',weight:700,labelFont:'Alegreya SC',labelWeight:700,labelCase:'none',labelTracking:0.03,bodyFont:'Alegreya',bodyWeight:500,cellSkin:'leaded',frameSkin:'leaded',numStyle:'plain',panelTitle:'band',divider:'diamond',page:'plain',stroke:0.55,outer:1.4,radius:0.4,cellShape:'square',fill:'paper',tint:16,badge:'octagon',badgeFill:'accent',tab:'ribbon',container:'frame',iconStyle:'filled',shadow:'none',titleFont:'Uncial Antiqua',titleWeight:400,titleStyle:'normal',titleCase:'none',titleTracking:0.02}},
 {name:'Enamel Plaque',blurb:'Street-sign enamel: thick rounded rims with screw holes, blue plates with white rims for labels, highway-gothic type.',style:{ink:'#17295c',paper:'#ffffff',accent:'#1f47a0',accent2:'#2f7356',a1:'#1f47a0',a2:'#e0b21c',a3:'#2f7356',a4:'#c4332c',a5:'#6c4c99',a6:'#17295c',font:'Overpass',weight:700,labelFont:'Overpass',labelWeight:800,labelCase:'upper',labelTracking:0.05,bodyFont:'Overpass',bodyWeight:400,cellSkin:'enamel',frameSkin:'plaque',numStyle:'plain',panelTitle:'tab',divider:'thickthin',page:'plain',stroke:0.5,outer:1.5,radius:1.4,cellShape:'square',fill:'paper',badge:'circle',badgeFill:'accent',tab:'enamel',container:'frame',iconStyle:'filled',shadow:'none'}}];
const STYLE_PRE=Object.fromEntries(STYLES.map(s=>[s.name,s.style]));
const FONT_META={'Comic Neue':'400;700','Archivo':'400;500;600;700;800','IBM Plex Mono':'400;500;600;700','Roboto Slab':'400;500;600;700;800','IBM Plex Serif':'400;500;600;700','Space Mono':'400;700','Space Grotesk':'400;500;600;700','Bebas Neue':'400','Oswald':'400;500;600;700','IM Fell English':'400','IM Fell English SC':'400','Inter Tight':'400;500;600;700;800','Baloo 2':'400;500;600;700;800','Limelight':'400','Poiret One':'400','Josefin Sans':'400;600;700','Alegreya':'400;500;600;700;800','Alegreya SC':'400;500;700;800','Fraunces':'400;500;600;700;800','Nunito':'400;500;600;700;800','Chakra Petch':'400;500;600;700','Barlow':'400;500;600;700;800','Barlow Condensed':'400;500;600;700;800','Zen Kaku Gothic New':'400;500;700','Shippori Mincho':'400;500;600;700;800','Press Start 2P':'400','Silkscreen':'400;700','VT323':'400','Rye':'400','Special Elite':'400','Bangers':'400','Caveat':'400;500;600;700','Patrick Hand':'400','Cinzel':'400;500;600;700;800;900','Pirata One':'400','Stardos Stencil':'400;700','Righteous':'400','Bungee':'400','Young Serif':'400','Alfa Slab One':'400','DotGothic16':'400','Uncial Antiqua':'400','Overpass':'400;500;600;700;800','Fira Sans Condensed':'400;500;600;700;800'};
const FONTS=[...Object.keys(FONT_META),'Helvetica Neue','Futura PT','Minion Pro'];
const SHAPES=['square','rounded','circle','hexagon','diamond','octagon','pentagon','triangle','pill','shield','heart','star','burst','seal'];
const CELL_SKINS=['plain','sketch','stamp','inset','brackets','header','engraved','ticket','pixel','glaze','leaded','enamel'],FRAME_SKINS=['plain','thickthin','ornate','deco','registration','stitched','torn','riveted','hazard','brush','pixel','bracket','survey','tile','loteria','perforated','leaded','plaque','none'],DIVIDERS=['rule','thickthin','dotted','dashed','leader','wave','zigzag','chain','diamond','flourish','stars','arrow','pixel','scallop','rail','perforation','talavera','papel'],PAGES=['plain','grain','parchment','blueprint','ruled','dotgrid','riso','wood','checker','stripes','scanlines','halftone','contours','greenbar','isometric','hexgrid'],TABS=['tab','pill','flag','arrow','ribbon','plain','circle','boxed','stamp','rules','underline','enamel','tag','none'];
const SF=[['#','Treatments'],['cellSkin','Cell skin','s',CELL_SKINS],['frameSkin','Frame skin','s',FRAME_SKINS],['numStyle','Numerals','s',['plain','outline','shadow','circled','underline','knockout','split']],['numSmall','Numerals under 14 pt','dl',['',...FONTS]],['tab','Label style','s',TABS],['panelTitle','Panel titles','s',['tab','band','inline','rules','none']],['divider','Dividers','s',DIVIDERS],['page','Page texture','s',PAGES],['badge','Badge','s',['circle','square','diamond','hexagon','octagon','shield','star','burst','seal','tab']],['badgeFill','Badge fill','s',['accent','ink','outline']],['iconStyle','Icons','s',['filled','outline','duotone']],['container','Row container','s',['band','frame','none']],
 ['#','Finish'],['wash','Wash','s',['none','watercolour']],['brush','Brush','s',['none','dry','ink']],['crackle','Cracks','s',['none','crazing','craquelure']],['relief','Relief','s',['none','emboss','deboss']],['tooth','Paper tooth','n',[0,1,.05]],
 ['#','Maps & counters'],['mapInks','Map inks','s',['cartographic','palette','spot']],['terrainMark','Terrain','s',['fill+pattern','fill','pattern']],['unitSymbol','Unit symbol','s',['boxed','filled','outline']],
 ['#','Measures'],['write','Write space','n',[.8,1.3,.05],'× every box players write in'],['room','Breathing room','n',[0,1,.1],'0 = usual gaps, 1 = widest'],['textScale','Text size','n',[.85,1.3,.05],'× labels, titles and rules text'],
 ['#','Colour'],['ink','Ink','col'],['paper','Paper','col'],['accent','Accent','col'],['accent2','Secondary','col'],['a1','Area 1','col'],['a2','Area 2','col'],['a3','Area 3','col'],['a4','Area 4','col'],['a5','Area 5','col'],['a6','Area 6','col'],
 ['#','Type'],['textMode','Numerals as','s',['live','vector']],
 ['#','Numerals'],['font','Font','dl',FONTS],['weight','Weight','s',['100','200','300','400','500','600','700','800','900']],['fontStyle','Style','s',['normal','italic']],
 ['#','Labels'],['labelFont','Font','dl',FONTS],['labelWeight','Weight','s',['100','200','300','400','500','600','700','800','900']],['labelStyle','Style','s',['normal','italic']],['labelCase','Case','s',['upper','none','lower']],['labelTracking','Tracking','n',[-.05,.4,.01],'em'],
 ['#','Titles'],['titleFont','Font','dl',['',...FONTS],'blank = same as labels'],['titleWeight','Weight','s',['',...['100','200','300','400','500','600','700','800','900']]],['titleStyle','Style','s',['','normal','italic']],['titleCase','Case','s',['','upper','none','lower']],['titleTracking','Tracking','n',[-.05,.4,.01],'em'],
 ['#','Body'],['bodyFont','Font','dl',FONTS],['bodyWeight','Weight','s',['100','200','300','400','500','600','700','800','900']],['bodyStyle','Style','s',['normal','italic']],
 ['#','Line'],['stroke','Stroke','n',[.1,4,.05],'pt'],['outer','Outer weight ×','n',[.5,5,.1]],['radius','Corner radius','n',[0,6,.1],'mm'],['border','Border','s',['single','double','thick','dashed','dotted','ledger']],['dgap','Double gap','n',[.2,3,.05],'mm'],
 ['#','Cells'],['cellShape','Cell shape','s',SHAPES],['fill','Cell fill','s',['paper','tint','none']],['tint','Tint','n',[2,90,1],'%'],['texture','Texture','s',['none','halftone','hatch','crosshatch','ruled','stipple','dots']],['texScale','Texture scale','n',[.4,5,.1],'mm'],
 ['#','Effects'],['shadow','Shadow','s',['none','accent','ink','long']],['sx','Shadow x','n',[-3,3,.05],'mm'],['sy','Shadow y','n',[-3,3,.05],'mm'],['wobble','Hand-inked wobble','n',[0,2,.05]]];
/* ---------- Style schema ----------
   A style file is data: every field comes from SF above (plus whatever bundled packs add), so the schema is generated from
   that table, never written by hand. STYLE_SCHEMA_V goes up when a field changes meaning or is removed; adding a field or an
   option does not need a new version, because a style that leaves a field out gets the default. */
const STYLE_SCHEMA_V=1;
/* what each colour, type and line field is for, so a person (or an assistant drafting a style) picks values by role */
const SF_DOC={
 ink:'Lines and text printed on the paper. Pencil marks must still show against everything ink sits on.',
 paper:'The sheet itself: the ground under cells, text and textures.',
 accent:'The main highlight: label tabs, badges, numeral shadows and other emphasis.',
 accent2:'A second highlight for things the accent does not cover.',
 a1:'Palette colour 1. Areas 1–6 are the colours a sheet uses to tell things apart: zones, player colours, tones, terrain under palette map inks. Keep them distinct for colour-blind readers.',
 a2:'Palette colour 2.',a3:'Palette colour 3.',a4:'Palette colour 4.',a5:'Palette colour 5.',a6:'Palette colour 6.',
 font:'Numerals role: the numbers players read and write against.',numSmall:'Numerals smaller than 14 pt switch to this face; leave empty to keep the numeral face.',
 labelFont:'Labels role: short names on rows, tabs and fields.',titleFont:'Titles role: sheet and panel titles; leave empty to use the label face.',
 bodyFont:'Body role: rules text and instructions.',
 titleWeight:'Empty uses the label weight.',titleStyle:'Empty uses the label style.',titleCase:'Empty uses the label case.',titleTracking:'Empty uses the label tracking.',
 stroke:'Base line weight. Below 0.25 pt a line is thinner than print houses hold.',outer:'Outer frames are drawn at stroke × this.',
 tint:'How much of the accent a tinted cell takes, over paper.',wobble:'Hand-inked wobble on lines; 0 is ruled.',tooth:'Paper tooth: grain over the whole sheet; 0 is smooth.'};
/* axes cut across the groups: the fields that change a style's sense of weight. Space and scale are not style fields yet
   (sizes are per project), so there is no axis for them here. */
const SF_AXIS={stroke:'weight',outer:'weight',border:'weight',dgap:'weight',weight:'weight',labelWeight:'weight',titleWeight:'weight',bodyWeight:'weight'};
function sfFields(){const out=[];let g='',sub='';SF.forEach(f=>{if(f[0]==='#'){if(['Numerals','Labels','Titles','Body'].includes(f[1]))sub=f[1];else{g=f[1];sub=''}return}
 out.push({key:f[0],label:f[1],kind:f[2],dom:f[3],unit:f[4]||'',group:g,role:g==='Type'&&sub?sub:'',axis:SF_AXIS[f[0]]||'',doc:SF_DOC[f[0]]||''})});return out}
const EMPTY_OK=k=>/^title(Font|Weight|Style|Case|Tracking)$/.test(k)||k==='numSmall';
function styleSchema(){const props={};
 sfFields().forEach(f=>{const d=[f.group,f.role,f.label].filter(Boolean).join(' / ')+(f.doc?'. '+f.doc:'');let p;
  if(f.kind==='col')p={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
  else if(f.kind==='n'){p={type:'number',minimum:f.dom[0],maximum:f.dom[1]};if(EMPTY_OK(f.key))p={anyOf:[p,{const:''}]}}
  else if(f.kind==='s'){const num=f.dom.every(v=>v===''||/^\d+$/.test(String(v)));p=num?{anyOf:[{enum:f.dom.filter(v=>v!=='').map(Number)},{enum:f.dom.map(String)}]}:{enum:f.dom.map(String)}}
  else p={type:'string',examples:f.dom.filter(Boolean),description:''};
  p.description=d+(f.kind==='dl'?' Any font family name; bundled families are listed in examples, others need uploading or adding from Google Fonts.':'')+(f.unit?`${f.doc||f.kind==='dl'?'':'.'} Unit: ${f.unit}.`:'');
  p.default=STYLE_DEF[f.key];if(f.axis)p['x-axis']=f.axis;props[f.key]=p});
 const ref={type:'object',additionalProperties:false,required:['title'],properties:{title:{type:'string',maxLength:200},url:{type:'string',maxLength:500},note:{type:'string',maxLength:500,description:'What this style takes from the source: a palette, a line treatment, a letterform.'}}};
 return{$schema:'https://json-schema.org/draft/2020-12/schema',$id:`https://zntznt.com/draftboard/schema/style.v${STYLE_SCHEMA_V}.json`,title:'Draftboard style',
  description:'A game style for Draftboard. Fields left out take the default. Values outside the ranges are clamped and unknown fields dropped on import.',
  type:'object',required:['draftboardStyle','style'],properties:{
   draftboardStyle:{const:STYLE_SCHEMA_V,description:'Schema version.'},name:{type:'string',maxLength:80},blurb:{type:'string',maxLength:300,description:'One line: what the style looks like and what it draws on.'},
   provenance:{type:'object',additionalProperties:false,properties:{madeWith:{enum:['human','llm-assisted','llm-generated'],description:'Who made the values: a person, a person with an AI assistant, or an AI assistant.'},derivedFrom:{type:'string',maxLength:80,description:'The starting style this one was made from.'},author:{type:'string',maxLength:120},references:{type:'array',maxItems:40,items:ref},notes:{type:'string',maxLength:2000}}},
   style:{type:'object',additionalProperties:false,properties:props},icons:{type:'object',description:'Custom icons the style uses, as Draftboard saves them.'}}}}
/* read any style object into a valid one. Returns {style, notes}: every value that was changed or dropped, in words. */
function normStyle(raw){const st={...STYLE_DEF},notes=[];if(!raw||typeof raw!=='object'||Array.isArray(raw))return{style:st,notes:['no style fields found; using the defaults']};
 const F=new Map(sfFields().map(f=>[f.key,f]));
 for(const [k,v] of Object.entries(raw)){const f=F.get(k);if(!f){notes.push(`dropped “${String(k).slice(0,40)}”: not a style field`);continue}
  if(v===''&&EMPTY_OK(k)){st[k]='';continue}
  if(f.kind==='col'){let s=String(v).trim().toLowerCase();const m3=/^#?([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s);if(m3)s='#'+m3[1]+m3[1]+m3[2]+m3[2]+m3[3]+m3[3];else if(/^[0-9a-f]{6}$/.test(s))s='#'+s;
   if(/^#[0-9a-f]{6}$/.test(s)){st[k]=s}else notes.push(`${f.label}: “${String(v).slice(0,20)}” is not a #rrggbb colour; kept ${st[k]}`);continue}
  if(f.kind==='n'){const n=typeof v==='number'?v:parseFloat(v);if(!isFinite(n)){notes.push(`${f.label}: “${String(v).slice(0,20)}” is not a number; kept ${st[k]}`);continue}
   const [lo,hi]=f.dom,c=Math.min(hi,Math.max(lo,n)),q=+c.toFixed(4);if(c!==n)notes.push(`${f.label}: ${n} is outside ${lo}–${hi}${f.unit?' '+f.unit:''}; set to ${q}`);st[k]=q;continue}
  if(f.kind==='s'){const i=f.dom.map(String).indexOf(String(v));if(i<0){notes.push(`${f.label}: “${String(v).slice(0,30)}” is not an option; kept ${st[k]===''?'the default':st[k]}`);continue}
   const o=f.dom[i];st[k]=/^\d+$/.test(String(o))&&(typeof STYLE_DEF[k]==='number'||/[wW]eight$/.test(k))?+o:o;continue}
  if(typeof v!=='string'||!v.trim()||v.length>80){notes.push(`${f.label}: not a font name; kept ${st[k]||'the default'}`);continue}st[k]=v.trim()}
 return{style:st,notes}}
let S,BB,CB,DEFS={};
/* Extension registry: style packs in ext/*.js add treatments here (see ext/README.md). */
const EXT={cell:{},frame:{},divider:{},page:{},tab:{}};
/* core box: the drawn outline of cells, bands and frames, without labels, badges or shadows. Used to align on edges. */
const cb=(x,y,w,h)=>{if(!CB)return;CB.x0=Math.min(CB.x0,x);CB.y0=Math.min(CB.y0,y);CB.x1=Math.max(CB.x1,x+w);CB.y1=Math.max(CB.y1,y+h)};
const clampW=v=>{v=Math.round((+v||400)/100)*100;return Math.max(100,Math.min(900,v))},clampT=v=>Math.max(-.05,Math.min(.4,+v||0)),fam0=f=>String(f||'').replace(/['"<>&;{}]/g,'').trim().slice(0,60);
const resolve=st=>{const s={...STYLE_DEF,...st};s.sw=+s.stroke*PT;['dgap','sx','sy','wobble','tint','texScale','radius','outer','tooth','write','room','textScale'].forEach(k=>s[k]=+s[k]);
 s.font=fam0(s.font)||'Archivo';s.labelFont=fam0(s.labelFont)||s.font;s.bodyFont=fam0(s.bodyFont)||s.labelFont;s.weight=clampW(s.weight);s.labelWeight=clampW(s.labelWeight);s.bodyWeight=clampW(s.bodyWeight);s.labelTracking=clampT(s.labelTracking);
 /* four type roles; titles inherit from labels when left blank */
 s.R={num:{fam:s.font,wt:s.weight,ital:s.fontStyle==='italic',cs:'none',tr:0},
  label:{fam:s.labelFont,wt:s.labelWeight,ital:s.labelStyle==='italic',cs:s.labelCase,tr:s.labelTracking},
  title:{fam:fam0(s.titleFont)||s.labelFont,wt:s.titleWeight===''||s.titleWeight==null?s.labelWeight:clampW(s.titleWeight),ital:(s.titleStyle||s.labelStyle)==='italic',cs:s.titleCase||s.labelCase,tr:s.titleTracking===''||s.titleTracking==null?s.labelTracking:clampT(s.titleTracking)},
  body:{fam:s.bodyFont,wt:s.bodyWeight,ital:s.bodyStyle==='italic',cs:'none',tr:0}};
 s.palette=[s.a1,s.a2,s.a3,s.a4,s.a5,s.a6];return s};
const bb=(x,y,w=0,h=0)=>{BB.x0=Math.min(BB.x0,x);BB.y0=Math.min(BB.y0,y);BB.x1=Math.max(BB.x1,x+w);BB.y1=Math.max(BB.y1,y+h)};
const hx=h=>/^#[0-9a-f]{6}$/i.test(h)?h:'#000000';
const mix=(hex,t,base)=>{const p=h=>[1,3,5].map(i=>parseInt(hx(h).slice(i,i+2),16));const a=p(hex),b=p(base||S.paper);return'#'+a.map((v,i)=>Math.round(b[i]+(v-b[i])*t).toString(16).padStart(2,'0')).join('')};
function patternFor(base){const t=S.texture,s=S.texScale,mk=mix(S.accent,.75),id=`tx-${t}-${base.slice(1)}-${mk.slice(1)}-${String(s).replace('.','_')}`;
 if(!DEFS[id]){let inner=`<rect width="${s}" height="${s}" fill="${base}"/>`;const lw=r2(Math.max(.12,s*.16));
  if(t==='halftone'){const r=r2(s*.5*Math.min(.9,Math.sqrt(S.tint/100)*1.1+.05));inner+=`<circle cx="${r2(s/2)}" cy="${r2(s/2)}" r="${r}" fill="${mk}"/><circle cx="0" cy="0" r="${r2(r*.6)}" fill="${mk}"/><circle cx="${s}" cy="0" r="${r2(r*.6)}" fill="${mk}"/><circle cx="0" cy="${s}" r="${r2(r*.6)}" fill="${mk}"/><circle cx="${s}" cy="${s}" r="${r2(r*.6)}" fill="${mk}"/>`}
  else if(t==='hatch')inner+=`<path d="M0 ${s}L${s} 0M${-s/2} ${s/2}L${s/2} ${-s/2}M${s/2} ${s*1.5}L${s*1.5} ${s/2}" stroke="${mk}" stroke-width="${lw}"/>`;
  else if(t==='crosshatch')inner+=`<path d="M0 ${s}L${s} 0M0 0L${s} ${s}" stroke="${mk}" stroke-width="${lw}"/>`;
  else if(t==='stipple'){const rnd=lcg(41),n=Math.max(3,Math.round(6*Math.sqrt(S.tint/40+.2)));for(let i=0;i<n;i++)inner+=`<circle cx="${r2((rnd()+.5)*s)}" cy="${r2((rnd()+.5)*s)}" r="${r2(s*.045)}" fill="${mk}"/>`}
  else if(t==='dots')inner+=`<circle cx="${r2(s/2)}" cy="${r2(s/2)}" r="${r2(s*.14)}" fill="${mk}"/>`;
  else if(t==='ruled')inner+=`<path d="M0 ${r2(s*.5)}H${s}" stroke="${mk}" stroke-width="${lw}"/>`;
  DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s}" height="${s}">${inner}</pattern>`;
  /* the screen alone (no tint): drawn as its own plate above the flat tint so labels can be knocked out of it */
  DEFS['tx0'+id.slice(2)]=`<pattern id="tx0${id.slice(2)}" patternUnits="userSpaceOnUse" width="${s}" height="${s}">${inner.replace(/^<rect[^>]*\/>/,'')}</pattern>`}
 return`url(#${id})`}
const surfaceFill=()=>S.fill==='none'?'none':S.paper;
/* Writing panes. Players mark cells with pencil or pen: graphite gets no darker than about Munsell value 3 (Y ≈ 6.4%),
   so a cell ground must be light enough for that mark to reach WCAG 1.4.11's 3:1. When a style's cell ground fails
   (dark paper), cells get a light pane in the style's own ink colour (a whiteprint ground, undyed cotton), and cell
   contents are drawn with ink and paper swapped. */
const lumY=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h||''));if(!m)return .5;const n=parseInt(m[1],16),f=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255)};
const PANE={};function paneOf(){const k=S.ink+S.paper+S.fill+S.accent+S.tint;if(k in PANE)return PANE[k];const base=S.fill==='tint'?mix(S.accent,S.tint/100):S.paper,y=lumY(base);
 if((y+.05)/(.064+.05)>=3)return PANE[k]=null;let p=S.ink,t=0;while(lumY(p)<.6&&t<1){t+=.05;p=mix('#ffffff',t,S.ink)}return PANE[k]=p}
const fillOf=()=>{const pn=paneOf();if(pn)return S.texture!=='none'?patternFor(pn):pn;if(S.fill==='none')return'none';const base=S.fill==='paper'?S.paper:mix(S.accent,S.tint/100);return S.texture!=='none'?patternFor(base):base};

/* ---------- geometry ---------- */
const RECTS=['square','rounded','pill'];
const OPT_CY={triangle:.66,pentagon:.55,heart:.42,shield:.44};
const rrOf=(k,w,h)=>k==='pill'?Math.min(w,h)/2:k==='rounded'?Math.max(S.radius,Math.min(w,h)*.22):k==='square'?Math.min(S.radius,Math.min(w,h)/2):0;
function pts(k,x,y,w,h,o){const cx=x+w/2,cy=y+h/2;
 if(k==='custom')return o.pts.map(([a,b])=>[x+a,y+b]);
 if(k==='hexagon')return[[cx,y],[x+w,y+h*.25],[x+w,y+h*.75],[cx,y+h],[x,y+h*.75],[x,y+h*.25]];
 if(k==='hexflat')return[[x+w*.25,y],[x+w*.75,y],[x+w,cy],[x+w*.75,y+h],[x+w*.25,y+h],[x,cy]];
 if(k==='diamond')return[[cx,y],[x+w,cy],[cx,y+h],[x,cy]];
 if(k==='triangle')return[[cx,y],[x+w,y+h],[x,y+h]];
 if(k==='pentagon'){const p=[];for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;p.push([cx+w/2*Math.cos(a),y+h*.525+h*.525*Math.sin(a)])}return p}
 if(k==='octagon'){const c=Math.min(w,h)*.29;return[[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]]}
 if(k==='star'){const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?.42:1;p.push([cx+w/2*q*Math.cos(a),y+h*.53+h*.53*q*Math.sin(a)])}return p}
 if(k==='shield'){const p=[[x,y],[x+w,y],[x+w,y+h*.45]];for(let i=1;i<=6;i++){const t=i/6;p.push([(1-t)**2*(x+w)+2*(1-t)*t*(x+w)+t*t*cx,(1-t)**2*(y+h*.45)+2*(1-t)*t*(y+h*.82)+t*t*(y+h)])}for(let i=1;i<6;i++){const t=i/6;p.push([(1-t)**2*cx+2*(1-t)*t*x+t*t*x,(1-t)**2*(y+h)+2*(1-t)*t*(y+h*.82)+t*t*(y+h*.45)])}return p}
 if(k==='burst'){const p=[];for(let i=0;i<28;i++){const a=-Math.PI/2+i*Math.PI/14,q=i%2?.72:1;p.push([cx+w/2*q*Math.cos(a),cy+h/2*q*Math.sin(a)])}return p}
 if(k==='seal'){const p=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2,q=1-.07*(1-Math.cos(a*16))/2;p.push([cx+w/2*q*Math.cos(a),cy+h/2*q*Math.sin(a)])}return p}
 if(k==='heart'){const p=[];for(let i=0;i<40;i++){const t=i/40*Math.PI*2,X=16*Math.sin(t)**3,Y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);p.push([cx+X/34*w,y+h*.42-Y/30*h])}return p}
 if(k==='circle'){const p=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2;p.push([cx+w/2*Math.cos(a),cy+h/2*Math.sin(a)])}return p}
 const r=rrOf(k,w,h);if(r<.01)return[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];const p=[];
 [[x+w-r,y+r,-90],[x+w-r,y+h-r,0],[x+r,y+h-r,90],[x+r,y+r,180]].forEach(([qx,qy,a0])=>{for(let i=0;i<=5;i++){const a=(a0+i*18)*Math.PI/180;p.push([qx+r*Math.cos(a),qy+r*Math.sin(a)])}});return p}
/* Nested corners: a container is no rounder than its contents' corner plus the gap between them, so the gap stays even all the
   way round (r: the radius it would like). withR draws with a set corner radius ('square' takes S.radius). */
const nestR=(r,gap,inner)=>Math.min(r,gap+inner);
const withR=(r,fn)=>{const keep=S.radius;S.radius=r;try{return fn()}finally{S.radius=keep}};
/* the room a corner of radius r takes from a square piece set into it, along each side */
const cornerCut=r=>r*(1-Math.SQRT1_2);
/* the space a container needs round contents of w × h: base, or what its frame's own decoration takes plus 1.2 mm clear */
const padFor=(sk,w,h,base)=>sk==='plain'||sk==='none'?base:Math.max(base,frameInset(sk,w+2*base,h+2*base)+.3);
/* a drop shadow's reach to the right and down */
const dropOf=()=>S.shadow==='none'||S.shadow==='long'?[0,0]:[Math.max(0,S.sx),Math.max(0,S.sy)];
/* flat fills laid over a rounded box are cut to its corners */
const cutTo=(k,x,y,w,h,svg)=>svg&&rrOf(k,w,h)>.3?`<g clip-path="url(#${clipFor(k,x,y,w,h,{})})">${svg}</g>`:svg;
const lcg=seed=>{let k=seed>>>0||1;return()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296-.5}};
function wob(P,seed){const rnd=lcg(seed),A=S.wobble*.45,D=[];
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/2.4));for(let j=0;j<n;j++)D.push([a[0]+(b[0]-a[0])*j/n+rnd()*A,a[1]+(b[1]-a[1])*j/n+rnd()*A])}
 if(D.length<3)return'';const m=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];const s0=m(D[0],D[1]);let d=`M${r2(s0[0])} ${r2(s0[1])}`;
 for(let i=1;i<=D.length;i++){const p=D[i%D.length],q=m(p,D[(i+1)%D.length]);d+=`Q${r2(p[0])} ${r2(p[1])} ${r2(q[0])} ${r2(q[1])}`}return d+'Z'}
const seedOf=(x,y,w,h)=>Math.round(x*131+y*977+w*31+h*17+7);
function geo(k,x,y,w,h,o,attrs){
 if(S.wobble>0)return`<path d="${wob(pts(k,x,y,w,h,o),seedOf(x,y,w,h))}" ${attrs}/>`;
 if(RECTS.includes(k)){const r=rrOf(k,w,h);return`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}"${r>.01?` rx="${r2(r)}"`:''} ${attrs}/>`}
 if(k==='circle')return Math.abs(w-h)<.001?`<circle cx="${r2(x+w/2)}" cy="${r2(y+h/2)}" r="${r2(w/2)}" ${attrs}/>`:`<ellipse cx="${r2(x+w/2)}" cy="${r2(y+h/2)}" rx="${r2(w/2)}" ry="${r2(h/2)}" ${attrs}/>`;
 return`<polygon points="${pts(k,x,y,w,h,o).map(p=>r2(p[0])+','+r2(p[1])).join(' ')}" ${attrs}/>`}
/* ---------- finishes: hand-made surface effects, all vector and all seeded (no filters, so they survive PDF export) ----------
   wash      watercolour: stacked low-opacity layers of a recursively deformed polygon (Hobbs, "A Guide to Simulating
             Watercolor Paint with Generative Art", 2017), with the darker rim of pigment carried to the edge of a drying
             wash and pigment settling into the paper's hollows (edge darkening and granulation, Curtis et al., SIGGRAPH 97).
   brush     dry: a stroke is a set of bristles (Strassmann, "Hairy Brushes", SIGGRAPH 86) whose ink runs out along the
             stroke; each bristle only marks the raised tooth of the paper, so gaps follow one shared paper surface.
             ink: a loaded brush, the stroke swelling under pressure and tapering where it lifts.
   crackle   crazing: the polygonal network of hairline cracks a glaze forms when it shrinks more than its body.
             craquelure: aged paint film — straight cracks splitting the film into roughly square islands, primary
             cracks heavier than the later secondary ones (the panel/canvas patterns catalogued by Bucklow).
   relief    emboss / deboss: a bevel lit from the top left, the long-standing convention for reading raised vs sunk. */
const TH=(i,j)=>{let q=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)|0;q=Math.imul(q^(q>>>13),1274126177);return((q^(q>>>16))>>>0)/4294967296};
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,s=t=>t*t*(3-2*t),a=TH(i,j),b=TH(i+1,j),c=TH(i,j+1),d=TH(i+1,j+1),su=s(u),sv=s(v);return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv}
/* the paper surface, 0 = hollow, 1 = peak; three octaves at ~0.6 mm, 0.27 mm and 0.12 mm like cold-pressed tooth */
const tooth=(x,y)=>.55*vnoise(x*1.6,y*1.6)+.3*vnoise(x*3.7+17,y*3.7+5)+.15*vnoise(x*8.1+3,y*8.1+31);
const gauss=r=>(r()+r()+r())*.667;
const isHex=c=>/^#[0-9a-f]{6}$/i.test(String(c||''));
const finOn=()=>S.wash!=='none'&&S.wash||S.brush!=='none'&&S.brush||S.crackle!=='none'&&S.crackle||S.relief!=='none'&&S.relief;
const simp=P=>{if(P.length<3)return P;const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=o[o.length-1],b=P[i],c=P[i+1],cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(cr)>.004)o.push(b)}o.push(P[P.length-1]);return o};
const pathOf=(P,close=true)=>'M'+P.map(q=>r2(q[0])+' '+r2(q[1])).join('L')+(close?'Z':'');
function centroid(P){let x=0,y=0;P.forEach(q=>{x+=q[0];y+=q[1]});return[x/P.length,y/P.length]}
/* pull a convex-ish outline in by g (scale about the centroid, per axis) so deformations stay inside the shape */
function shrink(P,g,w,h){const [cx,cy]=centroid(P),sx=Math.max(.2,1-2*g/w),sy=Math.max(.2,1-2*g/h);return P.map(([a,b])=>[cx+(a-cx)*sx,cy+(b-cy)*sy])}
function deform(P,rnd,rounds,var_,lim){let Q=P;for(let r=0;r<rounds;r++){const N=[];for(let i=0;i<Q.length;i++){const A=Q[i],C=Q[(i+1)%Q.length],L=Math.hypot(C[0]-A[0],C[1]-A[1]);N.push(A);if(L<.15)continue;
  const nx=-(C[1]-A[1])/L,ny=(C[0]-A[0])/L,d=Math.max(-lim,Math.min(lim,gauss(rnd)*L*var_)),t=.5+gauss(rnd)*.12;N.push([A[0]+(C[0]-A[0])*t+nx*d,A[1]+(C[1]-A[1])*t+ny*d])}Q=N}return Q}
/* clip ids hash the outline itself: elements are built in local coordinates, so position alone is not unique on a sheet */
function clipFor(k,x,y,w,h,o){const g=geo(k,x,y,w,h,o,'');let q=2166136261;for(let i=0;i<g.length;i++){q^=g.charCodeAt(i);q=Math.imul(q,16777619)}const id='fc'+(q>>>0).toString(36)+g.length.toString(36);if(!DEFS[id])DEFS[id]=`<clipPath id="${id}">${g}</clipPath>`;return id}

/* watercolour wash inside the shape */
function washFill(push,k,x,y,w,h,o,col,seed){const m=Math.min(w,h),rnd=lcg(seed^0x9e37),g=Math.max(.15,Math.min(1.1,m*.085)),dark=mix(S.ink,.32,col),P0=pts(k,x,y,w,h,o),dense=P0.length>16;
 /* a first, even wash, then thin glazes whose edges wander more than the first (the soft, layered boundary) */
 const base=deform(shrink(P0,g,w,h),rnd,dense?1:2,.14,g*.5);push(geo(k,x,y,w,h,o,`fill="${S.paper}"`));let out=`<path d="${pathOf(base)}" fill="${col}" fill-opacity=".34"/>`;
 const N=m<6?3:6;for(let i=0;i<N;i++){const P=deform(base,rnd,1,.34,g*1.05);out+=`<path d="${pathOf(P)}" fill="${col}" fill-opacity="${m<6?.2:.13}"/>`}
 /* granulation: pigment caught in the hollows of the tooth (one shared pattern per pigment colour) */
 if(m>=5){const id='gn'+dark.slice(1);if(!DEFS[id]){let d='';for(let yy=.2;yy<9;yy+=.34)for(let xx=.2;xx<9;xx+=.34){const jx=xx+(TH(xx*97|0,yy*89|0)-.5)*.3,jy=yy+(TH(yy*71|0,xx*53|0)-.5)*.3;if(tooth(jx,jy)<.36)d+=`M${r2(jx)} ${r2(jy)}h.01`}DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="9" height="9"><path d="${d}" stroke="${dark}" stroke-opacity=".3" stroke-width=".2" stroke-linecap="round" fill="none"/></pattern>`}
  out+=`<path d="${pathOf(base)}" fill="url(#${id})"/>`}
 /* edge darkening: pigment carried to the rim of the drying wash, strongest on one glaze, fainter on another */
 const e1=deform(base,rnd,1,.12,g*.4),ew=Math.max(.1,Math.min(.28,m*.022));
 out+=`<path d="${pathOf(e1)}" fill="none" stroke="${dark}" stroke-opacity=".38" stroke-width="${r2(ew)}" stroke-linejoin="round"/><path d="${pathOf(base)}" fill="none" stroke="${dark}" stroke-opacity=".16" stroke-width="${r2(ew*.7)}" stroke-linejoin="round"/>`;
 push(RECTS.includes(k)||k==='circle'?`<g data-fin="1">${out}</g>`:`<g data-fin="1" clip-path="url(#${clipFor(k,x,y,w,h,o)})">${out}</g>`)}

/* break an outline into strokes at sharp corners (a painter lifts the brush there) */
function strokesOf(P,closed){const n=P.length,turn=i=>{const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1;return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/lu/lv)))};
 if(!closed)return[P];const cut=[];for(let i=0;i<n;i++)if(turn(i)>.6)cut.push(i);if(!cut.length)return[P.concat([P[0]])];
 const S2=[];for(let c=0;c<cut.length;c++){const a=cut[c],b=cut[(c+1)%cut.length],seg=[];let i=a;for(;;){seg.push(P[i]);if(i===b&&seg.length>1)break;i=(i+1)%n;if(seg.length>n+1)break}S2.push(seg)}return S2}
function resample(seg,st){const out=[];for(let i=0;i<seg.length-1;i++){const A=seg[i],B=seg[i+1],L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(L/st));for(let j=0;j<n;j++){const t=j/n;out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,(B[0]-A[0])/(L||1),(B[1]-A[1])/(L||1)])}}const Z=seg[seg.length-1],Y=out[out.length-1]||[0,0,1,0];out.push([Z[0],Z[1],Y[2],Y[3]]);return out}

/* dry brush: bristles across the stroke width; a bristle marks only where the paper's tooth stands above the level its
   remaining ink can reach, so marks catch, skip and catch again along the stroke and thin out as the brush runs dry */
function dryBrush(P,closed,W,col,seed){const rnd=lcg(seed^0x5bd1),B=Math.max(3,Math.min(7,Math.round(W/.11))),bw=W/B*1.45,amt=Math.max(0,Math.min(1,+S.tooth||0));let d='';
 for(const seg of strokesOf(P,closed)){const Q=resample(seg,.22);let len=0;const acc=[0];for(let i=1;i<Q.length;i++){len+=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]);acc.push(len)}if(len<.05)continue;
  for(let b=0;b<B;b++){const off=((b+.5)/B-.5)*W*.92,load=.74+rnd()*.12,run=[];
   for(let i=0;i<Q.length;i++){const [px,py,tx,ty]=Q[i],x2=px-ty*off,y2=py+tx*off,t=acc[i]/len,ink=load*(1-.62*amt*Math.pow(t,1.15))+(1-amt)*.45,edge=(Math.abs(off)/(W/2))**2*.26*amt,hit=tooth(x2,y2)+edge<ink;
    if(hit)run.push([x2,y2]);if((!hit||i===Q.length-1)&&run.length){if(run.length>1)d+=pathOf(simp(run),false);else d+=`M${r2(run[0][0])} ${r2(run[0][1])}h.01`;run.length=0}}}}
 return`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(bw)}" stroke-linecap="round" stroke-linejoin="round"/>`}

/* loaded ink brush: width swells with pressure along each stroke and tapers where the brush lands and lifts */
function inkBrush(P,closed,W,col,seed){const rnd=lcg(seed^0x2c1b);let out='';
 for(const seg of strokesOf(P,closed)){let sl=0;for(let i=1;i<seg.length;i++)sl+=Math.hypot(seg[i][0]-seg[i-1][0],seg[i][1]-seg[i-1][1]);const Q=resample(seg,Math.max(.3,sl/22));let len=0;const acc=[0];for(let i=1;i<Q.length;i++){len+=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]);acc.push(len)}if(len<.05)continue;
  const ph=rnd()*6,L=[],R=[];for(let i=0;i<Q.length;i++){const [px,py,tx,ty]=Q[i],t=acc[i]/len,taper=Math.min(1,Math.min(acc[i],len-acc[i])/Math.min(len*.5,W*2.2)+.25),pw=W*(.5+.7*Math.sin(Math.PI*t)**.7)*taper*(1+.12*Math.sin(acc[i]*1.7+ph)),hw=pw/2;
   L.push([px-ty*hw,py+tx*hw]);R.push([px+ty*hw,py-tx*hw])}
  out+=pathOf(L.concat(R.reverse()))}
 return`<path d="${out}" fill="${col}"/>`}
function brushPath(P,closed,W,col,seed){return S.brush==='ink'?inkBrush(P,closed,W*1.3,col,seed):dryBrush(P,closed,Math.max(.32,W*1.45),col,seed)}

/* crack networks, drawn inside a box (the caller clips them to the shape) */
function crazing(x,y,w,h,seed){const rnd=lcg(seed^0x6a09),c=Math.max(3,Math.min(6.5,Math.max(Math.min(w,h)*.32,Math.max(w,h)*.1))),nx=Math.ceil(w/c)+2,ny=Math.ceil(h/c)+2,P=[];
 for(let j=-1;j<ny;j++)for(let i=-1;i<nx;i++){if(rnd()<-.3)continue;P.push([x+(i+.5+rnd()*.95)*c,y+(j+.5+rnd()*.95)*c])}let d='';
 const cellOf=p=>{let poly=[[p[0]-2*c,p[1]-2*c],[p[0]+2*c,p[1]-2*c],[p[0]+2*c,p[1]+2*c],[p[0]-2*c,p[1]+2*c]];
  for(const q of P){if(q===p)continue;const dx=q[0]-p[0],dy=q[1]-p[1];if(dx*dx+dy*dy>9*c*c)continue;const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,f=v=>(v[0]-mx)*dx+(v[1]-my)*dy,N=[];
   for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=f(a),fb=f(b);if(fa<=0)N.push(a);if((fa<=0)!==(fb<=0)){const t=fa/(fa-fb);N.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}poly=N;if(poly.length<3)break}return poly};
 for(const p of P){if(p[0]<x-c||p[0]>x+w+c||p[1]<y-c||p[1]>y+h+c)continue;const poly=cellOf(p);if(poly.length>2)d+=pathOf(deform(poly,rnd,1,.06,c*.08))}
 return d}
function craquelure(x,y,w,h,seed){const rnd=lcg(seed^0x3c6e),isl=Math.max(2,Math.min(5,Math.min(w,h)*.2)),L=[];
 const jag=(a,b)=>{const Ln=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=Math.max(2,Math.round(Ln/.7)),nx=-(b[1]-a[1])/Ln,ny=(b[0]-a[0])/Ln,Q=[];for(let i=0;i<=n;i++){const t=i/n,j=i&&i<n?rnd()*.35:0;Q.push([a[0]+(b[0]-a[0])*t+nx*j,a[1]+(b[1]-a[1])*t+ny*j])}return Q};
 const split=(x0,y0,x1,y1,dep)=>{const W=x1-x0,H=y1-y0;if(Math.max(W,H)<isl*(1+rnd()*.5)||dep>7)return;const v=W>H*(.85+rnd()*.3),t=.38+rnd()*.24;
  if(v){const xs=x0+W*t,s0=xs+rnd()*W*.08,s1=xs+rnd()*W*.08;L.push([jag([s0,y0],[s1,y1]),dep]);split(x0,y0,Math.max(s0,s1),y1,dep+1);split(Math.min(s0,s1),y0,x1,y1,dep+1)}
  else{const ys=y0+H*t,s0=ys+rnd()*H*.08,s1=ys+rnd()*H*.08;L.push([jag([x0,s0],[x1,s1]),dep]);split(x0,y0,x1,Math.max(s0,s1),dep+1);split(x0,Math.min(s0,s1),x1,y1,dep+1)}};
 split(x,y,x+w,y+h,0);return L.map(([Q,dep])=>[pathOf(Q,false),dep])}
function cracksIn(push,clipId,x,y,w,h,seed,col){const m=Math.min(w,h);if(m<8)return;const c=col||S.ink,op=.3;
 if(S.crackle==='crazing'){const d=crazing(x,y,w,h,seed);if(d)push(`<g data-fin="1" clip-path="url(#${clipId})"><path d="${d}" fill="none" stroke="${c}" stroke-opacity=".2" stroke-width="${r2(Math.max(.06,S.sw*.22))}" stroke-linejoin="round"/></g>`);return}
 const L=craquelure(x,y,w,h,seed);if(!L.length)return;const by=[[],[],[]];L.forEach(([d,dep])=>by[Math.min(2,dep>1?2:dep)].push(d));
 push(`<g data-fin="1" clip-path="url(#${clipId})" fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round">${by.map((A,i)=>A.length?`<path d="${A.join('')}" stroke-opacity="${[.36,.3,.22][i]}" stroke-width="${r2(Math.max(.06,S.sw*[.42,.3,.2][i]))}"/>`:'').join('')}</g>`)}
/* bevel lit from the top left: the outline shifted toward the light, clipped to the shape, leaves a lit edge on the top and
   left; shifted away, a shaded edge on the bottom and right. Raised (emboss) lights the top-left, sunk (deboss) the reverse */
function reliefIn(push,k,x,y,w,h,o,clipId,col){const m=Math.min(w,h);if(m<3)return;const d=Math.max(.18,Math.min(.6,m*.04)),sw=d*2,base=isHex(col)?col:S.paper,lit=mix('#ffffff',.75,base),shade=mix(S.ink,.55,base),up=S.relief==='emboss';
 const sh=(dx,dy,c,op)=>geo(k,x+dx,y+dy,w,h,o,`fill="none" stroke="${c}" stroke-opacity="${op}" stroke-width="${r2(sw)}" stroke-linejoin="round"`);
 push(`<g data-fin="1" clip-path="url(#${clipId})">${sh(up?d:-d,up?d:-d,lit,.85)}${sh(up?-d:d,up?-d:d,shade,.38)}</g>`)}
/* a cell or surface drawn with the active finishes: fill (or wash), cracks, relief, then the outline (or brush) */
function finishShape(L,lay,k,x,y,w,h,o,fill,stroke,sw,noStroke){const push=v=>L[lay].push(v),sd=seedOf(x,y,w,h),m=Math.min(w,h),colourFill=isHex(fill)&&fill.toLowerCase()!==String(S.paper).toLowerCase();
 if(S.wash==='watercolour'&&colourFill&&m>=2.5&&!o.plain){washFill(push,k,x,y,w,h,o,fill,sd)}else if(fill!=='none')push(geo(k,x,y,w,h,o,`fill="${fill}"`));
 if(fill!=='none'&&(S.crackle!=='none'||S.relief!=='none')){const cid=clipFor(k,x,y,w,h,o);if(S.crackle!=='none'&&(RECTS.includes(k)||k==='circle'||k==='hexagon'||k==='octagon'))cracksIn(push,cid,x,y,w,h,sd);if(S.relief!=='none')reliefIn(push,k,x,y,w,h,o,cid,fill)}
 if(noStroke)return;if(S.brush!=='none'&&m>=2)push(brushPath(pts(k,x,y,w,h,o),true,sw,stroke,sd));else push(geo(k,x,y,w,h,o,`fill="none" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="round"`))}

function shp(L,k,x,y,w,h,o={}){
 const sw=S.sw*(o.sw||1)*(S.border==='thick'?2:1),fill=o.fill??(o.surface?surfaceFill():fillOf()),stroke=o.stroke||S.ink,lay=o.layer||'cells';
 bb(x,y,w,h);if(lay==='cells'||lay==='band')cb(x,y,w,h);if(lay==='cells'&&!o.surface&&Math.min(w,h)>=2.4)CELLS.push([x,y,w,h]);let skin=o.skin??(lay==='cells'&&!o.surface&&!o.plain?S.cellSkin:'plain');if(k==='custom'&&skin!=='sketch'&&skin!=='stamp')skin='plain';
 if(skin==='ticket'&&RECTS.includes(k)&&w>3&&h>3){k='custom';o={...o,pts:ticketPts(w,h)}}
 if(skin==='pixel'){pixelShape(L,k,x,y,w,h,o,fill,stroke,lay);return}
 if(S.shadow==='long'&&(!o.noShadow||(lay==='band'&&!o.surface)))longShadow(L,k,x,y,w,h,o);else if(S.shadow!=='none'&&S.shadow!=='long'&&!o.noShadow){{L.shadow.push(geo(k,x+S.sx,y+S.sy,w,h,o,`fill="${shCol()}"`));bb(x+S.sx,y+S.sy,w,h)}}
 const dash=S.border==='dashed'?` stroke-dasharray="${r2(sw*3)} ${r2(sw*2)}"`:S.border==='dotted'?` stroke-dasharray="0.01 ${r2(sw*2.4)}" stroke-linecap="round"`:'';
 if(skin!=='plain'&&skin!=='ticket'&&skinCell(L,skin,k,x,y,w,h,o,fill,stroke,sw,lay)){if((S.crackle!=='none'||S.relief!=='none')&&fill!=='none'&&!o.noFinish){const cid=clipFor(k,x,y,w,h,o),push=v=>L[lay].push(v);if(S.crackle!=='none'&&(RECTS.includes(k)||k==='circle'))cracksIn(push,cid,x,y,w,h,seedOf(x,y,w,h));if(S.relief!=='none')reliefIn(push,k,x,y,w,h,o,cid,fill)}return}
 if(S.border==='ledger'&&!o.full&&lay==='cells'){L[lay].push(geo(k,x,y,w,h,o,`fill="${fill}"`)+`<line x1="${r2(x)}" y1="${r2(y+h)}" x2="${r2(x+w)}" y2="${r2(y+h)}" stroke="${stroke}" stroke-width="${r2(sw*1.3)}" stroke-linecap="round"/>`);return}
 if(finOn()&&!o.noFinish)finishShape(L,lay,k,x,y,w,h,o,fill,stroke,sw,o.noStroke);else L[lay].push(geo(k,x,y,w,h,o,`fill="${fill}" stroke="${o.noStroke?'none':stroke}" stroke-width="${r2(sw)}"${o.noStroke?'':dash} stroke-linejoin="round"`));
 if(S.border==='double'&&!o.single){const g=S.dgap+sw;if(w>2*g+1&&h>2*g+1)L[lay].push(geo(k,x+g,y+g,w-2*g,h-2*g,o.pts?{pts:o.pts.map(([a,b])=>[a/w*(w-2*g),b/h*(h-2*g)])}:o,`fill="none" stroke="${stroke}" stroke-width="${r2(sw*.7)}" stroke-linejoin="round"`))}}
function ln(L,x1,y1,x2,y2,o={}){bb(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));const sw=S.sw*(o.sw||1),c=o.stroke||S.ink,lay=L[o.layer||'lines'],dash=o.dash?` stroke-dasharray="${r2(sw*3)} ${r2(sw*2.2)}"`:'';
 if(S.brush!=='none'&&!o.exact&&!o.dash){lay.push(brushPath([[x1,y1],[x2,y2]],false,sw,c,seedOf(x1,y1,x2,y2)));return}
 if(S.wobble>0&&!o.exact){const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/2.4)),rnd=lcg(seedOf(x1,y1,x2,y2));let d=`M${r2(x1)} ${r2(y1)}`;for(let i=1;i<=n;i++){const t=i/n,j=i<n?S.wobble*.4:0;d+=`L${r2(x1+(x2-x1)*t+rnd()*j)} ${r2(y1+(y2-y1)*t+rnd()*j)}`}lay.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${r2(sw)}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`);return}
 lay.push(`<line x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}" stroke="${c}" stroke-width="${r2(sw)}" stroke-linecap="${o.cap||'round'}"${dash}/>`)}
const FM={"Comic Neue":[0.67, 0.919, 0.69, 0.764, 0, 0.499],"Archivo":[0.69,1.031,0.782,0.906,0,0.303],"IBM Plex Mono":[0.7,0.857,0.857,0.857,0,0.857],"Roboto Slab":[0.72,0.929,0.717,0.751,0,0.345],"IBM Plex Serif":[0.7,0.986,0.759,0.857,0,0.331],"Space Mono":[0.7,0.874,0.874,0.874,0,0.874],"Space Grotesk":[0.7,0.868,0.739,0.845,0,0.367],"Bebas Neue":[0.7,0.54,0.5,0.571,0,0.229],"Oswald":[0.81,0.65,0.54,0.62,0,0.283],"IM Fell English":[0.69,1.015,0.66,0.618,0.01,0.316],"IM Fell English SC":[0.69,1.014,0.685,0.616,0.01,0.31],"Inter Tight":[0.73,0.877,0.693,0.842,0,0.321],"Baloo 2":[0.63,0.944,0.772,0.842,0.01,0.318],"Limelight":[0.71,0.945,0.804,0.891,0.01,0.314],"Poiret One":[0.75,0.716,0.597,0.741,0,0.467],"Josefin Sans":[0.73,0.938,0.706,0.725,0,0.433],"Alegreya":[0.67,0.913,0.673,0.676,0.02,0.296],"Alegreya SC":[0.67,0.996,0.734,0.746,0.02,0.296],"Fraunces":[0.7,1.037,0.78,0.902,0,0.32],"Nunito":[0.73,0.917,0.708,0.822,0.01,0.353],"Chakra Petch":[0.7,0.902,0.733,0.829,0,0.349],"Barlow":[0.7,0.953,0.669,0.75,0,0.286],"Barlow Condensed":[0.7,0.953,0.669,0.714,0,0.286],"Zen Kaku Gothic New":[0.7,0.889,0.676,0.672,0,0.4],"Shippori Mincho":[0.73,1.028,0.741,0.843,0,0.353],"Press Start 2P":[0.88,1.136,1.136,1.136,-0.12,1.136],"Silkscreen":[0.63,1.331,1.262,1.369,0,0.794],"VT323":[0.56,0.714,0.714,0.714,0,0.714],"Rye":[0.77,0.923,0.729,0.838,0.01,0.317],"Special Elite":[0.71,0.85,0.767,0.815,0.02,0.413],"Bangers":[0.75,0.541,0.507,0.596,0.01,0.26],"Caveat":[0.8,0.629,0.452,0.563,0.09,0.303],"Patrick Hand":[0.68,0.687,0.55,0.621,0.01,0.338],"Cinzel":[0.7,1.027,0.854,0.844,0,0.357],"Pirata One":[0.82,0.503,0.447,0.483,0.04,0.232],"Stardos Stencil":[0.7,0.925,0.715,0.804,0,0.368],"Righteous":[0.71,0.881,0.702,0.799,0,0.394],"Bungee":[0.72,0.973,0.888,0.924,0,0.312],"Young Serif":[0.75,0.984,0.718,0.737,0,0.333],"Alfa Slab One":[0.78,0.954,0.735,0.847,0,0.385],"DotGothic16":[0.818,0.611,0.611,0.611,0.002,0.611],"Uncial Antiqua":[0.9,0.858,0.665,0.759,0.04,0.278],"Overpass":[0.7,0.923,0.721,0.848,0,0.336],"Fira Sans Condensed":[0.69,0.967,0.678,0.725,0,0.341]};
const CAPR=Object.fromEntries(Object.entries(FM).map(([k,v])=>[k,v[0]]));
/* Runtime metrics measured in the browser for any family (custom uploads, any Google font) and for italics.
   Keyed "Family|n" / "Family|i": {cap,desc,w:{weight:[U,L,D,space,hShift]},dig:{weight:[top,bot,[lsb,rsb]x10]}} in cap-height units. */
const MET={};let metV=0;
function pickW(obj,wt){const ws=Object.keys(obj).map(Number);return ws.reduce((a,b)=>Math.abs(b-wt)<Math.abs(a-wt)?b:a,ws[0])}
function met(fam,ital,wt){const m=MET[fam+(ital?'|i':'|n')]||(ital?MET[fam+'|n']:null);
 if(m){const w=pickW(m.w,wt);return{capR:m.cap,desc:m.desc,W:m.w[w],dig:m.dig[pickW(m.dig,wt)]||null,sl:ital&&!MET[fam+'|i'],ax:m.ax??.1,dx:m.dx??.3}}
 const f=FM[fam],d=DM[fam];return{capR:f?f[0]:.7,desc:f?f[4]:0,W:f?[f[1],f[2],f[3],f[5],0]:[.95,.75,.86,.36,0],dig:d?d[pickW(d,wt)]:null,sl:ital,ax:.1,dx:.3}}
const spec=role=>S.R[role==='label'||role==='title'||role==='body'?role:'num'];
/* small numerals: a display face (sound-effect, poster, titling) keeps to display sizes; under 14 pt (cap < 3.5 mm) numerals use
   the style's small-numeral face, as comic letterers keep display fonts for titles and effects and a dialogue font for small text */
/* faces for headings only: a title set under 18 pt takes the label face instead */
const TITLING=['Pirata One','Limelight','Uncial Antiqua','Caveat'];
const specAt=(role,cap)=>{const r=spec(role);if(role==='title'&&cap<4.5&&TITLING.includes(r.fam))return spec('label');if(role||!S.numSmall||!(cap<3.5)||S.numSmall===r.fam)return r;return{...r,fam:S.numSmall,ital:false,wt:700}};
/* Browser only: is the family really drawable (not silently falling back)? */
function fontReady(fam,ital,wt){if(typeof document==='undefined')return false;const c=document.createElement('canvas').getContext('2d'),t='mmmmmmmmmmlli1WQ@#08';const st=ital?'italic ':'';
 return['monospace','serif'].some(fb=>{c.font=`${st}${wt} 60px ${fb}`;const a=c.measureText(t).width;c.font=`${st}${wt} 60px '${fam}', ${fb}`;return Math.abs(c.measureText(t).width-a)>.5})}
/* Browser only: measure a face so any font (upload or Google) is sized by its real cap height, widths and digit ink.
   The cap height always comes from the same weight, and weights measured before are kept, so a sheet does not change
   with the styles that were opened before it. */
async function measureFace(fam,ital,weights){if(typeof document==='undefined'||!fam)return false;const st=ital?'italic':'normal',W=[...new Set([700,400,...(weights||[])].map(clampW))];
 for(const w of W){try{await document.fonts.load(`${st} ${w} 40px '${fam}'`,'H0g')}catch(e){}}
 if(!W.some(w=>fontReady(fam,ital,w)))return false;const c=document.createElement('canvas').getContext('2d');c.textAlign='left';const out={cap:0,desc:0,w:{},dig:{}};
 for(const w of W){c.font=`${st} ${w} 100px '${fam}', sans-serif`;const H=c.measureText('H'),asc=H.actualBoundingBoxAscent/100,de=H.actualBoundingBoxDescent/100,capV=Math.max(.2,asc+de);if(!out.cap){out.cap=+capV.toFixed(3);out.desc=+de.toFixed(3)}
  const per=(t,n)=>c.measureText(t).width/n/100/capV,lsb=-H.actualBoundingBoxLeft/100,rsb=(H.width-H.actualBoundingBoxRight)/100;
  out.w[w]=[per('HEALTHGOLDMISSESROUNDSUPPLIESBONUS',34),per('thequickbrownfoxjumpsoverthelazydog',35),per('0123456789',10),c.measureText('  ').width/2/100/capV,(lsb-rsb)/2/capV].map(v=>+v.toFixed(3));
  const lnF=OLDSTYLE.includes(fam)&&document.fonts.check(`${st} ${w} 100px 'LN ${fam}'`);if(lnF){c.font=`${st} ${w} 100px 'LN ${fam}', sans-serif`;out.w[w][2]=+(c.measureText('0123456789').width/10/100/capV).toFixed(3)}
  const m=c.measureText('0123456789'),g=[];for(const d of '0123456789'){const q=c.measureText(d);g.push(+(-q.actualBoundingBoxLeft/100).toFixed(3),+((q.width-q.actualBoundingBoxRight)/100).toFixed(3))}
  out.dig[w]=[+(m.actualBoundingBoxAscent/100).toFixed(3),+(m.actualBoundingBoxDescent/100).toFixed(3),g];if(out.ax==null){const A=c.measureText('bdfhklt'),Dd=c.measureText('gjpqy');out.ax=+Math.max(0,(A.actualBoundingBoxAscent/100-asc)/capV).toFixed(3);out.dx=+Math.max(0,(Dd.actualBoundingBoxDescent/100-de)/capV).toFixed(3)}}
 const id=fam+(ital?'|i':'|n'),old=MET[id];MET[id]=old?{...out,w:{...old.w,...out.w},dig:{...old.dig,...out.dig}}:out;metV++;return true}
/* In the browser, once a face has been measured (so it is loaded), widths come from the real glyph advances. */
const WC=new Map();let WX=null;
const OLDSTYLE=['Young Serif','Alegreya','Alegreya SC'];
function exactW(s,fam,ital,wt){const m=MET[fam+(ital?'|i':'|n')];if(!m||typeof document==='undefined')return null;const k=fam+'|'+(ital?1:0)+'|'+wt+'|'+s;let v=WC.get(k);if(v!==undefined)return v;
 if(!WX)WX=document.createElement('canvas').getContext('2d');WX.font=`${ital?'italic ':''}${wt} 100px '${OLDSTYLE.includes(fam)&&/\d/.test(s)&&document.fonts&&document.fonts.check(`${wt} 100px 'LN ${fam}'`)?'LN '+fam:fam}', sans-serif`;v=WX.measureText(s).width/100/m.cap;if(WC.size>20000)WC.clear();WC.set(k,v);return v}
const strW=(s,cap,fam,ital,wt)=>{{const ex=typeof fam==='string'&&ital!==undefined?exactW(s,fam,ital,clampW(wt||700)):null;if(ex!=null)return ex*cap*1.01}if(typeof fam==='string'&&ital===undefined){const R=S&&S.R?Object.values(S.R).find(r=>r.fam===fam):null;ital=R?R.ital:false;wt=R?R.wt:700}const M=met(fam,ital,wt||700),m=M.W,mono=Math.abs(m[0]-m[1])<.02;let w=0;for(const c of s)w+=/[0-9]/.test(c)?m[2]:/[A-Z]/.test(c)?m[0]:/\s/.test(c)?m[3]:!mono&&/[.,:;'!|]/.test(c)?m[1]*.45:m[1];return w*cap*(M.sl?1.06:1.03)};
const caseOf=(s,r)=>r.cs==='upper'?s.toUpperCase():r.cs==='lower'?s.toLowerCase():s;
const capR=r=>met(r.fam,r.ital,r.wt).capR||.7;
const textW=(s,cap,role,wt)=>{s=String(s);const r=specAt(role,cap);if(role==='label'||role==='title'){s=caseOf(s,r);return strW(s,cap,r.fam,r.ital,wt||r.wt)+Math.max(0,s.length-1)*r.tr*cap/capR(r)+(r.ital?cap*.18:0)}return S.textMode==='vector'&&!role&&vecOK(s)?(s.length*5.4-1.4)*cap/6:strW(s,cap,r.fam,r.ital,wt||r.wt)+(r.ital?cap*.18:0)};
const DM={"Comic Neue":{"400":[0.68, -0.01, [0.066, 0.066, 0.063, 0.053, 0.06, 0.057, 0.036, 0.063, 0.034, 0.052, 0.051, 0.062, 0.059, 0.063, 0.038, 0.018, 0.051, 0.051, 0.048, 0.063]],"700":[0.66, -0.01, [0.047, 0.047, 0.056, 0.04, 0.046, 0.04, 0.025, 0.053, 0.031, 0.032, 0.047, 0.05, 0.05, 0.047, 0.017, 0.01, 0.043, 0.05, 0.047, 0.05]]},"Archivo":{"400":[0.7,0.02,[0.04,0.043,0.06,0.021,0.05,0.037,0.04,0.043,0.02,0.025,0.05,0.041,0.04,0.043,0.03,0.023,0.04,0.044,0.04,0.043]],"500":[0.7,0.02,[0.04,0.044,0.08,0.027,0.05,0.041,0.04,0.044,0.02,0.025,0.04,0.043,0.05,0.034,0.04,0.034,0.04,0.045,0.04,0.044]],"600":[0.7,0.02,[0.05,0.045,0.09,0.036,0.05,0.046,0.04,0.046,0.03,0.037,0.04,0.045,0.05,0.036,0.04,0.036,0.04,0.036,0.04,0.045]],"700":[0.7,0.02,[0.04,0.045,0.09,0.036,0.05,0.046,0.04,0.046,0.02,0.027,0.04,0.045,0.04,0.036,0.04,0.036,0.04,0.036,0.04,0.045]],"800":[0.7,0.02,[0.04,0.045,0.1,0.035,0.05,0.045,0.04,0.035,0.02,0.026,0.04,0.045,0.04,0.035,0.04,0.035,0.04,0.035,0.03,0.045]]},"IBM Plex Mono":{"400":[0.71,0.02,[0.05,0.05,0.05,0.04,0.06,0.06,0.04,0.08,0.03,0.03,0.07,0.06,0.06,0.06,0.06,0.06,0.05,0.05,0.06,0.06]],"500":[0.71,0.02,[0.04,0.04,0.04,0.03,0.05,0.05,0.03,0.06,0.03,0.03,0.06,0.05,0.05,0.05,0.05,0.06,0.04,0.04,0.05,0.05]],"600":[0.71,0.02,[0.03,0.03,0.04,0.02,0.04,0.05,0.03,0.05,0.02,0.03,0.05,0.04,0.04,0.04,0.05,0.05,0.04,0.04,0.04,0.04]],"700":[0.71,0.02,[0.02,0.02,0.03,0.02,0.03,0.04,0.02,0.04,0.02,0.02,0.04,0.03,0.03,0.03,0.05,0.04,0.03,0.03,0.03,0.03]],"800":[0.71,0.02,[0.02,0.02,0.03,0.02,0.03,0.04,0.02,0.04,0.02,0.02,0.04,0.03,0.03,0.03,0.05,0.04,0.03,0.03,0.03,0.03]]},"Roboto Slab":{"400":[0.73,0.02,[0.05,0.05,0.05,0.032,0.03,0.042,0.03,0.05,0.03,0.03,0.04,0.048,0.05,0.029,0.03,0.031,0.04,0.042,0.04,0.053]],"500":[0.73,0.02,[0.05,0.041,0.04,0.029,0.03,0.034,0.03,0.032,0.02,0.021,0.03,0.031,0.05,0.019,0.02,0.015,0.03,0.028,0.03,0.05]],"600":[0.73,0.02,[0.04,0.041,0.03,0.026,0.02,0.034,0.02,0.022,0.02,0.028,0.03,0.022,0.04,0.019,0.02,0.012,0.03,0.026,0.03,0.039]],"700":[0.73,0.02,[0.04,0.041,0.03,0.022,0.02,0.025,0.02,0.023,0.01,0.025,0.03,0.023,0.04,0.019,0.02,0.011,0.03,0.024,0.03,0.037]],"800":[0.73,0.02,[0.04,0.031,0.02,0.021,0.02,0.025,0.02,0.014,0.01,0.021,0.02,0.015,0.04,0.009,0.02,0.008,0.02,0.022,0.02,0.035]]},"IBM Plex Serif":{"400":[0.71,0.02,[0.05,0.05,0.06,0.08,0.06,0.08,0.06,0.08,0.04,0.04,0.07,0.07,0.06,0.06,0.06,0.07,0.06,0.06,0.06,0.06]],"500":[0.71,0.02,[0.04,0.04,0.06,0.06,0.05,0.07,0.05,0.07,0.03,0.04,0.05,0.06,0.05,0.05,0.06,0.06,0.05,0.05,0.05,0.05]],"600":[0.71,0.02,[0.03,0.03,0.05,0.05,0.06,0.05,0.04,0.06,0.03,0.03,0.05,0.06,0.04,0.04,0.06,0.06,0.04,0.04,0.04,0.04]],"700":[0.71,0.02,[0.03,0.03,0.05,0.04,0.04,0.06,0.04,0.05,0.02,0.03,0.04,0.05,0.04,0.04,0.06,0.05,0.03,0.03,0.04,0.04]],"800":[0.71,0.02,[0.03,0.03,0.05,0.04,0.04,0.06,0.04,0.05,0.02,0.03,0.04,0.05,0.04,0.04,0.06,0.05,0.03,0.03,0.04,0.04]]},"Space Mono":{"400":[0.72,0.02,[0.06,0.052,0.05,0.052,0.06,0.062,0.06,0.052,0.04,0.042,0.06,0.042,0.06,0.062,0.07,0.072,0.06,0.062,0.06,0.062]],"500":[0.72,0.02,[0.06,0.052,0.05,0.052,0.06,0.062,0.06,0.052,0.04,0.042,0.06,0.042,0.06,0.062,0.07,0.072,0.06,0.062,0.06,0.062]],"600":[0.72,0.02,[0.04,0.042,0.05,0.042,0.05,0.042,0.05,0.052,0.03,0.022,0.05,0.022,0.05,0.052,0.06,0.052,0.05,0.042,0.05,0.052]],"700":[0.72,0.02,[0.04,0.042,0.05,0.042,0.05,0.042,0.05,0.052,0.03,0.022,0.05,0.022,0.05,0.052,0.06,0.052,0.05,0.042,0.05,0.052]],"800":[0.72,0.02,[0.04,0.042,0.05,0.042,0.05,0.042,0.05,0.052,0.03,0.022,0.05,0.022,0.05,0.052,0.06,0.052,0.05,0.042,0.05,0.052]]},"Space Grotesk":{"400":[0.72,0.02,[0.06,0.051,0.01,0.078,0.05,0.043,0.04,0.044,0.03,0.025,0.05,0.039,0.06,0.042,0.03,0.024,0.04,0.043,0.05,0.052]],"500":[0.72,0.02,[0.05,0.055,0.01,0.065,0.04,0.038,0.03,0.036,0.02,0.02,0.04,0.039,0.05,0.045,0.02,0.019,0.03,0.031,0.04,0.045]],"600":[0.72,0.02,[0.05,0.046,0.01,0.064,0.04,0.036,0.03,0.037,0.02,0.013,0.04,0.03,0.05,0.037,0.02,0.016,0.03,0.026,0.04,0.047]],"700":[0.72,0.02,[0.05,0.048,0.01,0.062,0.04,0.034,0.03,0.038,0.02,0.016,0.03,0.03,0.05,0.038,0.02,0.024,0.02,0.02,0.04,0.048]],"800":[0.72,0.02,[0.05,0.048,0.01,0.062,0.04,0.034,0.03,0.038,0.02,0.016,0.03,0.03,0.05,0.038,0.02,0.024,0.02,0.02,0.04,0.048]]},"Bebas Neue":{"400":[0.71,0.01,[0.03,0.03,0.08,0.09,0.03,0.03,0.03,0.03,0.01,0.01,0.03,0.03,0.03,0.03,0.03,0.03,0.02,0.02,0.03,0.03]],"500":[0.71,0.01,[0.03,0.03,0.08,0.09,0.03,0.03,0.03,0.03,0.01,0.01,0.03,0.03,0.03,0.03,0.03,0.03,0.02,0.02,0.03,0.03]],"600":[0.73,0.03,[0.01,0.01,0.06,0.07,0.02,0.01,0.01,0.02,-0.01,-0.01,0.02,0.01,0.02,0.01,0.01,0.02,0.01,0.01,0.01,0.02]],"700":[0.73,0.03,[0.01,0.01,0.06,0.07,0.02,0.01,0.01,0.02,-0.01,-0.01,0.02,0.01,0.02,0.01,0.01,0.02,0.01,0.01,0.01,0.02]],"800":[0.73,0.03,[0.01,0.01,0.06,0.07,0.02,0.01,0.01,0.02,-0.01,-0.01,0.02,0.01,0.02,0.01,0.01,0.02,0.01,0.01,0.01,0.02]]},"Oswald":{"400":[0.82,0.01,[0.05,0.057,0.03,0.098,0.04,0.028,0.04,0.037,0.04,0.013,0.04,0.026,0.05,0.043,0.02,0.036,0.05,0.049,0.04,0.052]],"500":[0.82,0.02,[0.05,0.054,0.02,0.092,0.04,0.027,0.03,0.026,0.03,0.014,0.04,0.023,0.05,0.041,0.02,0.033,0.04,0.04,0.04,0.051]],"600":[0.83,0.02,[0.05,0.053,0.02,0.084,0.04,0.026,0.03,0.026,0.02,0.015,0.04,0.032,0.05,0.041,0.02,0.028,0.04,0.036,0.04,0.05]],"700":[0.83,0.02,[0.05,0.05,0.02,0.085,0.03,0.024,0.03,0.024,0.02,0.014,0.04,0.029,0.05,0.038,0.02,0.029,0.03,0.031,0.03,0.048]],"800":[0.83,0.02,[0.05,0.05,0.02,0.085,0.03,0.024,0.03,0.024,0.02,0.014,0.04,0.029,0.05,0.038,0.02,0.029,0.03,0.031,0.03,0.048]]},"IM Fell English":{"400":[0.6,0.24,[0.05,0.051,0.04,0.043,0.04,0.029,0.02,0.054,0.02,0,0.04,0.022,0.04,-0.018,0.04,0.048,0.05,0.052,-0.02,0.047]],"500":[0.6,0.24,[0.05,0.051,0.04,0.043,0.04,0.029,0.02,0.054,0.02,0,0.04,0.022,0.04,-0.018,0.04,0.048,0.05,0.052,-0.02,0.047]],"600":[0.61,0.26,[0.03,0.031,0.03,0.023,0.02,0.019,0,0.044,0,-0.01,0.03,0.002,0.03,-0.038,0.02,0.028,0.04,0.032,-0.03,0.027]],"700":[0.61,0.26,[0.03,0.031,0.03,0.023,0.02,0.019,0,0.044,0,-0.01,0.03,0.002,0.03,-0.038,0.02,0.028,0.04,0.032,-0.03,0.027]],"800":[0.61,0.26,[0.03,0.031,0.03,0.023,0.02,0.019,0,0.044,0,-0.01,0.03,0.002,0.03,-0.038,0.02,0.028,0.04,0.032,-0.03,0.027]]},"IM Fell English SC":{"400":[0.6,0.24,[0.05,0.05,0.04,0.038,0.04,0.028,0.02,0.052,0.01,-0.002,0.04,0.023,0.04,-0.019,0.03,0.043,0.05,0.053,-0.02,0.046]],"500":[0.6,0.24,[0.05,0.05,0.04,0.038,0.04,0.028,0.02,0.052,0.01,-0.002,0.04,0.023,0.04,-0.019,0.03,0.043,0.05,0.053,-0.02,0.046]],"600":[0.61,0.26,[0.03,0.03,0.02,0.028,0.02,0.018,0,0.042,0,-0.012,0.03,0.003,0.03,-0.039,0.02,0.033,0.04,0.033,-0.04,0.026]],"700":[0.61,0.26,[0.03,0.03,0.02,0.028,0.02,0.018,0,0.042,0,-0.012,0.03,0.003,0.03,-0.039,0.02,0.033,0.04,0.033,-0.04,0.026]],"800":[0.61,0.26,[0.03,0.03,0.02,0.028,0.02,0.018,0,0.042,0,-0.012,0.03,0.003,0.03,-0.039,0.02,0.033,0.04,0.033,-0.04,0.026]]},"Inter Tight":{"400":[0.74,0.01,[0.03,0.028,0.02,0.055,0.05,0.039,0.05,0.04,0.03,0.025,0.05,0.036,0.03,0.028,0.02,0.016,0.03,0.026,0.03,0.028]],"500":[0.74,0.02,[0.03,0.034,0.02,0.05,0.04,0.041,0.04,0.042,0.03,0.031,0.05,0.035,0.03,0.029,0.02,0.017,0.03,0.028,0.03,0.029]],"600":[0.74,0.02,[0.03,0.03,0.02,0.045,0.04,0.034,0.04,0.034,0.03,0.028,0.04,0.034,0.03,0.029,0.02,0.02,0.03,0.03,0.03,0.029]],"700":[0.74,0.02,[0.03,0.025,0.02,0.039,0.03,0.027,0.03,0.027,0.03,0.025,0.04,0.034,0.03,0.03,0.02,0.011,0.03,0.031,0.03,0.03]],"800":[0.74,0.02,[0.03,0.031,0.03,0.034,0.02,0.03,0.03,0.029,0.03,0.022,0.04,0.033,0.03,0.03,0.02,0.013,0.03,0.023,0.03,0.03]]},"Baloo 2":{"400":[0.63,0.02,[0.05,0.053,0.01,0.097,0.03,0.058,0.03,0.056,0.02,0.018,0.06,0.048,0.05,0.04,0.02,0.018,0.05,0.059,0.05,0.052]],"500":[0.63,0.02,[0.04,0.049,0.01,0.086,0.03,0.052,0.03,0.049,0.02,0.012,0.06,0.044,0.04,0.042,0.02,0.014,0.05,0.047,0.04,0.044]],"600":[0.63,0.02,[0.04,0.044,0.01,0.084,0.03,0.045,0.02,0.042,0.02,0.014,0.05,0.03,0.04,0.034,0.02,0.01,0.04,0.035,0.04,0.045]],"700":[0.63,0.02,[0.03,0.03,0.01,0.074,0.03,0.039,0.02,0.035,0.03,0.009,0.05,0.026,0.03,0.036,0.02,0.006,0.03,0.032,0.03,0.037]],"800":[0.63,0.02,[0.03,0.026,0.01,0.063,0.03,0.032,0.02,0.028,0.03,0.012,0.04,0.022,0.03,0.028,0.02,0.002,0.03,0.02,0.03,0.028]]},"Limelight":{"400":[0.71,0.01,[0.04,0.038,0,0.091,0.01,0.059,0.02,0.064,0.01,0.041,0.04,0.045,0.06,0.042,0.03,0.028,0.05,0.035,0.04,0.046]],"500":[0.71,0.01,[0.04,0.038,0,0.091,0.01,0.059,0.02,0.064,0.01,0.041,0.04,0.045,0.06,0.042,0.03,0.028,0.05,0.035,0.04,0.046]],"600":[0.73,0.03,[0.02,0.018,-0.02,0.071,0,0.049,0,0.044,0,0.021,0.02,0.025,0.05,0.022,0.01,-0.002,0.03,0.015,0.02,0.026]],"700":[0.73,0.03,[0.02,0.018,-0.02,0.071,0,0.049,0,0.044,0,0.021,0.02,0.025,0.05,0.022,0.01,-0.002,0.03,0.015,0.02,0.026]],"800":[0.73,0.03,[0.02,0.018,-0.02,0.071,0,0.049,0,0.044,0,0.021,0.02,0.025,0.05,0.022,0.01,-0.002,0.03,0.015,0.02,0.026]]},"Poiret One":{"400":[0.77,0.02,[0.04,0.036,0.01,0.071,0.03,0.047,0.03,0.039,0.01,0.01,0.04,0.039,0.03,0.021,0.02,0.015,0.03,0.029,0.02,0.031]],"500":[0.77,0.02,[0.04,0.036,0.01,0.071,0.03,0.047,0.03,0.039,0.01,0.01,0.04,0.039,0.03,0.021,0.02,0.015,0.03,0.029,0.02,0.031]],"600":[0.83,0.03,[0.02,0.016,-0.01,0.051,-0.02,0.027,0.01,0.029,-0.01,-0.01,0.02,0.029,0.01,0.011,0,-0.015,0.01,0.009,0.01,0.011]],"700":[0.83,0.03,[0.02,0.016,-0.01,0.051,-0.02,0.027,0.01,0.029,-0.01,-0.01,0.02,0.029,0.01,0.011,0,-0.015,0.01,0.009,0.01,0.011]],"800":[0.83,0.03,[0.02,0.016,-0.01,0.051,-0.02,0.027,0.01,0.029,-0.01,-0.01,0.02,0.029,0.01,0.011,0,-0.015,0.01,0.009,0.01,0.011]]},"Josefin Sans":{"400":[0.67,0.02,[0.03,0.033,0.05,0.099,0.04,0.035,0.05,0.063,0.01,0.025,0.06,0.053,0.03,0.035,0.03,0.019,0.02,0.023,0.03,0.027]],"500":[0.67,0.02,[0.03,0.034,0.05,0.092,0.03,0.043,0.05,0.054,0.01,0.029,0.06,0.052,0.03,0.038,0.03,0.022,0.02,0.025,0.03,0.029]],"600":[0.68,0.02,[0.03,0.035,0.05,0.095,0.03,0.04,0.04,0.055,0.01,0.032,0.05,0.051,0.03,0.031,0.03,0.015,0.02,0.017,0.03,0.021]],"700":[0.69,0.02,[0.03,0.028,0.05,0.094,0.03,0.043,0.04,0.057,0.01,0.033,0.04,0.048,0.03,0.021,0.04,0.013,0.01,0.012,0.03,0.006]],"800":[0.69,0.02,[0.03,0.028,0.05,0.094,0.03,0.043,0.04,0.057,0.01,0.033,0.04,0.048,0.03,0.021,0.04,0.013,0.01,0.012,0.03,0.006]]},"Alegreya":{"400":[0.6,0.11,[0.03,0.033,0.03,0.022,0.02,0.015,0.02,0.056,0.01,0.023,0.01,0.05,0.05,0.032,0.03,-0.0,0.05,0.045,0.03,0.035]],"500":[0.6,0.11,[0.03,0.029,0.02,0.019,0.02,0.019,0.01,0.043,0.01,0.021,0,0.039,0.04,0.024,0.03,-0.007,0.04,0.043,0.03,0.029]],"600":[0.6,0.11,[0.02,0.021,0.02,0.013,0.01,0.011,0.01,0.037,0,0.015,0,0.038,0.03,0.026,0.02,-0.005,0.04,0.041,0.02,0.031]],"700":[0.6,0.11,[0.02,0.023,0.02,0.018,0.01,0.013,0.01,0.03,0,0.01,0,0.027,0.03,0.017,0.02,-0.003,0.03,0.04,0.02,0.023]],"800":[0.6,0.1,[0.02,0.017,0.01,0.006,0,0.008,0,0.028,0,0.009,-0.01,0.025,0.02,0.01,0.01,-0.01,0.03,0.027,0.01,0.018]]},"Alegreya SC":{"400":[0.6,0.11,[0.03,0.033,0.03,0.022,0.02,0.015,0.02,0.056,0.01,0.023,0.01,0.05,0.05,0.032,0.03,-0.0,0.05,0.045,0.03,0.035]],"500":[0.6,0.11,[0.03,0.029,0.02,0.019,0.02,0.019,0.01,0.043,0.01,0.021,0,0.039,0.04,0.024,0.03,-0.007,0.04,0.043,0.03,0.029]],"600":[0.6,0.11,[0.02,0.023,0.02,0.018,0.01,0.013,0.01,0.04,0,0.01,0,0.027,0.03,0.017,0.02,-0.003,0.03,0.04,0.02,0.023]],"700":[0.6,0.11,[0.02,0.023,0.02,0.018,0.01,0.013,0.01,0.04,0,0.01,0,0.027,0.03,0.017,0.02,-0.003,0.03,0.04,0.02,0.023]],"800":[0.6,0.1,[0.02,0.017,0.01,0.006,0.01,0.008,0,0.028,0,0.009,-0.01,0.025,0.02,0.01,0.01,-0.01,0.03,0.027,0.01,0.018]]},"Fraunces":{"400":[0.73,0.02,[0.04,0.038,0.04,0.028,0.04,0.024,0.04,0.019,0.01,0.035,0.05,0.035,0.04,0.032,0.02,-0.004,0.05,0.031,0.04,0.036]],"500":[0.73,0.02,[0.03,0.032,0.04,0.028,0.04,0.026,0.04,0.022,0.01,0.042,0.05,0.036,0.03,0.035,0.02,-0.003,0.05,0.039,0.03,0.029]],"600":[0.73,0.02,[0.03,0.035,0.04,0.028,0.04,0.018,0.04,0.015,0.01,0.038,0.05,0.037,0.03,0.028,0.02,-0.013,0.04,0.037,0.03,0.031]],"700":[0.74,0.02,[0.03,0.032,0.04,0.029,0.03,0.011,0.03,0.021,0.01,0.042,0.04,0.029,0.03,0.025,0.03,-0.021,0.04,0.033,0.03,0.027]],"800":[0.74,0.02,[0.03,0.025,0.03,0.029,0.03,0.013,0.03,0.014,0.01,0.039,0.04,0.031,0.03,0.029,0.03,-0.02,0.04,0.031,0.03,0.03]]},"Nunito":{"400":[0.72,0.01,[0.05,0.05,0.11,0.07,0.06,0.05,0.05,0.07,0.04,0.02,0.07,0.04,0.06,0.05,0.06,0.06,0.04,0.04,0.05,0.06]],"500":[0.72,0.01,[0.05,0.05,0.11,0.06,0.06,0.05,0.05,0.06,0.04,0.02,0.07,0.04,0.06,0.04,0.05,0.06,0.04,0.04,0.04,0.06]],"600":[0.72,0.01,[0.04,0.04,0.11,0.06,0.06,0.04,0.04,0.06,0.04,0.02,0.07,0.04,0.05,0.04,0.05,0.05,0.04,0.04,0.04,0.05]],"700":[0.72,0.01,[0.04,0.04,0.1,0.04,0.05,0.04,0.03,0.05,0.03,0.01,0.06,0.03,0.05,0.04,0.04,0.04,0.03,0.03,0.04,0.05]],"800":[0.72,0.02,[0.03,0.03,0.08,0.03,0.04,0.03,0.03,0.05,0.02,0.01,0.05,0.03,0.04,0.03,0.03,0.03,0.03,0.03,0.03,0.04]]},"Chakra Petch":{"400":[0.7,0,[0.07,0.068,0.04,0.078,0.05,0.05,0.05,0.059,0.02,0.025,0.06,0.052,0.07,0.058,0.02,0.038,0.06,0.064,0.06,0.063]],"500":[0.7,0,[0.06,0.056,0.03,0.076,0.04,0.038,0.04,0.057,0.02,0.013,0.05,0.05,0.06,0.046,0.01,0.026,0.06,0.052,0.06,0.061]],"600":[0.7,0,[0.06,0.054,0.03,0.074,0.04,0.036,0.04,0.055,0.01,0.011,0.05,0.048,0.06,0.044,0.01,0.024,0.05,0.05,0.05,0.059]],"700":[0.7,0,[0.05,0.052,0.02,0.062,0.03,0.034,0.03,0.043,0.01,0.009,0.04,0.036,0.05,0.042,0,0.022,0.05,0.048,0.05,0.047]],"800":[0.7,0,[0.05,0.052,0.02,0.062,0.03,0.034,0.03,0.043,0.01,0.009,0.04,0.036,0.05,0.042,0,0.022,0.05,0.048,0.05,0.047]]},"Barlow":{"400":[0.71,0.01,[0.07,0.065,0.05,0.09,0.05,0.056,0.05,0.065,0.04,0.061,0.06,0.044,0.06,0.045,0.03,0.013,0.05,0.061,0.05,0.061]],"500":[0.72,0.01,[0.06,0.056,0.05,0.072,0.05,0.044,0.04,0.054,0.04,0.05,0.05,0.043,0.05,0.043,0.03,0.011,0.05,0.047,0.04,0.055]],"600":[0.72,0.02,[0.05,0.048,0.04,0.063,0.04,0.041,0.03,0.051,0.03,0.045,0.05,0.03,0.05,0.039,0.02,0.008,0.04,0.043,0.03,0.047]],"700":[0.72,0.02,[0.04,0.04,0.03,0.054,0.04,0.04,0.03,0.04,0.03,0.045,0.04,0.029,0.04,0.027,0.02,0.006,0.03,0.031,0.02,0.041]],"800":[0.72,0.02,[0.03,0.031,0.02,0.035,0.03,0.028,0.02,0.028,0.02,0.034,0.03,0.017,0.03,0.025,0.01,0.004,0.03,0.029,0.01,0.034]]},"Barlow Condensed":{"400":[0.71,0.01,[0.05,0.044,0.01,0.056,0.03,0.022,0.03,0.048,0.02,0.015,0.05,0.029,0.05,0.03,0.02,0.016,0.05,0.052,0.03,0.053]],"500":[0.72,0.01,[0.04,0.037,0.01,0.046,0.03,0.015,0.03,0.038,0.01,0.01,0.04,0.03,0.04,0.03,0.01,0.011,0.04,0.039,0.02,0.044]],"600":[0.72,0.02,[0.03,0.03,0.01,0.044,0.02,0.015,0.02,0.036,0.01,0.009,0.03,0.028,0.03,0.019,0.01,0.012,0.03,0.034,0.02,0.033]],"700":[0.72,0.02,[0.03,0.023,0,0.034,0.02,0.008,0.02,0.026,0.01,0.014,0.03,0.019,0.03,0.02,0.01,0.007,0.03,0.03,0.01,0.025]],"800":[0.72,0.02,[0.02,0.016,0,0.024,0.01,0.011,0.01,0.016,0.01,0.008,0.02,0.01,0.02,0.011,0,0.002,0.02,0.016,0.01,0.016]]},"Zen Kaku Gothic New":{"400":[0.72,0.02,[0.05,0.054,0.01,0.133,0.03,0.035,0.02,0.054,0.01,0.013,0.02,0.038,0.05,0.043,0.01,0.012,0.05,0.049,0.03,0.045]],"500":[0.72,0.02,[0.05,0.043,0,0.128,0.03,0.027,0.02,0.043,0.01,0.014,0.02,0.029,0.04,0.035,0.01,0.014,0.05,0.049,0.02,0.047]],"600":[0.72,0.01,[0.04,0.042,0,0.119,0.02,0.019,0.02,0.042,0.01,0.004,0.02,0.02,0.04,0.036,0.01,0.006,0.04,0.038,0.02,0.039]],"700":[0.72,0.01,[0.04,0.042,0,0.119,0.02,0.019,0.02,0.042,0.01,0.004,0.02,0.02,0.04,0.036,0.01,0.006,0.04,0.038,0.02,0.039]],"800":[0.72,0.01,[0.04,0.042,0,0.119,0.02,0.019,0.02,0.042,0.01,0.004,0.02,0.02,0.04,0.036,0.01,0.006,0.04,0.038,0.02,0.039]]},"Shippori Mincho":{"400":[0.74,0.02,[0.04,0.04,0.08,0.057,0.04,0.041,0.05,0.043,0.02,0.013,0.04,0.042,0.04,0.042,0.05,0.045,0.05,0.049,0.03,0.052]],"500":[0.74,0.02,[0.04,0.044,0.08,0.055,0.05,0.046,0.04,0.044,0.03,0.009,0.04,0.043,0.04,0.039,0.05,0.048,0.05,0.047,0.03,0.049]],"600":[0.75,0.02,[0.04,0.037,0.08,0.063,0.05,0.04,0.04,0.044,0.03,0.015,0.04,0.034,0.04,0.036,0.05,0.051,0.05,0.044,0.03,0.046]],"700":[0.75,0.02,[0.04,0.041,0.08,0.072,0.05,0.045,0.04,0.045,0.03,0.022,0.04,0.036,0.04,0.033,0.05,0.055,0.05,0.042,0.03,0.042]],"800":[0.76,0.02,[0.04,0.034,0.08,0.07,0.05,0.039,0.04,0.045,0.03,0.018,0.04,0.037,0.03,0.03,0.05,0.058,0.05,0.049,0.03,0.039]]},"Press Start 2P":{"400":[1,-0.12,[0,0.12,0.12,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12]],"500":[1,-0.12,[0,0.12,0.12,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12,0,0.12]],"600":[1.02,-0.1,[-0.02,0.1,0.1,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1]],"700":[1.02,-0.1,[-0.02,0.1,0.1,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1]],"800":[1.02,-0.1,[-0.02,0.1,0.1,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1,-0.02,0.1]]},"Silkscreen":{"400":[0.63,0,[0.12,0.12,0.12,0.125,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12]],"500":[0.63,0,[0.12,0.12,0.12,0.125,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12]],"600":[0.63,0,[0.12,0.125,0.12,0.12,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125]],"700":[0.63,0,[0.12,0.125,0.12,0.12,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125]],"800":[0.63,0,[0.12,0.125,0.12,0.12,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125,0.12,0.125]]},"VT323":{"400":[0.56,0,[0.06,0.06,0.07,0.07,0.05,0.05,0.05,0.05,0.03,0.03,0.05,0.03,0.05,0.05,0.05,0.05,0.06,0.06,0.05,0.05]],"500":[0.56,0,[0.06,0.06,0.07,0.07,0.05,0.05,0.05,0.05,0.03,0.03,0.05,0.03,0.05,0.05,0.05,0.05,0.06,0.06,0.05,0.05]],"600":[0.58,0.02,[0.05,0.05,0.06,0.06,0.04,0.04,0.04,0.04,0.02,0.02,0.04,0.02,0.03,0.03,0.04,0.04,0.05,0.05,0.03,0.03]],"700":[0.58,0.02,[0.05,0.05,0.06,0.06,0.04,0.04,0.04,0.04,0.02,0.02,0.04,0.02,0.03,0.03,0.04,0.04,0.05,0.05,0.03,0.03]],"800":[0.58,0.02,[0.05,0.05,0.06,0.06,0.04,0.04,0.04,0.04,0.02,0.02,0.04,0.02,0.03,0.03,0.04,0.04,0.05,0.05,0.03,0.03]]},"Rye":{"400":[0.8,0.04,[0.01,0.014,0.06,0.021,0.06,0.024,0.04,-0.002,0,0.015,0.04,0.008,0.02,-0.007,0.05,0.01,0,0.007,0.01,0.013]],"500":[0.8,0.04,[0.01,0.014,0.06,0.021,0.06,0.024,0.04,-0.002,0,0.015,0.04,0.008,0.02,-0.007,0.05,0.01,0,0.007,0.01,0.013]],"600":[0.82,0.06,[-0.02,-0.026,0.04,0.001,0.05,-0.016,0.02,-0.032,-0.02,0.005,0.02,-0.032,-0.01,-0.037,0.03,0,-0.03,-0.023,-0.02,-0.027]],"700":[0.82,0.06,[-0.02,-0.026,0.04,0.001,0.05,-0.016,0.02,-0.032,-0.02,0.005,0.02,-0.032,-0.01,-0.037,0.03,0,-0.03,-0.023,-0.02,-0.027]],"800":[0.82,0.06,[-0.02,-0.026,0.04,0.001,0.05,-0.016,0.02,-0.032,-0.02,0.005,0.02,-0.032,-0.01,-0.037,0.03,0,-0.03,-0.023,-0.02,-0.027]]},"Special Elite":{"400":[0.74,0.04,[0.05,0.051,0.02,-0.01,0.05,0.024,0.04,0.037,0.01,0.022,0.04,0.028,0.04,0.038,0.01,0.005,0.05,0.039,0.04,0.044]],"500":[0.74,0.04,[0.05,0.051,0.02,-0.01,0.05,0.024,0.04,0.037,0.01,0.022,0.04,0.028,0.04,0.038,0.01,0.005,0.05,0.039,0.04,0.044]],"600":[0.75,0.05,[0.03,0.031,0.01,-0.02,0.03,0.014,0.02,0.027,0,0.012,0.03,0.018,0.03,0.018,0,-0.015,0.03,0.029,0.03,0.024]],"700":[0.75,0.05,[0.03,0.031,0.01,-0.02,0.03,0.014,0.02,0.027,0,0.012,0.03,0.018,0.03,0.018,0,-0.015,0.03,0.029,0.03,0.024]],"800":[0.75,0.05,[0.03,0.031,0.01,-0.02,0.03,0.014,0.02,0.027,0,0.012,0.03,0.018,0.03,0.018,0,-0.015,0.03,0.029,0.03,0.024]]},"Bangers":{"400":[0.75,0.02,[0.04,-0.056,0.07,-0.08,0,-0.073,0.01,-0.062,0.02,-0.051,0.04,-0.07,0.05,-0.062,0.02,-0.131,0.02,-0.072,0.07,-0.061]],"500":[0.75,0.02,[0.04,-0.056,0.07,-0.08,0,-0.073,0.01,-0.062,0.02,-0.051,0.04,-0.07,0.05,-0.062,0.02,-0.131,0.02,-0.072,0.07,-0.061]],"600":[0.76,0.03,[0.02,-0.076,0.05,-0.1,-0.02,-0.093,-0.01,-0.082,0,-0.071,0.02,-0.09,0.03,-0.072,0,-0.151,0,-0.092,0.05,-0.071]],"700":[0.76,0.03,[0.02,-0.076,0.05,-0.1,-0.02,-0.093,-0.01,-0.082,0,-0.071,0.02,-0.09,0.03,-0.072,0,-0.151,0,-0.092,0.05,-0.071]],"800":[0.76,0.03,[0.02,-0.076,0.05,-0.1,-0.02,-0.093,-0.01,-0.082,0,-0.071,0.02,-0.09,0.03,-0.072,0,-0.151,0,-0.092,0.05,-0.071]]},"Caveat":{"400":[0.58,0.04,[0.13,-0.06,0.16,-0.05,0.11,-0.07,0.14,-0.06,0.18,-0.09,0.12,-0.04,0.11,-0.03,0.18,-0.05,0.12,-0.08,0.2,-0.07]],"500":[0.58,0.04,[0.13,-0.07,0.16,-0.07,0.11,-0.08,0.14,-0.07,0.17,-0.09,0.13,-0.055,0.12,-0.043,0.18,-0.071,0.11,-0.09,0.2,-0.084]],"600":[0.59,0.05,[0.13,-0.08,0.16,-0.08,0.11,-0.08,0.14,-0.08,0.16,-0.1,0.13,-0.071,0.12,-0.046,0.18,-0.083,0.11,-0.1,0.19,-0.088]],"700":[0.59,0.05,[0.13,-0.09,0.16,-0.1,0.11,-0.08,0.14,-0.08,0.15,-0.11,0.13,-0.076,0.13,-0.059,0.18,-0.094,0.1,-0.11,0.19,-0.102]],"800":[0.59,0.05,[0.13,-0.09,0.16,-0.1,0.11,-0.08,0.14,-0.08,0.15,-0.11,0.13,-0.076,0.13,-0.059,0.18,-0.094,0.1,-0.11,0.19,-0.102]]},"Patrick Hand":{"400":[0.67,0.01,[0.03,0.028,0.02,0.043,0.02,0.008,0.04,0.028,0.03,0.025,0.03,0.013,0.03,0.029,0.01,0.035,0.04,0.033,0.02,0.027]],"500":[0.67,0.01,[0.03,0.028,0.02,0.043,0.02,0.008,0.04,0.028,0.03,0.025,0.03,0.013,0.03,0.029,0.01,0.035,0.04,0.033,0.02,0.027]],"600":[0.69,0.02,[0.01,0.008,0.01,0.023,0.01,-0.012,0.02,0.008,0.02,0.015,0.01,0.003,0.01,0.009,0,0.025,0.02,0.013,0.01,0.007]],"700":[0.69,0.02,[0.01,0.008,0.01,0.023,0.01,-0.012,0.02,0.008,0.02,0.015,0.01,0.003,0.01,0.009,0,0.025,0.02,0.013,0.01,0.007]],"800":[0.69,0.02,[0.01,0.008,0.01,0.023,0.01,-0.012,0.02,0.008,0.02,0.015,0.01,0.003,0.01,0.009,0,0.025,0.02,0.013,0.01,0.007]]},"Cinzel":{"400":[0.74,0.05,[0.06,0.056,0.06,0.054,0.06,0.033,0.06,0.063,0.04,0.053,0.05,0.068,0.06,0.05,0.03,0.032,0.05,0.052,0.05,0.06]],"500":[0.74,0.05,[0.05,0.055,0.05,0.05,0.05,0.034,0.05,0.063,0.02,0.045,0.04,0.067,0.05,0.043,0.02,0.026,0.05,0.049,0.05,0.053]],"600":[0.74,0.06,[0.05,0.044,0.04,0.046,0.05,0.026,0.04,0.053,0.01,0.037,0.03,0.056,0.05,0.047,0.02,0.02,0.04,0.036,0.04,0.047]],"700":[0.74,0.06,[0.04,0.043,0.04,0.033,0.04,0.027,0.04,0.043,0,0.029,0.02,0.054,0.04,0.04,0.01,0.015,0.03,0.033,0.04,0.05]],"800":[0.75,0.07,[0.04,0.032,0.03,0.028,0.03,0.027,0.03,0.043,-0.01,0.021,0.01,0.043,0.04,0.032,0.01,0.008,0.03,0.03,0.04,0.042]]},"Pirata One":{"400":[0.8,0.01,[0.05,0.041,-0.02,0.02,0,-0.003,0,0.04,0,0.001,0.03,0.041,0.05,0.041,0.01,0.01,0.05,0.041,0.05,0.041]],"500":[0.8,0.01,[0.05,0.041,-0.02,0.02,0,-0.003,0,0.04,0,0.001,0.03,0.041,0.05,0.041,0.01,0.01,0.05,0.041,0.05,0.041]],"600":[0.81,0.03,[0.03,0.031,-0.03,-0.0,-0.02,-0.023,-0.02,0.03,-0.02,-0.009,0.02,0.031,0.03,0.031,-0.01,-0.01,0.03,0.031,0.03,0.031]],"700":[0.81,0.03,[0.03,0.031,-0.03,-0.0,-0.02,-0.023,-0.02,0.03,-0.02,-0.009,0.02,0.031,0.03,0.031,-0.01,-0.01,0.03,0.031,0.03,0.031]],"800":[0.81,0.03,[0.03,0.031,-0.03,-0.0,-0.02,-0.023,-0.02,0.03,-0.02,-0.009,0.02,0.031,0.03,0.031,-0.01,-0.01,0.03,0.031,0.03,0.031]]},"Stardos Stencil":{"400":[0.72,0.02,[0.04,0.035,0.09,0.085,0.02,0.065,0.03,0.055,0.01,0.025,0.03,0.045,0.04,0.035,0.05,0.035,0.03,0.035,0.04,0.044]],"500":[0.72,0.02,[0.04,0.035,0.09,0.085,0.02,0.065,0.03,0.055,0.01,0.025,0.03,0.045,0.04,0.035,0.05,0.035,0.03,0.035,0.04,0.044]],"600":[0.72,0.02,[0.04,0.033,0.1,0.083,0.04,0.063,0.09,-0.017,0.01,-0.007,0.04,0.043,0.04,0.033,0.07,0.033,0.03,0.043,0.03,0.043]],"700":[0.72,0.02,[0.04,0.033,0.1,0.083,0.04,0.063,0.09,-0.017,0.01,-0.007,0.04,0.043,0.04,0.033,0.07,0.033,0.03,0.043,0.03,0.043]],"800":[0.72,0.02,[0.04,0.033,0.1,0.083,0.04,0.063,0.09,-0.017,0.01,-0.007,0.04,0.043,0.04,0.033,0.07,0.033,0.03,0.043,0.03,0.043]]},"Righteous":{"400":[0.73,0.02,[0.04,0.032,0.03,0.068,0.04,0.031,0.04,0.047,0.02,0.041,0.04,0.026,0.03,0.025,0.02,-0.004,0.03,0.028,0.03,0.036]],"500":[0.73,0.02,[0.04,0.032,0.03,0.068,0.04,0.031,0.04,0.047,0.02,0.041,0.04,0.026,0.03,0.025,0.02,-0.004,0.03,0.028,0.03,0.036]],"600":[0.74,0.04,[0.02,0.022,0.02,0.048,0.02,0.021,0.03,0.027,0.01,0.021,0.03,0.016,0.02,0.015,0,-0.024,0.01,0.018,0.01,0.016]],"700":[0.74,0.04,[0.02,0.022,0.02,0.048,0.02,0.021,0.03,0.027,0.01,0.021,0.03,0.016,0.02,0.015,0,-0.024,0.01,0.018,0.01,0.016]],"800":[0.74,0.04,[0.02,0.022,0.02,0.048,0.02,0.021,0.03,0.027,0.01,0.021,0.03,0.016,0.02,0.015,0,-0.024,0.01,0.018,0.01,0.016]]},"Bungee":{"400":[0.74,0.02,[0.05,0.057,0.04,0.031,0.04,0.049,0.04,0.037,0.06,0.069,0.05,0.037,0.05,0.043,0.03,0.047,0.04,0.041,0.04,0.053]],"500":[0.74,0.02,[0.05,0.057,0.04,0.031,0.04,0.049,0.04,0.037,0.06,0.069,0.05,0.037,0.05,0.043,0.03,0.047,0.04,0.041,0.04,0.053]],"600":[0.76,0.04,[0.04,0.037,0.03,0.021,0.02,0.029,0.03,0.017,0.04,0.049,0.03,0.027,0.04,0.023,0.02,0.027,0.03,0.031,0.03,0.033]],"700":[0.76,0.04,[0.04,0.037,0.03,0.021,0.02,0.029,0.03,0.017,0.04,0.049,0.03,0.027,0.04,0.023,0.02,0.027,0.03,0.031,0.03,0.033]],"800":[0.76,0.04,[0.04,0.037,0.03,0.021,0.02,0.029,0.03,0.017,0.04,0.049,0.03,0.027,0.04,0.023,0.02,0.027,0.03,0.031,0.03,0.033]]}};
/* Optical placement for numerals: centre the digits' real ink, not the em box. */
function digitFix(s,r,wt,fs,an){const M=met(r.fam,r.ital,wt),dg=M.dig;if(!dg||!/^[0-9]+$/.test(s))return null;const [top,bot,g]=dg,f=+s[0],l=+s[s.length-1],lsb=g[f*2],rsb=g[l*2+1];
 return{dy:(top-bot)/2*fs,dx:(an==='middle'?-(lsb-rsb)/2:an==='end'?rsb:-lsb)*fs}}
const LEG={};let TXBG=null;
/* Label knockouts. Cartographic practice gives type right of way over background symbols: screens and terrain patterns
   are masked out under labels (the old "variable depth of mask"), while flat tints stay. Each label box is kept on the
   layer set it was drawn into, so a sub-build's boxes stay in its own coordinates. */
const koOf=L=>{if(!L.__ko)Object.defineProperty(L,'__ko',{value:[],enumerable:false,writable:true});return L.__ko};
const koAdd=(L,x,y,w,h)=>{if(!L||typeof L!=='object'||!(w>0)||!(h>0))return;const p=Math.max(.3,h*.2);koOf(L).push([x-p,y-p,w+2*p,h+2*p,p])};
function koClip(ko){const B=ko.map(b=>b.slice());let merged=true;while(merged){merged=false;for(let i=0;i<B.length&&!merged;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3]){const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]);B[i]=[x,y,Math.max(a[0]+a[2],b[0]+b[2])-x,Math.max(a[1]+a[3],b[1]+b[3])-y,Math.max(a[4],b[4])];B.splice(j,1);merged=true;break}}}
 let d='M-9999 -9999H9999V9999H-9999Z';B.forEach(([x,y,w,h,p])=>{const r=Math.min(p,w/2,h/2);d+=`M${r2(x+r)} ${r2(y)}H${r2(x+w-r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(x+w)} ${r2(y+r)}V${r2(y+h-r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(x+w-r)} ${r2(y+h)}H${r2(x+r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(x)} ${r2(y+h-r)}V${r2(y+r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(x+r)} ${r2(y)}Z`});
 let h=0;for(let i=0;i<d.length;i++)h=(h*31+d.charCodeAt(i))|0;const id='ko-'+(h>>>0).toString(36);if(!DEFS[id])DEFS[id]=`<clipPath id="${id}" clipPathUnits="userSpaceOnUse"><path d="${d}" clip-rule="evenodd"/></clipPath>`;return id}
const TXRE=/<(rect|path|circle|ellipse|polygon|polyline)\b([^>]*?)\sfill="url\(#tx-([a-z]+)-([0-9a-f]{6})-([0-9a-f]{6})-([0-9_]+)\)"([^>]*?)\/>/g;
function koApply(L){const ko=L.__ko;if(!ko||!ko.length)return;let id=null;const clip=()=>id||(id=koClip(ko));
 Object.keys(L).forEach(k=>{if(k==='text'||k==='guides'||k==='die')return;const a=L[k];for(let i=0;i<a.length;i++){const v=a[i];if(v.indexOf('url(#tx-')<0)continue;
  a[i]=v.replace(TXRE,(m,tag,A,t,base,mk,sc,B)=>{const at=(A+' '+B).trim(),noS=at.replace(/\sstroke="[^"]*"/g,'').replace(/^stroke="[^"]*"\s*/,''),hasS=/(^|\s)stroke="(?!none)/.test(' '+at);
   return `<${tag} ${noS} fill="#${base}" stroke="none"/><g clip-path="url(#${clip()})"><${tag} ${noS} fill="url(#tx0-${t}-${base}-${mk}-${sc})" stroke="none"/></g>`+(hasS?`<${tag} ${at} fill="none"/>`:'')})}});
 ['tpattern','routes'].forEach(k=>{if(L[k]&&L[k].length)L[k]=[`<g clip-path="url(#${clip()})">${L[k].join('')}</g>`]})}
/* run f with a known backdrop for the text it draws (a tinted step, a filled band), so the legibility guard checks against it */
const onBg=(bg,f)=>{const p=TXBG;TXBG=bg||p;try{return f()}finally{TXBG=p}};
let FITLOG=null;
/* smallest capital height text is shrunk to when fitting: the readability check's default reader (20/40 at 40 cm) needs 1.51 mm, shown there as 1.6 */
const FIT_FLOOR=1.6;
/* two lines of about equal width, split at a space; null for a single word */
const split2=s=>{const w=s.trim().split(/\s+/);if(w.length<2)return null;let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),d=Math.abs(a.length-b.length);if(!best||d<best[0])best=[d,a,b]}return[best[1],best[2]]};
function txt(L,s,x,y,cap,o={}){s=String(s??'');if(!s.trim())return;const role=o.role==='label'||o.role==='title'||o.role==='body'?o.role:undefined,r=specAt(role,cap),lab=role==='label'||role==='title';if(lab)s=caseOf(s,r);
 const wt=o.weight?clampW(o.weight):r.wt,M0=met(r.fam,r.ital,wt);
 // proportion guard: a script face with tall ascenders or deep descenders is scaled so its ink never exceeds 1.45x the slot's cap height
 {const up=/[bdfhklt]/.test(s)?M0.ax:0,dn=/[gjpqy]/.test(s)?M0.dx:0,ink=1+up+dn;if(ink>1.45)cap=cap*1.45/ink}
 /* fitting a width: shrink up to 15% (styles differ in set width; this keeps proportions alike across them), never below FIT_FLOOR (decorative text, which carries no game information, shrinks freely).
    A caller that offers height (o.maxH) gets the text on two lines rather than go under FIT_FLOOR (o.wrap 'up' keeps the second line on y and adds the first above it, for labels at the foot of a shape); otherwise it may shrink the full 15%, and past that it is drawn at the limit, overflows, and is marked data-over for the readability check. */
 if(o.maxWAt&&!(o.maxW>0))o={...o,maxW:Math.max(.1,o.maxWAt(cap/2))};
 /* lettering sized from its box (a badge, a coordinate) keeps to the floor when a style makes the boxes smaller */if(S.shrunk<1&&!o.deco)cap=Math.max(cap,Math.min(cap/S.shrunk,FIT_FLOOR));
 const cap0=cap;let over=!!o.over;if(o.maxW>0){const w0=textW(s,cap,role,wt);if(w0>o.maxW){const fit=cap*o.maxW/w0,lo=o.deco?0:Math.min(FIT_FLOOR,S.shrunk<1?cap:cap*.85),floor=o.deco?0:Math.min(FIT_FLOOR,cap);
  if(fit>=floor)cap=fit;else{const two=o.maxH>0&&!o.oneLine?split2(s):null;if(two){const lead=.5,up=o.wrap==='up',off=(i,c)=>up?(i?0:-c*(1+lead)):(i?1:-1)*c*(1+lead)/2,wAt=(i,c)=>o.maxWAt?Math.max(.1,o.maxWAt(off(i,c)+c/2)):o.maxW;
    let c2=Math.min(cap,o.maxH/(2+lead));for(let k=0;k<3;k++)c2=Math.min(c2,...two.map((t,i)=>cap*wAt(i,c2)/Math.max(1e-6,textW(t,cap,role,wt))));
    if(c2>=(fit>=lo?floor:lo)){q=i=>({...o,maxH:0,maxWAt:null,maxW:wAt(i,c2),oneLine:true,weight:o.weight});if(FITLOG)FITLOG.push({s,role:role||'num',fam:r.fam,req:cap0,cap:c2,maxW:o.maxW,maxH:o.maxH,lines:2});
     const keep=FITLOG;FITLOG=null;txt(L,two[0],x,y+off(0,c2),c2,q(0));txt(L,two[1],x,y+off(1,c2),c2,q(1));FITLOG=keep;return}}
   if(fit>=lo)cap=fit;else{/* small measures hold the floor, and a hair over the margin inside a badge or a column is no fault */over=over||!(S.shrunk<1&&w0*lo/cap<=o.maxW*1.12);cap=lo}}}}
 if(FITLOG)FITLOG.push({s,role:role||'num',fam:r.fam,req:cap0,cap,maxW:o.maxW||0,maxH:o.maxH||0,over});
 let col=o.color||S.ink;{/* legibility guard: coloured text keeps its hue but is shaded until every simulated reader gets WCAG 1.4.3 contrast (3:1 when the cap is large-print size) */const lc=String(col).toLowerCase(),base=[S.paper,'#111111','#ffffff','#000000'].some(c=>String(c).toLowerCase()===lc),isInk=lc===String(S.ink).toLowerCase();if(!o.deco&&(o.bg||TXBG||!base)&&/^#[0-9a-f]{6}$/i.test(col)){const need=o.need||needFor(cap,wt),bgs=o.bg?[].concat(o.bg):[S.paper,...(isInk?[]:[mix(col,.3,S.paper)]),mix(S.accent,.35,S.paper),...(TXBG?[TXBG]:[])],k=col+bgs.join()+need;col=LEG[k]||(LEG[k]=legible(col,bgs,need))}}
 const an=o.anchor||'middle',W=textW(s,cap,role,wt),x0=an==='middle'?x-W/2:an==='end'?x-W:x,M=met(r.fam,r.ital,wt),cr=M.capR||.7,fsz=cap/cr,trk=lab&&r.tr?r.tr*fsz:0,ls=trk?` letter-spacing="${r2(trk)}"`:'';
 bb(x0-cap*.06-(an==='end'?W*.06:an==='middle'?W*.03:0)-(r.ital?cap*.1:0),y-cap/2-cap*.12,W*1.06+cap*.12+(r.ital?cap*.25:0),cap*(/[gjpqy,;()Q]/.test(s)||/Uncial/.test(r.fam)?1.42:1.16));const lay=L[o.layer||'text'];
 if(!role&&S.textMode==='vector'&&vecOK(s)){koAdd(L,x0,y-cap/2,W,cap);const k=cap/6,sw=cap*(wt>=800?.17:wt>=700?.145:wt>=600?.125:.1);let d='';[...s].forEach((c,i)=>{const g=GL[gch(c)];if(g)d+=tpath(g,x0+i*5.4*k,y-cap/2,k)});
  if(d)lay.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(sw)}" stroke-linecap="round" stroke-linejoin="round"${r.ital?` transform="skewX(-10) translate(${r2(Math.tan(10*Math.PI/180)*y)} 0)"`:''}/>`);return}
 koAdd(L,x0,y-cap/2,W,cap*(/[gjpqy,;()Q]/.test(s)?1.25:1));
 const df=!lab?digitFix(s,r,wt,fsz,an):null,hs=!df&&an==='middle'&&M.W[4]?-M.W[4]*cap:0;
 const TX=hal=>`<text x="${r2((trk&&an==='middle'?x+trk/2:trk&&an==='end'?x+trk:x)+(df?df.dx:hs))}" y="${r2(df?y+df.dy:y+cap/2-(M.desc||0)*fsz)}" font-family="${ffam(r.fam)}" font-size="${r2(fsz)}" font-weight="${wt}"${r.ital?' font-style="italic"':''} ${o.outline?`fill="${o.outline==='fill'?mix(col,.5,TXBG||S.paper):'none'}" stroke="${col}" stroke-width="${r2(Math.max(.12,cap*(o.outline==='fill'?.085:.07)))}" stroke-linejoin="round"`:hal?`fill="${o.halo}" stroke="${o.halo}" stroke-width="${r2(o.haloW)}" stroke-linejoin="round"${o.deco?'':' data-deco="1"'}`:`fill="${col}"`}${an!=='start'?` text-anchor="${an}"`:''}${o.deco?' data-deco="1"':''} data-cap="${r2(cap)}"${over?' data-over="1"':''}${ls}${!role||/\d/.test(s)?' style="font-variant-numeric:lining-nums"':''}>${esc(s)}</text>`;if(o.halo)lay.push(TX(true));lay.push(TX(false))}
/* Phosphor-style glyph: filled weight for filled, regular (bold under 5 mm, so lines stay printable) for outline, two-tone for duotone */
function phIcon(lay,P,x,y,size,col,o){const k=size/(P.vb||256),tr=`translate(${r2(x)} ${r2(y)}) scale(${k.toFixed(5)})`,duo=S.iconStyle==='duotone'&&!o.solid&&o.outline!==true;
 if(duo&&P.du&&P.du[0]&&P.r)lay.push(`<g transform="${tr}"><path d="${P.du[0]}" fill="${mix(col,.35,S.paper)}"/><path d="${P.du[1]}" fill="${col}"/></g>`);
 else if(!P.r){const vb=P.vb||256,sw=vb*(o.outline?.06:0)/1;if(o.outline)lay.push(`<g transform="${tr}"><path d="${P.f}" fill="none" stroke="${col}" stroke-width="${r2(vb*.065)}" stroke-linejoin="round"/></g>`);else lay.push(`<g transform="${tr}"><path d="${P.f}" fill="${duo?mix(col,.35,S.paper):col}"${duo?` stroke="${col}" stroke-width="${r2(vb*.05)}" stroke-linejoin="round"`:''}/></g>`)}
 else lay.push(`<g transform="${tr}"><path d="${o.outline?(size<5?P.b:P.r):P.f}" fill="${col}"/></g>`)}
/* Tabler-style glyph (24 grid): outline strokes, plus a filled variant where the set has one */
function tbIcon(lay,P,x,y,size,col,o){const k=size/24,tr=`translate(${r2(x)} ${r2(y)}) scale(${k.toFixed(5)})`,sw=Math.max(1.6,Math.min(2.6,.26/k)),duo=S.iconStyle==='duotone'&&!o.solid&&o.outline!==true,st=d=>d?`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(sw)}" stroke-linecap="round" stroke-linejoin="round"/>`:'',fl=(d,c)=>d?`<path d="${d}" fill="${c}"/>`:'';
 let b;if(duo&&P.f)b=fl(P.f,mix(col,.35,S.paper))+st(P.s)+fl(P.f0,col);else if(!o.outline&&P.f)b=fl(P.f,col)+st(P.fs);else b=st(P.s)+fl(P.f0,col);lay.push(`<g transform="${tr}">${b}</g>`)}
const SOLID_OWN=['coin','brick'];
function icon(L,name,cx,cy,size,o={}){if(o.outline===undefined)o={...o,outline:S.iconStyle==='outline'&&!o.solid};if(CUST[name]&&CUST[name].tb){bb(cx-size/2,cy-size/2,size,size);return tbIcon(L[o.layer||'marks'],CUST[name].tb,cx-size/2,cy-size/2,size,o.color||S.ink,o)}if(CUST[name]&&CUST[name].ph){bb(cx-size/2,cy-size/2,size,size);return phIcon(L[o.layer||'marks'],CUST[name].ph,cx-size/2,cy-size/2,size,o.color||S.ink,o)}if(CUST[name]){bb(cx-size/2,cy-size/2,size,size);return customIcon(L,CUST[name],cx-size/2,cy-size/2,size/24,o.color||S.ink,o,L[o.layer||'marks'])}const ic=ICONS[name]||ICONS.star,k=size/24,x=cx-size/2,y=cy-size/2,col=o.color||S.ink,lay=L[o.layer||'marks'],w=r2((ic.w||2)*k);bb(x,y,size,size);
 /* filled glyphs whose Phosphor cue is fine detail (a coin's thin rim, a wall's mortar) use Draftboard's own wide-gap drawing: measured under blur, the detail drops out and they read as plain blobs */
 if(ic.ph&&!(ic.f&&SOLID_OWN.includes(name)&&S.iconStyle!=='outline'&&!o.outline&&S.iconStyle!=='duotone'))return phIcon(lay,ic.ph,x,y,size,col,o);
 if(ic.f&&S.iconStyle==='duotone'&&!o.solid&&o.outline!==true)lay.push(`<path d="${tpath(ic.f,x,y,k)}" fill="${mix(col,.35,S.paper)}" stroke="${col}" stroke-width="${r2(1.4*k)}" stroke-linejoin="round" fill-rule="evenodd"/>`);
 else if(ic.f)lay.push(o.outline?`<path d="${tpath(ic.f,x,y,k)}" fill="none" stroke="${col}" stroke-width="${r2(1.6*k)}" stroke-linejoin="round" fill-rule="evenodd"/>`:`<path d="${tpath(ic.f,x,y,k)}" fill="${col}" fill-rule="evenodd"/>`);
 if(ic.s)lay.push(`<path d="${tpath(ic.s,x,y,k)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
 if(ic.d&&!o.outline)lay.push(`<path d="${tpath(ic.d,x,y,k)}" fill="none" stroke="${o.detail||S.paper}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`)}
function vals(spec,n){spec=String(spec||'').trim();if(!spec)return Array(n).fill('');const out=[];spec.split(',').map(t=>t.trim()).forEach(t=>{const m=t.match(/^(-?\d+)\s*(?:-|–|\.\.)\s*(-?\d+)$/);if(m){const a=+m[1],b=+m[2],s=a<=b?1:-1;for(let v=a;s>0?v<=b:v>=b;v+=s)out.push(String(v))}else out.push(t)});return Array.from({length:n},(_,i)=>out[i]??'')}
/* position lists, shared by every 'which boxes' field: 5, 3-7 (a run), 4-20/4 (every 4th from 4 to 20), or a star-slash-n for every nth */
function posList(k){k=String(k).trim();let m;if((m=k.match(/^\*\/(\d+)$/)))return Array.from({length:Math.floor(400/+m[1])},(_,i)=>(i+1)*+m[1]);
 if((m=k.match(/^(\d+)\s*-\s*(\d+)(?:\/(\d+))?$/))){const a=+m[1],b=+m[2],st=Math.max(1,+(m[3]||1)),o=[];for(let i=a;i<=b&&o.length<400;i+=st)o.push(i);return o}
 return /^\d+$/.test(k)?[+k]:[]}
const idxSet=s=>new Set(String(s||'').split(/[\s,]+/).flatMap(posList).filter(v=>v>0).map(v=>v-1));
/* faint guide ink (slot dashes, links, pre-printed hints): as light as it can be while still meeting WCAG 1.4.11's 3:1 for graphics a player needs to find */
const FAINT={};const faint=()=>{const k=S.ink+S.paper;if(FAINT[k])return FAINT[k];let t=.34;while(t<1&&cr(mix(S.ink,t,S.paper),S.paper)<3)t+=.02;return FAINT[k]=mix(S.ink,Math.min(1,t),S.paper)};
const star=(L,cx,cy,d,o={})=>shp(L,'star',cx-d/2,cy-d/2,d,d,{fill:o.fill||S.accent,stroke:o.stroke||S.ink,sw:.6,single:true,layer:o.layer||'marks',noShadow:true});
function padlock(L,cx,cy,d){shp(L,'circle',cx-d/2,cy-d/2,d,d,{layer:'caps',single:true});paneDo(()=>icon(L,'lock',cx,cy,d*.62,{layer:'caps'}))}
const asTok=v=>{v=String(v??'').trim();return v&&!/^(~?[ia]:|d:|r:|s:|n:)/.test(v)&&isIcon(v)?'i:'+v:v};
/* how far a badge with a figure in it reaches past its nominal radius: neighbours keep clear of the drawn shape */
const badgeOver=(d,text,m='auto')=>{if(m==='auto')m=S.badge;return!text||text==='*'?0:m==='star'?d*.275:m==='tab'?Math.max(d*.15,(textW(text,d*.42)+2-d)/2):0};
function badgeMark(L,m,cx,cy,d,text,iconName){if(m==='auto')m=S.badge;
 if(m==='star'){const ds=text&&text!=='*'?d*1.55:d*1.3;star(L,cx,cy,ds,S.badgeFill==='outline'?{fill:S.paper,stroke:S.accent}:S.badgeFill==='ink'?{fill:S.ink}:{});if(text&&text!=='*')txt(L,text,cx,cy+ds*.05,ds*.22,{color:S.badgeFill==='outline'?S.accent:onColor(S.badgeFill==='ink'?S.ink:S.accent),layer:'marks',maxW:ds*.42})}
 else if(m==='icon')icon(L,iconName||'star',cx,cy,d,{color:S.accent});
 else if(m==='text')txt(L,text,cx,cy,d*.55,{color:S.accent,layer:'marks'});
 else{const tw=m==='tab'?Math.max(d*1.3,textW(text,d*.42)+2):d,k=m==='tab'?'square':m,ol=S.badgeFill==='outline',f=ol?S.paper:S.badgeFill==='ink'?S.ink:S.accent;
  shp(L,k,cx-tw/2,cy-d/2,tw,m==='shield'?d*1.1:d,{fill:f,stroke:ol?S.accent:f,sw:ol?1.2:1,layer:'marks',single:true,noShadow:true});const ic=String(text||'').match(/^[ia]:(.+)$/);if(ic)icon(L,ic[1],cx,cy-(m==='shield'?d*.04:0),d*.56,{color:ol?S.accent:onColor(f),layer:'text'});else txt(L,text,cx,cy-(m==='shield'?d*.04:0),d*.42,{color:ol?S.accent:onColor(f),layer:'marks',maxW:m==='tab'?tw-1:d*.78})}}

/* ===================== Treatments =====================
   Cell skins, frame skins, label and numeral treatments, dividers and page textures:
   the drawing vocabulary that makes one game's sheet look nothing like another's. */
const EXT_FC={};
 function ffam(f){f=String(f||'sans-serif').replace(/['"<>&]/g,'');return /^(serif|sans-serif|monospace)$/.test(f)?f:EXT_FC[f]?`'${f}', ${EXT_FC[f]}`:`'${f}', ${/Mono|VT323|Press Start|Silkscreen|Special Elite|DotGothic/.test(f)?'monospace':/Slab|Serif|Fell|Mincho|Alegreya|Fraunces|Rye|Cinzel|Pirata|Uncial/.test(f)&&!/Sans/.test(f)?'serif':'sans-serif'}`}
function dropPad(){return S.shadow==='long'?Math.max(0,longVec()[1]):S.shadow!=='none'?Math.max(0,S.sy)+(S.cellSkin==='pixel'?.4:0):0}
function lum(c){const m=/^#?([0-9a-f]{6})$/i.exec(String(c||''));if(!m)return .5;const v=parseInt(m[1],16),f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(v>>16&255)+.7152*f(v>>8&255)+.0722*f(v&255)}
const cr=(a,b)=>{const A=lum(a),B=lum(b);return(Math.max(A,B)+.05)/(Math.min(A,B)+.05)};
/* Colour-vision model. Machado, Oliveira & Fernandes (2009) severity-1.0 matrices in linear sRGB simulate protan, deutan and
   tritan vision; crMin is the WCAG 2 contrast ratio a reader gets in the worst of normal, protan, deutan and tritan views. */
const CVD={p:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],d:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]],t:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.3039]]};
const rgbLin=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(hx(c));const v=m?parseInt(m[1],16):0x808080;return[v>>16&255,v>>8&255,v&255].map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4})};
const yOf=l=>.2126*Math.max(0,Math.min(1,l[0]))+.7152*Math.max(0,Math.min(1,l[1]))+.0722*Math.max(0,Math.min(1,l[2]));
const yViews=c=>{const l=rgbLin(c);return[yOf(l),...['p','d','t'].map(k=>yOf(CVD[k].map(r=>r[0]*l[0]+r[1]*l[1]+r[2]*l[2])))]};
function crViews(a,b){const A=yViews(a),B=yViews(b);return A.map((y,i)=>(Math.max(y,B[i])+.05)/(Math.min(y,B[i])+.05))}
function crMin(a,b){return Math.min(...crViews(a,b))}
/* the test a text colour must pass: WCAG 1.4.3 for normal vision, and never under 3:1 (the WCAG large-text floor) for a simulated
   protan, deutan or tritan reader — luminance contrast shifts for them, most for red on protans. Score <1 means it fails. */
function legScore(c,b,need){const v=crViews(c,b);return Math.min(v[0]/need,Math.min(v[1],v[2],v[3])/Math.min(need,3))}
/* CIELAB (D65) round trip, used to shade a colour along its own hue */
const toLab=c=>{const l=rgbLin(c),X=(.4124564*l[0]+.3575761*l[1]+.1804375*l[2])/.95047,Y=.2126729*l[0]+.7151522*l[1]+.072175*l[2],Z=(.0193339*l[0]+.119192*l[1]+.9503041*l[2])/1.08883,f=t=>t>.008856?Math.cbrt(t):t/.12842+4/29;return[116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))]};
const fromLab=([L,a,b])=>{const fy=(L+16)/116,fx=fy+a/500,fz=fy-b/200,g=t=>t>.206897?t*t*t:.12842*(t-4/29),X=g(fx)*.95047,Y=g(fy),Z=g(fz)*1.08883,lr=[3.2404542*X-1.5371385*Y-.4985314*Z,-.969266*X+1.8760108*Y+.041556*Z,.0556434*X-.2040259*Y+1.0572252*Z];return'#'+lr.map(v=>{v=Math.max(0,Math.min(1,v));v=v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;return Math.round(v*255).toString(16).padStart(2,'0')}).join('')};
/* the nearest shade of col (same hue, chroma eased toward the extremes) that holds `need`:1 against every backdrop for every
   simulated reader; moves away from the backdrops' lightness, keeps the original when it already passes */
function legible(col,bgs,need){const ok=c=>Math.min(...bgs.map(b=>legScore(c,b,need)));if(ok(col)>=1)return col;const [L,a,b]=toLab(col);let best=col,bs=ok(col);
 /* step lightness both ways from the original and take the nearest passing shade */
 for(let k=1;k<=50;k++)for(const dir of [-1,1]){const L2=L+dir*k*2;if(L2<0||L2>100)continue;const e=dir<0?Math.min(1,L2/Math.max(1,L)):Math.min(1,(100-L2)/Math.max(1,100-L)),c=fromLab([L2,a*(.4+.6*e),b*(.4+.6*e)]),v=ok(c);if(v>=1)return c;if(v>bs){best=c;bs=v}}
 const ends=['#000000','#ffffff'].sort((x,y)=>ok(y)-ok(x));return ok(ends[0])>bs?ends[0]:best}
/* text on a fill: the style's paper or ink when either holds 4.5:1 for every simulated reader, else near-black or white */
const needFor=(cap,wt)=>cap>=4.4||(+wt>=700&&cap>=3.4)?3:4.5;
function onColor(bg,need=4.5){/* under a watercolour wash the fill varies from ~half strength to full where glazes overlap: test both */const B=S.wash==='watercolour'&&/^#[0-9a-f]{6}$/i.test(bg)?[bg,mix(bg,.5,S.paper)]:[bg],sc=c=>Math.min(...B.map(b=>legScore(c,b,need)));const pl=lum(S.paper)>lum(S.ink),pref=pl?[S.paper,S.ink]:[S.ink,S.paper];for(const c of pref)if(sc(c)>=1)return c;const all=[...pref,'#000000','#ffffff'];return all.reduce((m,c)=>sc(c)>sc(m)?c:m,all[0])}
/* Where corner text goes in a cell of any shape and skin: clear of cut corners, double rules and header strips. */
/* split value cell: a diagonal divides first/other values (e.g. 8/4 for first and later achievers) */
function splitCell(L,spec,x0,y0,w0,h0,k,sz){const [a,b]=String(spec).split('/');const kk=k==='auto'||!k?S.cellShape:k,rect=RECTS.includes(kk)||kk==='square';
 const R=rect?(()=>{const g=rrOf(kk,w0,h0)*.3+S.sw*1.1+skinInset(Math.min(w0,h0))+(S.brush==='dry'?Math.max(0,Math.max(.32,S.sw*1.45)/2-S.sw*.5):S.brush==='ink'?S.sw*.45:0),hd=S.cellSkin==='header'?Math.max(1,h0*.24):0;return[x0+g,y0+g+hd,w0-2*g,h0-2*g-hd]})():kk==='triangle'?[x0+w0*.27,y0+h0*.44,w0*.46,h0*.48]:[x0+w0*.17,y0+h0*(kk==='heart'||kk==='shield'?.12:.17),w0*.66,h0*.66];const [x,y,w,h]=R,m=Math.min(w,h);
 L.marks.push(`<path d="M${r2(x)} ${r2(y+h)}L${r2(x+w)} ${r2(y)}" stroke="${S.ink}" stroke-width="${r2(S.sw*.8)}"/>`);const c=Math.min(sz*.8,m*.36);
 txt(L,a,x+w*.3,y+h*.32,c,{maxW:w*.44});txt(L,b,x+w*.7,y+h*.7,c*.85,{color:faint(),maxW:w*.4})}
/* how far a cell skin's own drawing (bevel, glaze rim, rough stamp edge, lead came) reaches in from the cell edge */
/* skins that draw a colour strip along the top edge: left off where a label sits there, or where pips fill the cell */
const bareTop=()=>['header','weft'].includes(S.cellSkin)?{skin:'plain'}:{};
function skinInset(m){return S.cellSkin==='pixel'?Math.min(.75,Math.max(.32,m/13)):S.cellSkin==='glaze'?Math.max(.55,Math.min(1.4,m*.1))+S.sw*.5:S.cellSkin==='enamel'?Math.max(.65,S.sw*2.1+.35)+S.sw*.5:S.cellSkin==='leaded'?S.sw*1.6:S.cellSkin==='stamp'?S.sw*.75+Math.max(.12,S.sw*.7):S.cellSkin==='inset'?Math.max(.35,S.sw*1.5)+S.sw*.5:EXT.cell[S.cellSkin]&&EXT.cell[S.cellSkin].inset?Math.max(0,+EXT.cell[S.cellSkin].inset(m)||0):0}
function cornerSpot(k,x,y,w,h,cap,side){const m=Math.min(w,h),dbl=(S.border==='double'?S.dgap+S.sw:0)+(S.brush==='dry'?Math.max(0,Math.max(.32,S.sw*1.45)/2-S.sw*.5):S.brush==='ink'?S.sw*.45:0),sk=skinInset(m),pad=Math.max(Math.max(.7,m*.07)+S.sw*(S.border==='thick'?2:1)+dbl,sk?sk+.45:0),cut=S.cellSkin==='ticket'&&RECTS.includes(k)?m*.15:S.cellSkin==='pixel'&&k==='rounded'?rrOf(k,w,h)*.7+S.sw:['octagon','hexagon','hexflat','circle','diamond','shield','star','burst','seal','heart','pill','pentagon','triangle'].includes(k)?m*(k==='diamond'||k==='triangle'?.3:.2):RECTS.includes(k)?rrOf(k,w,h)*(1-Math.SQRT1_2):0,
 hdr=S.cellSkin==='header'&&RECTS.includes(k);let c=cap,cy,col=null;if(hdr){const hs=Math.max(1,h*.24);c=Math.min(cap,hs*.66);cy=y+hs/2;col=onColor(S.accent)}else cy=y+pad+cut*.55+c/2;const bgq=col?S.accent:null;
 const bot=side==='br'||side==='bl',right=side==='tr'||side==='br';if(bot){cy=y+h-pad-cut*.55-c/2;col=null}const xx=right?x+w-pad-cut:x+pad+cut;return{x:xx,y:cy,cap:c,anchor:right?'end':'start',color:col,bg:col?bgq:null}}
function pip(P,x,y){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function ticketPts(w,h){const r=Math.min(w,h)*.17,P=[],A=n=>Array.from({length:n+1},(_,i)=>i/n*Math.PI/2);
 A(5).forEach(a=>P.push([r*Math.sin(a),r*Math.cos(a)]));A(5).forEach(a=>P.push([w-r*Math.cos(a),r*Math.sin(a)]));
 A(5).forEach(a=>P.push([w-r*Math.sin(a),h-r*Math.cos(a)]));A(5).forEach(a=>P.push([r*Math.cos(a),h-r*Math.sin(a)]));return P}
function rough(P,seed,amp,seg){const rnd=lcg(seed),D=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/seg));for(let j=0;j<n;j++)D.push([a[0]+(b[0]-a[0])*j/n+rnd()*amp,a[1]+(b[1]-a[1])*j/n+rnd()*amp])}return'M'+D.map(q=>r2(q[0])+' '+r2(q[1])).join('L')+'Z'}
const scaledO=(o,w,h,g)=>o.pts?{pts:o.pts.map(([a,b])=>[a/w*(w-2*g),b/h*(h-2*g)])}:o;
function pixelShape(L,k,x,y,w,h,o,fill,stroke,lay){const P=pts(k,x,y,w,h,o),px0=Math.min(.75,Math.max(.32,Math.min(w,h)/13)),nx=Math.max(3,Math.round(w/px0)),ny=Math.max(3,Math.round(h/px0)),px=w/nx,py=h/ny,IN=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)IN[j*nx+i]=pip(P,x+(i+.5)*px,y+(j+.5)*py);if(RECTS.includes(k)){IN[0]=IN[nx-1]=IN[(ny-1)*nx]=IN[ny*nx-1]=false}
 {const nb=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&IN[j*nx+i];const kill=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(IN[j*nx+i]&&(nb(i-1,j)+nb(i+1,j)+nb(i,j-1)+nb(i,j+1))<=1)kill.push(j*nx+i);kill.forEach(q=>IN[q]=false)}const at=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&IN[j*nx+i];let df='',de='',da='';
 const isE=(i,j)=>at(i,j)&&(!at(i-1,j)||!at(i+1,j)||!at(i,j-1)||!at(i,j+1)),run=(test)=>{let d='';for(let j=0;j<ny;j++){let i=0;while(i<nx){if(!test(i,j)){i++;continue}let e=i;while(e<nx&&test(e,j))e++;d+=`M${r2(x+i*px)} ${r2(y+j*py)}h${r2((e-i)*px+.01)}v${r2(py+.01)}h${r2(-(e-i)*px-.01)}Z`;i=e}}return d};
 da=run(at);de=run(isE);df=run((i,j)=>at(i,j)&&!isE(i,j));
 if(S.shadow!=='none'&&!o.noShadow){L.shadow.push(`<path d="${da}" fill="${shCol()}" transform="translate(${r2(px)} ${r2(py)})"/>`);bb(x+px,y+py,w,h)}
 L[lay].push((df&&fill!=='none'?`<path d="${df}" fill="${fill}"/>`:'')+(o.noStroke?(fill!=='none'?`<path d="${de}" fill="${fill}"/>`:''):`<path d="${de}" fill="${stroke}"/>`))}
/* ---------- 2026-12 treatments: print vernaculars (tin-glaze tile, leaded glass, enamel plate, survey sheet, lotería card, printout) ---------- */
function hull(P){const p=P.map(q=>[+q[0],+q[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}up.pop();lo.pop();return lo.concat(up)}
/* long cast shadow: the shape swept along the light direction; exact for convex shapes, stacked for the rest */
const LONG_CONCAVE=['star','burst','heart','seal','custom'];
function longVec(){const a=Math.hypot(S.sx,S.sy)||1,len=Math.max(1.4,Math.min(6,a*3.4));return[S.sx/a*len,S.sy/a*len]}
function shCol(){return S.shadow==='accent'?S.accent:S.shadow==='long'?mix(S.accent,.32,S.paper):S.ink}
function longShadow(L,k,x,y,w,h,o,tg='shadow'){const [vx,vy]=longVec(),col=shCol();bb(Math.min(x,x+vx),Math.min(y,y+vy),w+Math.abs(vx),h+Math.abs(vy));
 if(LONG_CONCAVE.includes(k)){const n=Math.max(4,Math.ceil(Math.hypot(vx,vy)/.25));let g='';for(let i=1;i<=n;i++)g+=geo(k,x+vx*i/n,y+vy*i/n,w,h,o,'');L[tg].push(`<g fill="${col}">${g}</g>`);return}
 const P=pts(k,x,y,w,h,o),H=hull(P.concat(P.map(q=>[q[0]+vx,q[1]+vy])));L[tg].push(`<polygon points="${H.map(q=>r2(q[0])+','+r2(q[1])).join(' ')}" fill="${col}"/>`)}
function longRect(x,y,w,h){const [vx,vy]=longVec(),P=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],H=hull(P.concat(P.map(q=>[q[0]+vx,q[1]+vy])));bb(Math.min(x,x+vx),Math.min(y,y+vy),w+Math.abs(vx),h+Math.abs(vy));return`<polygon points="${H.map(q=>r2(q[0])+','+r2(q[1])).join(' ')}" fill="${shCol()}"/>`}

/* four-petal Talavera flower */
function petal4(cx,cy,r,ink,core){const e=(a)=>`<ellipse cx="${r2(cx+Math.cos(a)*r*.52)}" cy="${r2(cy+Math.sin(a)*r*.52)}" rx="${r2(r*.48)}" ry="${r2(r*.36)}" transform="rotate(${r2(a*180/Math.PI)} ${r2(cx+Math.cos(a)*r*.52)} ${r2(cy+Math.sin(a)*r*.52)})" fill="${ink}"/>`;
 return[0,Math.PI/2,Math.PI,Math.PI*1.5].map(e).join('')+`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r*.2)}" fill="${core}"/>`}

function skinCell2(L,skin,k,x,y,w,h,o,fill,stroke,sw,lay){const push=v=>L[lay].push(v),m=Math.min(w,h),sd=seedOf(x,y,w,h);
 if(EXT.cell[skin]){EXT.cell[skin].draw({L,k,x,y,w,h,o,fill,stroke,sw,layer:lay,push,m,seed:sd});return true}
 if(skin==='glaze'){/* hand-painted tin-glaze tile: a brushed cobalt edge, a fine inner line, ochre dots pooled in the corners */
  const keep=S.wobble;S.wobble=Math.max(.22,keep);const d=wob(pts(k,x,y,w,h,o),sd);S.wobble=keep;
  push(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw*1.7)}" stroke-linejoin="round"/>`);
  const g=Math.max(.55,Math.min(1.4,m*.1));if(m>2*g+2){push(geo(k,x+g,y+g,w-2*g,h-2*g,scaledO(o,w,h,g),`fill="none" stroke="${stroke}" stroke-width="${r2(sw*.45)}" stroke-opacity=".85"`));
   if(RECTS.includes(k)&&m>=6){const r=Math.max(.22,Math.min(.55,m*.045)),q=g*.5+sw*.4;[[x+q,y+q],[x+w-q,y+q],[x+q,y+h-q],[x+w-q,y+h-q]].forEach(([cx,cy])=>push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="${S.accent}"/>`))}}
  return true}
 if(skin==='leaded'){/* stained glass: a heavy lead came around a tinted pane, with one short glint */
  push(geo(k,x,y,w,h,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(Math.max(.5,sw*2.6))}" stroke-linejoin="round"`));
  if(m>=5&&RECTS.includes(k)){/* glint: a pale highlight hugging the inside of the came's top-left corner, inside the padding text keeps */const i0=Math.max(.5,sw*2.6)/2+.35,a=Math.min(w,h)*.3;push(`<path d="M${r2(x+i0)} ${r2(y+i0+a)}V${r2(y+i0)}H${r2(x+i0+a)}" fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width="${r2(Math.max(.25,m*.03))}" stroke-linecap="round" stroke-linejoin="round"/>`)}
  return true}
 if(skin==='enamel'){/* vitreous enamel plate: a thick rounded rim, a fine inner rule and, on big plates, the four screw holes */
  const rr=RECTS.includes(k)?{}:o;push(geo(k,x,y,w,h,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(Math.max(.45,sw*2.1))}" stroke-linejoin="round"`));
  const g=Math.max(.65,sw*2.1+.35);if(m>2*g+2)push(geo(k,x+g,y+g,w-2*g,h-2*g,scaledO(rr,w,h,g),`fill="none" stroke="${stroke}" stroke-width="${r2(Math.max(.15,sw*.45))}"`));
  if(RECTS.includes(k)&&m>=13){const q=g*.5,r=Math.min(.45,m*.035);[[x+q+r,y+q+r],[x+w-q-r,y+q+r],[x+q+r,y+h-q-r],[x+w-q-r,y+h-q-r]].forEach(([cx,cy])=>push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="${S.paper}" stroke="${stroke}" stroke-width=".15"/>`))}
  return true}
 return false}

function frame2(L,sk,x,y,w,h,o,f,c,sw,ow,push,shadow){const m=Math.min(w,h),R=(xx,yy,ww,hh,a)=>`<rect x="${r2(xx)}" y="${r2(yy)}" width="${r2(Math.max(0,ww))}" height="${r2(Math.max(0,hh))}" ${a}/>`;
 if(EXT.frame[sk]){EXT.frame[sk].draw({L,x,y,w,h,o,fill:f,stroke:c,sw,ow,push,shadow,rect:R,m,seed:seedOf(x,y,w,h)});return true}
 if(sk==='survey'){/* map neatline: hairline outside, alternating ink/paper graduation band, firm inner line */
  shadow();const b=Math.max(.9,Math.min(1.6,m*.04)),st=5;push(R(x,y,w,h,`fill="${f}" stroke="${c}" stroke-width="${r2(sw*.5)}"`));let d='';
  const run=(x1,y1,len,hz)=>{for(let t=0,i=0;t<len-.01;t+=st,i++){if(i%2)continue;const l=Math.min(st,len-t);d+=hz?`M${r2(x1+t)} ${r2(y1)}h${r2(l)}v${r2(b)}h${r2(-l)}Z`:`M${r2(x1)} ${r2(y1+t)}v${r2(l)}h${r2(b)}v${r2(-l)}Z`}};
  run(x+b,y,w-2*b,true);run(x+b,y+h-b,w-2*b,true);run(x,y+b,h-2*b,false);run(x+w-b,y+b,h-2*b,false);
  push(`<path d="${d}" fill="${c}"/>`+R(x+b,y+b,w-2*b,h-2*b,`fill="none" stroke="${c}" stroke-width="${r2(ow*.75)}"`)+R(x,y,b,b,`fill="${c}"`)+R(x+w-b,y,b,b,`fill="${c}"`)+R(x,y+h-b,b,b,`fill="${c}"`)+R(x+w-b,y+h-b,b,b,`fill="${c}"`));return true}
 if(sk==='tile'){/* Talavera tile border: painted band of four-petal flowers between two lines, rosette quarters in the corners */
  shadow();const b=tileBand(w,h),r=b*.78;push(R(x,y,w,h,`rx=".6" fill="${f}" stroke="${c}" stroke-width="${r2(ow*1.05)}"`));
  if(m>2*b+4){push(R(x+b,y+b,w-2*b,h-2*b,`fill="none" stroke="${c}" stroke-width="${r2(sw*.7)}"`));let g='';const side=(x1,y1,len,hz)=>{const n=Math.max(1,Math.round(len/(b*1.9))),st=len/n;for(let i=0;i<n;i++){const t=st*(i+.5),cx=hz?x1+t:x1,cy=hz?y1:y1+t;g+=i%2?`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(b*.12)}" fill="${c}"/>`:petal4(cx,cy,r*.62,c,S.accent)}};
   side(x+b,y+b/2,w-2*b,true);side(x+b,y+h-b/2,w-2*b,true);side(x+b/2,y+b,h-2*b,false);side(x+w-b/2,y+b,h-2*b,false);
   [[x,y,0],[x+w,y,90],[x+w,y+h,180],[x,y+h,270]].forEach(([cx,cy,a])=>{const A=a*Math.PI/180,u=[Math.cos(A),Math.sin(A)],v=[-Math.sin(A),Math.cos(A)],P=(s,t)=>`${r2(cx+u[0]*s+v[0]*t)} ${r2(cy+u[1]*s+v[1]*t)}`;g+=`<path d="M${P(b*.18,b*.18)}L${P(b*.82,b*.18)}A${r2(b*.64)} ${r2(b*.64)} 0 0 1 ${P(b*.18,b*.82)}Z" fill="${c}"/><circle cx="${r2(cx+(u[0]+v[0])*b*.36)}" cy="${r2(cy+(u[1]+v[1])*b*.36)}" r="${r2(b*.13)}" fill="${S.accent}"/>`});push(g)}return true}
 if(sk==='loteria'){/* lotería card: a heavy black border, a white gap and a fine inner rule */
  shadow();const t=Math.max(.9,ow*1.15),g=t+.75;push(R(x,y,w,h,`fill="${f}"`)+`<path d="M${r2(x)} ${r2(y)}h${r2(w)}v${r2(h)}h${r2(-w)}ZM${r2(x+t)} ${r2(y+t)}v${r2(h-2*t)}h${r2(w-2*t)}v${r2(-(h-2*t))}Z" fill="${c}" fill-rule="evenodd"/>`+(m>2*g+2?R(x+g,y+g,w-2*g,h-2*g,`fill="none" stroke="${c}" stroke-width="${r2(Math.max(.18,sw*.45))}"`):''));return true}
 if(sk==='plaque'){/* enamel plaque: thick rounded rim, a fine inner rule, screw holes in the corners */
  shadow();const rr=Math.max(1.2,Math.min(4,m*.07)),t=Math.max(.6,ow*1.35),g=t*.5+.9;push(R(x,y,w,h,`rx="${r2(rr)}" fill="${f}" stroke="${c}" stroke-width="${r2(t)}"`)+(m>2*g+3?R(x+g,y+g,w-2*g,h-2*g,`rx="${r2(Math.max(.3,rr-g*.6))}" fill="none" stroke="${c}" stroke-width="${r2(Math.max(.15,sw*.5))}"`):''));
  if(m>=24){const q=g+1.6;[[x+q,y+q],[x+w-q,y+q],[x+q,y+h-q],[x+w-q,y+h-q]].forEach(([cx,cy])=>push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r=".55" fill="${S.paper}" stroke="${c}" stroke-width=".2"/><path d="M${r2(cx-.38)} ${r2(cy+.1)}L${r2(cx+.38)} ${r2(cy-.1)}" stroke="${c}" stroke-width=".14"/>`))}return true}
 if(sk==='perforated'){/* tear-off sheet: firm frame, a row of punched holes just inside the edge */
  shadow();push(R(x,y,w,h,`fill="${f}" stroke="${c}" stroke-width="${r2(ow)}"`));if(m>8){const q=1.05,st=1.7,r=.32;let d='';const run=(x1,y1,x2,y2)=>{const l=Math.hypot(x2-x1,y2-y1),n=Math.max(1,Math.floor(l/st));for(let i=0;i<=n;i++){const cx=x1+(x2-x1)*i/n,cy=y1+(y2-y1)*i/n;d+=`M${r2(cx+r)} ${r2(cy)}a${r} ${r} 0 1 0 ${r2(-2*r)} 0a${r} ${r} 0 1 0 ${r2(2*r)} 0`}};
   run(x+q,y+q,x+w-q,y+q);run(x+q,y+h-q,x+w-q,y+h-q);run(x+q,y+q+st,x+q,y+h-q-st);run(x+w-q,y+q+st,x+w-q,y+h-q-st);push(`<path d="${d}" fill="${mix(S.ink,.12,S.paper)}" stroke="${c}" stroke-width=".12"/>`)}return true}
 if(sk==='leaded'){/* stained-glass border: double lead came, the band between split into coloured panes */
  shadow();const b=Math.max(1.6,Math.min(3.2,m*.06)),cw=Math.max(.5,ow*1.1);let g='';const pal=[S.accent,S.palette[1],S.accent2,S.palette[2],S.palette[4]].filter(Boolean),pane=(x1,y1,ww,hh,i)=>{g+=R(x1,y1,ww,hh,`fill="${mix(pal[i%pal.length],.62,S.paper)}"`)};
  const seg=(x1,y1,len,hz,i0)=>{const n=Math.max(1,Math.round(len/12)),st=len/n;for(let i=0;i<n;i++){if(hz)pane(x1+i*st,y1,st,b,i+i0);else pane(x1,y1+i*st,b,st,i+i0)}let d='';for(let i=1;i<n;i++)d+=hz?`M${r2(x1+i*st)} ${r2(y1)}v${r2(b)}`:`M${r2(x1)} ${r2(y1+i*st)}h${r2(b)}`;return d};
  push(R(x,y,w,h,`fill="${f}"`));let cut=seg(x+b,y,w-2*b,true,0)+seg(x+b,y+h-b,w-2*b,true,1)+seg(x,y+b,h-2*b,false,1)+seg(x+w-b,y+b,h-2*b,false,0);[[x,y],[x+w-b,y],[x,y+h-b],[x+w-b,y+h-b]].forEach(([a,bq],i)=>pane(a,bq,b,b,i+1));
  cut+=`M${r2(x+b)} ${r2(y)}v${r2(b)}M${r2(x+w-b)} ${r2(y)}v${r2(b)}M${r2(x+b)} ${r2(y+h)}v${r2(-b)}M${r2(x+w-b)} ${r2(y+h)}v${r2(-b)}M${r2(x)} ${r2(y+b)}h${r2(b)}M${r2(x)} ${r2(y+h-b)}h${r2(b)}M${r2(x+w)} ${r2(y+b)}h${r2(-b)}M${r2(x+w)} ${r2(y+h-b)}h${r2(-b)}`;
  push(g+`<path d="${cut}" stroke="${c}" stroke-width="${r2(cw*.8)}"/>`+R(x,y,w,h,`fill="none" stroke="${c}" stroke-width="${r2(cw*1.3)}" stroke-linejoin="round"`)+R(x+b,y+b,w-2*b,h-2*b,`fill="none" stroke="${c}" stroke-width="${r2(cw)}"`));return true}
 return false}
function tileBand(w,h){return Math.max(2.2,Math.min(3.6,Math.min(w,h)*.08))}

/* contour lines from a smooth random terrain, traced with marching squares and chained into polylines */
function contourPaths(w,h,seed,step){const rnd=lcg(seed),hills=[];const n=3+Math.round((rnd()+.5)*3);for(let i=0;i<n;i++)hills.push([(rnd()+.5)*w,(rnd()+.5)*h,(.25+(rnd()+.5)*.45)*Math.min(w,h),(rnd()+.5)*.8+.6]);
 const F=(x,y)=>{let v=0;for(const [hx,hy,s,a] of hills)v+=a*Math.exp(-((x-hx)**2+(y-hy)**2)/(2*s*s));return v+.08*Math.sin(x*.05+y*.03)};
 const gs=step||2.5,nx=Math.ceil(w/gs)+1,ny=Math.ceil(h/gs)+1,G=[];let lo=1e9,hi=-1e9;for(let j=0;j<ny;j++){G.push([]);for(let i=0;i<nx;i++){const v=F(i*gs,j*gs);G[j].push(v);lo=Math.min(lo,v);hi=Math.max(hi,v)}}
 const levels=[],nl=22;for(let l=1;l<nl;l++)levels.push(lo+(hi-lo)*l/nl);
 return levels.map((lv,li)=>{const seg=[];for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=G[j][i],b=G[j][i+1],c=G[j+1][i+1],d=G[j+1][i],x=i*gs,y=j*gs;
   const e=[];const it=(p,q,va,vb)=>{const t=(lv-va)/(vb-va);return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]};
   const P=[[x,y],[x+gs,y],[x+gs,y+gs],[x,y+gs]],V=[a,b,c,d];for(let s=0;s<4;s++){const va=V[s],vb=V[(s+1)%4];if((va<lv)!==(vb<lv))e.push(it(P[s],P[(s+1)%4],va,vb))}
   if(e.length===2)seg.push(e);else if(e.length===4){seg.push([e[0],e[1]]);seg.push([e[2],e[3]])}}
  const key=p=>Math.round(p[0]*100)+','+Math.round(p[1]*100),adj=new Map();seg.forEach((s,i)=>s.forEach(p=>{const k=key(p);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(i)}));const used=new Uint8Array(seg.length);let d='';
  for(let i=0;i<seg.length;i++){if(used[i])continue;used[i]=1;let line=[seg[i][0],seg[i][1]];for(const dir of [1,0]){let cur=dir?line[line.length-1]:line[0];for(;;){const nb=(adj.get(key(cur))||[]).find(k=>!used[k]);if(nb===undefined)break;used[nb]=1;const s=seg[nb],nxt=key(s[0])===key(cur)?s[1]:s[0];if(dir)line.push(nxt);else line.unshift(nxt);cur=nxt}}
   d+='M'+line.map(p=>r2(p[0])+' '+r2(p[1])).join('L')}
  return{d,index:li%5===4}})}

function skinCell(L,skin,k,x,y,w,h,o,fill,stroke,sw,lay){if(skinCell2(L,skin,k,x,y,w,h,o,fill,stroke,sw,lay))return true;const P=()=>pts(k,x,y,w,h,o),sd=seedOf(x,y,w,h),push=v=>L[lay].push(v);
 if(skin==='sketch'){const keep=S.wobble;S.wobble=Math.max(.5,keep);const d1=wob(P(),sd),d2=wob(P(),sd+7919);S.wobble=keep;
  push(`<path d="${d1}" fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw*.9)}" stroke-linejoin="round" stroke-opacity=".9"/><path d="${d2}" fill="none" stroke="${stroke}" stroke-width="${r2(sw*.5)}" stroke-linejoin="round" stroke-opacity=".7"/>`);return true}
 if(skin==='stamp'){const d=rough(P(),sd,Math.max(.12,sw*.7),.55);push(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw*1.5)}" stroke-linejoin="round" stroke-dasharray="${r2(sw*7)} ${r2(sw*.45)} ${r2(sw*3)} ${r2(sw*.7)}"/>`);return true}
 if(skin==='inset'){push(geo(k,x,y,w,h,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="round"`));const g=Math.max(.35,sw*1.5);
  if(w>2*g+1&&h>2*g+1){DEFS.bev='<linearGradient id="bev" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".48" stop-color="#ffffff" stop-opacity="0"/><stop offset=".52" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".38"/></linearGradient>';push(geo(k,x+g,y+g,w-2*g,h-2*g,scaledO(o,w,h,g),`fill="none" stroke="url(#bev)" stroke-width="${r2(g*1.2)}" stroke-linejoin="round"`))}return true}
 if(skin==='brackets'&&!RECTS.includes(k)){push(geo(k,x,y,w,h,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw*.5)}" stroke-opacity=".35"`));const PP=pts(k,x,y,w,h,o);if(k!=='circle'&&PP.length<=12){let d='';PP.forEach((v,i)=>{const a=PP[(i+PP.length-1)%PP.length],b=PP[(i+1)%PP.length],t=.3,A=[v[0]+(a[0]-v[0])*t,v[1]+(a[1]-v[1])*t],B=[v[0]+(b[0]-v[0])*t,v[1]+(b[1]-v[1])*t];d+=`M${r2(A[0])} ${r2(A[1])}L${r2(v[0])} ${r2(v[1])}L${r2(B[0])} ${r2(B[1])}`});push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${r2(sw*1.6)}" stroke-linejoin="miter"/>`);return true}
 if(k!=='circle'){let per=0;PP.forEach((v,i)=>{const b=PP[(i+1)%PP.length];per+=Math.hypot(b[0]-v[0],b[1]-v[1])});const seg=per/8;push(`<path d="M${PP.map(q=>q.map(r2).join(' ')).join('L')}Z" fill="none" stroke="${stroke}" stroke-width="${r2(sw*1.6)}" stroke-dasharray="${r2(seg*.55)} ${r2(seg*.45)}"/>`);return true}
 if(k==='circle'){const cx=x+w/2,cy=y+h/2,r=w/2,A=a=>`${r2(cx+r*Math.cos(a))} ${r2(cy+r*Math.sin(a))}`;let d='';for(let q=0;q<4;q++){const a=q*Math.PI/2-Math.PI/4;d+=`M${A(a-.42)}A${r2(r)} ${r2(r)} 0 0 1 ${A(a+.42)}`}push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${r2(sw*1.6)}"/>`)}return true}
 if(skin==='brackets'){push(geo(k,x,y,w,h,o,`fill="${fill}" stroke="${stroke}" stroke-opacity=".3" stroke-width="${r2(sw*.5)}"`));const c=Math.min(w,h)*.24;
  push(`<path d="${[[x,y+c,x,y,x+c,y],[x+w-c,y,x+w,y,x+w,y+c],[x+w,y+h-c,x+w,y+h,x+w-c,y+h],[x+c,y+h,x,y+h,x,y+h-c]].map(q=>`M${r2(q[0])} ${r2(q[1])}L${r2(q[2])} ${r2(q[3])}L${r2(q[4])} ${r2(q[5])}`).join('')}" fill="none" stroke="${stroke}" stroke-width="${r2(sw*1.6)}" stroke-linecap="square"/>`);return true}
 if(skin==='header'&&RECTS.includes(k)){const rr=rrOf(k,w,h),hs=Math.max(1,h*.24);push(geo(k,x,y,w,h,o,`fill="${fill}"`));
  push(`<path d="M${r2(x)} ${r2(y+hs)}V${r2(y+rr)}Q${r2(x)} ${r2(y)} ${r2(x+rr)} ${r2(y)}H${r2(x+w-rr)}Q${r2(x+w)} ${r2(y)} ${r2(x+w)} ${r2(y+rr)}V${r2(y+hs)}Z" fill="${S.accent}"/>`);push(geo(k,x,y,w,h,o,`fill="none" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="round"`));return true}
 if(skin==='engraved'){push(geo(k,x,y,w,h,o,`fill="${fill}" stroke="${stroke}" stroke-width="${r2(sw)}" stroke-linejoin="round"`));const id='cl'+(sd>>>0).toString(36)+Math.round(w*10)+Math.round(h*10);DEFS[id]=`<clipPath id="${id}">${geo(k,x,y,w,h,o,'')}</clipPath>`;
  /* burin shading in the lower-right corner: kept to a corner triangle of 38% of the side so a value placed low-right (split cells, corner numbers) stays on clear ground */const st=Math.max(.42,sw*1.7),m=Math.min(w,h)*.38;let d='';for(let t=st;t<m;t+=st)d+=`M${r2(x+w-t)} ${r2(y+h)}L${r2(x+w)} ${r2(y+h-t)}`;for(let t=st;t<h*.9;t+=st*1.6)d+=`M${r2(x+w-.1)} ${r2(y+t)}l${r2(-Math.min(1.1,w*.12))} 0`;
  push(`<path d="${d}" stroke="${stroke}" stroke-width="${r2(sw*.45)}" clip-path="url(#${id})"/>`);return true}
 return false}
function frame(L,x,y,w,h,o={}){frameRaw(L,x,y,w,h,o);const sk=o.skin&&o.skin!=='auto'?o.skin:S.frameSkin,f=o.fill===undefined?surfaceFill():o.fill;
 if(S.crackle!=='none'&&!o.noFinish&&sk!=='plain'&&sk!=='none'&&f!=='none'){const g=frameInset(sk,w,h)-.5,iw=w-2*g,ih=h-2*g;if(iw>8&&ih>8){const ly=o.layer||'band',cid=clipFor('square',x+g,y+g,iw,ih,{});cracksIn(v=>L[ly].push(v),cid,x+g,y+g,iw,ih,seedOf(x,y,w,h))}}}
function frameRaw(L,x,y,w,h,o={}){const sk=o.skin&&o.skin!=='auto'?o.skin:S.frameSkin,ly=o.layer||'band',sw=S.sw,ow=sw*(o.weight||S.outer),c=o.stroke||S.ink,f=o.fill===undefined?surfaceFill():o.fill,push=v=>L[ly].push(v);bb(x,y,w,h);cb(x,y,w,h);
 const R=(xx,yy,ww,hh,a)=>`<rect x="${r2(xx)}" y="${r2(yy)}" width="${r2(Math.max(0,ww))}" height="${r2(Math.max(0,hh))}" ${a}/>`,sh=shCol(),shadow=(d,rx)=>{if(S.shadow==='long'&&(!o.noShadow||ly==='band')){L.shadow.push(longRect(x,y,w,h));return}if(S.shadow!=='none'&&S.shadow!=='long'&&!o.noShadow){L.shadow.push(d||R(x+S.sx,y+S.sy,w,h,`${rx?`rx="${r2(rx)}" `:''}fill="${sh}"`));bb(x+S.sx,y+S.sy,w,h)}};
 const sd=seedOf(x,y,w,h),m=Math.min(w,h);
 /* the draft look (PT_DRAFT in playtest.js): two loose pencil strokes round any frame, that do not quite meet */
 if(S.draft&&sk!=='none'){const P=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],st=`fill="none" stroke="${c}" stroke-width="${r2(Math.max(.18,ow*.5))}" stroke-linecap="round" stroke-linejoin="round"`;if(f!=='none')push(R(x,y,w,h,`fill="${f}"`));push(`<path d="${wob(P,sd)}" ${st}/><path d="${wob(P,sd+7919)}" ${st} opacity=".6"/>`);return}
 if(frame2(L,sk,x,y,w,h,o,f,c,sw,ow,push,shadow))return;
 if(sk==='none'){if(f!=='none')push(R(x,y,w,h,`fill="${f}"`));return}
 if(sk==='thickthin'){shadow();const g=ow*1.6+.8;push(R(x,y,w,h,`fill="${f}" stroke="${c}" stroke-width="${r2(ow*1.6)}"`)+(m>2*g+2?R(x+g,y+g,w-2*g,h-2*g,`fill="none" stroke="${c}" stroke-width="${r2(sw*.7)}"`):''));return}
 if(sk==='ornate'){shadow();const g=1.1,fs=Math.max(2.6,Math.min(8,m*.16)),Q=(sx,sy,ox,oy)=>{const M=(u,v)=>`${r2(ox+sx*u*fs)} ${r2(oy+sy*v*fs)}`;return`M${M(.12,1)}C${M(.12,.42)} ${M(.42,.12)} ${M(1,.12)}M${M(.34,1)}C${M(.34,.6)} ${M(.6,.34)} ${M(1,.34)}M${M(1,.12)}C${M(1.2,.12)} ${M(1.26,.3)} ${M(1.12,.42)}M${M(.12,1)}C${M(.12,1.2)} ${M(.3,1.26)} ${M(.42,1.12)}`};
  push(R(x,y,w,h,`fill="${f}" stroke="${c}" stroke-width="${r2(ow)}"`));const ix=x+g,iy=y+g,iw=w-2*g,ih=h-2*g;
  push(`<path d="M${r2(ix+fs)} ${r2(iy)}H${r2(ix+iw-fs)}M${r2(ix+fs)} ${r2(iy+ih)}H${r2(ix+iw-fs)}M${r2(ix)} ${r2(iy+fs)}V${r2(iy+ih-fs)}M${r2(ix+iw)} ${r2(iy+fs)}V${r2(iy+ih-fs)}" stroke="${c}" stroke-width="${r2(sw*.6)}"/>`);
  push(`<path d="${Q(1,1,ix,iy)+Q(-1,1,ix+iw,iy)+Q(1,-1,ix,iy+ih)+Q(-1,-1,ix+iw,iy+ih)}" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(.25,sw*.9))}" stroke-linecap="round"/>`+[[1,1,ix,iy],[-1,1,ix+iw,iy],[1,-1,ix,iy+ih],[-1,-1,ix+iw,iy+ih]].map(([a,b,ox,oy])=>`<circle cx="${r2(ox+a*.62*fs)}" cy="${r2(oy+b*.62*fs)}" r="${r2(fs*.09)}" fill="${S.accent}"/>`).join(''));return}
 if(sk==='deco'){const n=Math.max(1.4,Math.min(5,m*.08)),dp=(X,Y,W,H,N)=>[[X+N,Y],[X+W-N,Y],[X+W-N,Y+N],[X+W,Y+N],[X+W,Y+H-N],[X+W-N,Y+H-N],[X+W-N,Y+H],[X+N,Y+H],[X+N,Y+H-N],[X,Y+H-N],[X,Y+N],[X+N,Y+N]].map(q=>q.map(r2).join(',')).join(' '),g=1.2;
  shadow(`<polygon points="${dp(x+S.sx,y+S.sy,w,h,n)}" fill="${sh}"/>`);push(`<polygon points="${dp(x,y,w,h,n)}" fill="${f}" stroke="${c}" stroke-width="${r2(ow)}" stroke-linejoin="miter"/>`);if(m>2*g+2*n)push(`<polygon points="${dp(x+g,y+g,w-2*g,h-2*g,n)}" fill="none" stroke="${S.accent}" stroke-width="${r2(sw*.6)}"/>`);
  const dm=Math.min(2.4,n*.9);[[x+w/2,y],[x+w/2,y+h]].forEach(([cx,cy])=>push(`<polygon points="${r2(cx)},${r2(cy-dm)} ${r2(cx+dm)},${r2(cy)} ${r2(cx)},${r2(cy+dm)} ${r2(cx-dm)},${r2(cy)}" fill="${S.accent}" stroke="${c}" stroke-width="${r2(sw*.5)}"/>`));return}
 if(sk==='registration'){push(R(x,y,w,h,`fill="${f}" stroke="${c}" stroke-width="${r2(sw*.7)}"`));let t='';for(let v=5;v<w-1;v+=5)t+=`M${r2(x+v)} ${r2(y)}v${v%25?.9:1.8}M${r2(x+v)} ${r2(y+h)}v${v%25?-.9:-1.8}`;for(let v=5;v<h-1;v+=5)t+=`M${r2(x)} ${r2(y+v)}h${v%25?.9:1.8}M${r2(x+w)} ${r2(y+v)}h${v%25?-.9:-1.8}`;
  push(`<path d="${t}" stroke="${c}" stroke-width="${r2(sw*.5)}"/>`);const r=1.1,d=2.2;[[x-d,y-d],[x+w+d,y-d],[x-d,y+h+d],[x+w+d,y+h+d]].forEach(([cx,cy])=>{push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r}" fill="none" stroke="${c}" stroke-width="${r2(sw*.5)}"/><path d="M${r2(cx-r*1.7)} ${r2(cy)}h${r2(r*3.4)}M${r2(cx)} ${r2(cy-r*1.7)}v${r2(r*3.4)}" stroke="${c}" stroke-width="${r2(sw*.5)}"/>`);bb(cx-2,cy-2,4,4)});return}
 if(sk==='stitched'){const rr=Math.min(4,S.radius*2+1.2),g=1.4;shadow(null,rr);push(R(x,y,w,h,`rx="${r2(rr)}" fill="${f}" stroke="${c}" stroke-width="${r2(ow)}"`)+(m>2*g+1?R(x+g,y+g,w-2*g,h-2*g,`rx="${r2(Math.max(0,rr-g*.7))}" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(.2,sw*.9))}" stroke-dasharray="1.2 .8" stroke-linecap="round"`):''));return}
 if(sk==='torn'){const d=rough([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],sd,.7,1.25);L.shadow.push(`<path d="${d}" fill="${S.ink}" fill-opacity=".16" transform="translate(.7 .9)"/>`);bb(x,y,w+1,h+1);push(`<path d="${d}" fill="${f==='none'?S.paper:f}" stroke="${c}" stroke-width="${r2(sw*.55)}" stroke-linejoin="round"/>`);return}
 if(sk==='riveted'){shadow();const g=1.6;push(R(x,y,w,h,`rx="1" fill="${f}" stroke="${c}" stroke-width="${r2(ow*1.4)}"`)+(m>2*g+2?R(x+g,y+g,w-2*g,h-2*g,`fill="none" stroke="${c}" stroke-width="${r2(sw*.55)}"`):''));
  const rv=[];const along=(x1,y1,x2,y2)=>{const L2=Math.hypot(x2-x1,y2-y1),n=Math.max(1,Math.round(L2/18));for(let i=0;i<=n;i++)rv.push([x1+(x2-x1)*i/n,y1+(y2-y1)*i/n])};const q=g*.5;along(x+q,y+q,x+w-q,y+q);along(x+q,y+h-q,x+w-q,y+h-q);along(x+q,y+q,x+q,y+h-q);along(x+w-q,y+q,x+w-q,y+h-q);
  push([...new Set(rv.map(v=>v.map(r2).join(',')))].map(v=>{const [cx,cy]=v.split(',').map(Number);return`<circle cx="${cx}" cy="${cy}" r=".55" fill="${mix(S.ink,.35,S.paper)}" stroke="${c}" stroke-width=".15"/><circle cx="${r2(cx-.15)}" cy="${r2(cy-.15)}" r=".18" fill="#ffffff" fill-opacity=".8"/>`}).join(''));return}
 if(sk==='hazard'){const b=Math.max(1.6,Math.min(3.2,m*.06)),id='hz'+S.accent.slice(1)+S.ink.slice(1);DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="3" height="3" patternTransform="rotate(45)"><rect width="3" height="3" fill="${S.accent}"/><rect width="1.5" height="3" fill="${S.ink}"/></pattern>`;
  shadow();push(R(x,y,w,h,`fill="url(#${id})" stroke="${c}" stroke-width="${r2(ow)}"`)+R(x+b,y+b,w-2*b,h-2*b,`fill="${f==='none'?S.paper:f}" stroke="${c}" stroke-width="${r2(sw*.8)}"`));return}
 if(sk==='brush'){const rnd=lcg(sd),o2=[],i2=[];const edge=(x1,y1,x2,y2,nx,ny)=>{const L2=Math.hypot(x2-x1,y2-y1),n=Math.max(2,Math.ceil(L2/1.6));for(let i=0;i<n;i++){const t=i/n,wv=ow*(1.3+1.4*(rnd()+.5)),px=x1+(x2-x1)*t,py=y1+(y2-y1)*t;o2.push([px+nx*wv*.55,py+ny*wv*.55]);i2.push([px-nx*wv*.45,py-ny*wv*.45])}};
  edge(x,y,x+w,y,0,-1);edge(x+w,y,x+w,y+h,1,0);edge(x+w,y+h,x,y+h,0,1);edge(x,y+h,x,y,-1,0);shadow();if(f!=='none')push(R(x,y,w,h,`fill="${f}"`));
  push(`<path d="M${o2.map(q=>q.map(r2).join(' ')).join('L')}ZM${i2.reverse().map(q=>q.map(r2).join(' ')).join('L')}Z" fill="${c}" fill-rule="evenodd"/>`);return}
 if(sk==='pixel'){const q=Math.max(.8,Math.min(1.8,m*.035));if(S.shadow!=='none'&&!o.noShadow)L.shadow.push(R(x+q,y+q,w,h,`fill="${sh}"`));if(f!=='none')push(R(x+q,y+q,w-2*q,h-2*q,`fill="${f}"`));
  push(`<path d="M${r2(x+q)} ${r2(y)}h${r2(w-2*q)}v${r2(q)}h${r2(-(w-2*q))}ZM${r2(x+q)} ${r2(y+h-q)}h${r2(w-2*q)}v${r2(q)}h${r2(-(w-2*q))}ZM${r2(x)} ${r2(y+q)}h${r2(q)}v${r2(h-2*q)}h${r2(-q)}ZM${r2(x+w-q)} ${r2(y+q)}h${r2(q)}v${r2(h-2*q)}h${r2(-q)}ZM${r2(x+q)} ${r2(y+q)}h${r2(q)}v${r2(q)}h${r2(-q)}ZM${r2(x+w-2*q)} ${r2(y+q)}h${r2(q)}v${r2(q)}h${r2(-q)}ZM${r2(x+q)} ${r2(y+h-2*q)}h${r2(q)}v${r2(q)}h${r2(-q)}ZM${r2(x+w-2*q)} ${r2(y+h-2*q)}h${r2(q)}v${r2(q)}h${r2(-q)}Z" fill="${c}"/>`);return}
 if(sk==='bracket'){if(f!=='none')push(R(x,y,w,h,`fill="${f}"`));const cl=Math.max(2.5,Math.min(10,m*.14));push(`<path d="M${r2(x)} ${r2(y+cl)}V${r2(y)}H${r2(x+cl)}M${r2(x+w-cl)} ${r2(y)}H${r2(x+w)}V${r2(y+cl)}M${r2(x+w)} ${r2(y+h-cl)}V${r2(y+h)}H${r2(x+w-cl)}M${r2(x+cl)} ${r2(y+h)}H${r2(x)}V${r2(y+h-cl)}" fill="none" stroke="${c}" stroke-width="${r2(ow*1.3)}" stroke-linecap="square"/>`);return}
 shadow(null,Math.min(4,S.radius*1.5));if(finOn()&&!o.noFinish){withR(Math.min(4,S.radius*1.5),()=>finishShape(L,ly,'square',x,y,w,h,{},f,c,ow,false));return}push(R(x,y,w,h,`rx="${r2(Math.min(4,S.radius*1.5))}" fill="${f}" stroke="${c}" stroke-width="${r2(ow)}"`))}
const FRAME_INSET={plain:.8,thickthin:2.8,ornate:3.2,deco:3.6,registration:.8,stitched:2.2,torn:1.2,riveted:3,hazard:3.6,brush:1.8,pixel:2.2,bracket:.8,survey:2.5,tile:4.4,loteria:2.6,perforated:1.9,leaded:3.6,plaque:2.4,none:0};
const MINOR_OK=['thickthin','stitched','torn','brush','pixel','bracket','loteria','perforated','plaque','none'];
function minorSkin(){return MINOR_OK.includes(S.frameSkin)?S.frameSkin:'plain'}
function frameInset(sk,w,h,ctx){if(EXT.frame[sk]&&EXT.frame[sk].inset)return Math.max(0,+EXT.frame[sk].inset(w||40,h||40,ctx||{})||0);const b=FRAME_INSET[sk]??.8;if(sk==='tile'&&w>0)return tileBand(w,h)+.9;if(sk==='survey'&&w>0)return Math.max(.9,Math.min(1.6,Math.min(w,h)*.04))+.9;return sk==='ornate'&&w>0?Math.max(b,Math.max(2.6,Math.min(8,Math.min(w,h)*.16))+1.1):b}
const FRAME_DECOR=['thickthin','ornate','deco','registration','stitched','torn','riveted','hazard','brush','loteria','perforated','plaque'];
function decoMargin(w,h){const sk=minorSkin();if(EXT.frame[sk]&&EXT.frame[sk].decoMargin)return Math.max(0,+EXT.frame[sk].decoMargin(w,h)||0);return FRAME_DECOR.includes(sk)?(sk==='hazard'?Math.max(1.6,Math.min(3.2,Math.min(w,h)*.06))+.6:sk==='thickthin'||sk==='riveted'||sk==='ornate'?2.2:1.4):0}
function decoFrame(L,x,y,w,h,o={}){const sk=minorSkin();if(FRAME_DECOR.includes(sk)){const m=decoMargin(w,h);frame(L,x-m,y-m,w+2*m,h+2*m,{layer:o.layer||'band',skin:sk});return true}return false}
/* label treatments: returns centre x and foreground colour */
const OUTLINE_TABS=['boxed','stamp','rules','underline','none'];
function tabShape(L,kind,x,y,w,h,o={}){const a=h*.35,ly=o.layer||'cells',fg=OUTLINE_TABS.includes(kind)?S.accent:onColor(o.fill&&o.fill!=='none'?o.fill:S.accent),P={tab:[[0,0],[w-a,0],[w,h/2],[w-a,h],[0,h]],arrow:[[0,0],[w-a,0],[w,h/2],[w-a,h],[0,h],[a*.6,h/2]],flag:[[0,0],[w,0],[w-a,h/2],[w,h],[0,h]],ribbon:[[0,0],[w,0],[w-a*.5,h/2],[w,h],[0,h],[a*.5,h/2]],plain:[[0,0],[w,0],[w,h],[0,h]]};
 bb(x,y,w,h);
 if(kind==='pill')shp(L,'pill',x,y,w,h,{...o,single:true,plain:true});
 else if(kind==='circle'){const d=Math.max(w,h);shp(L,'circle',x+(w-d)/2,y+(h-d)/2,d,d,{...o,single:true,plain:true})}
 else if(kind==='boxed')L[ly].push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${S.paper}" stroke="${S.accent}" stroke-width="${r2(S.sw*1.2)}"/>`);
 else if(kind==='stamp'){const sd=seedOf(x,y,w,h),d1=rough([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],sd,.18,.6),g=Math.min(.8,h*.1),d2=rough([[x+g,y+g],[x+w-g,y+g],[x+w-g,y+h-g],[x+g,y+h-g]],sd+3,.15,.6);/* a stamp is struck slightly askew; on a long tab the tilt is limited so its corners dip at most an eighth of its height, never into what sits below */const ang=Math.min(3,Math.asin(Math.min(1,h*.12/Math.max(.1,w/2)))*180/Math.PI);L[ly].push(`<g transform="rotate(${r2(-ang)} ${r2(x+w/2)} ${r2(y+h/2)})"><path d="${d1}" fill="${S.paper}" stroke="${S.accent}" stroke-width="${r2(S.sw*1.5)}"/><path d="${d2}" fill="none" stroke="${S.accent}" stroke-width="${r2(S.sw*.6)}"/></g>`)}
 else if(kind==='rules'){const yy=r2(y+h/2);L[ly].push(`<path d="M${r2(x)} ${yy}H${r2(x+h*1.1)}M${r2(x+w-h*1.1)} ${yy}H${r2(x+w)}" stroke="${S.accent}" stroke-width="${r2(S.sw*1.3)}"/><path d="M${r2(x)} ${r2(y+h/2+.7)}H${r2(x+h*1.1)}M${r2(x+w-h*1.1)} ${r2(y+h/2+.7)}H${r2(x+w)}" stroke="${S.accent}" stroke-width="${r2(S.sw*.5)}"/>`)}
 else if(kind==='enamel'){const rr=Math.min(h*.32,1.6),g=Math.max(.35,h*.09),col=o.fill&&o.fill!=='none'?o.fill:S.accent;L[ly].push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rr)}" fill="${col}"/><rect x="${r2(x+g)}" y="${r2(y+g)}" width="${r2(w-2*g)}" height="${r2(h-2*g)}" rx="${r2(Math.max(0,rr-g*.6))}" fill="none" stroke="${onColor(col)}" stroke-width="${r2(Math.max(.14,h*.035))}"/>`)}
 else if(kind==='tag'){const col=o.fill&&o.fill!=='none'?o.fill:S.accent,c=h*.3,er=h*.14;L[ly].push(`<path d="M${r2(x+c)} ${r2(y)}H${r2(x+w)}V${r2(y+h)}H${r2(x+c)}L${r2(x)} ${r2(y+h-c)}V${r2(y+c)}Z" fill="${col}"/><circle cx="${r2(x+c*1.05)}" cy="${r2(y+h/2)}" r="${r2(er)}" fill="${S.paper}" stroke="${onColor(col)}" stroke-width="${r2(Math.max(.12,h*.03))}"/>`)}
 else if(kind==='underline')L[ly].push(`<rect x="${r2(x)}" y="${r2(y+h*.84)}" width="${r2(w)}" height="${r2(Math.max(.35,h*.12))}" fill="${S.accent}"/>`);
 else if(EXT.tab[kind])EXT.tab[kind].draw({L,x,y,w,h,o,layer:ly,push:v=>L[ly].push(v),fg,seed:seedOf(x,y,w,h)});
 else if(kind!=='none')shp(L,'custom',x,y,w,h,{...o,pts:P[kind]||P.plain,single:true,plain:true});
 const t0=kind==='arrow'?a*.6:kind==='ribbon'?a*.5:kind==='tag'?h*.5:0,t1=['tab','arrow','flag'].includes(kind)?w-a:kind==='ribbon'?w-a*.5:w;return{cx:x+(t0+t1)/2,fg}}

const PIP={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.27,.27],[.5,.5],[.73,.73]],4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],5:[[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]],6:[[.27,.25],[.73,.25],[.27,.5],[.73,.5],[.27,.75],[.73,.75]]};
/* Grid references, after VASSAL's Grid Numbering: each axis numeric or alphabetic, a starting number (A is 0), a minimum
   number of digits, counting up or down; the column or the row first; a separator between them; and on hex grids, staggered
   columns that start one higher. Draftboard's letters run A-Z, AA, AB (as spreadsheets do); VASSAL's run AA, BB. */
const NUM_KEYS=['numCols','numRows','numColStart','numRowStart','numZeros','numColDesc','numRowDesc','numOrder','numSep','numOddHigher'];
function gridRef(c,r,P,o={}){const C=o.C||1,R=o.R||1,ci=P.numColDesc?C-1-c:c,ri0=P.numRowDesc?R-1-r:r,ri=ri0+(o.staggered&&P.numOddHigher?1:0),z=Math.max(1,+P.numZeros||1);
 const ax=(i,kind,start)=>{const n=(+start||0)+i;return kind==='alpha'?colName(Math.max(0,n)):String(n).padStart(z,'0')};
 const col=ax(ci,P.numCols,P.numColStart),row=ax(ri,P.numRows,P.numRowStart),sep=P.numSep==null?'':String(P.numSep);return{col,row,ref:P.numOrder==='row'?row+sep+col:col+sep+row}}
const colName=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
const parseCells=s=>String(s||'').toUpperCase().split(/[\s,;]+/).map(t=>t.match(/^([A-Z]+)(\d+)$/)).filter(Boolean).map(m=>{let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return[c-1,+m[2]-1]});
const parseMap=s=>{const m={};String(s||'').split(/[,;]+/).forEach(t=>{const i=t.indexOf(':');if(i>0){const v=t.slice(i+1).trim();posList(t.slice(0,i)).forEach(k=>{if(k>0)m[k-1]=v})}});return m};
const list=s=>String(s??'').split(',').map(t=>t.trim());
/* cells: whitespace-separated, or '|'-separated when a row has a '|' (so a cell can hold a phrase) */
const matrix=s=>String(s||'').split('\n').map(r=>r.trim()?(r.includes('|')?r.split('|').map(c=>c.trim()):r.trim().split(/\s+/)):[]);

/* ---------- builders ---------- */
const lay=()=>({bleed:[],shadow:[],band:[],terrain:[],tpattern:[],hexgrid:[],hexsides:[],routes:[],cells:[],art:[],lines:[],marks:[],connectors:[],caps:[],symbols:[],text:[],die:[],crease:[],perf:[],kiss:[],guides:[]});
const B={};
function face(L,x,y,s,spec,mode){ // die-face content
 const t=String(spec??'').trim();if(!t||t==='-')return;
 if(/^i:/.test(t)){icon(L,t.slice(2),x+s/2,y+s/2,s*.58);return}
 if(/^r:/.test(t)){routeArt(L,x,y,s,routeTok(t.slice(2)));return}
 if(/^[as]:|^~/.test(t)){cell(L,t,x,y,s,s,s*.42);return}
 if(/^n:/.test(t)||(mode==='number'&&/^\d+$/.test(t))||!/^[1-6]$/.test(t)){txt(L,t.replace(/^n:/,''),x+s/2,y+s/2,s*.42);return}
 PIP[t].forEach(([a,b])=>L.marks.push(`<circle cx="${r2(x+a*s)}" cy="${r2(y+b*s)}" r="${r2(s*.085)}" fill="${S.ink}"/>`))}
B.box=p=>{const L=lay();shp(L,p.shape,0,0,p.w,p.h);const cy=p.shape==='shield'||p.shape==='heart'?p.h*.42:p.h/2;
 if(p.content==='value')txt(L,p.value,p.w/2,cy,p.size);
 if(p.content==='faint')txt(L,p.value,p.w/2,cy,p.size,{color:faint(),weight:500});
 if(p.content==='corner'){const q=cornerSpot(p.shape,0,0,p.w,p.h,p.size*.45,'tl');txt(L,p.value,q.x,q.y,q.cap,{anchor:'start',color:q.color||undefined})}
 if(p.content==='below')txt(L,p.value,p.w/2,p.h+1.2+dropPad()+p.size*.35,p.size*.7,{weight:600});
 if(p.content==='icon')icon(L,p.icon,p.w/2,cy,Math.min(p.w,p.h)*.6,{color:p.iconColor==='accent'?S.accent:S.ink});
 if(p.content==='split')splitCell(L,p.value+'/'+(p.value2||''),0,0,p.w,p.h,p.shape,p.size);
 if(p.content==='slot'){const g=Math.min(p.w,p.h)*.22;L.marks.push(`<rect x="${r2(g)}" y="${r2(g)}" width="${r2(p.w-2*g)}" height="${r2(p.h-2*g)}" fill="none" stroke="${faint()}" stroke-width="${r2(S.sw*.6)}" stroke-dasharray="${r2(S.sw*1.6)} ${r2(S.sw*1.6)}"/>`);bb(0,0,p.w,p.h)}
 return L};
B.track=p=>{const L=lay(),n=Math.max(1,Math.min(200,p.count|0)),bw=+p.boxW,bh=+p.boxH,g=+p.gap,per=p.perRow>0?Math.min(p.perRow|0,n):n,V=vals(p.values,n),ms=Math.min(bw,bh)*.46,TS=+p.textSize>0?+p.textSize:Math.min(bw,bh)*.42;
 const MK=parseMap(p.marks);idxSet(p.bonusAt).forEach(i=>{if(!(i in MK))MK[i]=p.bonusMark==='icon'?'a:'+p.bonusIcon:p.bonusMark==='star'?'*':p.bonusText});
 const bsp=Object.keys(MK).length&&p.bonusPos!=='corner'?ms+1.4:0,AV=vals(p.above,n),acap=Math.max(1.4,TS*.55),aH=AV.some(Boolean)?acap+1.4+(AV.some(v=>/[gjpqy,]/.test(v))?acap*.3:0):0,RL=list(p.relations),hasRel=RL.some(Boolean);
 const capW=p.startCap==='label'?Math.max(bh,textW(p.startLabel,TS*.75,'label')+4+(['tab','arrow','flag','ribbon'].includes(S.tab)?bh*.35:0)):p.startCap==='arrow'?bh*.55:p.startCap==='icon'?bh:0,x0=capW?capW+g:0;
 const cont=p.container==='auto'||!p.container?S.container:p.container,mk=cont==='frame'?minorSkin():'plain',P=cont==='band'?+p.bandPad:cont==='frame'?padFor(mk,x0+per*(bw+g)+(p.endCap==='none'?0:p.endCap==='total'?bw*1.6:bh),bh+bsp+aH,+p.bandPad+(FRAME_DECOR.includes(mk)&&!EXT.frame[mk]?frameInset(mk)*.5:0)):0,[dx,dy]=cont==='band'||cont==='frame'?dropOf():[0,0];
 /* rows in containers of their own stand at least 1.6 mm apart, whatever the frame takes */
 const rowGap=P?Math.max(+p.rowGap,2*P+dy+S.sw*S.outer+1.6):+p.rowGap;
 const colX=c=>x0+c*(bw+g)+(p.groupEvery>0?Math.floor(c/p.groupEvery)*p.groupGap:0),rowY=r=>aH+(p.bonusPos==='above'?bsp:0)+r*(bh+rowGap+bsp+aH);
 const pos=i=>{const r=Math.floor(i/per);let c=i%per;const rev=!!(p.serpentine&&r%2);if(rev)c=per-1-c;return{r,c,x:colX(c),y:rowY(r),rev}};
 const rows=Math.ceil(n/per),rowEnd=colX(per-1)+bw,endW=p.endCap==='none'?0:p.endCap==='total'?bw*1.6:bh;
 const innerR=p.startCap==='label'&&!['pill','circle','rules','underline','none'].includes(S.tab)?0:RECTS.includes(p.shape)?rrOf(p.shape,bw,bh):Math.min(bw,bh)*.3;
 if(P)for(let r=0;r<rows;r++){const y=rowY(r)-P-(p.bonusPos==='above'?bsp:0)-aH,W=rowEnd+(endW?g+endW:0)+2*P+dx,Hc=bh+bsp+aH+2*P+dy;
  if(cont==='band')withR(nestR(Math.max(S.radius,Math.min(W,Hc)*.22),P,innerR),()=>shp(L,'square',-P,y,W,Hc,{fill:mix(S.accent,.13),stroke:S.accent,layer:'band',single:true,noShadow:true}));
  else frame(L,-P,y,W,Hc,{layer:'band',noShadow:true,skin:mk,weight:mk==='plain'?Math.max(1,S.outer*.6):undefined})}
 for(let r=0;r<rows;r++){const y=rowY(r),rev=p.serpentine&&r%2;
  /* the start label is part of the track's body with or without a frame round it, so layouts line up the same edge */if(capW&&(!rev||p.startCap==='arrow'))cb(0,y,capW,bh);
  if(p.startCap==='label'&&!rev){const t=tabShape(L,S.tab==='rules'||S.tab==='underline'?'none':S.tab,0,y,capW,bh,{fill:S.accent,stroke:S.accent,layer:'caps'});txt(L,p.startLabel,t.cx,y+bh/2,TS*.75,{color:t.fg,role:'label'})}
  if(p.startCap==='icon'&&!rev)icon(L,p.capIcon,capW/2,y+bh/2,bh*.8,{color:S.accent,layer:'caps'});
  if(p.startCap==='arrow'){const a=capW;L.caps.push(geo('custom',0,y+bh*.15,a,bh*.7,{pts:rev?[[a,0],[0,bh*.35],[a,bh*.7]]:[[0,0],[a,bh*.35],[0,bh*.7]]},`fill="${S.accent}"`));bb(0,y,a,bh)}}
 const BS=parseMap(p.boxShapes),ks0=i=>BS[i]&&SHAPES.includes(BS[i])?BS[i]:p.shape;
 for(let i=0;i<n;i++){const P=pos(i),ks=ks0(i);SPACES.push([P.x,P.y,bw,bh,'']);shp(L,ks,P.x,P.y,bw,bh);const cy=P.y+bh/2;
  {/* a number of two figures or more moves away from a bonus in the corner */const q=p.bonusPos==='corner'&&i in MK&&String(V[i]||'').length>1?ms*.16:0;cell(L,V[i],P.x-q,P.y+q,bw,bh,TS,{style:p.valueStyle,shape:ks})}
  if(AV[i]){/* a word above a box (a month, a phase) keeps its descenders clear of the box */const dsc=/[gjpqy,]/.test(AV[i])?acap*.3:0;txt(L,AV[i],P.x+bw/2,P.y-(p.bonusPos==='above'?bsp:0)-1-dsc-acap/2,acap,{weight:700,maxW:bw+g*.8})}
  if(i in MK){const tok=MK[i];let mx=P.x+bw/2,my=p.bonusPos==='above'?P.y-.9-ms/2:P.y+bh+.9+ms/2,d=ms;if(p.bonusPos==='corner'){d=ms*.64;const e=d*.58+S.sw+.35+Math.max(skinInset(Math.min(bw,bh))*.5,RECTS.includes(ks0(i))?cornerCut(rrOf(ks0(i),bw,bh))*.35:0);mx=P.x+bw-e;my=P.y+e}
   if(tok==='*')star(L,mx,my,d*1.15);else if(/^[ia]:/.test(tok))icon(L,tok.slice(2),mx,my,d*1.05,{color:tok[0]==='a'?S.accent:S.ink});else badgeMark(L,['star','icon'].includes(p.bonusMark)?'circle':p.bonusMark,mx,my,d,tok)}
  if(i<n-1){const Q=pos(i+1);if(Q.r===P.r){const lx=Math.min(P.x,Q.x)+bw,rx=Math.max(P.x,Q.x),rel=hasRel?(RL.length===1?RL[0]:RL[i]):'';
    if(rel)relMark(L,rel,(lx+rx)/2,cy,rx-lx,bh);else if(p.connector!=='none')conn(L,p.connector,lx,rx,cy,Q.x>P.x?1:-1,P.y,bh)}
   else if(p.serpentine&&p.connector!=='none'&&p.connector!=='fence')vconn(L,p.connector,P.x+bw/2,P.y+bh+(p.bonusPos==='below'?bsp:0),Q.y-(p.bonusPos==='above'?bsp:0)-aH)}}
 if(endW){const P=pos(n-1),y=P.y,ex=P.rev?P.x-g-endW:P.x+bw+g;
  if(p.endCap==='lock')padlock(L,ex+endW/2,y+bh/2,Math.min(endW,bh));
  else if(p.endCap==='star')star(L,ex+endW/2,y+bh/2,Math.min(endW,bh)*.95,{layer:'caps'});
  else if(p.endCap==='flag'){const a=endW,h=bh;L.caps.push(geo('custom',ex,y,a,h,{pts:[[0,0],[a,0],[a*.7,h/2],[a,h],[0,h]]},`fill="${S.accent}" stroke="${S.ink}" stroke-width="${r2(S.sw)}" stroke-linejoin="round"`));bb(ex,y,a,h)}
  else{shp(L,p.shape,ex,y,endW,bh,{sw:1.8});if(p.endLabel){const lc=Math.max(1.2,Math.min(bh*.22,TS*.42));{const q=cornerSpot(p.shape||'square',ex,y,endW,bh,lc,'tl');paneDo(()=>txt(L,p.endLabel,q.x+S.sw,q.y,q.cap,{anchor:'start',color:q.color||faint(),role:'label',maxW:endW*.7}))}}}}
 return L};
const OPS=new Set(['+','−','-','×','x','*','÷','=','≤','≥','<','>','≠','<=','>=']);
const opW=(op,cap)=>(OPS.has(op)?cap*.8:Math.max(textW(op,cap),cap*.7))+cap*.4+dropPad();
function opMark(L,op,cx,cy,cap,o={}){if(!OPS.has(op))return txt(L,op,cx,cy,cap,o);const lay=L[o.layer||'text'],w=cap*.8,h=cap*.8,sw=r2(Math.max(S.sw*1.3,cap*(S.weight>=700?.15:S.weight>=500?.12:.1))),c=o.color||S.ink;bb(cx-w/2,cy-h/2,w,h);
 const A=`fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="${S.cellSkin==='pixel'?'square':'round'}" stroke-linejoin="round"`,P=(...seg)=>lay.push(`<path d="${seg.map(q=>'M'+q.map(v=>v.map(r2).join(' ')).join('L')).join('')}" ${A}/>`);
 const l=cx-w/2,r=cx+w/2,t=cy-h/2,b=cy+h/2;
 if(op==='+')P([[l,cy],[r,cy]],[[cx,t],[cx,b]]);
 else if(op==='−'||op==='-')P([[l,cy],[r,cy]]);
 else if(op==='×'||op==='x'||op==='*'){const k=w*.36;P([[cx-k,cy-k],[cx+k,cy+k]],[[cx+k,cy-k],[cx-k,cy+k]])}
 else if(op==='÷'){P([[l,cy],[r,cy]]);lay.push(`<circle cx="${r2(cx)}" cy="${r2(cy-h*.36)}" r="${r2(+sw*.75)}" fill="${c}"/><circle cx="${r2(cx)}" cy="${r2(cy+h*.36)}" r="${r2(+sw*.75)}" fill="${c}"/>`)}
 else if(op==='=')P([[l,cy-h*.2],[r,cy-h*.2]],[[l,cy+h*.2],[r,cy+h*.2]]);
 else if(op==='≠')P([[l,cy-h*.2],[r,cy-h*.2]],[[l,cy+h*.2],[r,cy+h*.2]],[[cx+w*.25,t],[cx-w*.25,b]]);
 else if(op==='<')P([[r,t+h*.1],[l,cy],[r,b-h*.1]]);
 else if(op==='>')P([[l,t+h*.1],[r,cy],[l,b-h*.1]]);
 else if(op==='≤'||op==='<=')P([[r,t],[l,cy-h*.15],[r,cy+h*.3]],[[l,b],[r,b]]);
 else if(op==='≥'||op==='>=')P([[l,t],[r,cy-h*.15],[l,cy+h*.3]],[[l,b],[r,b]])}
function relMark(L,rel,cx,cy,gap,bh){const h=Math.max(.6,Math.min(bh*.2,gap*.4)),w=Math.max(.45,Math.min(gap*.48,h*1.05)),sw=r2(Math.max(S.sw,h*.28)),A=`fill="none" stroke="${S.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`,P=(pts)=>L.connectors.push(`<polyline points="${pts.map(q=>q.map(r2).join(',')).join(' ')}" ${A}/>`);
 const lt=[[cx+w/2,cy-h],[cx-w/2,cy],[cx+w/2,cy+h]],gt=[[cx-w/2,cy-h],[cx+w/2,cy],[cx-w/2,cy+h]];
 if(rel==='<')P(lt);else if(rel==='>')P(gt);
 else if(rel==='='){P([[cx-w/2,cy-h*.42],[cx+w/2,cy-h*.42]]);P([[cx-w/2,cy+h*.42],[cx+w/2,cy+h*.42]])}
 else if(rel==='≤'||rel==='<='){P(lt.map(q=>[q[0],cy+(q[1]-cy)*.75-h*.25]));P([[cx-w/2,cy+h*.85],[cx+w/2,cy+h*.85]])}
 else if(rel==='≥'||rel==='>='){P(gt.map(q=>[q[0],cy+(q[1]-cy)*.75-h*.25]));P([[cx-w/2,cy+h*.85],[cx+w/2,cy+h*.85]])}
 else if(rel==='≠'){P([[cx-w/2,cy-h*.42],[cx+w/2,cy-h*.42]]);P([[cx-w/2,cy+h*.42],[cx+w/2,cy+h*.42]]);P([[cx+w*.35,cy-h],[cx-w*.35,cy+h]])}
 else txt(L,rel,cx,cy,Math.max(1.2,Math.min(bh*.38,gap*.6)),{layer:'connectors'})}
function conn(L,t,lx,rx,cy,dir,by,bh){const w=rx-lx,c=(lx+rx)/2;if(w<.6)return;
 if(t==='fence'){ln(L,c,by-1,c,by+bh+1,{layer:'connectors',sw:.7,dash:true,exact:true,stroke:faint()});return}
 if(t==='line')ln(L,lx+.3,cy,rx-.3,cy,{layer:'connectors',cap:'butt'});
 else if(t==='arrow'){const h=Math.min(w*.45,1.4);ln(L,lx+.3,cy,rx-.3-h*.6,cy,{layer:'connectors',cap:'butt'});const tip=dir>0?rx-.25:lx+.25;L.connectors.push(`<polygon points="${r2(tip)},${r2(cy)} ${r2(tip-dir*h*1.2)},${r2(cy-h*.7)} ${r2(tip-dir*h*1.2)},${r2(cy+h*.7)}" fill="${S.ink}"/>`)}
 else if(t==='chevron'){const h=Math.min(w*.32,1.3);L.connectors.push(`<polyline points="${r2(c-dir*h*.5)},${r2(cy-h)} ${r2(c+dir*h*.5)},${r2(cy)} ${r2(c-dir*h*.5)},${r2(cy+h)}" fill="none" stroke="${S.ink}" stroke-width="${r2(S.sw)}" stroke-linecap="round" stroke-linejoin="round"/>`)}
 else if(t==='plus'){const h=Math.min(w*.35,1.4);ln(L,c-h,cy,c+h,cy,{layer:'connectors'});ln(L,c,cy-h,c,cy+h,{layer:'connectors'})}
 else if(t==='dot')L.connectors.push(`<circle cx="${r2(c)}" cy="${r2(cy)}" r="${r2(Math.min(w*.22,.8))}" fill="${S.ink}"/>`)}
function vconn(L,t,x,y1,y2){if(y2-y1<.6)return;ln(L,x,y1+.3,x,y2-.3-(t==='arrow'?1:0),{layer:'connectors',cap:'butt'});if(t==='arrow')L.connectors.push(`<polygon points="${r2(x)},${r2(y2-.25)} ${r2(x-.9)},${r2(y2-1.6)} ${r2(x+.9)},${r2(y2-1.6)}" fill="${S.ink}"/>`)}
B.bank=p=>{const L=lay(),n=Math.max(1,Math.min(300,p.count|0)),d=+p.size,g=+p.gap,per=p.perRow>0?p.perRow|0:n;
 const lw=p.labelPos==='left'&&p.label?textW(p.label,p.labelSize,'label')+Math.max(1.6,Math.min(3,d*.5)):0,lh=p.labelPos==='above'&&p.label?p.labelSize+1.6:0;
 if(lw)txt(L,p.label,0,d/2,p.labelSize,{anchor:'start',role:'label'});if(lh)txt(L,p.label,0,p.labelSize/2,p.labelSize,{anchor:'start',role:'label'});
 let lx=0,ly=0;const sp=parseMap(p.special);for(let i=0;i<n;i++){const r=Math.floor(i/per),c=i%per,x=lw+c*(d+g)+(p.groupEvery>0?Math.floor(c/p.groupEvery)*p.groupGap:0),y=lh+r*(d+ +p.rowGap);shp(L,p.shape,x,y,d,d);if(sp[i]){if(isIcon(sp[i]))icon(L,sp[i],x+d/2,y+d/2,d*.7,{color:S.accent});else cell(L,sp[i],x,y,d,d,d*.45,{shape:p.shape})}lx=x+d;ly=y}
 if(p.maxText)txt(L,p.maxText,lx+2,ly+d/2,p.labelSize*.85,{anchor:'start',role:'label',color:faint()});return L};
function hatch(L,x,y,w,h){h=h??w;const st=Math.max(1,Math.min(w,h)/3.2);for(let t=st;t<w+h;t+=st)ln(L,x+Math.max(0,t-h),y+Math.min(t,h),x+Math.min(t,w),y+Math.max(0,t-w),{layer:'marks',sw:.55,exact:true,stroke:mix(S.ink,.75,S.paper)})}
function markCell(L,m,x,y,w,h,k='square',ic){
 if(m==='hatch')hatch(L,x,y,w,h);
 else if(m==='fill')L.marks.push(geo(k,x+.01,y+.01,w-.02,h-.02,{},`fill="${mix(S.accent,.45)}" stroke="${S.ink}" stroke-width="${r2(S.sw*.55)}"`));
 else if(m==='cross'){const i=w*.22;ln(L,x+i,y+i*(h/w),x+w-i,y+h-i*(h/w),{layer:'marks',sw:1.2});ln(L,x+w-i,y+i*(h/w),x+i,y+h-i*(h/w),{layer:'marks',sw:1.2})}
 else if(m==='dot')L.marks.push(`<circle cx="${r2(x+w/2)}" cy="${r2(y+h/2)}" r="${r2(Math.min(w,h)*.22)}" fill="${S.accent}"/>`);
 else if(m==='icon')icon(L,ic,x+w/2,y+h/2,Math.min(w,h)*.68,{color:S.ink});
 else if(m==='star')star(L,x+w/2,y+h/2,Math.min(w,h)*.7)}

/* Shared cell-content grammar, used by tracks, grids, tables, pyramids, slots:
   5 value · ~5 faint pre-printed · i:star icon · a:star accent icon · d:4 die pips
   * tinted cell · # hatched/blocked cell · _ blank · "5|×2" adds a corner tag */
let PANE_ON=false;
/* draw f on a writing pane: ink and paper swap, so everything drawn reads dark on the light pane */
function paneDo(f){const pn=!PANE_ON&&paneOf();if(!pn)return f();const i=S.ink,pa=S.paper;PANE_ON=true;S.ink=pa;S.paper=pn;try{return f()}finally{S.ink=i;S.paper=pa;PANE_ON=false}}
/* continuous writing surfaces (score ladders and tables, dot lattices, dials, rondels, letter rows, tiers, node maps) go
   on one light panel when the style's ground can't take a pencil mark */
const PANEL_TYPES=['ladder','table','dots','dial','rondel','letters','tiers','nodemap','box','seasons','dieNet','dieFace','compass','volvelle'];
function runB(type,P){if(!PANEL_TYPES.includes(type)||!paneOf())return B[type](P);const pn=paneOf(),L=paneDo(()=>B[type](P));
 if(BB.x0<BB.x1){const g=1.6,r=Math.min(3,S.radius+g);L.band.unshift(`<rect x="${r2(BB.x0-g)}" y="${r2(BB.y0-g)}" width="${r2(BB.x1-BB.x0+2*g)}" height="${r2(BB.y1-BB.y0+2*g)}" rx="${r2(r)}" fill="${pn}"/>`);BB.x0-=g;BB.y0-=g;BB.x1+=g;BB.y1+=g}return L}
function cell(L,tok,x,y,w,h,size,o={}){return o.surface?cell0(L,tok,x,y,w,h,size,o):paneDo(()=>cell0(L,tok,x,y,w,h,size,o))}
function cell0(L,tok,x,y,w,h,size,o={}){tok=String(tok??'').trim();if(!tok)return;let corner='';const bar=tok.indexOf('|');if(bar>=0){corner=tok.slice(bar+1).trim();tok=tok.slice(0,bar).trim()}
 const sz0=size>0?size:Math.min(w,h)*.42;if(corner){const cs=Math.max(1.3,Math.min(sz0*.55,h*.3)),q=cornerSpot(o.shape||'square',x,y,w,h,cs,'tr');txt(L,corner,q.x,q.y,q.cap,{anchor:'end',color:q.color||S.accent,weight:800})};if(!tok||tok==='_')return;
 const k=!o.shape||o.shape==='auto'?(o.shape==='auto'?S.cellShape:'square'):o.shape,hdrS=S.cellSkin==='header'&&!!o.shape&&RECTS.includes(k),sz=size>0?Math.min(size,hdrS?h*.5:size):Math.min(w,h*(hdrS?.8:1))*(k==='triangle'?.32:.42),cx=x+w/2,cy=hdrS?y+Math.max(1,h*.24)+(h-Math.max(1,h*.24))/2:y+h*(OPT_CY[k]||.5),mw=RECTS.includes(k)||k==='rounded'?Math.min(w*(S.cellSkin==='engraved'?.68:.82),w-2*(skinInset(Math.min(w,h))+S.sw)-.2):w*(k==='triangle'?.42:['circle','hexagon','octagon','diamond','star','burst','seal','shield','heart','pentagon'].includes(k)?.66:.82);
 if(tok==='#'){if(RECTS.includes(k))hatch(L,x,y,w,h);else L.marks.push(geo(k,x,y,w,h,{},`fill="${mix(S.ink,.55,S.paper)}"`))}
 else if(tok==='*')L.cells.push(geo(k,x,y,w,h,{},`fill="${mix(S.accent,.35)}"`));
 else if(/^s:/.test(tok)){splitCell(L,tok.slice(2),x,y,w,h,k,sz)}
 else if(/^r:/.test(tok)){const q=routeTok(tok.slice(2)),m=Math.min(w,h);routeArt(L,x+(w-m)/2,y+(h-m)/2,m,q)}
 else if(/^p:./.test(tok)){const m=Math.min(w,h)*.86;imageSlot(L,tok.slice(2),cx-m/2,cy-m/2,m,m,{fit:'contain',layer:'caps'})}
 else if(/^h:(river|majorriver|stream|escarpment|road|rail)$/.test(tok)){const kd=tok.slice(2),m=Math.min(w,h)*.86,x1=cx-m*.45,x2=cx+m*.45;if(kd==='road'){L.caps.push(`<path d="M${r2(x1)} ${r2(cy)}H${r2(x2)}" stroke="${plate('culture')}" stroke-width="${r2(m*.12)}" stroke-linecap="round"/><path d="M${r2(x1)} ${r2(cy)}H${r2(x2)}" stroke="${S.mapInks==='spot'?S.paper:plate('road')}" stroke-width="${r2(m*.07)}" stroke-linecap="round"/>`)}else if(kd==='rail'){L.caps.push(`<path d="M${r2(x1)} ${r2(cy)}H${r2(x2)}" stroke="${plate('culture')}" stroke-width="${r2(m*.05)}"/><path d="M${r2(x1)} ${r2(cy)}H${r2(x2)}" stroke="${plate('culture')}" stroke-width="${r2(m*.16)}" stroke-dasharray="${r2(m*.03)} ${r2(m*.14)}"/>`)}else if(kd==='escarpment'){let d=`M${r2(x1)} ${r2(cy)}H${r2(x2)}`;for(let i=1;i<6;i++){const px=x1+(x2-x1)*i/6;d+=`M${r2(px)} ${r2(cy)}v${r2(m*.14)}`}L.caps.push(`<path d="${d}" stroke="${plate('relief')}" stroke-width="${r2(m*.04)}" stroke-linecap="round"/>`)}else L.caps.push(`<path d="M${r2(x1)} ${r2(cy)}H${r2(x2)}" stroke="${plate('water')}" stroke-width="${r2(m*(kd==='majorriver'?.17:kd==='river'?.1:.06))}" stroke-linecap="round"/>`)}
 else if(/^t:[a-z]+$/.test(tok)&&TERRAIN[tok.slice(2)]){/* terrain swatch: a small flat-top hex painted by the map's own terrain renderer, so charts and keys match the map */const kd=tok.slice(2),m=Math.min(w,h)*.86,rr=m/2,P=Array.from({length:6},(_,i)=>{const a2=Math.PI/3*i;return r2(cx+rr*Math.cos(a2))+' '+r2(cy+rr*Math.sin(a2)*.92)}),d='M'+P.join('L')+'Z';if(kd!=='clear')terrainFill(L,kd,d,m*.5,{fill:'caps',pat:'caps'});if(kd==='town'||kd==='city')placeMark(L,kd,cx,cy,rr,'caps');L.lines.push(`<path d="${d}" fill="none" stroke="${mix(S.ink,.62,S.paper)}" stroke-width="${r2(Math.max(.12,S.sw*.55))}"/>`)}
 else if(/^~[ia]:/.test(tok))icon(L,tok.slice(3),cx,cy,Math.min(w,h)*.6,{color:faint(),layer:'text'});
 else if(/^[ia]:/.test(tok))icon(L,tok.slice(2),cx,cy,Math.min(w,h)*.6,{color:tok[0]==='a'?S.accent:S.ink,layer:'text'});
 else if(/^d:[1-6]$/.test(tok)){const q=Math.min(w,h)*.86;PIP[tok[2]].forEach(([a,b])=>L.text.push(`<circle cx="${r2(cx-q/2+a*q)}" cy="${r2(cy-q/2+b*q)}" r="${r2(q*.085)}" fill="${S.ink}"/>`))}
 else if(tok[0]==='~'||o.style==='faint')txt(L,tok.replace(/^~/,''),cx,cy,sz,{color:faint(),weight:500,maxW:mw});
 else if(o.style==='corner'){const q=cornerSpot(k,x,y,w,h,sz*.45,'tl');txt(L,tok,q.x,q.y,q.cap,{anchor:'start',color:q.color||undefined})}
 else numeral(L,tok,cx,cy,sz,x,y,w,h,k,o.weight,mw);
}
/* display size: type over 14 pt (Walter Tracy's definition), i.e. a cap height of about 3.5 mm. Outline and two-ink figures are display treatments; smaller figures print solid. */
const DISPLAY_CAP=3.5;
function numeral(L,tok,cx,cy,sz,x,y,w,h,k,wt,mw){const ns=/^[+\-−×x]?\d+[a-z%]?$|^\d+[–-]\d+$/i.test(String(tok).trim())?S.numStyle:'plain',/* numeral treatments (circle, underline, box) are for numbers; words stay plain */base=wt?{weight:wt}:{};if(mw>0){const w0=textW(tok,sz);if(w0>mw)sz=sz*mw/w0}
 if(ns==='circled'&&/^[+\-−]?\d{1,2}$/.test(String(tok).trim())){const r=Math.min(w,h)*(k==='triangle'?.26:.36);L.cells.push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="${mix(S.accent,.22)}"/>`)}
 if(ns==='shadow'&&sz>=DISPLAY_CAP){/* two-ink numeral, display sizes only: a misregistered second ink doubles every edge of a small figure (riso shops discourage two-colour small type) */const d=Math.min(.6,Math.max(.22,sz*.07)),k='sh'+S.accent+S.ink,sc=LEG[k]||(LEG[k]=legible(S.accent,[S.ink],3));/* the second ink stays at least 3:1 from the figure for every simulated reader, so to a colour-blind eye it reads as a pale offset, not a thicker figure */txt(L,tok,cx+d,cy+d,sz,{...base,color:sc,deco:true})}
 if(ns==='underline'){/* the rule clears the baseline by about a stroke and a half, outside the range where a flanking bar merges with the figure under blur */const tw=Math.min(w*.7,textW(tok,sz)+.6);L.marks.push(`<rect x="${r2(cx-tw/2)}" y="${r2(cy+sz*.72)}" width="${r2(tw)}" height="${r2(Math.max(.3,sz*.1))}" fill="${S.accent}"/>`)}
 if(ns==='split'){/* split-flap numerals: the figure printed on a flap card, cut across its middle like a departure board */const th=Math.min(h*.8,sz*1.75);sz=Math.min(sz,th/1.65);const tw=Math.min(w*.8,textW(tok,sz)+sz*.7);{const fw=textW(tok,sz)+sz*.45;if(fw>tw)sz*=tw/fw}const t=Math.max(.12,sz*.06),pw=Math.max(.2,sz*.09);L.cells.push(`<rect x="${r2(cx-tw/2)}" y="${r2(cy-th/2)}" width="${r2(tw)}" height="${r2(th)}" rx="${r2(Math.min(.6,sz*.12))}" fill="${mix(S.ink,.12,S.paper)}"/>`);txt(L,tok,cx,cy,sz,base);L.marks.push(`<rect x="${r2(cx-tw/2)}" y="${r2(cy-t/2)}" width="${r2(tw)}" height="${r2(t)}" fill="${S.paper}"/><rect x="${r2(cx-tw/2-pw*.4)}" y="${r2(cy-pw*.9)}" width="${r2(pw)}" height="${r2(pw*1.8)}" fill="${S.ink}"/><rect x="${r2(cx+tw/2-pw*.6)}" y="${r2(cy-pw*.9)}" width="${r2(pw)}" height="${r2(pw*1.8)}" fill="${S.ink}"/>`);return}
 if(ns==='knockout'){const g=Math.max(.6,Math.min(w,h)*.12);L.cells.push(geo(k,x+g,y+g,w-2*g,h-2*g,{},`fill="${S.ink}"`));txt(L,tok,cx,cy,sz,{...base,color:S.paper});return}
 /* outline figures are drawn the signwriter's way, contour plus a light fill, so they keep enough ink to survive blur */txt(L,tok,cx,cy,sz,{...base,outline:ns==='outline'&&sz>=DISPLAY_CAP?'fill':false})}

/* links between neighbouring cells: dotted guides (connect-the-spaces maps) or edge slots (fences, paths drawn across edges) */
function cellLinks(L,mode,C,R,here,cen,nb,s){if(!mode||mode==='none')return;const fz=faint();let d='',dots='';for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(!here(c,r))continue;const a=cen(c,r);nb(c,r).forEach(([dc,dr])=>{const c2=c+dc,r2_=r+dr;if(c2<0||r2_<0||c2>=C||r2_>=R||!here(c2,r2_))return;const b=cen(c2,r2_),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,t=s*.3;
  if(mode==='guides')d+=`M${r2(a[0]+ux*t)} ${r2(a[1]+uy*t)}L${r2(b[0]-ux*t)} ${r2(b[1]-uy*t)}`;else dots+=`<circle cx="${r2((a[0]+b[0])/2)}" cy="${r2((a[1]+b[1])/2)}" r="${r2(Math.max(.35,s*.065))}" fill="${S.paper}" stroke="${fz}" stroke-width="${r2(S.sw*.8)}"/>`})}
 if(d)L.lines.push(`<path d="${d}" fill="none" stroke="${fz}" stroke-width="${r2(Math.max(.25,S.sw*.9))}" stroke-linecap="round" stroke-dasharray="0 ${r2(Math.max(.7,s*.09))}"/>`);if(dots)L.caps.push(dots)}
B.grid=p=>{const L=lay(),s=+p.cell,cap=Math.max(1.6,s*.3),M=parseCells(p.marked),fz=faint(),V=matrix(p.values);
 const mrows=String(p.mask||'').split('\n').map(r=>r.replace(/\s+$/,''));while(mrows.length&&!mrows[mrows.length-1].trim())mrows.pop();const useMask=mrows.some(r=>r.trim());
 const R=useMask?mrows.length:Math.max(1,Math.min(60,p.rows|0)),C=useMask?Math.max(...mrows.map(r=>r.length)):Math.max(1,Math.min(60,p.cols|0));
 const ch=(c,r)=>{if(c<0||r<0||c>=C||r>=R)return'.';if(!useMask)return'o';const k=(mrows[r]||'')[c];return k===undefined||k===' '?'.':k};
 const here=(c,r)=>ch(c,r)!=='.',reg=(c,r)=>{const k=ch(c,r);return/[#*o0]/.test(k)?'0':k};
 const EX=String(p.exits||'').toUpperCase().split(/[,;]+/).map(t=>t.trim()).filter(Boolean).map(t=>{const m=t.match(/^([TBLR])(\d+)(?::(.+))?$/);return m?{side:m[1],i:+m[2]-1,t:(m[3]||p.exitStyle).toLowerCase()}:null}).filter(Boolean);
 const exD=EX.length?s*.6:0,dm=p.kind==='square'&&!String(p.mask||'').trim()?decoMargin(+p.cols*s,+p.rows*s)+(FRAME_DECOR.includes(minorSkin())?.8:0):0,off=(p.coords?cap*1.5+1.2:0)+exD+dm;
 const cellTok=(c,r)=>(V[r]||[])[c];
 if(p.kind==='square'){const W=C*s,H=R*s,X=c=>off+c*s,Y=r=>off+r*s;for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(here(c,r))SPACES.push([X(c),Y(r),s,s,'']);
  if(!useMask)decoFrame(L,off,off,W,H);paneDo(()=>{const fz=faint();
  if(!useMask){shp(L,'square',off,off,W,H,{sw:+p.outer||S.outer,single:true,surface:true,noShadow:FRAME_DECOR.includes(minorSkin())});
   for(let c=1;c<C;c++)ln(L,X(c),off,X(c),off+H,{sw:p.region>0&&c%p.region===0?1.4:.55,cap:'butt'});
   for(let r=1;r<R;r++)ln(L,off,Y(r),off+W,Y(r),{sw:p.region>0&&r%p.region===0?1.4:.55,cap:'butt'})}
  else{const f=surfaceFill();for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(here(c,r)){if(S.shadow!=='none')L.shadow.push(`<rect x="${r2(X(c)+S.sx)}" y="${r2(Y(r)+S.sy)}" width="${r2(s)}" height="${r2(s)}" fill="${shCol()}"/>`);const rg=reg(c,r),tf=p.regionTint&&rg!=='0'?mix(S.accent,.05+((rg.charCodeAt(0)*7)%5)*.045):f;L.cells.push(`<rect x="${r2(X(c))}" y="${r2(Y(r))}" width="${r2(s+.02)}" height="${r2(s+.02)}" fill="${tf}"/>`);bb(X(c),Y(r),s,s)}
   const edge=(x1,y1,x2,y2,kind)=>ln(L,x1,y1,x2,y2,{sw:kind==='o'?+p.outer:kind==='r'?Math.max(2.2,+p.outer*1.25):.5,cap:kind==='i'?'butt':'round',layer:kind==='i'?'lines':'caps'});
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(!here(c,r))continue;const x=X(c),y=Y(r);
    if(!here(c,r-1))edge(x,y,x+s,y,'o');if(!here(c-1,r))edge(x,y,x,y+s,'o');
    edge(x+s,y,x+s,y+s,!here(c+1,r)?'o':reg(c+1,r)!==reg(c,r)?'r':'i');edge(x,y+s,x+s,y+s,!here(c,r+1)?'o':reg(c,r+1)!==reg(c,r)?'r':'i')}}
  const z=String(p.zone||'').toUpperCase().match(/^([A-Z]+)(\d+)\s*[:\-]\s*([A-Z]+)(\d+)$/);
  if(z){const a=parseCells(z[1]+z[2])[0],b=parseCells(z[3]+z[4])[0],c0=Math.min(a[0],b[0]),c1=Math.max(a[0],b[0]),r0=Math.min(a[1],b[1]),r1=Math.max(a[1],b[1]);L.cells.push(`<rect x="${r2(X(c0))}" y="${r2(Y(r0))}" width="${r2((c1-c0+1)*s)}" height="${r2((r1-r0+1)*s)}" fill="${mix(S.accent,.14)}"/>`);L.marks.push(`<rect x="${r2(X(c0))}" y="${r2(Y(r0))}" width="${r2((c1-c0+1)*s)}" height="${r2((r1-r0+1)*s)}" fill="none" stroke="${S.accent}" stroke-width="${r2(S.sw*2)}"/>`)}
  cellLinks(L,p.links,C,R,here,(c,r)=>[X(c)+s/2,Y(r)+s/2],()=>[[1,0],[0,1]],s);
  // walls and doors on cell edges (dungeons, rooms, fences): C3e, D4s:door
  String(p.walls||'').toUpperCase().split(/[,;]+/).map(t=>t.trim()).filter(Boolean).forEach(t=>{const m=t.match(/^([A-Z]+)(\d+)([NESW])(?::(DOOR|OPEN))?$/);if(!m)return;const q=parseCells(m[1]+m[2])[0];if(!q)return;const [c,r]=q,x=X(c),y=Y(r),sd=m[3];
   const [x1,y1,x2,y2]=sd==='N'?[x,y,x+s,y]:sd==='S'?[x,y+s,x+s,y+s]:sd==='W'?[x,y,x,y+s]:[x+s,y,x+s,y+s],ws=Math.max(2.4,+p.outer*1.4),c2=S.ink;
   if(m[4]){const mx=(x1+x2)/2,my=(y1+y2)/2,dx=(x2-x1)/2,dy=(y2-y1)/2,k=.32;ln(L,x1,y1,mx-dx*k,my-dy*k,{sw:ws,layer:'caps'});ln(L,mx+dx*k,my+dy*k,x2,y2,{sw:ws,layer:'caps'});if(m[4]==='DOOR'){const nx=dy?1:0,ny=dx?1:0,h=s*.12;L.caps.push(`<rect x="${r2(mx-dx*k-nx*h)}" y="${r2(my-dy*k-ny*h)}" width="${r2(Math.abs(dx)*2*k+nx*2*h)}" height="${r2(Math.abs(dy)*2*k+ny*2*h)}" fill="${S.paper}" stroke="${c2}" stroke-width="${r2(S.sw)}"/>`)}}
   else ln(L,x1,y1,x2,y2,{sw:ws,layer:'caps'})});
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(!here(c,r))continue;const x=X(c),y=Y(r),k=ch(c,r);
   if(k==='#')hatch(L,x,y,s,s);else if(k==='*')L.cells.push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(s)}" height="${r2(s)}" fill="${mix(S.accent,.35)}"/>`);
   const t=cellTok(c,r);if(t)cell(L,t,x,y,s,s,0);
   else if(p.content==='dot')L.marks.push(`<circle cx="${r2(x+s/2)}" cy="${r2(y+s/2)}" r="${r2(s*.06)}" fill="${fz}"/>`);else{const bg=M.some(([a,b])=>a===c&&b===r)&&(p.markStyle==='fill')?mix(S.accent,.45):k==='*'?mix(S.accent,.35):S.paper;if(p.content==='index')txt(L,r*C+c+1,x+.8,y+.8+cap*.25,cap*.5,{anchor:'start',color:fz,weight:500,bg});else if(p.content==='coord')txt(L,colName(c)+(r+1),x+.8,y+.8+cap*.25,cap*.5,{anchor:'start',color:fz,weight:500,bg})}}
  M.forEach(([c,r])=>{if(c<C&&r<R&&here(c,r))markCell(L,p.markStyle,X(c),Y(r),s,s,'square',p.markIcon)});
  });
  if(p.coords){const G=(c,r)=>gridRef(c,r,p,{C,R});if(p.coordsAt==='cells'){const nz=Math.max(1.1,Math.min(cap,s*.2));for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(here(c,r))txt(L,G(c,r).ref,X(c)+s/2,Y(r)+nz*.75+s*.06,nz,{color:fz,weight:500,maxW:s*.9})}
   else{for(let c=0;c<C;c++)txt(L,G(c,0).col,X(c)+s/2,cap*.75,cap,{color:fz,weight:600});for(let r=0;r<R;r++)txt(L,G(0,r).row,off-dm-exD-1.2,Y(r)+s/2,cap,{weight:600,color:fz,anchor:'end'})}}
  const es=s*.78,eg=1.4+dm;list(p.rowEnds).forEach((t,r)=>{if(!t||r>=R)return;let lc=C-1;while(lc>0&&!here(lc,r))lc--;const x=X(lc)+s+eg,y=Y(r)+(s-es)/2;shp(L,p.endShape,x,y,es,es,{single:true});cell(L,t,x,y,es,es,0,{shape:p.endShape})});
  list(p.colEnds).forEach((t,c)=>{if(!t||c>=C)return;let lr=R-1;while(lr>0&&!here(c,lr))lr--;const x=X(c)+(s-es)/2,y=Y(lr)+s+eg;shp(L,p.endShape,x,y,es,es,{single:true});cell(L,t,x,y,es,es,0,{shape:p.endShape})});
  EX.forEach(e=>{const n=e.side==='T'||e.side==='B'?C:R;if(e.i<0||e.i>=n)return;let x1,y1,x2,y2;
   if(e.side==='T'){x1=x2=X(e.i)+s/2;y1=off-dm;y2=y1-exD}else if(e.side==='B'){x1=x2=X(e.i)+s/2;y1=off+R*s+dm;y2=y1+exD}else if(e.side==='L'){y1=y2=Y(e.i)+s/2;x1=off-dm;x2=x1-exD}else{y1=y2=Y(e.i)+s/2;x1=off+C*s+dm;x2=x1+exD}
   exitMark(L,e.t,x1,y1,x2,y2,s)});
  return L}
 const pointy=p.orient!=='flat',rad=s/Math.sqrt(3);
 paneDo(()=>{const fz=faint();
 for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(!here(c,r))continue;let x,y,w,h;if(pointy){w=s;h=2*rad;x=off+c*s+(r%2?s/2:0);y=off+r*1.5*rad}else{w=2*rad;h=s;x=off+c*1.5*rad;y=off+r*s+(c%2?s/2:0)}
  const k=ch(c,r),kk=pointy?'hexagon':'hexflat',rg=reg(c,r);shp(L,kk,x,y,w,h,{single:true,surface:true,fill:k==='*'?mix(S.accent,.35):k==='#'?mix(S.ink,.5,S.paper):p.regionTint&&rg!=='0'?mix(S.accent,.05+((rg.charCodeAt(0)*7)%5)*.045):undefined});
  {const V=pts(kk,x,y,w,h),odd=pointy?r%2:c%2,NB=pointy?(odd?[[1,-1],[1,0],[1,1]]:[[0,-1],[1,0],[0,1]]):(odd?[[0,-1],[1,0],[1,1]]:[[0,-1],[1,-1],[1,0]]);
   NB.forEach(([dc,dr],i)=>{const nc=c+dc,nr=r+dr;if(here(nc,nr)&&reg(nc,nr)!==rg)ln(L,V[i][0],V[i][1],V[(i+1)%6][0],V[(i+1)%6][1],{sw:Math.max(3,+p.outer*1.6),layer:'caps'})})}
  const t=cellTok(c,r);if(t)cell(L,t,x,y,w,h,0,{shape:kk});
  else if(p.content==='dot')L.marks.push(`<circle cx="${r2(x+w/2)}" cy="${r2(y+h/2)}" r="${r2(s*.06)}" fill="${fz}"/>`);else{const mk=M.some(([a,b])=>a===c&&b===r)&&p.markStyle!=='cross'&&p.markStyle!=='dot',bg=mk?mix(S.accent,.45):k==='*'?mix(S.accent,.35):k==='#'?mix(S.ink,.5,S.paper):S.paper;if(p.content==='index')txt(L,r*C+c+1,x+w/2,y+h/2,cap*.6,{color:fz,weight:500,bg});else if(p.content==='coord')txt(L,colName(c)+(r+1),x+w/2,y+h/2,cap*.55,{color:fz,weight:500,bg})}
  if(M.some(([a,b])=>a===c&&b===r))markCell(L,p.markStyle==='hatch'?'fill':p.markStyle,x,y,w,h,kk,p.markIcon)}
 });
 cellLinks(L,p.links,C,R,here,(c,r)=>pointy?[off+c*s+(r%2?s/2:0)+s/2,off+r*1.5*rad+rad]:[off+c*1.5*rad+rad,off+r*s+(c%2?s/2:0)+s/2],(c,r)=>{const odd=pointy?r%2:c%2;return pointy?(odd?[[1,-1],[1,0],[1,1]]:[[0,-1],[1,0],[0,1]]):(odd?[[0,-1],[1,0],[1,1]]:[[0,-1],[1,-1],[1,0]])},s);
 if(p.coords){for(let c=0;c<C;c++)txt(L,gridRef(c,0,p,{C,R}).col,pointy?off+c*s+s/2:off+c*1.5*rad+rad,cap*.75,cap,{color:fz,weight:600});for(let r=0;r<R;r++)txt(L,gridRef(0,r,p,{C,R}).row,off-1.2-cap*.6,pointy?off+r*1.5*rad+rad:off+r*s+s/2,cap,{weight:600,color:fz,anchor:'end'})}
 return L};
function exitMark(L,t,x1,y1,x2,y2,s){const w=s*.42,vert=x1===x2,dir=vert?Math.sign(y2-y1):Math.sign(x2-x1);
 if(t==='rail'){const d=`M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}`;L.caps.push(`<path d="${d}" stroke="${S.ink}" stroke-width="${r2(S.sw*.8)}"/><path d="${d}" stroke="${S.ink}" stroke-width="${r2(w)}" stroke-dasharray="${r2(s*.06)} ${r2(s*.13)}"/>`)}
 else if(t==='road'){const d=`M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}`;L.caps.push(`<path d="${d}" stroke="${S.ink}" stroke-width="${r2(w)}"/><path d="${d}" stroke="${S.paper}" stroke-width="${r2(S.sw*.6)}" stroke-dasharray="${r2(s*.08)} ${r2(s*.07)}"/>`)}
 else if(t==='arrow'){const tip=[x1,y1],b=vert?[[x2-w*.6,y2],[x2+w*.6,y2]]:[[x2,y2-w*.6],[x2,y2+w*.6]];L.caps.push(`<polygon points="${r2(tip[0])},${r2(tip[1])} ${b.map(q=>q.map(r2).join(',')).join(' ')}" fill="${S.accent}"/>`)}
 else if(t==='dot')L.caps.push(`<circle cx="${r2((x1+x2)/2)}" cy="${r2((y1+y2)/2)}" r="${r2(w*.45)}" fill="${S.accent}"/>`);
 else icon(L,t,(x1+x2)/2,(y1+y2)/2,Math.abs(x2-x1)+Math.abs(y2-y1),{color:S.accent,layer:'caps'});
 if(t==='rail'||t==='road')L.caps.push(`<line x1="${r2(vert?x2-w*.75:x2)}" y1="${r2(vert?y2:y2-w*.75)}" x2="${r2(vert?x2+w*.75:x2)}" y2="${r2(vert?y2:y2+w*.75)}" stroke="${S.ink}" stroke-width="${r2(S.sw*1.6)}" stroke-linecap="butt"/>`);
 bb(Math.min(x1,x2)-w,Math.min(y1,y2)-w,Math.abs(x2-x1)+2*w,Math.abs(y2-y1)+2*w)}
B.equation=p=>{const L=lay(),rows=String(p.pattern||'').split('\n'),sw=+p.slotW,sh=+p.slotH,g=+p.gap,os=+p.opSize;
 const tok=t=>{const m=t.match(/^\[(.*)\]$/);if(m||t==='□')return{slot:true,v:m?m[1]:''};return{op:t,w:opW(t,os)}};
 const parsed=rows.map(r=>r.trim()==='_'?{rule:true}:{t:r.trim()?r.trim().split(/\s+/).map(tok):[]});
 parsed.forEach(r=>{if(r.t)r.w=r.t.reduce((a,t,i)=>a+(t.slot?sw:t.w)+(i?g:0),0)});const W=Math.max(1,...parsed.map(r=>r.w||0));
 let y=0;parsed.forEach(r=>{if(r.rule){ln(L,0,y+.8,W,y+.8,{sw:1.4,cap:'butt'});y+=1.6+ +p.rowGap;return}
  if(!r.t.length){y+=sh*.5;return}let x=p.align==='right'?W-r.w:p.align==='center'?(W-r.w)/2:0;
  r.t.forEach(t=>{if(t.slot){shp(L,p.shape||'square',x,y,sw,sh);if(t.v)cell(L,/^(~|[ia]:|d:|[*#])/.test(t.v)?t.v:'~'+t.v,x,y,sw,sh,os*.9,{shape:p.shape});x+=sw+g}else{opMark(L,t.op,x+t.w/2+dropPad()/2,y+sh/2,os);x+=t.w+g}});y+=sh+ +p.rowGap});return L};
B.ladder=p=>{const L=lay(),V=String(p.values||'').split(',').map(s=>s.trim()).filter(s=>s!==''),n=Math.max(1,V.length),H=String(p.headers||'').split('|'),hz=p.orient!=='vertical',cw=+p.cellW,ch=+p.cellH,sz=+p.size;
 const rowsT=p.topRow?[V.map((_,i)=>String(i+1)),V]:[V],hdr=H.filter(Boolean).length?(p.topRow?[H[0]||'',H[1]||'']:[H[1]||H[0]||'']):null;
 const hw=hdr?Math.max(...hdr.map(h=>textW(h,sz*.8,'label')))+3:0,nr=rowsT.length,W=hz?hw+n*cw:nr*cw,Ht=hz?nr*ch:(hdr?ch:0)+n*ch;
 shp(L,'square',0,0,W,Ht,{single:true,surface:true});
 if(p.topRow)L.cells.push(cutTo('square',0,0,W,Ht,hz?`<rect x="${r2(hw)}" y="0" width="${r2(n*cw)}" height="${r2(ch)}" fill="${mix(S.accent,.16)}"/>`:`<rect x="0" y="${r2(hdr?ch:0)}" width="${r2(cw)}" height="${r2(n*ch)}" fill="${mix(S.accent,.16)}"/>`))
 if(hz){if(hw)ln(L,hw,0,hw,Ht,{cap:'butt'});for(let i=1;i<n;i++)ln(L,hw+i*cw,0,hw+i*cw,Ht,{sw:.55,cap:'butt'});for(let r=1;r<nr;r++)ln(L,0,r*ch,W,r*ch,{cap:'butt'});
  rowsT.forEach((row,r)=>{if(hdr)txt(L,hdr[r],1.5,r*ch+ch/2,sz*.8,{anchor:'start',role:'label'});row.forEach((v,i)=>txt(L,v,hw+i*cw+cw/2,r*ch+ch/2,r===nr-1?sz:sz*.75,{weight:r===nr-1?S.weight:500}))})}
 else{const top=hdr?ch:0;if(hdr)ln(L,0,top,W,top,{cap:'butt'});for(let i=1;i<n;i++)ln(L,0,top+i*ch,W,top+i*ch,{sw:.55,cap:'butt'});for(let r=1;r<nr;r++)ln(L,r*cw,0,r*cw,Ht,{cap:'butt'});
  const hz0=hdr?Math.min(...hdr.map(h=>sz*.7*Math.min(1,(cw-2)/Math.max(.01,textW(h,sz*.7,'label'))))):0;rowsT.forEach((row,r)=>{if(hdr)txt(L,hdr[r],r*cw+cw/2,ch/2,hz0,{role:'label'});row.forEach((v,i)=>txt(L,v,r*cw+cw/2,top+i*ch+ch/2,r===nr-1?sz:sz*.75,{weight:r===nr-1?S.weight:500}))})}
 return L};
B.summary=p=>{const L=lay(),labs=String(p.labels||'').split(',').map(s=>s.trim()).filter(Boolean),pal=(String(p.palette||'').trim()?String(p.palette).split(',').map(s=>s.trim()):S.palette).filter(s=>/^#[0-9a-f]{6}$/i.test(s)),w=+p.boxW,h=+p.boxH,sz=+p.size,os=Math.min(h*.5,5),tabH=sz+1.8;
 const items=labs.map((l,i)=>({l,c:pal.length?pal[i%pal.length]:S.accent}));if(p.penalty)items.push({l:p.penaltyLabel,c:S.ink,pen:true});items.push({l:p.totalLabel,c:S.ink,tot:true});
 const top=p.swatch==='tab'?tabH:0,tz=Math.min(sz*.8,...items.map(it=>{const bw=it.tot?w*p.totalScale:w,tw=textW(it.l,sz*.8,'label');return tw>bw-1.6?sz*.8*(bw-1.6)/tw:sz*.8}));let x=0;
 items.forEach((it,i)=>{if(i){const op=it.tot?'=':it.pen?'−':p.op,ow=opW(op,os*.85),pad=.6;opMark(L,op,x+pad+ow/2+dropPad()/2,top+h/2,os*.85);x+=ow+2*pad}
  const bw=it.tot?w*p.totalScale:w;shp(L,'square',x,top,bw,h,{...(top?bareTop():{}),...(it.tot?{sw:S.outer}:{})});
  if(p.swatch==='tab'){/* a style without fills gets outlined heads */const hc=it.tot||it.pen?S.ink:it.c,open=S.fill==='none';shp(L,'square',x,0,bw,tabH,{fill:open?S.paper:hc,stroke:hc,layer:'marks',single:true,noShadow:true,...(open&&it.tot?{sw:S.outer}:{})});cb(x,0,bw,tabH);txt(L,it.l,x+bw/2,tabH/2,tz,{color:open?hc:onColor(hc),role:'label',maxW:bw-1.2})}
  else if(p.swatch==='bar'){const bh2=Math.min(2.2,h*.2),rk=rrOf('square',bw,h),br=Math.min(bh2/2,rk*.5),i2=S.sw+.5+Math.max(skinInset(Math.min(bw,h)),cornerCut(rk)-cornerCut(br));L.marks.push(`<rect x="${r2(x+i2)}" y="${r2(top+i2)}" width="${r2(bw-2*i2)}" height="${r2(bh2)}" rx="${r2(br)}" fill="${it.c}"/>`);txt(L,it.l,x+bw/2,top+h+1+dropPad()+sz*.4,sz*.8,{role:'label'})}
  else if(p.swatch==='dot'){const tw=textW(it.l,sz*.8,'label');L.marks.push(`<circle cx="${r2(x+bw/2-tw/2-1.6)}" cy="${r2(top+h+1+dropPad()+sz*.4)}" r="${r2(sz*.35)}" fill="${it.c}"/>`);txt(L,it.l,x+bw/2+1,top+h+1+dropPad()+sz*.4,sz*.8,{role:'label'})}
  else txt(L,it.l,x+bw/2,top+h+1+dropPad()+sz*.4,sz*.8,{role:'label'});x+=bw});return L};
B.banner=p=>{const L=lay(),sz=+p.size,h=+p.h,pad=+p.pad,k=p.shape==='auto'?S.tab:p.shape,tw=textW(p.text,sz,'title'),a=h*.35,ip=p.iconPos&&p.iconPos!=='none'?p.iconPos:'',is=ip?Math.min(h*.7,sz*1.7):0,ig=ip?is+sz*.75:0,ex=(['arrow','flag','tab'].includes(k)?a:k==='ribbon'?a:0)+(k==='pill'?h*.3:0),w=p.w>0?+p.w:tw+ig+2*pad+ex,filled=p.filled&&S.fill!=='none';
 const o={fill:filled?S.accent:S.paper,stroke:filled?S.accent:S.ink};const t=tabShape(L,k,0,0,w+(k==='rules'?h*2.4:0),h,o),fg=filled?t.fg:OUTLINE_TABS.includes(k)?S.accent:S.ink,mw=Math.max(2,w-2*pad-ex-ig),twr=Math.min(tw,mw);
 const cx=t.cx+(ip==='left'?ig/2:ip==='right'?-ig/2:0);txt(L,p.text,cx,h/2,sz,{color:fg,role:'title',maxW:mw});
 if(ip)icon(L,p.icon,ip==='left'?cx-twr/2-sz*.75-is/2:cx+twr/2+sz*.75+is/2,h/2,is,{color:fg,layer:'text'});return L};
B.dieFace=p=>{const L=lay(),s=+p.size;shp(L,p.shape,0,0,s,s,bareTop());face(L,0,0,s,p.value,p.mode);return L};
B.dieNet=p=>{const L=lay(),TABS=[],dm=p.dieColor==='magenta'?'magenta':'ink',f=+p.size,F=[[1,0],[0,1],[1,1],[2,1],[3,1],[1,2]],V=String(p.faces||'').split(',').map(s=>s.trim()),tabD=f*.28;
 if(p.tabs)[[1,'t'],[1,'b'],[3,'t'],[3,'b'],[4,'t'],[4,'b'],[4,'r']].forEach(([i,sd])=>{const X=F[i][0]*f,Y=F[i][1]*f,d=tabD,c=f*.14;const P=sd==='t'?[[X,Y],[X+c,Y-d],[X+f-c,Y-d],[X+f,Y]]:sd==='b'?[[X,Y+f],[X+c,Y+f+d],[X+f-c,Y+f+d],[X+f,Y+f]]:[[X+f,Y],[X+f+d,Y+c],[X+f+d,Y+f-c],[X+f,Y+f]];
  L.bleed.push(`<polygon points="${P.map(q=>q.map(r2).join(',')).join(' ')}" fill="${mix(S.ink,.08,S.paper)}"/>`);TABS.push(P);bb(Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1])),d+f,d+f)});
 F.forEach(([c,r],i)=>{shp(L,'square',c*f,r*f,f,f,{single:true,noShadow:true,...(CORNERED.includes(S.cellSkin)?{skin:'plain'}:{})});face(L,c*f,r*f,f,V[i]??'',p.mode)});
 /* die: every face edge with no neighbour is cut unless a glue tab hangs from it; shared edges and tab joins are creases */
 const has=(c,r)=>F.some(q=>q[0]===c&&q[1]===r),tabAt=(i,sd)=>p.tabs&&[[1,'t'],[1,'b'],[3,'t'],[3,'b'],[4,'t'],[4,'b'],[4,'r']].some(q=>q[0]===i&&q[1]===sd);let cut='',crease='';
 F.forEach(([c,r],i)=>{const x=c*f,y=r*f;[['t',c,r-1,`M${r2(x)} ${r2(y)}H${r2(x+f)}`],['b',c,r+1,`M${r2(x)} ${r2(y+f)}H${r2(x+f)}`],['l',c-1,r,`M${r2(x)} ${r2(y)}V${r2(y+f)}`],['r',c+1,r,`M${r2(x+f)} ${r2(y)}V${r2(y+f)}`]].forEach(([sd,nc,nr,d])=>{
  if(has(nc,nr)){if(sd==='r'||sd==='b')crease+=d}else if(tabAt(i,sd))crease+=d;else cut+=d})});
 TABS.forEach(P=>{cut+=`M${r2(P[0][0])} ${r2(P[0][1])}`+P.slice(1).map(q=>`L${r2(q[0])} ${r2(q[1])}`).join('')});
 dieLine(L,cut,'cut',dm);if(p.folds)dieLine(L,crease,'crease',dm,dm==='ink'?{color:mix(S.ink,.6,S.paper)}:{});
 return L};
/* one size table for every element that holds or is a card, die or token: card formats, slots, crop marks, tuck boxes.
   Projects add their own sizes (RW.setUserSizes), which then appear in every size menu. */
const SIZES={poker:[63,88,'Poker / standard'],bridge:[57,89,'Bridge / standard US'],american:[56,87,'Standard American'],euro:[59,92,'Standard Euro'],'mini-american':[41,63,'Mini American'],'mini-euro':[44,68,'Mini Euro'],mini:[44,63,'Mini'],tarot:[70,120,'Tarot'],'french-tarot':[61,112,'French tarot'],square:[70,70,'Square'],domino:[44,89,'Domino'],die:[16,16,'Die'],token:[22,22,'Token']};
const CARD_SIZES=Object.keys(SIZES).filter(k=>k!=='die'&&k!=='token');let USER_SIZES={};
function sizeOf(n,dw,dh){if(n==='custom'||n==null)return[+dw,+dh];if(n==='card')n='poker';const u=USER_SIZES[n];if(u)return[+u[0],+u[1]];const b=SIZES[n];return b?[b[0],b[1]]:[+dw,+dh]}
function sizeList(scope){const b=(scope==='card'?CARD_SIZES:Object.keys(SIZES)).map(k=>({v:k,label:`${SIZES[k][2]} · ${SIZES[k][0]}×${SIZES[k][1]}`}));return b.concat(Object.keys(USER_SIZES).map(k=>({v:k,label:`${k} · ${USER_SIZES[k][0]}×${USER_SIZES[k][1]}`})),[{v:'custom',label:'Custom size'}])}
const CARD=new Proxy({},{get:(t,k)=>sizeOf(k,63,88)});
B.card=p=>{const L=lay(),[w,h]=p.format==='custom'?[+p.w,+p.h]:CARD[p.format],bl=+p.bleed,in_=+p.inset,r=+p.cornerR;
 if(bl>0){L.bleed.push(`<rect x="${-bl}" y="${-bl}" width="${r2(w+2*bl)}" height="${r2(h+2*bl)}" fill="${p.bleedFill?S.accent:mix(S.ink,.06,S.paper)}"/>`);bb(-bl,-bl,w+2*bl,h+2*bl)}
 if(p.cutMarks&&bl>0){const m=Math.max(3,bl+2),c=mix(S.ink,.8,S.paper);[[0,0],[w,0],[0,h],[w,h]].forEach(([x,y])=>{const sx=x?1:-1,sy=y?1:-1;L.guides.push(`<path d="M${r2(x+sx*(bl+.5))} ${y}H${r2(x+sx*(bl+m))}M${x} ${r2(y+sy*(bl+.5))}V${r2(y+sy*(bl+m))}" stroke="${c}" stroke-width=".2"/>`)});bb(-bl-m,-bl-m,w+2*(bl+m),h+2*(bl+m))}
 L.cells.push(`<rect width="${w}" height="${h}" rx="${r}" fill="${p.bleedFill?S.accent:S.paper}"${p.cutLine?` stroke="${mix(S.ink,.5,S.paper)}" stroke-width=".2" stroke-dasharray="1 .8"`:''}/>`);bb(0,0,w,h);
 const fx=in_,fy=in_,fw=w-2*in_,fh=h-2*in_,kr=S.radius;S.radius=Math.max(.6,r-in_*.5);const csk=S.frameSkin==='registration'?'plain':S.frameSkin;frame(L,fx,fy,fw,fh,{layer:'cells',fill:S.paper,skin:csk,card:true});S.radius=kr;
 /* card content starts where the frame skin says its decoration ends (never tighter than 1.6 mm) */const CI=Math.max(1.6,frameInset(csk,fw,fh,{card:true}));
 let y=fy+CI;const tH=+p.titleH;
 if(p.title){const tf=p.titleFill&&S.fill!=='none';shp(L,'square',fx+CI,y,fw-2*CI,tH,{fill:tf?S.accent:undefined,single:true,noShadow:true});/* a price in words, as 2 salt, has a wider badge, up to half of the card */const cW=textW(p.costText,tH*.5),cw=!p.cost||cW<=tH+.8?tH+2:Math.min(fw*.5,cW+tH*.5);/* the title has the band from the cost badge to its far end, whatever the frame leaves, and takes two lines rather than run under the badge */const tl=fx+CI+(p.cost?cw-.2:1.2),tr=fx+fw-CI-1.2;txt(L,p.titleText,(tl+tr)/2,y+tH/2,tH*.42,{color:tf?onColor(S.accent):S.ink,role:'title',maxW:tr-tl,maxH:tH-1});if(p.cost){shp(L,cw>tH+2?'pill':'circle',fx+CI-1,y-1,cw,tH+2,{fill:S.paper,sw:1.3,layer:'caps',single:true});txt(L,p.costText,fx+CI-1+cw/2,y+tH/2,tH*.5,{layer:'caps',...(cw>tH+2?{maxW:cw-tH*.35}:{})})}y+=tH+1.6}
 const textH=p.textBox?fh*(+p.textRatio):0,artH=fy+fh-CI-textH-(p.textBox?1.6:0)-y;
 const ax=fx+CI,aw=fw-2*CI,am=p.artMode||'placeholder';
 if(am!=='placeholder'&&am!=='none'&&artH>4){const icons=list(p.artIcons).map(asTok).filter(Boolean),iconRow=icons.length?Math.min(aw*.16,artH*.2):0,cy0=y+(artH-iconRow*(icons.length?1.35:0))/2;
  if(am==='shape'){const alts=String(p.artPattern||'').split('|').map(a=>a.split(/\\n|\n/).map(r=>r.trim()).filter(Boolean)).filter(a=>a.length).slice(0,3);const orW=alts.length>1?Math.max(aw*.16,6):0,slotW=(aw-orW*(alts.length-1)-2)/Math.max(1,alts.length),slotH=artH-iconRow*1.35-2;
   alts.forEach((rows,ai)=>{const R=rows.length,C=Math.max(...rows.map(r=>r.length)),c=Math.min(slotW/C,slotH/R,9),ox=ax+1+ai*(slotW+orW)+(slotW-C*c)/2,oy=y+1+(slotH-R*c)/2;
    rows.forEach((row,r)=>[...row].forEach((ch,k)=>{if(ch==='.'||ch===' ')return;const fill=ch==='@'||ch==='#'?mix(S.accent,.35):mix(S.ink,.12,S.paper);L.marks.push(`<rect x="${r2(ox+k*c)}" y="${r2(oy+r*c)}" width="${r2(c)}" height="${r2(c)}" fill="${fill}" stroke="${S.ink}" stroke-width="${r2(Math.max(.25,S.sw))}"/>`);if(ch==='@')icon(L,p.coinIcon||'coin',ox+k*c+c/2,oy+r*c+c/2,c*.68,{color:S.ink,layer:'caps'})}));
    if(ai)txt(L,p.orWord||'or',ax+1+ai*(slotW+orW)-orW/2,y+1+slotH/2,Math.min(orW*.3,2.4),{role:'label',color:faint(),maxW:orW*.8})})}
  else if(am==='icon')icon(L,p.artIcon||'star',ax+aw/2,cy0,Math.min(aw,artH-iconRow*1.35)*.62,{color:S.accent});
  else if(am==='image')imageSlot(L,p.artImage,ax+.5,y+.5,aw-1,artH-iconRow*1.35-1,{fit:p.artFit||'cover',focus:p.artFocus,treatment:p.treatment,shape:'square'});
  else if(am==='value')txt(L,p.artValue||'5',ax+aw/2,cy0,Math.min(aw,artH-iconRow*1.35)*.38,{weight:800,color:S.accent});
  if(icons.length){const n=icons.length,g=iconRow*.45,tw=n*iconRow+(n-1)*g,iy=y+artH-iconRow*.75;icons.forEach((nm,i)=>{const cx=ax+aw/2-tw/2+iconRow/2+i*(iconRow+g),bx=iconRow/.6;cell(L,nm,cx-bx/2,iy-bx/2,bx,bx,iconRow*.7);if(i)txt(L,'/',cx-iconRow/2-g/2,iy,iconRow*.4,{color:faint()})})}
  bb(ax,y,aw,artH)}
 else if(p.artBox&&artH>4){L.guides.push(`<rect x="${r2(fx+CI)}" y="${r2(y)}" width="${r2(fw-2*CI)}" height="${r2(artH)}" fill="${mix(S.ink,.05,S.paper)}" stroke="${faint()}" stroke-width=".25" stroke-dasharray="1.2 .9"/>`);bb(fx+CI,y,fw-2*CI,artH)}
 if(p.textBox){const ty=fy+fh-CI-textH;shp(L,'square',fx+CI,ty,fw-2*CI,textH,{single:true,noShadow:true,surface:true});if(p.textBody){const q=cardText(p.textBody,+p.textSize||2.4,fw-2*CI-3.2,textH-2.8,p.cornerIcon==='none'?0:5.4);q.lines.forEach((l,i)=>txt(L,l,fx+fw/2,ty+1.4+q.top+q.lh*(i+.5),q.sz,{role:'body',maxW:q.W,over:q.cut&&i===q.lines.length-1}))}if(p.ruled){const n=Math.floor((textH-2)/4);for(let i=1;i<=n;i++)ln(L,fx+CI+1.4,ty+1+i*4,fx+fw-CI-1.4,ty+1+i*4,{sw:.4,stroke:faint(),exact:true})}}
 if(String(p.deck||'').trim()){/* deck code: small printed set mark, bottom-left; cards with the same code share a back */const dc=String(p.deck).trim().slice(0,6),cz=1.7,tw=textW(dc,cz,'label')+1.6,tg=.4+Math.min(1.2,S.radius*.4);L.caps.push(`<rect x="${r2(fx+CI+tg)}" y="${r2(fy+fh-CI-tg-cz*1.9)}" width="${r2(tw)}" height="${r2(cz*1.9)}" rx=".5" fill="${S.paper}" stroke="${faint()}" stroke-width=".15"/>`);txt(L,dc,fx+CI+tg+tw/2,fy+fh-CI-tg-cz*.95,cz,{role:'label',color:mix(S.ink,.6,S.paper)})}
 if(p.cornerIcon!=='none')[[fx+fw-CI-2.6,fy+fh-CI-2.6]].forEach(([cx,cy])=>icon(L,p.cornerIcon,cx,cy,4,{color:S.accent,layer:'caps'}));
 if(p.safe){const sm=+p.safeMargin;L.guides.push(`<rect x="${sm}" y="${sm}" width="${r2(w-2*sm)}" height="${r2(h-2*sm)}" fill="none" stroke="#00a2ff" stroke-width=".2" stroke-dasharray="1 1"/>`)}
 cb(0,0,w,h);return L};
B.icon=p=>{const L=lay(),s=+p.size;if(p.badge!=='none'){const bs=s*1.5,o=(bs-s)/2;const bf=p.badgeFill==='accent'?S.accent:p.badgeFill==='ink'?S.ink:S.paper;shp(L,p.badge==='auto'?(S.badge==='tab'?'square':S.badge):p.badge,-o,-o,bs,bs,{fill:bf,skin:['sketch','stamp','pixel'].includes(S.cellSkin)?S.cellSkin:'plain'});L.__bf=bf}
 const bf=L.__bf;delete L.__bf;const pc=bf?(bf!==S.paper?onColor(bf):S.ink):S.paper;icon(L,p.icon,s/2,s/2,s,{outline:(p.mode||(p.outline?'outline':'style'))==='outline'?true:(p.mode==='filled'?false:undefined),solid:p.mode==='filled',color:p.color==='accent'?S.accent:p.color==='paper'?pc:S.ink,detail:p.color==='paper'?bf||S.ink:S.paper});return L};
B.arrow=p=>{const L=lay(),len=+p.length,off=+p.offset,sw=S.sw*(+p.weight),c=p.color==='accent'?S.accent:S.ink,hs=Math.max(1.2,sw*3.2)*(+p.headScale);let d,ex=len,ey=off,ang;
 if(p.kind==='straight'){d=`M0 0L${len} ${off}`;ang=Math.atan2(off,len)}else if(p.kind==='elbow'){d=`M0 0H${r2(len/2)}V${off}H${len}`;ang=0}else{d=`M0 0C${r2(len*.5)} 0 ${r2(len*.5)} ${off} ${len} ${off}`;ang=0}
 const inset=p.head==='triangle'?hs*.8:0;
 const shorten=(dd)=>dd.replace(new RegExp(`${len} ${off}$`),`${r2(len-Math.cos(ang)*inset)} ${r2(off-Math.sin(ang)*inset)}`).replace(new RegExp(`H${len}$`),`H${r2(len-inset)}`);
 L.lines.push(`<path d="${shorten(d)}" fill="none" stroke="${c}" stroke-width="${r2(sw)}" stroke-linecap="round" stroke-linejoin="round"${p.dash?` stroke-dasharray="${r2(sw*3)} ${r2(sw*2.4)}"`:''}/>`);bb(0,Math.min(0,off),len,Math.abs(off));
 const head=(x,y,a,t)=>{const ca=Math.cos(a),sa=Math.sin(a),P=(u,v)=>[x+u*ca-v*sa,y+u*sa+v*ca];
  if(t==='triangle'){const q=[P(0,0),P(-hs,-hs*.55),P(-hs,hs*.55)];L.caps.push(`<polygon points="${q.map(z=>z.map(r2).join(',')).join(' ')}" fill="${c}"/>`)}
  else if(t==='open'){const q=[P(-hs,-hs*.6),P(0,0),P(-hs,hs*.6)];L.caps.push(`<polyline points="${q.map(z=>z.map(r2).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${r2(sw)}" stroke-linecap="round" stroke-linejoin="round"/>`)}
  else if(t==='dot')L.caps.push(`<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(hs*.45)}" fill="${c}"/>`);
  else if(t==='bar'){const q=[P(0,-hs*.6),P(0,hs*.6)];L.caps.push(`<line x1="${r2(q[0][0])}" y1="${r2(q[0][1])}" x2="${r2(q[1][0])}" y2="${r2(q[1][1])}" stroke="${c}" stroke-width="${r2(sw)}" stroke-linecap="round"/>`)}
  bb(x-hs,y-hs,hs*2,hs*2)};
 head(ex,ey,ang,p.head);head(0,0,ang+Math.PI,p.tail);return L};
B.pyramid=p=>{const L=lay(),R=Math.max(1,Math.min(20,p.rows|0)),bw=+p.boxW,bh=+p.boxH,g=+p.gap,vg=+p.rowGap,total=R*(R+1)/2,V=vals(p.values,total),maxW=R*bw+(R-1)*g;let k=0;const pos=[];
 for(let r=0;r<R;r++){const n=p.invert?R-r:r+1,rw=n*bw+(n-1)*g,x0=(maxW-rw)/2,y=r*(bh+vg);pos.push([]);for(let i=0;i<n;i++){const x=x0+i*(bw+g);pos[r].push([x,y]);shp(L,p.shape,x,y,bw,bh);cell(L,V[k],x,y,bw,bh,p.textSize,{style:p.valueStyle,shape:p.shape});k++}}
 if(p.connectors&&vg>.8)for(let r=0;r<R-1;r++)pos[r].forEach(([x,y],i)=>{const nx=pos[r+1];const kids=p.invert?[i-1,i].filter(j=>j>=0&&j<nx.length):[i,i+1];kids.forEach(j=>{const [x2,y2]=nx[j];ln(L,x+bw/2,y+bh,x2+bw/2,y2,{layer:'connectors',sw:.7})})});
 return L};
B.dial=p=>{const L=lay(),n=Math.max(2,Math.min(72,p.segments|0)),Ro=+p.outer,Ri=Math.min(+p.inner,Ro-1),a0=+p.start*Math.PI/180,V=vals(p.values,n),HL=idxSet(p.highlight),step=Math.PI*2/n;
 // gaps have parallel sides and a constant width (mm), so every segment is the same shape and corners line up radially
 const gw=Math.max(0,Math.min(+p.gap,Ri*Math.sin(step/2)*1.6)),off=r=>gw>0?Math.asin(Math.min(.95,gw/2/r)):0,oo=off(Ro),oi=off(Ri);
 // one drop shadow for the whole ring, not one per segment (per-segment shadows fill the gaps)
 if(S.shadow&&S.shadow!=='none'){L.shadow.push(`<circle cx="${r2(Ro+S.sx)}" cy="${r2(Ro+S.sy)}" r="${r2(Ro)}" fill="${shCol()}"/>`);L.band.push(`<circle cx="${r2(Ro)}" cy="${r2(Ro)}" r="${r2(Ro)}" fill="${S.paper}"/>`)}
 for(let i=0;i<n;i++){const b0=a0+i*step,b1=b0+step,s1=b0+oo,e1=b1-oo,s2=b0+oi,e2=b1-oi,P=[],N=Math.max(4,Math.ceil((e1-s1)/(Math.PI/90)));
  for(let j=0;j<=N;j++){const a=s1+(e1-s1)*j/N;P.push([Ro+Ro*Math.cos(a),Ro+Ro*Math.sin(a)])}for(let j=N;j>=0;j--){const a=s2+(e2-s2)*j/N;P.push([Ro+Ri*Math.cos(a),Ro+Ri*Math.sin(a)])}
  shp(L,'custom',0,0,2*Ro,2*Ro,{pts:P,single:true,noShadow:true,fill:HL.has(i)?mix(S.accent,.35):undefined});const m=b0+step/2,rm=(Ro+Ri)/2,arcW=rm*(step-2*off(rm))*.8;
  if(V[i])txt(L,V[i],Ro+rm*Math.cos(m),Ro+rm*Math.sin(m),Math.min(+p.textSize,(Ro-Ri)*.45),{maxW:Math.max(1,arcW)})}
 if(p.center==='circle'||p.center==='text'){const c=Math.max(2,Ri-+p.centerGap);shp(L,'circle',Ro-c,Ro-c,2*c,2*c,{single:true});if(p.center==='text')txt(L,p.centerText,Ro,Ro,Math.min(c*.5,c*1.1/Math.max(1,String(p.centerText).length*.86)),{role:'label'})}
 else if(p.center==='icon')icon(L,p.centerIcon,Ro,Ro,Math.max(2,Ri-+p.centerGap)*1.15,{color:S.accent});
 if(p.pointer){const t=Ro+2.4;L.caps.push(`<polygon points="${r2(Ro)},${r2(Ro-Ro-.2)} ${r2(Ro-1.6)},${r2(Ro-t)} ${r2(Ro+1.6)},${r2(Ro-t)}" fill="${S.accent}" transform="rotate(${r2(+p.start+90)} ${Ro} ${Ro})"/>`);bb(-2.4,-2.4,2*Ro+4.8,2*Ro+4.8)}
 return L};
B.nodemap=p=>{const L=lay(),layers=String(p.layers||'').split(',').map(v=>Math.max(1,Math.min(12,+v|0))).filter(Boolean);if(!layers.length)return L;const sx=+p.spacingX,sy=+p.spacingY,d=+p.nodeSize,maxN=Math.max(...layers),sp=parseMap(p.specials),hz=p.direction==='right';const pos=[];let idx=0;
 layers.forEach((n,li)=>{pos.push([]);for(let j=0;j<n;j++){const across=(j-(n-1)/2)*sx+(maxN-1)/2*sx,along=(p.direction==='up'?layers.length-1-li:li)*sy;pos[li].push({x:hz?along:across,y:hz?across:along,i:idx++})}});
 for(let li=0;li<layers.length-1;li++){const A=pos[li],Bn=pos[li+1];A.forEach((a,j)=>{let ks;if(p.links==='all')ks=Bn.map((_,k)=>k);else{const lo=Math.floor(j*Bn.length/A.length),hi=Math.max(lo,Math.ceil((j+1)*Bn.length/A.length)-1);ks=[];for(let k=lo;k<=hi;k++)ks.push(k)}
  ks.forEach(k=>{const b=Bn[k],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nk=list(p.shapeMix).some(v=>SHAPES.includes(v))?'circle':p.node==='auto'?S.cellShape:p.node,rr=(RECTS.includes(nk)||nk==='square'?(d/2)/Math.max(Math.abs(ux),Math.abs(uy)):nk==='diamond'?(d/2)/(Math.abs(ux)+Math.abs(uy)):d/2)+.35+S.sw;if(len>2*rr)ln(L,a.x+ux*rr,a.y+uy*rr,b.x-ux*rr,b.y-uy*rr,{layer:'connectors',sw:+p.linkWeight,dash:p.linkDash})})})}
 const MX=list(p.shapeMix).filter(v=>SHAPES.includes(v)),shapeAt=i=>MX.length?MX[(i*5+Math.floor(i/MX.length))%MX.length]:p.node;
 pos.flat().forEach(n=>{const spec=sp[n.i];shp(L,shapeAt(n.i),n.x-d/2,n.y-d/2,d,d,{fill:spec&&p.specialFill?mix(S.accent,.35):undefined});
  const sk=shapeAt(n.i),oy=sk==='triangle'?d*.14:sk==='pentagon'?d*.04:0;if(spec){if(isIcon(spec))icon(L,spec,n.x,n.y+oy,sk==='triangle'?d*.42:d*.58);else txt(L,spec,n.x,n.y+oy,sk==='triangle'?d*.32:d*.42)}else if(p.labels==='index')txt(L,n.i+1,n.x,n.y,d*.38,{color:faint(),weight:500});else if(p.labels==='letters')txt(L,colName(n.i),n.x,n.y,d*.38,{color:faint(),weight:500})});
 return L};
/* ---------- 2026-12 surfaces: perimeter score track, placement slots, cut marks, tuck box, volvelle, banknote ---------- */
/* ---------- Die lines ----------
   Printer's line types, each on its own layer under the names RIPs and cutting software recognise: Die line (through cut),
   Crease (fold), Perforation and Kiss Cut (cuts the sticker, not its backing — Roland's CutContour). 'ink' prints the lines
   for cutting by hand (print-and-play); 'magenta' marks them as a non-printing die in the loud colour printers expect. */
const DIE_LAYER={cut:'die',crease:'crease',perf:'perf',kiss:'kiss'};
function dieLine(L,d,kind='cut',mode='ink',o={}){if(!d)return;const mg=mode==='magenta',col=mg?'#ec008c':(o.color||S.ink),
  w=o.w||(mg?.12:(kind==='crease'||kind==='perf'?Math.max(.15,S.sw*.35):Math.max(.2,S.sw*.5))),
  dash=kind==='crease'?(mg?'.7 .7':'1.6 1.1'):kind==='perf'?(mg?'.3 .5':'.5 .7'):'';
  L[DIE_LAYER[kind]||'die'].push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(w)}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linejoin="round" data-die="${kind}"/>`)}
/* cut lines for pieces on a sheet: each occupied cell's edges once (shared edges between abutting pieces are a single cut),
   one segment per edge so every piece keeps its own nicks; spaced pieces get closed outlines */
function dieCells(R,spaced){if(spaced)return R.map(([x,y,w,h])=>`M${r2(x)} ${r2(y)}H${r2(x+w)}V${r2(y+h)}H${r2(x)}Z`).join('');
 const seen=new Set();let d='';R.forEach(([x,y,w,h])=>[[x,y,x+w,y],[x,y+h,x+w,y+h],[x,y,x,y+h],[x+w,y,x+w,y+h]].forEach(([a,b,c,e])=>{const k=[a,b,c,e].map(v=>Math.round(v*100)).join(',');if(seen.has(k))return;seen.add(k);d+=`M${r2(a)} ${r2(b)}L${r2(c)} ${r2(e)}`}));return d}
/* Cut outlines for pieces that are not their bounding rectangle. cut(p,dx,dy) gives, in sheet coordinates,
   closed: the outline as one closed path (for spaced pieces), prims: its straight edges and arcs (for abutting pieces). */
const PIECE_CUT={
 card:(p,dx,dy)=>{const [w,h]=p.format==='custom'?[+p.w,+p.h]:CARD[p.format]||[63,88],r=Math.max(0,Math.min(+p.cornerR||0,w/2,h/2)),X=v=>dx+v,Y=v=>dy+v;
  if(!(r>0))return{closed:`M${r2(X(0))} ${r2(Y(0))}H${r2(X(w))}V${r2(Y(h))}H${r2(X(0))}Z`,prims:[['L',X(0),Y(0),X(w),Y(0)],['L',X(w),Y(0),X(w),Y(h)],['L',X(w),Y(h),X(0),Y(h)],['L',X(0),Y(h),X(0),Y(0)]]};
  const P=[['L',X(r),Y(0),X(w-r),Y(0)],['A',X(w-r),Y(0),X(w),Y(r),r],['L',X(w),Y(r),X(w),Y(h-r)],['A',X(w),Y(h-r),X(w-r),Y(h),r],['L',X(w-r),Y(h),X(r),Y(h)],['A',X(r),Y(h),X(0),Y(h-r),r],['L',X(0),Y(h-r),X(0),Y(r)],['A',X(0),Y(r),X(r),Y(0),r]];
  return{closed:`M${r2(X(r))} ${r2(Y(0))}`+P.map(q=>q[0]==='L'?`L${r2(q[3])} ${r2(q[4])}`:`A${r2(q[5])} ${r2(q[5])} 0 0 1 ${r2(q[3])} ${r2(q[4])}`).join('')+'Z',prims:P}},
 hex:(p,dx,dy)=>{const G=hexGeom(+p.hex,p.orient!=='pointy'),C=G.C.map(([x,y])=>[dx+x,dy+y]);return{closed:'M'+C.map(q=>q.map(r2).join(' ')).join('L')+'Z',prims:C.map((q,i)=>['L',...q,...C[(i+1)%6]])}},
 shape:(p,dx,dy)=>{const rows=String(p.pattern||'').split('\n').map(r=>r.replace(/\s+$/,'')).filter((r,i,a)=>r.trim()||i<a.length-1),s=+p.cell,on=(c,r)=>{const x=(rows[r]||'')[c];return!(x===undefined||x===' '||x==='.')};
  const E=[];rows.forEach((row,r)=>{for(let c=0;c<row.length;c++){if(!on(c,r))continue;if(!on(c,r-1))E.push(['h',r*s,c*s,c*s+s]);if(!on(c,r+1))E.push(['h',r*s+s,c*s,c*s+s]);if(!on(c-1,r))E.push(['v',c*s,r*s,r*s+s]);if(!on(c+1,r))E.push(['v',c*s+s,r*s,r*s+s])}});
  const prims=axisRuns(E).map(([o,k,a,b])=>o==='h'?['L',dx+a,dy+k,dx+b,dy+k]:['L',dx+k,dy+a,dx+k,dy+b]);return{closed:prims.map(q=>`M${r2(q[1])} ${r2(q[2])}L${r2(q[3])} ${r2(q[4])}`).join(''),prims}}};
/* collinear axis-aligned edges joined into runs: [orientation, line, from, to] */
function axisRuns(E){const by=new Map();E.forEach(([o,k,a,b])=>{const key=o+Math.round(k*100);if(!by.has(key))by.set(key,{o,k,iv:[]});by.get(key).iv.push([Math.min(a,b),Math.max(a,b)])});
 const out=[];by.forEach(({o,k,iv})=>{iv.sort((x,y)=>x[0]-y[0]);let cur=null;iv.forEach(([a,b])=>{if(cur&&a<=cur[1]+.005)cur[1]=Math.max(cur[1],b);else{if(cur)out.push([o,k,...cur]);cur=[a,b]}});if(cur)out.push([o,k,...cur])});return out}
/* abutting pieces: every straight edge is cut once, split wherever any piece has a corner on it (so each piece keeps its own nicks); arcs once each */
function dieShared(P){const ax=[],stops=new Map(),other=new Map(),k2=v=>Math.round(v*100);
 P.forEach(q=>{if(q[0]==='L'){const [,x1,y1,x2,y2]=q;if(Math.abs(y1-y2)<.005||Math.abs(x1-x2)<.005){const h=Math.abs(y1-y2)<.005,o=h?'h':'v',k=h?y1:x1,a=h?x1:y1,b=h?x2:y2,key=o+k2(k);ax.push([o,k,a,b]);if(!stops.has(key))stops.set(key,new Set());stops.get(key).add(k2(a)).add(k2(b))}
  else{const key=[[x1,y1],[x2,y2]].map(v=>v.map(k2).join(',')).sort().join(';');if(!other.has(key))other.set(key,`M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}`)}}
  else{const [,x1,y1,x2,y2,r]=q,key='A'+[[x1,y1],[x2,y2]].map(v=>v.map(k2).join(',')).sort().join(';');if(!other.has(key))other.set(key,`M${r2(x1)} ${r2(y1)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(x2)} ${r2(y2)}`)}});
 let d='';axisRuns(ax).forEach(([o,k,a,b])=>{const cut=[...stops.get(o+k2(k))].map(v=>v/100).filter(v=>v>a+.005&&v<b-.005).sort((x,y)=>x-y),pts=[a,...cut,b];
  for(let i=0;i+1<pts.length;i++)d+=o==='h'?`M${r2(pts[i])} ${r2(k)}L${r2(pts[i+1])} ${r2(k)}`:`M${r2(k)} ${r2(pts[i])}L${r2(k)} ${r2(pts[i+1])}`});
 other.forEach(v=>d+=v);return d}
const DIE_FIELD=['dieColor','Die lines','s',[['ink','Printed (cut by hand)'],['magenta','Printer die (magenta, not printed)']]];
const cutSt=()=>`fill="none" stroke="${S.ink}" stroke-width="${r2(Math.max(.2,S.sw*.5))}" stroke-linejoin="round"`,foldSt=()=>`fill="none" stroke="${S.ink}" stroke-width="${r2(Math.max(.15,S.sw*.35))}" stroke-dasharray="1.6 1.1"`;

/* score track running round the edge of a sheet: cells in reading order, start corner top-left, clockwise */
B.perimeter=p=>{const L=lay(),c=Math.max(3,Math.min(40,p.cols|0)),r=Math.max(3,Math.min(40,p.rows|0)),d=+p.cell,g=Math.max(0,+p.gap),n=2*c+2*r-4,V=list(p.values).filter(v=>v!==''),M=Math.max(0,p.every|0),k=p.shape==='auto'?S.cellShape:p.shape,st=+p.start,sp=+p.step,W=c*d+(c-1)*g,H=r*d+(r-1)*g;
 const pos=[];for(let i=0;i<c;i++)pos.push([i,0]);for(let j=1;j<r;j++)pos.push([c-1,j]);for(let i=c-2;i>=0;i--)pos.push([i,r-1]);for(let j=r-2;j>=1;j--)pos.push([0,j]);
 const bonus={};String(p.bonus||'').split(/[,;]+/).forEach(t=>{const i=t.indexOf(':');if(i>0){const v=t.slice(i+1).trim();const k=t.slice(0,i).trim();(/^-?\d+$/.test(k)?[+k]:posList(k)).forEach(n=>{bonus[String(n)]=v})}});
 if(p.inner){const q=d+g+1.2;L.guides.push(`<rect x="${r2(q)}" y="${r2(q)}" width="${r2(W-2*q)}" height="${r2(H-2*q)}" fill="none" stroke="${S.ink}" stroke-opacity=".25" stroke-width=".15" stroke-dasharray="1 1"/>`)}
 const TS=+p.textSize>0?+p.textSize:0;pos.forEach(([i,j],ix)=>{const x=i*(d+g),y=j*(d+g),val=st+ix*sp,mile=M&&ix>0&&val%M===0,v=V.length?(V[ix]??''):String(val);SPACES.push([x,y,d,d,'']);
  shp(L,k,x,y,d,d,{fill:mile?mix(S.accent,.28,paneOf()||S.paper):undefined,sw:mile?1.25:1});const bn=bonus[String(val)];
  if(bn){cell(L,v,x,y,d,d,TS||d*.3,{shape:k,style:p.valueStyle});const t=asTok(bn),bx=d*.32/.6;/^[ia]:/.test(t)?cell(L,'a:'+t.slice(2),x+d*.78-bx/2,y+d*.22-bx/2,bx,bx,d*.25):txt(L,t,x+d*.78,y+d*.22,d*.2,{color:S.accent,weight:800})}else if(v!=='')cell(L,v,x,y,d,d,TS?TS*(mile?1.15:1):(mile?.4:.34)*d,{shape:k,style:p.valueStyle})});
 if(p.arrow){const a=d*.22;L.marks.push(`<path d="M${r2(d*.15)} ${r2(-a*1.2)}H${r2(d*1.1)}m${r2(-a)} ${r2(-a*.6)}l${r2(a)} ${r2(a*.6)}l${r2(-a)} ${r2(a*.6)}" fill="none" stroke="${S.accent}" stroke-width="${r2(S.sw*1.1)}" stroke-linecap="round" stroke-linejoin="round"/>`);bb(0,-a*2,d*1.2,a*2)}
 bb(0,0,W,H);cb(0,0,W,H);return L};

/* where a card, a die or a token goes on a board or mat: outline, faint label or icon, optional cost and tag */
B.slot=p=>{const L=lay(),n=Math.max(1,Math.min(12,p.count|0)),[w,h]=sizeOf(p.kind,p.w,p.h),gp=+p.gap,round=p.kind==='token',rr=round?0:Math.min(w,h)*(p.kind==='die'?.14:.05);
 const labs=list(p.labels).filter(v=>v!==''),costs=list(p.costs).filter(v=>v!==''),tags=list(p.tags).filter(v=>v!==''),dash=p.line==='dashed'?` stroke-dasharray="${r2(Math.max(1.2,S.sw*4))} ${r2(Math.max(.9,S.sw*3))}"`:'',fill=p.line==='tint'?mix(S.accent,.14):S.paper;
 for(let i=0;i<n;i++){const x=i*(w+gp),cx=x+w/2,cy=h/2,lab=labs.length?labs[i%labs.length]:'',cost=costs[i]??'',tag=tags[i]??'';SPACES.push([x,0,w,h,lab]);
  L.cells.push(round?`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(w/2)}" fill="${fill}" stroke="${S.ink}" stroke-width="${r2(S.sw)}"${dash}/>`:`<rect x="${r2(x)}" y="0" width="${r2(w)}" height="${r2(h)}" rx="${r2(rr)}" fill="${fill}" stroke="${S.ink}" stroke-width="${r2(S.sw)}"${dash}/>`);
  const m=Math.min(w,h),tk=/^(~?[ia]:|d:)/.test(lab),ic=tk?'':p.icon&&p.icon!=='none'?p.icon:'',tl=tk?'':lab;if(tk){const bx=m*.36/.6;cell(L,lab.replace(/^i:/,'~i:'),cx-bx/2,cy-bx/2,bx,bx,m*.3)}
  if(ic)icon(L,ic,cx,cy-(tl?m*.08:0),m*(tl?.28:.36),{color:mix(S.ink,.28,S.paper)});
  if(tl)txt(L,tl,cx,ic?cy+m*.22:cy,Math.min(m*.11,4.2),{role:'label',color:mix(S.ink,.55,S.paper),maxW:w*.86});
  if(cost!==''){const r=Math.max(2.6,Math.min(5,m*.09));badgeMark(L,p.badge||'auto',cx,h,2*r,asTok(cost));bb(cx-r*1.4,h-r*1.2,2.8*r,2.4*r)}
  if(tag!==''){const r=Math.max(2.2,Math.min(4,m*.07)),in_=1.2+cornerCut(rr),tx=round?cx-w*.36:x+r+in_,ty=round?cy-h*.36:r+in_;badgeMark(L,p.badge||'auto',tx,ty,2*r,asTok(tag))}}
 const W=n*w+(n-1)*gp;bb(0,0,W,h);cb(0,0,W,h);return L};

/* crop marks for a grid of trimmed pieces (cards, tiles): marks stay outside the cut area, optional corner cross-hairs inside */
B.cutmarks=p=>{const L=lay(),c=Math.max(1,Math.min(20,p.cols|0)),r=Math.max(1,Math.min(20,p.rows|0)),[w,h]=sizeOf(p.size||'custom',p.w,p.h),g=Math.max(0,+p.gutter),ln=+p.len,o=+p.offset,W=c*w+(c-1)*g,H=r*h+(r-1)*g;let d='',x2='';
 const xs=[],ys=[];for(let i=0;i<c;i++){xs.push(i*(w+g));xs.push(i*(w+g)+w)}for(let j=0;j<r;j++){ys.push(j*(h+g));ys.push(j*(h+g)+h)}
 const ux=[...new Set(xs.map(v=>r2(v)))],uy=[...new Set(ys.map(v=>r2(v)))];
 ux.forEach(x=>{d+=`M${x} ${r2(-o)}V${r2(-o-ln)}M${x} ${r2(H+o)}V${r2(H+o+ln)}`});uy.forEach(y=>{d+=`M${r2(-o)} ${y}H${r2(-o-ln)}M${r2(W+o)} ${y}H${r2(W+o+ln)}`});
 if(p.cross){const a=Math.min(2,ln*.4);for(let i=1;i<c;i++)for(let j=1;j<r;j++){const x=i*(w+g)-g/2,y=j*(h+g)-g/2;x2+=`M${r2(x-a)} ${r2(y)}H${r2(x+a)}M${r2(x)} ${r2(y-a)}V${r2(y+a)}`}}
 L.lines.push(`<path d="${d}${x2}" fill="none" stroke="${p.color==='registration'?'#000000':S.ink}" stroke-width="${r2(+p.weight)}"/>`);
 if(p.trim)L.guides.push(`<path d="${ux.map(x=>`M${x} 0V${r2(H)}`).join('')}${uy.map(y=>`M0 ${y}H${r2(W)}`).join('')}" fill="none" stroke="${S.accent}" stroke-opacity=".5" stroke-width=".12" stroke-dasharray="1 1"/>`);
 bb(-o-ln,-o-ln,W+2*(o+ln),H+2*(o+ln));cb(0,0,W,H);return L};

/* tuck box for a deck: glue tab, back, side, front, side; lid and tuck flap on the back, dust flaps on the sides, thumb notch on the front */
B.tuckbox=p=>{const L=lay(),cl=+p.clearance,[sw0,sh0]=sizeOf(p.size||'custom',p.w,p.h),W=sw0+cl,H=sh0+cl,D=+p.depth+cl*.5,T=Math.min(+p.tuck,H*.4),g=+p.glue,y0=D+T,r=Math.min(T*.45,W*.12),ins=Math.min(1,W*.02),df=D*.92,ch=Math.min(D*.5,4);
 const xb=g,xs1=g+W,xf=g+W+D,xs2=g+2*W+D,xe=g+2*W+2*D,yb=y0+H;
 const nr=p.notch?Math.min(W*.45,Math.max(2,+p.notchR||Math.min(W*.2,10))):0,P=(x,y)=>`${r2(x)} ${r2(y)}`;
 let d=`M${P(xb,y0)}L${P(0,y0+g*.7)}L${P(0,yb-g*.7)}L${P(xb,yb)}`;
 d+=`L${P(xb,yb+D)}L${P(xb+ins,yb+D)}L${P(xb+ins,yb+D+T-r)}Q${P(xb+ins,yb+D+T)} ${P(xb+ins+r,yb+D+T)}L${P(xb+W-ins-r,yb+D+T)}Q${P(xb+W-ins,yb+D+T)} ${P(xb+W-ins,yb+D+T-r)}L${P(xb+W-ins,yb+D)}L${P(xs1,yb+D)}L${P(xs1,yb)}`;
 d+=`L${P(xs1,yb+df-ch)}L${P(xs1+ch,yb+df)}L${P(xf-ch*.4,yb+df)}L${P(xf,yb+1)}L${P(xf,yb)}L${P(xs2,yb)}`;
 d+=`L${P(xs2,yb+1)}L${P(xs2+ch*.4,yb+df)}L${P(xe-ch,yb+df)}L${P(xe,yb+df-ch)}L${P(xe,y0-df+ch)}L${P(xe-ch,y0-df)}L${P(xs2+ch*.4,y0-df)}L${P(xs2,y0-1)}L${P(xs2,y0)}`;
 d+=nr?`L${P(xf+W/2+nr,y0)}A${r2(nr)} ${r2(nr)} 0 0 1 ${P(xf+W/2-nr,y0)}`:'';
 d+=`L${P(xf,y0)}L${P(xf,y0-1)}L${P(xf-ch*.4,y0-df)}L${P(xs1+ch,y0-df)}L${P(xs1,y0-df+ch)}L${P(xs1,y0)}L${P(xs1,y0-D)}`;
 d+=`L${P(xb+W-ins,y0-D)}L${P(xb+W-ins,y0-D-T+r)}Q${P(xb+W-ins,y0-D-T)} ${P(xb+W-ins-r,y0-D-T)}L${P(xb+ins+r,y0-D-T)}Q${P(xb+ins,y0-D-T)} ${P(xb+ins,y0-D-T+r)}L${P(xb+ins,y0-D)}L${P(xb,y0-D)}Z`;
 L.cells.push(`<path d="${d}" fill="${S.paper}"/>`);const dm=p.dieColor==='magenta'?'magenta':'ink';dieLine(L,d,'cut',dm);
 const f=`M${r2(xb)} ${r2(y0)}V${r2(yb)}M${r2(xs1)} ${r2(y0)}V${r2(yb)}M${r2(xf)} ${r2(y0)}V${r2(yb)}M${r2(xs2)} ${r2(y0)}V${r2(yb)}M${r2(xb)} ${r2(y0)}H${r2(xb+W)}M${r2(xb+ins)} ${r2(y0-D)}H${r2(xb+W-ins)}M${r2(xb)} ${r2(yb)}H${r2(xb+W)}M${r2(xb+ins)} ${r2(yb+D)}H${r2(xb+W-ins)}M${r2(xs1)} ${r2(y0)}H${r2(xf)}M${r2(xs2)} ${r2(y0)}H${r2(xe)}M${r2(xs1)} ${r2(yb)}H${r2(xf)}M${r2(xs2)} ${r2(yb)}H${r2(xe)}`;
 dieLine(L,f,'crease',dm);
 if(p.labels){const lb=(t,x,y,s,rot)=>L.guides.push(`<text x="${r2(x)}" y="${r2(y)}"${rot?` transform="rotate(${rot} ${r2(x)} ${r2(y)})"`:''} font-family="${esc(S.labelFont)}, sans-serif" font-size="${r2(s)}" fill="${S.accent}" fill-opacity=".55" text-anchor="middle" dominant-baseline="middle" data-deco="1">${esc(t)}</text>`),s=Math.min(5,W*.07);
  const PN=list(p.panelNames||'Back,Front,Top,Bottom,Glue'),pn=i=>PN[i]??'';lb(pn(0),xb+W/2,y0+H/2,s);lb(pn(1),xf+W/2,y0+H/2,s);lb(pn(2),xb+W/2,y0-D/2,Math.min(s,D*.5));lb(pn(3),xb+W/2,yb+D/2,Math.min(s,D*.5));lb(pn(4),g/2,y0+H/2,Math.min(s*.6,g*.45),-90)}
 bb(0,0,xe,yb+D+T);cb(0,0,xe,yb+D+T);return L};

/* volvelle (wheel chart): a base disc with two rings of values and a smaller top disc with a pointer and a window onto the inner ring */
B.volvelle=p=>{const L=lay(),R=+p.size/2,n=Math.max(2,Math.min(24,p.segments|0)),A=list(p.outer).filter(v=>v!==''),Bv=list(p.inner).filter(v=>v!==''),gap=6,ri=R*.7,cx=R,cy=R,cx2=2*R+gap+R*.74,P=(c,y,rr,a)=>[c+rr*Math.sin(a),y-rr*Math.cos(a)],seg=Math.PI*2/n;
 const dm=p.dieColor==='magenta'?'magenta':'ink';dieLine(L,`M${r2(cx-R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx+R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx-R)} ${r2(cy)}Z`,'cut',dm);
 L.cells.push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R)}" fill="${S.paper}"/><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(ri)}" fill="none" stroke="${S.ink}" stroke-width="${r2(S.sw*.6)}"/><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R*.4)}" fill="none" stroke="${S.ink}" stroke-width="${r2(S.sw*.4)}"/>`);
 let sp='';for(let i=0;i<n;i++){const a=(i+.5)*seg,[x1,y1]=P(cx,cy,R*.4,a),[x2,y2]=P(cx,cy,R,a);sp+=`M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}`}L.lines.push(`<path d="${sp}" stroke="${S.ink}" stroke-width="${r2(S.sw*.4)}"/>`);
 for(let i=0;i<n;i++){const a=i*seg,[ox,oy]=P(cx,cy,(R+ri)/2,a),[ix,iy]=P(cx,cy,(ri+R*.4)/2,a),cap=Math.min((R-ri)*.42,2*Math.PI*(R+ri)/2/n*.32);
  const ov=A.length?A[i%A.length]:String(i+1),iv=Bv.length?Bv[i%Bv.length]:'';if(ov)cell(L,ov,ox-cap*1.5,oy-cap*1.5,cap*3,cap*3,cap,{noFrame:true});if(iv)cell(L,iv,ix-cap*1.5,iy-cap*1.5,cap*3,cap*3,cap*.92,{noFrame:true})}
 const top=ri-.6,wa=seg*.42,w0=R*.42,w1=ri-1.4,[a1x,a1y]=P(cx2,cy,w0,-wa),[a2x,a2y]=P(cx2,cy,w1,-wa),[a3x,a3y]=P(cx2,cy,w1,wa),[a4x,a4y]=P(cx2,cy,w0,wa),pt=R*.12;
 const td=`M${r2(cx2-pt)} ${r2(cy-top+.4)}L${r2(cx2)} ${r2(cy-R*.97)}L${r2(cx2+pt)} ${r2(cy-top+.4)}A${r2(top)} ${r2(top)} 0 1 1 ${r2(cx2-pt)} ${r2(cy-top+.4)}Z`;dieLine(L,td,'cut',dm);L.cells.push(`<path d="${td}" fill="${S.paper}"/><path d="M${r2(cx2-pt*.55)} ${r2(cy-top+1.2)}L${r2(cx2)} ${r2(cy-R*.97+2.2)}L${r2(cx2+pt*.55)} ${r2(cy-top+1.2)}Z" fill="${S.accent}"/>`);
 const wd=`M${r2(a1x)} ${r2(a1y)}L${r2(a2x)} ${r2(a2y)}A${r2(w1)} ${r2(w1)} 0 0 1 ${r2(a3x)} ${r2(a3y)}L${r2(a4x)} ${r2(a4y)}A${r2(w0)} ${r2(w0)} 0 0 0 ${r2(a1x)} ${r2(a1y)}Z`;L.cells.push(`<path d="${wd}" fill="${mix(S.ink,.08,S.paper)}"/>`);dieLine(L,wd,'cut',dm);
 const cr=Math.max(1.2,R*.04);[cx,cx2].forEach(x=>L.marks.push(`<path d="M${r2(x-cr)} ${r2(cy)}H${r2(x+cr)}M${r2(x)} ${r2(cy-cr)}V${r2(cy+cr)}" stroke="${S.ink}" stroke-width=".2"/><circle cx="${r2(x)}" cy="${r2(cy)}" r="${r2(cr*.45)}" fill="none" stroke="${S.ink}" stroke-width=".2"/>`));
 if(p.title)txt(L,p.title,cx2,cy+top*.45,Math.min(R*.09,4),{role:'label',maxW:top*1.3});
 bb(0,0,cx2+top,2*R);cb(0,0,cx2+top,2*R);return L};

/* play money: guilloché border, rosette, denomination in the corners and large on the right, title, serial */
function guilloche(cx,cy,R,r,dd,turns,steps){let d='';const N=steps||600;for(let i=0;i<=N;i++){const t=i/N*Math.PI*2*turns,x=cx+(R-r)*Math.cos(t)+dd*Math.cos((R-r)/r*t),y=cy+(R-r)*Math.sin(t)-dd*Math.sin((R-r)/r*t);d+=(i?'L':'M')+r2(x)+' '+r2(y)}return d}
B.note=p=>{const L=lay(),w=+p.w,h=+p.h,m=Math.min(w,h),b=Math.max(2.2,m*.07),col=p.tone==='ink'?S.ink:p.tone==='accent2'?S.accent2:S.accent;
 L.cells.push(`<rect width="${r2(w)}" height="${r2(h)}" rx="${r2(Math.min(2,m*.03))}" fill="${p.tint?mix(col,.08,S.paper):S.paper}" stroke="${S.ink}" stroke-width="${r2(S.sw)}"/>`);
 /* woven border: two phase-shifted sine lines on each edge */
 let wv='';const wave=(x0,y0,len,hz,ph)=>{const N=Math.max(20,Math.round(len/.8));for(let i=0;i<=N;i++){const t=i/N*len,o=Math.sin(t/len*Math.PI*2*Math.round(len/4)+ph)*b*.32;const x=hz?x0+t:x0+o,y=hz?y0+o:y0+t;wv+=(i?'L':'M')+r2(x)+' '+r2(y)}};
 [0,Math.PI].forEach(ph=>{wave(b*.5,b*.5,w-b,true,ph);wave(b*.5,h-b*.5,w-b,true,ph);wave(b*.5,b*.5,h-b,false,ph);wave(w-b*.5,b*.5,h-b,false,ph)});
 L.lines.push(`<path d="${wv}" fill="none" stroke="${col}" stroke-width="${r2(Math.max(.12,S.sw*.3))}"/><rect x="${r2(b)}" y="${r2(b)}" width="${r2(w-2*b)}" height="${r2(h-2*b)}" fill="none" stroke="${col}" stroke-width="${r2(S.sw*.5)}"/>`);
 /* zones inside the border: rosette lower-left, portrait in the middle, value on the right; two corner values; title along the top; serials top-right and bottom-centre */
 const X0=b+1,X1=w-b-1,Y0=b+1,Y1=h-b-1,IH=Y1-Y0,cs=Math.max(2.2,Math.min(IH*.1,5)),cr=cs*1.05,zl=(X1-X0)*.3,zr=(X1-X0)*.32,ser=p.serial?String(p.serial):'',ss=Math.min(IH*.055,2.4);
 const corner=(x,y)=>{shp(L,'circle',x-cr,y-cr,2*cr,2*cr,{fill:S.paper,noShadow:true,layer:'caps'});txt(L,p.value,x,y,cs*(String(p.value).length>2?.5:String(p.value).length>1?.6:.8),{weight:800,maxW:cr*1.45})};
 if(p.corners!=='none'){corner(X0+cr,Y0+cr);corner(X1-cr,Y1-cr)}if(p.corners==='four'){corner(X1-cr,Y0+cr+(ser?ss*1.6+.6:0));corner(X0+cr,Y1-cr)}
 const rr=Math.max(3,Math.min(zl/2-.5,(IH-(p.corners==='none'?0:2*cr+1.5))/2-(p.corners==='four'?cr:0))),rcx=X0+zl/2,rcy=p.corners==='four'?Y0+IH/2:Y1-rr-.3;
 if(p.rosette)L.lines.push(`<path d="${guilloche(rcx,rcy,rr/1.33,rr/1.33*.29,rr/1.33*.62,7)}" fill="none" stroke="${col}" stroke-width=".13" stroke-opacity=".9"/><path d="${guilloche(rcx,rcy,rr*.62,rr*.62*.23,rr*.62*.5,13)}" fill="none" stroke="${col}" stroke-width=".11" stroke-opacity=".75"/>`);
 const ts=Math.min(IH*.085,4.2),serW=ser?textW(ser,ss,'body'):0,tL=X0+(p.corners==='none'?1:2*cr+2),tR=X1-(ser?serW+3:p.corners==='four'?2*cr+2:2);
 if(p.title)txt(L,p.title,(tL+tR)/2,Y0+ts*.9,ts,{role:'title',maxW:tR-tL});
 if(ser){txt(L,ser,X1-serW/2-.5,Y0+ss*.9,ss,{role:'body',color:col})}
 const vx=X1-zr/2,curS=Math.min(IH*.07,3.6);const four=p.corners==='four',zx0=vx-zr/2,cornerX=X1-2*cr-.6,tTop=four?Y0+2*cr+(ser?ss*1.6+.6:0)+.6:Y0+ts*2,tBot=Y1-(p.corners==='none'?0:2*cr)-.6,extra=p.currency?curS*1.9:0;
 let cap=Math.min(IH*.42,zr*.9/Math.max(.5,textW(p.value,1)),Math.max(2,(tBot-tTop-extra)*.95));const vy=(tTop+tBot-extra)/2;
 txt(L,p.value,vx,vy,cap,{weight:800,color:col});if(p.currency)txt(L,p.currency,vx,vy+cap/2+curS*1.15,curS,{role:'label',maxW:zr-1});
 const mx0=X0+zl+2,mx1=X1-zr-2,oy0=Y0+ts*2+1.5,oy1=Y1-(ser?ss*2.2:1),ox=(mx0+mx1)/2,oy=(oy0+oy1)/2,erx=Math.max(3,Math.min((mx1-mx0)/2,(oy1-oy0)*.42)),ery=Math.max(3,(oy1-oy0)/2);
 if(p.portrait&&mx1-mx0>8){L.guides.push(`<ellipse cx="${r2(ox)}" cy="${r2(oy)}" rx="${r2(erx-.8)}" ry="${r2(ery-.8)}" fill="none" stroke="${S.ink}" stroke-opacity=".35" stroke-width=".2" stroke-dasharray="1 1"/>`);L.lines.push(`<ellipse cx="${r2(ox)}" cy="${r2(oy)}" rx="${r2(erx)}" ry="${r2(ery)}" fill="none" stroke="${col}" stroke-width="${r2(S.sw*.5)}"/>`)}
 if(ser)txt(L,ser,ox,Y1-ss*.9,ss,{role:'body',color:col});
 bb(0,0,w,h);L.core={x:0,y:0,w,h};return L};

/* ---------- 2026-12 surfaces II: rondel, letter tiles / word rows, clue grid, fold pieces (tent card, standee) ---------- */

/* rondel: a ring of action spaces walked clockwise; wedges with a gap, an icon and a label each, chevrons in the gaps, a hub */
B.rondel=p=>{const L=lay(),R=+p.size/2,n=Math.max(3,Math.min(16,p.spaces|0)),ri=R*Math.max(.25,Math.min(.7,+p.hub)),gp=Math.max(.6,+p.gap),I=list(p.icons).filter(v=>v!==''),T=list(p.labels).filter(v=>v!==''),C=list(p.costs).filter(v=>v!==''),seg=Math.PI*2/n,c=R,P=(rr,a)=>[c+rr*Math.sin(a),c-rr*Math.cos(a)];
 for(let i=0;i<n;i++){const a0=i*seg-seg/2,a1=a0+seg,dO=gp/2/R,dI=gp/2/ri,[x1,y1]=P(R,a0+dO),[x2,y2]=P(R,a1-dO),[x3,y3]=P(ri,a1-dI),[x4,y4]=P(ri,a0+dI),lg=seg>Math.PI?1:0;
  const pts=[],N=Math.max(6,Math.round(seg*24/Math.PI));for(let q=0;q<=N;q++)pts.push(P(R,a0+dO+(a1-dO-a0-dO)*q/N));for(let q=N;q>=0;q--)pts.push(P(ri,a0+dI+(a1-dI-a0-dI)*q/N));
  shp(L,'custom',0,0,2*R,2*R,{pts,fill:i===0&&p.startTint?mix(S.accent,.22):undefined});
  const cost=C[i]??'',a=i*seg,cr_=Math.max(1.6,(R-ri)*.1),[cx2,cy2]=P(R-(R-ri)*.1,a);let mid=(R+ri)/2-(cost?(R-ri)*.1:0);const chord=2*mid*Math.sin(seg/2),room=Math.min(chord*.78,(R-ri)*.9),ls=T.length?Math.min((R-ri)*.11,2.6,room*.16):0,isz=I.length?Math.min((R-ri)*.4,room*.55):0,stack=isz+(ls?ls*1.9:0);
   /* the icon and label move in toward the hub until they clear the cost badge */const tw_=T.length?Math.min(room,textW(T[i%T.length],ls,'label')):isz,near=m=>{const [x,y]=P(m,a),dx=Math.max(0,Math.abs(cx2-x)-tw_/2),dy=Math.max(0,Math.abs(cy2-y)-stack/2);return Math.hypot(dx,dy)-cr_*(['square','rounded','tab'].includes(!p.badge||p.badge==='auto'?S.badge:p.badge)?1.3:1)-badgeOver(2*cr_,cost,p.badge)};if(cost)for(let q=0;q<14&&near(mid)<1;q++)mid-=(R-ri)*.02;const [mx,my]=P(mid,a),top=my-stack/2;
  if(I.length){const bx=isz/.6;cell(L,asTok(I[i%I.length]),mx-bx/2,top+isz/2-bx/2,bx,bx,isz*.7)}
  if(T.length)txt(L,T[i%T.length],mx,top+isz+(isz?ls*1.15:0)+ls*.5,ls,{role:'label',maxW:room});
  if(cost)badgeMark(L,p.badge||'auto',cx2,cy2,2*cr_,asTok(cost));
  if(p.arrows){/* toward the rim, where the spaces are widest and the labels leave room */const [gx,gy]=P(ri+(R-ri)*.78,a1),ch=Math.max(1.1,Math.min((R-ri)*.08,2.4)),ang=a1*180/Math.PI;L.marks.push(`<circle cx="${r2(gx)}" cy="${r2(gy)}" r="${r2(ch*1.25)}" fill="${S.paper}" stroke="${S.accent}" stroke-width="${r2(Math.max(.15,S.sw*.5))}"/><path d="M${r2(-ch*.4)} ${r2(-ch)}L${r2(ch*.45)} 0L${r2(-ch*.4)} ${r2(ch)}" transform="translate(${r2(gx)} ${r2(gy)}) rotate(${r2(ang)})" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(.25,S.sw))}" stroke-linecap="round" stroke-linejoin="round"/>`)}}
 shp(L,'circle',c-ri+gp,c-ri+gp,2*(ri-gp),2*(ri-gp),{surface:true});if(p.title)txt(L,p.title,c,c,Math.min(ri*.22,5),{role:'title',maxW:ri*1.5});
 bb(0,0,2*R,2*R);return L};

/* letter tiles (pre-printed letters with point values) or a word row (write-in boxes with value corners and premium squares) */
/* skins that draw in the corners or along the top: a letter tile has no room for that and a score box, so it gets a clean edge */
const CORNERED=['brackets','engraved','ticket','glaze','header','weft','starcut','tocapu','fretcorner','gridsquare','slab','lattice'];
B.letters=p=>{if(p.valueBox){if(CORNERED.includes(S.cellSkin))S.cellSkin='plain';if(S.border==='double')S.border='single';S.relief='none'}const L=lay(),s=+p.cell,g=+p.gap,k=p.shape==='auto'?S.cellShape:p.shape,vs=Math.max(1,s*.22);
 if(p.mode==='tiles'){const toks=list(p.letters).filter(v=>v!==''),cols=Math.max(1,p.cols|0);toks.forEach((t,i)=>{const m=t.match(/^([^0-9]+)(\d+)?$/)||[t,t,''],ch=m[1],v=m[2]||'',x=(i%cols)*(s+g),y=Math.floor(i/cols)*(s+g);
   shp(L,k,x,y,s,s,{});{const tail=/[QJgjpqy]/.test(ch),lc=s*(v.length>1?.42:.46)*(tail?v.length>1?.8:.84:1);const vl=S.cellSkin==='engraved';txt(L,ch,x+s/2+(v?(vl?1:-1)*s*(v.length>1?tail?.15:.1:.05):0),y+s/2-(tail?lc*.12:0)-(v?s*(tail?.11:.07):0),lc,{weight:800,maxW:s*(v.length>1?.5:.62)})}if(v){const q=cornerSpot(k,x,y,s,s,vs,S.cellSkin==='engraved'?'bl':'br');txt(L,v,q.x,q.y,q.cap,{anchor:q.anchor,color:q.color||S.accent,weight:700})}});
  const rows=Math.ceil(Math.max(1,toks.length)/cols);bb(0,0,Math.min(cols,Math.max(1,toks.length))*(s+g)-g,rows*(s+g)-g);return L}
 const n=Math.max(1,Math.min(30,p.length|0)),prem={},ptn={};String(p.premium||'').split(/[,;]+/).forEach(t=>{const m=t.trim().match(/^(.+?)@([\d*\/\- ]+)(?::\s*(accent2?|ink|[1-6]))?$/);if(m)posList(m[2]).forEach(k=>{prem[k-1]=m[1].trim();if(m[3])ptn[k-1]=m[3]})});
 const pcol=i=>{const t=ptn[i];return t?(t==='ink'?S.ink:t==='accent'?S.accent:t==='accent2'?S.accent2:S.palette[+t-1]||S.accent):/W/i.test(prem[i])?S.accent:S.accent2};
 for(let i=0;i<n;i++){const x=i*(s+g),pr=prem[i];shp(L,k,x,0,s,s,{fill:pr?mix(pcol(i),.22):undefined});
  if(pr){const q=cornerSpot(k,x,0,s,s,vs,'tl');txt(L,pr,q.x,q.y,q.cap,{anchor:'start',role:'label',color:q.color||pcol(i),bg:q.bg||mix(pcol(i),.22)})}
  if(p.valueBox){/* a handwritten figure needs a 4 mm cell (ABS and ABBYY form standards); capped so the tile keeps room for its letter */const rk=RECTS.includes(k)?rrOf(k,s,s):0,b=Math.min(s*.42,Math.max(4,s*.28)),br=Math.min(b*.25,rk*.5),e=Math.max(.6,S.sw*1.5)+Math.max(Math.min(skinInset(s),.6),cornerCut(rk)-cornerCut(br)),bx=x+s-b-e,by=s-b-e;L.marks.push(`<rect x="${r2(bx)}" y="${r2(by)}" width="${r2(b)}" height="${r2(b)}" rx="${r2(br)}" fill="${S.paper}" stroke="${faint()}" stroke-width="${r2(Math.max(.12,S.sw*.5))}"/>`)}}
 if(p.total){const x=n*(s+g)+g*2+s*.3,w=s*1.4;txt(L,'=',x-s*.15-g,s/2,s*.3,{color:faint()});shp(L,k,x,0,w,s,{fill:mix(S.accent,.14),sw:1.4})}
 bb(0,0,n*(s+g)-g+(p.total?g*2+s*1.7:0),s);return L};

/* clue grid (nonogram): column clues stacked above, row clues to the left, heavier rules every five cells */
B.clues=p=>{const L=lay(),s=+p.cell,rg=Math.max(0,p.region|0),CC=String(p.colClues).split(/\||\n/).map(t=>t.trim().split(/[\s,]+/).filter(Boolean)),RC=String(p.rowClues).split(/\||\n/).map(t=>t.trim().split(/[\s,]+/).filter(Boolean)),c=CC.length,r=RC.length,cs=s*.48,
 mH=Math.max(1,...CC.map(a=>a.length)),cw=Math.max(...RC.map(a=>a.reduce((w,t)=>w+textW(t,cs)+s*.32,0)),s),top=mH*s*.82+s*.3,left=cw+s*.3;
 if(p.tintClues){L.band.push(`<rect x="${r2(left)}" y="0" width="${r2(c*s)}" height="${r2(top-s*.15)}" fill="${mix(S.accent,.1)}"/><rect x="0" y="${r2(top)}" width="${r2(left-s*.15)}" height="${r2(r*s)}" fill="${mix(S.accent,.1)}"/>`)}
 L.cells.push(`<rect x="${r2(left)}" y="${r2(top)}" width="${r2(c*s)}" height="${r2(r*s)}" fill="${paneOf()||surfaceFill()}"/>`);cb(left,top,c*s,r*s);const gi=paneOf()?S.paper:S.ink;
 let d='',D='';for(let i=0;i<=c;i++){const x=left+i*s,heavy=(rg>0&&i%rg===0)||i===0||i===c;(heavy?D+=`M${r2(x)} ${r2(top)}V${r2(top+r*s)}`:d+=`M${r2(x)} ${r2(top)}V${r2(top+r*s)}`)}
 for(let j=0;j<=r;j++){const y=top+j*s,heavy=(rg>0&&j%rg===0)||j===0||j===r;(heavy?D+=`M${r2(left)} ${r2(y)}H${r2(left+c*s)}`:d+=`M${r2(left)} ${r2(y)}H${r2(left+c*s)}`)}
 L.lines.push(`<path d="${d}" stroke="${gi}" stroke-width="${r2(S.sw*.6)}"/><path d="${D}" stroke="${gi}" stroke-width="${r2(S.sw*1.5)}" stroke-linecap="square"/>`);
 CC.forEach((a,i)=>{const x=left+i*s+s/2;a.forEach((t,k)=>txt(L,t,x,top-s*.3-(a.length-1-k)*s*.82-s*.3,cs,{}))});
 RC.forEach((a,j)=>{const y=top+j*s+s/2;let x=left-s*.3;[...a].reverse().forEach(t=>{const w=textW(t,cs);txt(L,t,x-w/2,y,cs,{});x-=w+s*.32})});
 bb(0,0,left+c*s,top+r*s);return L};

/* fold pieces: a tent card (two faces, the upper one upside down so both read from each side) or a standee (mirrored figure on a fold, two base tabs) */
B.fold=p=>{const L=lay(),dm=p.dieColor==='magenta'?'magenta':'ink',w=+p.w,h=+p.h,b=+p.base,C=`fill="none" stroke="${S.ink}" stroke-width="${r2(Math.max(.2,S.sw*.5))}" stroke-linejoin="round"`,F=`fill="none" stroke="${S.ink}" stroke-width="${r2(Math.max(.15,S.sw*.35))}" stroke-dasharray="1.6 1.1"`,ts=Math.min(h*.12,w*.07,6);
 /* the title sits in its own band beside the fold, outside the art safe area, so art never runs under the name */
 const face=(y,flip)=>{const cx=w/2,band=p.title?3+ts*1.7:3,a0=y+(flip?3:band),a1=y+h-(flip?band:3),cy=(a0+a1)/2;L.guides.push(`<rect x="${r2(3)}" y="${r2(a0)}" width="${r2(w-6)}" height="${r2(a1-a0)}" fill="none" stroke="${S.accent}" stroke-opacity=".45" stroke-width=".15" stroke-dasharray="1 1"/>`);
  if(p.kind==='standee')L.guides.push(`<ellipse cx="${r2(cx)}" cy="${r2(cy)}" rx="${r2(w*.32)}" ry="${r2((a1-a0)*.46)}" fill="none" stroke="${S.ink}" stroke-opacity=".3" stroke-width=".15" stroke-dasharray="1 1"/>`);
  if(p.title){const ty=flip?y+h-3-ts*.85:y+3+ts*.85;if(flip){const ln=lay(),sv={...BB},sc={...CB};txt(ln,p.title,0,0,ts,{role:'title',maxW:w-8});BB=sv;CB=sc;L.text.push(`<g transform="translate(${r2(cx)} ${r2(ty)}) rotate(180)">${ln.text.join('')}</g>`)}else txt(L,p.title,cx,ty,ts,{role:'title',maxW:w-8})}};
 if(p.kind==='tent'){const H=2*h+(b>0?2*b:0),y0=b>0?b:0;L.cells.push(`<rect x="0" y="0" width="${r2(w)}" height="${r2(H)}" fill="${S.paper}"/>`);dieLine(L,`M0 0H${r2(w)}V${r2(H)}H0Z`,'cut',dm);let f=`M0 ${r2(y0+h)}H${r2(w)}`;if(b>0)f+=`M0 ${r2(b)}H${r2(w)}M0 ${r2(H-b)}H${r2(w)}`;dieLine(L,f,'crease',dm);
  if(b>0){txt(L,p.glueText,w/2,b/2,Math.min(b*.4,2.4),{color:faint()});txt(L,p.glueText,w/2,H-b/2,Math.min(b*.4,2.4),{color:faint()})}face(y0,true);face(y0+h,false);bb(0,0,w,H);cb(0,0,w,H);return L}
 /* standee: tab, back face (mirrored), front face, tab */
 const H=2*h+2*b;L.cells.push(`<rect x="0" y="0" width="${r2(w)}" height="${r2(H)}" fill="${S.paper}"/>`);dieLine(L,`M0 0H${r2(w)}V${r2(H)}H0Z`,'cut',dm);dieLine(L,`M0 ${r2(b)}H${r2(w)}M0 ${r2(b+h)}H${r2(w)}M0 ${r2(b+2*h)}H${r2(w)}`,'crease',dm);
 if(p.slot){const sl=Math.min(w*.3,12);dieLine(L,`M${r2(w/2-sl/2)} ${r2(b*.5)}H${r2(w/2+sl/2)}M${r2(w/2-sl/2)} ${r2(H-b*.5)}H${r2(w/2+sl/2)}`,'cut',dm)}
 face(b,true);face(b+h,false);bb(0,0,w,H);cb(0,0,w,H);return L};

B.text=p=>{const L=lay(),cap=+p.size,role=p.font==='label'?'label':p.font==='title'?'title':p.font==='numeral'?undefined:'body',r=spec(role),wt=p.weight&&p.weight!=='auto'?clampW(p.weight):r.wt,M=met(r.fam,r.ital,wt),fsz=cap/(M.capR||.7),lh=fsz*(+p.lineHeight||1.25);
 const cs=p.caps?'upper':role==='label'||role==='title'?r.cs:'none',trk=(p.caps?.04:0)+(role==='label'||role==='title'?r.tr:0),txt0=l=>cs==='upper'?l.toUpperCase():l;
 const lw=l=>strW(txt0(l),cap,r.fam,r.ital,wt)*1.04+Math.max(0,txt0(l).length-1)*trk*fsz;
 // a fixed width wraps at spaces
 const wrap=l=>{const out=[];let cur='';l.split(' ').forEach(w=>{const next=cur?cur+' '+w:w;if(cur&&lw(next)>+p.width+.01){out.push(cur);cur=w}else cur=next});return cur||!out.length?[...out,cur]:out};
 const lines=String(p.text||'').split('\n').flatMap(l=>p.width>0?wrap(l):[l]),natural=Math.max(...lines.map(lw)),W=Math.max(1,p.width>0?+p.width:natural),pad=p.frame==='none'?0:+p.pad;
 // a single word wider than the block shrinks as far as FIT_FLOOR, then runs past it and is marked data-over
 const fit=Math.min(1,W/Math.max(.01,natural)),k=Math.max(fit,Math.min(1,FIT_FLOOR/cap)),over=fit<k-.001,c2=cap*k,f2=fsz*k,lh2=lh*k,H2=lines.length*lh2;
 const Hv=(lines.length-1)*lh2+c2*1.3;if(p.frame==='box')shp(L,'square',-pad,-pad,W+2*pad,Hv+2*pad,{plain:true,surface:true});else if(p.frame==='ledger')ln(L,-pad,H2+pad*.4,W+pad,H2+pad*.4,{sw:1.2});bb(r.ital?-c2*.2:0,-c2*.12,W+(r.ital?c2*.55:0),c2*.12);bb(0,0,W,H2+(r.ital?c2*.1:0));
 const x=p.align==='center'?W/2:p.align==='right'?W:0,an=p.align==='center'?'middle':p.align==='right'?'end':'start',col0=p.color==='accent'?S.accent:p.color==='faint'?faint():S.ink,col=col0===S.ink?col0:legible(col0,[S.paper,mix(S.accent,.35,S.paper)],needFor(c2,wt));
 L.text.push(`<text font-family="${ffam(r.fam)}" font-size="${r2(f2)}" font-weight="${wt}"${r.ital?' font-style="italic"':''} fill="${col}" data-cap="${r2(c2)}"${an!=='start'?` text-anchor="${an}"`:''}${trk?` letter-spacing="${r2(trk*f2)}"`:''}${over?' data-over="1"':''}>${lines.map((l,i)=>`<tspan x="${r2(x)}" y="${r2(c2-(M.desc||0)*f2+i*lh2)}">${esc(txt0(l))||' '}</tspan>`).join('')}</text>`);bb(0,0,W,H2);if(over){const w=natural*k;bb(p.align==='center'?(W-w)/2:p.align==='right'?W-w:0,0,w,H2)}return L};

B.table=p=>{const L=lay(),cols=list(p.cols).filter((_,i,a)=>a.length>1||a[0]),CM=matrix(p.cells),rows0=list(p.rows),hasRowL=rows0.some(Boolean),rows=hasRowL?rows0:[],nc=Math.max(1,cols.length,...CM.map(r=>r.length)),nr=Math.max(1,rows.length,CM.length),CW=list(p.colW).map(Number).filter(v=>v>0),cwOf=c=>CW.length?CW[Math.min(c,CW.length-1)]:10,rh=+p.rowH,sz=+p.size||rh*.42;
 const lw=hasRowL?(+p.firstW>0?+p.firstW:Math.max(...rows.map(r=>textW(r,sz*.85,'label')))+3):0,hh=p.header?rh:0,CX=[lw];for(let c=0;c<nc;c++)CX.push(CX[c]+cwOf(c));const W=CX[nc],H=hh+nr*rh,cw=cwOf(0);
 decoFrame(L,0,0,W,H);shp(L,'square',0,0,W,H,{single:true,sw:+p.outer||S.outer,surface:true,noShadow:FRAME_DECOR.includes(minorSkin())});
 const cut=v=>L.cells.push(cutTo('square',0,0,W,H,v));
 if(p.header&&p.headerFill)cut(`<rect x="${r2(lw)}" y="0" width="${r2(W-lw)}" height="${r2(hh)}" fill="${mix(S.accent,.2)}"/>`);
 if(p.zebra)for(let r=1;r<nr;r+=2)cut(`<rect x="0" y="${r2(hh+r*rh)}" width="${r2(W)}" height="${r2(rh)}" fill="${mix(S.ink,.05,S.paper)}"/>`);
 if(p.totalCol)cut(`<rect x="${r2(CX[nc-1])}" y="${r2(hh)}" width="${r2(cwOf(nc-1))}" height="${r2(nr*rh)}" fill="${mix(S.accent,.1)}"/>`);
 if(lw)ln(L,lw,0,lw,H,{cap:'butt',sw:1.2});for(let c=1;c<nc;c++)ln(L,CX[c],0,CX[c],H,{cap:'butt',sw:p.totalCol&&c===nc-1?1.2:.55});
 if(hh)ln(L,0,hh,W,hh,{cap:'butt',sw:1.2});for(let r=1;r<nr;r++)ln(L,0,hh+r*rh,W,hh+r*rh,{cap:'butt',sw:p.totalRow&&r===nr-1?1.4:.55});
 if(p.header){const hs=Math.min(sz*.8,...cols.map((c,i)=>c&&!/^[\d\s+\-−×]+$/.test(c)?sz*.8*Math.min(1,(cwOf(i)-1.6)/Math.max(.01,textW(c,sz*.8,'label'))):sz*.8));if(p.corner)txt(L,p.corner,1.5,hh/2,sz*.8,{anchor:'start',role:'label',maxW:Math.max(2,lw-2.4)});cols.forEach((c,i)=>txt(L,c,CX[i]+cwOf(i)/2,hh/2,/^[\d\s+\-−×]+$/.test(c)?sz*.8:hs,{role:'label',maxW:cwOf(i)-1.6}))}
 rows.forEach((r,i)=>txt(L,r,1.5,hh+i*rh+rh/2,sz*.85,{anchor:'start',role:'label',maxW:lw-3,color:p.totalRow&&i===nr-1?S.ink:undefined}));
 for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){const t=(CM[r]||[])[c];if(t)cell(L,t,CX[c],hh+r*rh,cwOf(c),rh,sz,{weight:p.totalRow&&r===nr-1?800:undefined})}
 return L};
B.dots=p=>{const L=lay(),C=Math.max(1,Math.min(60,p.cols|0)),R=Math.max(1,Math.min(60,p.rows|0)),g=+p.spacing,d=+p.dot,tri=p.kind==='triangle',vy=tri?g*Math.sqrt(3)/2:g,SP=parseMap(p.specials);const P=[];
 for(let r=0;r<R;r++)for(let c=0;c<C;c++)P.push([c*g+(tri&&r%2?g/2:0),r*vy]);
 const W=(C-1)*g+(tri?g/2:0),H=(R-1)*vy;if(p.frame){const m=g*.6;shp(L,'square',-m,-m,W+2*m,H+2*m,{single:true,surface:true})}
 String(p.segments||'').split(/[,;\s]+/).forEach(t=>{const m=t.match(/^(\d+)-(\d+)$/);if(m){const a=P[+m[1]-1],b=P[+m[2]-1];if(a&&b)ln(L,a[0],a[1],b[0],b[1],{layer:'lines',sw:+p.segWeight})}});
 P.forEach(([x,y],i)=>{const t=SP[i];if(t){const q=g*.72;shp(L,p.specialShape,x-q/2,y-q/2,q,q,{single:true,layer:'caps',fill:t==='*'?mix(S.accent,.4):undefined});if(t!=='*')cell(L,t,x-q/2,y-q/2,q,q,q*.42,{shape:p.specialShape});return}
  if(p.style==='ring')L.marks.push(`<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(d/2)}" fill="${S.paper}" stroke="${S.ink}" stroke-width="${r2(S.sw*.8)}"/>`);
  else if(p.style==='cross')L.marks.push(`<path d="M${r2(x-d/2)} ${r2(y)}H${r2(x+d/2)}M${r2(x)} ${r2(y-d/2)}V${r2(y+d/2)}" stroke="${S.ink}" stroke-width="${r2(S.sw*.8)}" stroke-linecap="round"/>`);
  else L.marks.push(`<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(d/2)}" fill="${S.ink}"/>`);
  bb(x-d/2,y-d/2,d,d);if(p.labels)txt(L,i+1,x+d*.6+.5,y-d*.6-.6,Math.max(1.2,g*.16),{anchor:'start',color:faint(),weight:500})});
 return L};
B.shape=p=>{const L=lay(),rows=String(p.pattern||'').split('\n').map(r=>r.replace(/\s+$/,'')).filter((r,i,a)=>r.trim()||i<a.length-1),s=+p.cell,R=rows.length,C=Math.max(1,...rows.map(r=>r.length));
 const k=(c,r)=>{const x=(rows[r]||'')[c];return x===undefined||x===' '||x==='.'?null:x},fillFor=x=>x==='X'?S.ink:x==='#'?(p.fillMode==='solid'?S.accent:p.fillMode==='theme'?fillOf():mix(S.accent,.4)):x==='o'?S.paper:/[a-e]/.test(x)?mix(S.accent,.15+('abcde'.indexOf(x))*.15):S.paper;
 for(let r=0;r<R;r++)for(let c=0;c<C;c++){const x=k(c,r);if(!x)continue;if(S.shadow!=='none')L.shadow.push(`<rect x="${r2(c*s+S.sx)}" y="${r2(r*s+S.sy)}" width="${s}" height="${s}" fill="${shCol()}"/>`);L.cells.push(`<rect x="${r2(c*s)}" y="${r2(r*s)}" width="${r2(s+.02)}" height="${r2(s+.02)}" fill="${fillFor(x)}"/>`);bb(c*s,r*s,s,s);
  if(x==='@')icon(L,p.icon,c*s+s/2,r*s+s/2,s*.62,{color:S.ink});else if(/[0-9+\-?!]/.test(x))txt(L,x,c*s+s/2,r*s+s/2,s*.45)}
 for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(!k(c,r))continue;const x=c*s,y=r*s,E=(a,b,ex,ey,o)=>ln(L,a,b,ex,ey,{sw:o?+p.outer:.55,cap:o?'round':'butt',layer:o?'caps':'lines'});
  if(!k(c,r-1))E(x,y,x+s,y,1);if(!k(c-1,r))E(x,y,x,y+s,1);if(!k(c+1,r))E(x+s,y,x+s,y+s,1);else if(p.inner)E(x+s,y,x+s,y+s,0);if(!k(c,r+1))E(x,y+s,x+s,y+s,1);else if(p.inner)E(x,y+s,x+s,y+s,0)}
 return L};

B.panel=p=>{const L=lay(),w=+p.w,h=+p.h,tm=p.titleMode==='auto'?S.panelTitle:p.titleMode,ts=+p.titleSize,th=ts*2.1,has=!!String(p.title||'').trim()&&tm!=='none';
 const f=p.fill==='tint'?mix(S.accent,.08):p.fill==='none'?'none':p.fill==='paper'?S.paper:surfaceFill(),top=has&&tm==='tab'?th*.8:has&&tm==='rules'?th+.6:0;
 frame(L,0,top,w,h,{skin:p.skin,fill:f,layer:'band'});
 if(has){const tw=textW(p.title,ts,'title');
  if(tm==='band'){const sk=p.skin&&p.skin!=='auto'?p.skin:S.frameSkin,g=sk==='plain'||sk==='none'||sk==='bracket'||sk==='registration'?0:frameInset(sk,w,h)-.4;const fr=sk==='stitched'?Math.min(4,S.radius*2+1.2):Math.min(4,S.radius*1.5),br=Math.min(th/2,Math.max(fr-g,Math.min(fr,.8))),bot=g?br:0;L.cells.push(`<path d="M${r2(g+br)} ${r2(top+g)}H${r2(w-g-br)}a${r2(br)} ${r2(br)} 0 0 1 ${r2(br)} ${r2(br)}V${r2(top+g+th-bot)}a${r2(bot)} ${r2(bot)} 0 0 1 ${r2(-bot)} ${r2(bot)}H${r2(g+bot)}a${r2(bot)} ${r2(bot)} 0 0 1 ${r2(-bot)} ${r2(-bot)}V${r2(top+g+br)}a${r2(br)} ${r2(br)} 0 0 1 ${r2(br)} ${r2(-br)}Z" fill="${S.accent}"/>`);txt(L,p.title,g+ts*.9,top+g+th/2,ts,{anchor:'start',color:onColor(S.accent),role:'title',maxW:w-2*g-ts*1.8})}
  else if(tm==='tab'){const k=OUTLINE_TABS.includes(S.tab)?'tab':S.tab,t=tabShape(L,k,ts,0,tw+ts*2.2+(['tab','arrow','flag'].includes(k)?th*.35:0),th,{fill:S.accent,stroke:S.accent,layer:'caps'});txt(L,p.title,t.cx,th/2,ts,{color:t.fg,role:'title'})}
  else if(tm==='inline'){const sk=p.skin&&p.skin!=='auto'?p.skin:S.frameSkin,mn=Math.min(w,h),x0=Math.max(ts*1.6,frameInset(sk,w,h)+4,sk==='deco'?Math.max(1.4,Math.min(5,mn*.08))+3.5:0,sk==='ornate'?Math.max(2.6,Math.min(8,mn*.16))+3:0);/* a deep decorative band is notched through its whole depth, so no fragments of it are left under the title */const nb=sk==="plain"||sk==="none"?0:Math.max(0,frameInset(sk,w,h)-.9),kd=Math.max(ts*.8,nb+.15);L.caps.push(`<rect x="${r2(x0-1.2)}" y="${r2(top-ts*.8)}" width="${r2(tw+2.4)}" height="${r2(ts*.8+kd)}" fill="${S.paper}"/>`);txt(L,p.title,x0,top,ts,{anchor:'start',color:S.accent,role:'title'})}
  else if(tm==='rules'){const cx=w/2,yy=th/2,g=ts*.9;txt(L,p.title,cx,yy,ts,{color:S.accent,role:'title',maxW:w-ts*2});L.caps.push(`<path d="M${r2(Math.max(0,cx-tw/2-g-w*.18))} ${r2(yy)}H${r2(cx-tw/2-g)}M${r2(cx+tw/2+g)} ${r2(yy)}H${r2(Math.min(w,cx+tw/2+g+w*.18))}" stroke="${S.accent}" stroke-width="${r2(S.sw*1.2)}"/>`)}}
 return L};
B.divider=p=>{const L=lay(),w=+p.length,h=+p.height,k=p.kind==='auto'?S.divider:p.kind,c=p.color==='ink'?S.ink:S.accent,sw=S.sw*(+p.weight),cy=h/2,push=v=>L.lines.push(v),M=(x1,x2,y=cy,a='')=>`<path d="M${r2(x1)} ${r2(y)}H${r2(x2)}" stroke="${c}" stroke-width="${r2(sw)}"${a}/>`;bb(0,0,w,h);
 if(EXT.divider[k]){EXT.divider[k].draw({L,w,h,color:c,sw,cy,push,line:M,seed:seedOf(0,0,w,h)});return L}
 if(k==='rule')push(M(0,w));
 else if(k==='thickthin'){push(M(0,w,cy-.45,'').replace(`stroke-width="${r2(sw)}"`,`stroke-width="${r2(sw*2.4)}"`)+M(0,w,cy+.9))}
 else if(k==='dotted')push(M(0,w,cy,` stroke-linecap="round" stroke-dasharray="0.01 ${r2(Math.max(.9,sw*4))}"`).replace(`stroke-width="${r2(sw)}"`,`stroke-width="${r2(sw*2.4)}"`));
 else if(k==='dashed')push(M(0,w,cy,` stroke-dasharray="${r2(Math.max(1.6,sw*8))} ${r2(Math.max(1,sw*5))}"`));
 else if(k==='leader')push(M(0,w,cy,` stroke-linecap="round" stroke-dasharray="0.01 ${r2(Math.max(.6,sw*2.6))}"`).replace(`stroke-width="${r2(sw)}"`,`stroke-width="${r2(sw*1.6)}"`));
 else if(k==='wave'||k==='zigzag'||k==='scallop'){const per=Math.max(2,h*1.1),a=h*.28;let d=`M0 ${r2(cy)}`;for(let x=0;x<w-.01;x+=per){if(k==='wave')d+=`Q${r2(x+per/4)} ${r2(cy-a)} ${r2(x+per/2)} ${r2(cy)}T${r2(Math.min(w,x+per))} ${r2(cy)}`;else if(k==='zigzag')d+=`L${r2(x+per/2)} ${r2(cy-a)}L${r2(Math.min(w,x+per))} ${r2(cy+(x+per>w?0:a*0))}`;else d+=`A${r2(per/2)} ${r2(per/2)} 0 0 1 ${r2(Math.min(w,x+per))} ${r2(cy)}`}push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${r2(sw*1.2)}" stroke-linejoin="round" stroke-linecap="round"/>`)}
 else if(k==='chain'){const rx=Math.max(1,h*.32),ry=rx*.55,st=rx*1.5;let s2='';for(let x=rx;x<w-rx+.01;x+=st)s2+=`<ellipse cx="${r2(x)}" cy="${r2(cy)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="none" stroke="${c}" stroke-width="${r2(sw)}"/>`;push(s2)}
 else if(k==='diamond'||k==='stars'||k==='flourish'){const cx=w/2,gap=k==='stars'?h*2.2:h*1.4;push(M(0,cx-gap)+M(cx+gap,w));
  if(k==='diamond'){const d=h*.42;push(`<polygon points="${r2(cx)},${r2(cy-d)} ${r2(cx+d)},${r2(cy)} ${r2(cx)},${r2(cy+d)} ${r2(cx-d)},${r2(cy)}" fill="${c}"/><circle cx="${r2(cx-d*1.9)}" cy="${r2(cy)}" r="${r2(d*.28)}" fill="${c}"/><circle cx="${r2(cx+d*1.9)}" cy="${r2(cy)}" r="${r2(d*.28)}" fill="${c}"/>`)}
  else if(k==='stars'){const d=h*.55;[-1.1,0,1.1].forEach(o=>shp(L,'star',cx+o*d*1.3-d/2*(o?0.8:1),cy-d/2*(o?0.8:1),d*(o?0.8:1),d*(o?0.8:1),{fill:c,stroke:c,single:true,plain:true,noShadow:true,layer:'lines',sw:.3}))}
  else{const a=h*.42,P=(sx)=>`M${r2(cx)} ${r2(cy)}C${r2(cx+sx*a*.9)} ${r2(cy-a)} ${r2(cx+sx*a*2)} ${r2(cy-a*.2)} ${r2(cx+sx*a*1.6)} ${r2(cy+a*.3)}C${r2(cx+sx*a*1.3)} ${r2(cy+a*.6)} ${r2(cx+sx*a*.9)} ${r2(cy+a*.2)} ${r2(cx+sx*a*1.1)} ${r2(cy)}M${r2(cx+sx*a*1.6)} ${r2(cy+a*.3)}C${r2(cx+sx*a*2.4)} ${r2(cy+a*.9)} ${r2(cx+sx*gap*.9)} ${r2(cy)} ${r2(cx+sx*gap)} ${r2(cy)}`;push(`<path d="${P(1)+P(-1)}" fill="none" stroke="${c}" stroke-width="${r2(sw*1.1)}" stroke-linecap="round"/><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(a*.22)}" fill="${c}"/>`)}}
 else if(k==='arrow'){const a=h*.38;push(M(a*1.2,w-a*1.4)+`<polygon points="${r2(w)},${r2(cy)} ${r2(w-a*1.8)},${r2(cy-a)} ${r2(w-a*1.8)},${r2(cy+a)}" fill="${c}"/><path d="M0 ${r2(cy-a*.7)}L${r2(a*.9)} ${r2(cy)}L0 ${r2(cy+a*.7)}M${r2(a*.6)} ${r2(cy-a*.7)}L${r2(a*1.5)} ${r2(cy)}L${r2(a*.6)} ${r2(cy+a*.7)}" fill="none" stroke="${c}" stroke-width="${r2(sw)}"/>`)}
 else if(k==='rail'){/* map railway: a firm line crossed by short sleepers */const st=Math.max(1.6,h*.55),t=h*.28;let d=`M0 ${r2(cy)}H${r2(w)}`;for(let x=st/2;x<w;x+=st)d+=`M${r2(x)} ${r2(cy-t)}V${r2(cy+t)}`;push(`<path d="${d}" stroke="${c}" stroke-width="${r2(sw*1.1)}"/>`)}
 else if(k==='perforation'){/* tear-off line: dashes with punched holes between them */const st=Math.max(2,h*.7),r=Math.max(.22,h*.09);let d='',o2='';for(let x=0;x<w-.01;x+=st){d+=`M${r2(x)} ${r2(cy)}h${r2(Math.min(st*.5,w-x))}`;const hx=x+st*.75;if(hx<w-r)o2+=`<circle cx="${r2(hx)}" cy="${r2(cy)}" r="${r2(r)}" fill="none" stroke="${c}" stroke-width="${r2(sw*.6)}"/>`}push(`<path d="${d}" stroke="${c}" stroke-width="${r2(sw)}"/>`+o2)}
 else if(k==='talavera'){/* painted tile frieze: four-petal flowers alternating with dots, between hairlines */const r=Math.max(.9,h*.36),st=r*2.6,n=Math.max(1,Math.floor((w-r*2)/st)),x0=(w-n*st)/2;let g=`<path d="M0 ${r2(cy-r*1.3)}H${r2(w)}M0 ${r2(cy+r*1.3)}H${r2(w)}" stroke="${c}" stroke-width="${r2(sw*.5)}"/>`;
  for(let i=0;i<=n;i++){const x=x0+i*st;g+=i%2?`<circle cx="${r2(x)}" cy="${r2(cy)}" r="${r2(r*.2)}" fill="${c}"/>`:petal4(x,cy,r,c,c===S.accent?S.accent2:S.accent)}push(g)}
 else if(k==='papel'){/* papel picado: flags strung on a line, scalloped hem, punched diamonds */const fw=Math.max(4,h*1.5),fh=Math.max(1,h-.75),small=fh<3.2,n=Math.max(1,Math.floor(w/(fw*1.12))),gp=(w-n*fw)/Math.max(1,n),pal=S.palette;let g=`<path d="M0 ${r2(.35)}Q${r2(w/2)} ${r2(.9)} ${r2(w)} ${r2(.35)}" fill="none" stroke="${S.ink}" stroke-width="${r2(sw*.5)}"/>`;
  for(let i=0;i<n;i++){const x=gp/2+i*(fw+gp),y=.55,col=pal[i%pal.length],sc=small?3:5,sw2=fw/sc;let d=`M${r2(x)} ${r2(y)}H${r2(x+fw)}V${r2(y+fh-sw2*.5)}`;for(let j=sc-1;j>=0;j--)d+=`A${r2(sw2/2)} ${r2(sw2/2)} 0 0 1 ${r2(x+j*sw2)} ${r2(y+fh-sw2*.5)}`;d+='Z';
   const cx=x+fw/2,cyy=y+fh*.45,dm=fw*.16;d+=`M${r2(cx)} ${r2(cyy-dm)}L${r2(cx+dm)} ${r2(cyy)}L${r2(cx)} ${r2(cyy+dm)}L${r2(cx-dm)} ${r2(cyy)}Z`;if(!small)[-1,1].forEach(sg=>{const dx=cx+sg*fw*.3;d+=`M${r2(dx)} ${r2(cyy-dm*.55)}L${r2(dx+dm*.55)} ${r2(cyy)}L${r2(dx)} ${r2(cyy+dm*.55)}L${r2(dx-dm*.55)} ${r2(cyy)}Z`});
   g+=`<path d="${d}" fill="${col}" fill-rule="evenodd"/>`}push(g)}
 else if(k==='pixel'){const q=Math.max(.6,h*.22);let d='';for(let x=0,i=0;x<w-q;x+=q*2,i++){const big=i%3===0;d+=`M${r2(x)} ${r2(cy-(big?q:q/2))}h${r2(q)}v${r2(big?2*q:q)}h${r2(-q)}Z`}push(`<path d="${d}" fill="${c}"/>`)}
 return L};
function grainTile(id,size,n,rmin,rmax,col,op,seed){if(DEFS[id])return;const rnd=lcg(seed);let c='';for(let i=0;i<n;i++)c+=`<circle cx="${r2((rnd()+.5)*size)}" cy="${r2((rnd()+.5)*size)}" r="${r2(rmin+(rnd()+.5)*(rmax-rmin))}"/>`;DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}"><g fill="${col}" fill-opacity="${r2(op)}">${c}</g></pattern>`}
B.backdrop=p=>{const L=lay(),w=+p.w,h=+p.h,k=p.kind==='auto'?S.page:p.kind,I=Math.max(0,+p.intensity),push=v=>L.bleed.push(v),R=a=>`<rect width="${r2(w)}" height="${r2(h)}" ${a}/>`,key=(S.ink+S.paper+S.accent+S.accent2).replace(/#/g,'')+String(I).replace('.','_');bb(0,0,w,h);
 if(!p.noPaper)push(R(`fill="${S.paper}"`));
 const pat=(id,size,inner)=>{if(!DEFS[id])DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${size}" height="${size}">${inner}</pattern>`;push(R(`fill="url(#${id})"`))};
 const grain=(op,big)=>{const id='gr'+(big?'b':'')+key;grainTile(id,big?11:9,big?55:80,big?.08:.03,big?.26:.12,S.ink,op,big?77:31);push(R(`fill="url(#${id})"`))};
 if(EXT.page[k]){EXT.page[k].draw({L,w,h,intensity:I,push,rect:R,pattern:pat,key,grain});return L}
 if(k==='grain')grain(.13*I);
 else if(k==='parchment'){const id='pv'+key;DEFS[id]=`<radialGradient id="${id}" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="${S.ink}" stop-opacity="0"/><stop offset="1" stop-color="${S.ink}" stop-opacity="${r2(.22*I)}"/></radialGradient>`;push(R(`fill="url(#${id})"`));
  const id2='pb'+key;DEFS[id2]=`<radialGradient id="${id2}"><stop offset="0" stop-color="${S.ink}" stop-opacity="${r2(.07*I)}"/><stop offset="1" stop-color="${S.ink}" stop-opacity="0"/></radialGradient>`;const rnd=lcg(11);for(let i=0;i<6;i++)push(`<ellipse cx="${r2((rnd()+.5)*w)}" cy="${r2((rnd()+.5)*h)}" rx="${r2(w*(.08+(rnd()+.5)*.12))}" ry="${r2(h*(.05+(rnd()+.5)*.08))}" fill="url(#${id2})"/>`);grain(.09*I)}
 else if(k==='blueprint'){pat('bp5'+key,5,`<path d="M5 0V5H0" fill="none" stroke="${S.ink}" stroke-opacity="${r2(.16*I)}" stroke-width=".12"/>`);pat('bp25'+key,25,`<path d="M25 0V25H0" fill="none" stroke="${S.ink}" stroke-opacity="${r2(.32*I)}" stroke-width=".25"/>`)}
 else if(k==='ruled'){pat('rl'+key,7,`<path d="M0 6.5H7" stroke="${S.accent2}" stroke-opacity="${r2(.35*I)}" stroke-width=".18"/>`);push(`<path d="M${r2(Math.min(22,w*.12))} 0V${r2(h)}" stroke="${S.accent}" stroke-opacity="${r2(.5*I)}" stroke-width=".25"/>`)}
 else if(k==='dotgrid')pat('dg'+key,5,`<circle cx="2.5" cy="2.5" r=".22" fill="${S.ink}" fill-opacity="${r2(.28*I)}"/>`);
 else if(k==='riso'){grain(.16*I,true);const id='rg'+key;grainTile(id,13,40,.1,.35,S.accent,.12*I,5);push(R(`fill="url(#${id})"`))}
 else if(k==='wood'){const rnd=lcg(5);let d='';for(let y=1.5;y<h;y+=2.2+(rnd()+.5)*1.6){let x=0;d+=`M0 ${r2(y)}`;while(x<w){const st=8+(rnd()+.5)*10;d+=`Q${r2(x+st/2)} ${r2(y+(rnd())*1.6)} ${r2(Math.min(w,x+st))} ${r2(y+rnd()*.8)}`;x+=st}}push(`<path d="${d}" fill="none" stroke="${S.ink}" stroke-opacity="${r2(.1*I)}" stroke-width=".2"/>`)}
 else if(k==='checker')pat('ck'+key,12,`<rect width="6" height="6" fill="${S.accent}" fill-opacity="${r2(.07*I)}"/><rect x="6" y="6" width="6" height="6" fill="${S.accent}" fill-opacity="${r2(.07*I)}"/>`);
 else if(k==='stripes'){const id='st'+key;if(!DEFS[id])DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(35)"><rect width="3" height="6" fill="${S.accent}" fill-opacity="${r2(.07*I)}"/></pattern>`;push(R(`fill="url(#${id})"`))}
 else if(k==='scanlines')pat('sc'+key,1.4,`<rect width="1.4" height=".45" fill="${S.ink}" fill-opacity="${r2(.07*I)}"/>`);
 else if(k==='contours'){/* topographic sheet: smooth terrain traced at even intervals, every fifth line heavier */const col=S.palette[1]||S.accent2;contourPaths(w,h,(w*7+h*13)|0,2.4).forEach(c=>{if(c.d)push(`<path d="${c.d}" fill="none" stroke="${col}" stroke-opacity="${r2((c.index?.42:.22)*I)}" stroke-width="${c.index?.28:.14}" stroke-linejoin="round" stroke-linecap="round"/>`)})}
 else if(k==='greenbar'){/* continuous-feed printout: half-inch bands, tractor margins with sprocket holes, perforated margin rules */const band=12.7,m=Math.min(12.7,w*.05),col=mix(S.palette[2]||S.accent2,.16*Math.min(1.5,I),S.paper);let d='';for(let y=0;y<h;y+=band*2)d+=`M${r2(m)} ${r2(y)}H${r2(w-m)}V${r2(Math.min(h,y+band))}H${r2(m)}Z`;push(`<path d="${d}" fill="${col}"/>`);
  let hl='';for(let y=band/2;y<h;y+=band)[m/2,w-m/2].forEach(x=>{hl+=`<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(Math.min(2,m*.16))}" fill="none" stroke="${S.ink}" stroke-opacity="${r2(.3*I)}" stroke-width=".2"/>`});push(hl+`<path d="M${r2(m)} 0V${r2(h)}M${r2(w-m)} 0V${r2(h)}" stroke="${S.ink}" stroke-opacity="${r2(.25*I)}" stroke-width=".2" stroke-dasharray="1.2 .8"/>`)}
 else if(k==='isometric'){/* isometric drafting grid: three line families at 60 degrees */const a=6,hh=a*Math.sqrt(3)/2;if(!DEFS['is'+key])DEFS['is'+key]=`<pattern id="is${key}" patternUnits="userSpaceOnUse" width="${r2(a)}" height="${r2(hh*2)}"><path d="M0 0L${r2(a)} ${r2(hh*2)}M${r2(a)} 0L0 ${r2(hh*2)}M0 ${r2(hh)}H${r2(a)}M${r2(-a/2)} ${r2(hh)}L${r2(a/2)} ${r2(hh*3)}M${r2(a/2)} ${r2(-hh)}L${r2(a*1.5)} ${r2(hh)}M${r2(a/2)} ${r2(hh*3)}L${r2(a*1.5)} ${r2(hh)}M${r2(-a/2)} ${r2(hh)}L${r2(a/2)} ${r2(-hh)}" fill="none" stroke="${S.ink}" stroke-opacity="${r2(.14*I)}" stroke-width=".12"/></pattern>`;push(R(`fill="url(#is${key})"`))}
 else if(k==='hexgrid'){/* faint hex lattice for map-drawing sheets */const r=4,hw=r*Math.sqrt(3),id='hx'+key;if(!DEFS[id]){const H=(cx,cy)=>{let d='';for(let i=0;i<6;i++){const an=Math.PI/180*(60*i-30);d+=(i?'L':'M')+r2(cx+r*Math.cos(an))+' '+r2(cy+r*Math.sin(an))}return d+'Z'};DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${r2(hw)}" height="${r2(r*3)}"><path d="${H(hw/2,r)+H(0,r*2.5)+H(hw,r*2.5)}" fill="none" stroke="${S.ink}" stroke-opacity="${r2(.16*I)}" stroke-width=".14"/></pattern>`}push(R(`fill="url(#${id})"`))}
 else if(k==='halftone'){const st=4;let d='';for(let y=st/2;y<h;y+=st)for(let x=st/2+((y/st)%2?st/2:0);x<w;x+=st){const t=Math.max(0,1-Math.hypot(x/w,(h-y)/h)*1.25);if(t>0.04)d+=`<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(st*.46*t)}"/>`}push(`<g fill="${S.accent}" fill-opacity="${r2(.16*I)}">${d}</g>`)}
 return L};

/* Column: vertical push-up track (citizen tracks, altitude, thermometers). Several columns side by side share one baseline. */
B.column=p=>{const L=lay(),labs=list(p.labels),nc=Math.max(1,labs.length||1),n=Math.max(1,Math.min(60,p.count|0)),bw=+p.boxW,bh=+p.boxH,g=+p.gap,cg=+p.colGap,up=p.direction!=='down',V=vals(p.values,n),MK=parseMap(p.marks),ms=Math.min(bw,bh)*.62,side=p.bonusSide==='left'?-1:1,ts=+p.textSize>0?+p.textSize:Math.min(bw,bh)*.42,lc=+p.labelSize;
 const tabH=lc*2,H=n*bh+(n-1)*g,CP=p.container==='frame'||p.container==='auto'&&S.container==='frame'?padFor(minorSkin(),bw,H,1.2):1.2;
  /* side marks stand clear of the column's band or frame, whatever its thickness */
  const boxed=['band','frame'].includes(p.container==='auto'?S.container:p.container),hasMk=Object.keys(MK).length>0,mo=(boxed?CP+S.sw*S.outer/2+(side>0?Math.max(dropOf()[0],minorSkin()==='torn'?1:0):0)+.4:1)+Math.max(0,...Object.values(MK).map(t=>/^[+\-−×x]?\d+$/.test(t)?badgeOver(ms,t):0)),colW=bw+(hasMk?ms+mo+.6:0);
 for(let c=0;c<nc;c++){const x0=c*(colW+cg)+(side<0&&hasMk?ms+mo+.6:0),y0=p.labelPos==='top'&&labs.length?tabH+1.2+(p.container==='none'?0:CP+S.outer*1.5)+(p.arrow&&up?3.4:0):0;const tone=list(p.tones)[c];const keep=S.accent;if(/^[1-6]$/.test(tone))S.accent=S.palette[+tone-1];
  if(p.container!=='none'){const P=CP,[dx,dy]=dropOf(),cr=nestR(Math.min(3,S.radius*2+1),P,RECTS.includes(p.shape)?rrOf(p.shape,bw,bh):Math.min(bw,bh)*.3);if(p.container==='band'||p.container==='auto'&&S.container==='band')(S.shadow==='long'&&L.shadow.push(longRect(x0-P,y0-P,bw+2*P,H+2*P))),L.band.push(`<rect x="${r2(x0-P)}" y="${r2(y0-P)}" width="${r2(bw+2*P+dx)}" height="${r2(H+2*P+dy)}" rx="${r2(cr)}" fill="${mix(S.accent,.14)}"/>`),cb(x0-P,y0-P,bw+2*P+dx,H+2*P+dy);else if(p.container==='frame'||p.container==='auto'&&S.container==='frame')frame(L,x0-P,y0-P,bw+2*P,H+2*P,{skin:minorSkin(),noShadow:true})}
  for(let i=0;i<n;i++){const k=up?n-1-i:i,y=y0+k*(bh+g);shp(L,p.shape,x0,y,bw,bh);cell(L,V[i],x0,y,bw,bh,ts,{shape:p.shape,style:p.valueStyle});
   if(i in MK){const tok=MK[i],mx=side>0?x0+bw+mo+ms/2:x0-mo-ms/2,my=y+bh/2;if(/^[+\-−×x]?\d+$/.test(tok))badgeMark(L,'auto',mx,my,ms,tok);else if(isIcon(tok.replace(/^[ia]:/,'')))icon(L,tok.replace(/^[ia]:/,''),mx,my,ms*.9,{color:/^a:/.test(tok)||!/^i:/.test(tok)?S.accent:S.ink});else if(tok==='*')icon(L,'star',mx,my,ms*.9,{color:S.accent});else txt(L,tok,mx,my,ms*.5,{color:S.accent,weight:800})}
   if(p.groupEvery>0&&i>0&&i%p.groupEvery===0){const yy=up?y+bh+g/2:y-g/2;L.lines.push(`<path d="M${r2(x0-1.6)} ${r2(yy)}H${r2(x0+bw+1.6)}" stroke="${S.accent}" stroke-width="${r2(S.sw*1.6)}" stroke-dasharray="${r2(S.sw*2)} ${r2(S.sw*2)}"/>`)}}
  if(p.arrow){const ax=x0+bw/2,ay=up?y0-2.4:y0+H+2.4,d=up?-1:1;L.marks.push(`<path d="M${r2(ax-1.6)} ${r2(ay-d*1.2)}L${r2(ax)} ${r2(ay+d*.6)}L${r2(ax+1.6)} ${r2(ay-d*1.2)}" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(.3,S.sw*1.4))}" stroke-linecap="round" stroke-linejoin="round"/>`);bb(ax-2,ay-2,4,4)}
  if(labs[c]){const cp=p.container==='none'||(p.container==='auto'&&!['band','frame'].includes(S.container))?0:CP+S.outer*1.5,ly=p.labelPos==='top'?0:y0+H+1.4+cp+(p.arrow&&!up?3.4:0);/* a label wider than its column widens its tab into the gutter (centred, never touching the next tab) rather than shrinking the type below reading size */const tk=S.tab==='rules'||S.tab==='underline'?'plain':S.tab==='arrow'||S.tab==='flag'||S.tab==='tab'?'plain':S.tab,tp=tk==='ribbon'?tabH*1.1:tk==='stamp'||tk==='enamel'||EXT.tab[tk]?tabH*.8:1.2,fit=textW(caseOf(labs[c],spec('label')),lc,'label')+tp,gut=colW-bw+cg,tw=Math.max(bw,Math.min(fit,nc>1?bw+gut-.8:bw+2*Math.max(gut,lc*2))),tx=x0+bw/2-tw/2;const t=tabShape(L,tk,tx,ly,tw,tabH,{fill:S.accent,stroke:S.accent,layer:'caps'});txt(L,labs[c],x0+bw/2,ly+tabH/2,lc,{color:t.fg,role:'label',maxW:tw-tp})}
  S.accent=keep}
 return L};


/* ---------- Map terrain ----------
   Terrain is drawn the way printed maps separate information into ink plates. USGS topographic sheets print
   vegetation in green, water in blue, relief in brown, culture in black, important roads and built-up areas in red;
   area features are screened tints of their plate, line features full strength. Hex maps fill the whole hex
   with its terrain so it stays readable around a counter (Simonsen), and add a pattern as a second cue that
   survives a photocopy or a colour-blind reader. mapInks picks the plates: 'cartographic' (the conventional plate
   hues), 'palette' (the style's own colours, assigned to plates by nearest hue) or 'spot' (a two-colour press:
   ink plus the style's accent and secondary, everything else by screens and patterns, as on early magazine games). */
const PLATE_HUE={water:'#2f74b5',veg:'#3f8a3a',relief:'#9a6a35',culture:'#1d1d1f',road:'#c0392b',urban:'#7a7a7a'};
function hueOf(c){const [L,a,b]=toLab(c);return{h:Math.atan2(b,a),C:Math.hypot(a,b),L}}
function plate(role){const c=plateInk(role);return S.draft&&role!=='culture'?mix(c,.55,'#77777d'):c}
function plateInk(role){const m=S.mapInks;if(m==='spot'){return role==='water'?S.accent:role==='relief'||role==='veg'?(S.accent2||S.accent):role==='road'?S.accent:S.ink}
 if(m==='palette'&&role!=='culture'){const t=hueOf(PLATE_HUE[role]);if(role==='urban')return mix(S.ink,.55,S.paper);let best=null,bd=1e9;[S.accent,S.accent2,...S.palette].forEach(c=>{if(!/^#[0-9a-f]{6}$/i.test(c))return;const q=hueOf(c);if(q.C<12)return;const dh=Math.abs(Math.atan2(Math.sin(q.h-t.h),Math.cos(q.h-t.h)));if(dh<bd){bd=dh;best=c}});return best&&bd<.9?best:PLATE_HUE[role]}
 return role==='culture'?S.ink:PLATE_HUE[role]}
/* terrain table: plate, screen (tint strength), pattern, and the size of its pattern in low ink, where no fill tells it from the
   terrain with the same one */
const TERRAIN={clear:{p:null},forest:{p:'veg',t:.34,pat:'trees'},woods:{p:'veg',t:.34,pat:'trees'},rough:{p:'relief',t:.22,pat:'rough'},hills:{p:'relief',t:.2,pat:'contour'},
 mountain:{p:'relief',t:.4,pat:'hachure'},marsh:{p:'water',t:.2,pat:'tufts'},swamp:{p:'water',t:.2,pat:'tufts'},water:{p:'water',t:.42,pat:'waves'},lake:{p:'water',t:.42,pat:'waves'},sea:{p:'water',t:.5,pat:'waves',k:.6},
 desert:{p:'relief',t:.14,pat:'stipple'},sand:{p:'relief',t:.14,pat:'stipple'},urban:{p:'urban',t:.3,pat:'blocks'},city:{p:'urban',t:.3,pat:'blocks'},town:{p:null,pat:null},farm:{p:'veg',t:.12,pat:'rows'},jungle:{p:'veg',t:.48,pat:'trees',k:.65},steppe:{p:'relief',t:.08,pat:'stipple',k:1.6}};
const TERRAINS=Object.keys(TERRAIN);
function terrainPat(kind,col,s){const id='tp'+kind+col.slice(1)+Math.round(s*100);if(DEFS[id])return id;const w=r2(s),sw=r2(Math.max(.1,s*.045));let g='';
 if(kind==='trees')g=`<path d="M${r2(s*.25)} ${r2(s*.36)}a${r2(s*.13)} ${r2(s*.13)} 0 1 1 .01 0M${r2(s*.75)} ${r2(s*.86)}a${r2(s*.13)} ${r2(s*.13)} 0 1 1 .01 0" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
 else if(kind==='rough')g=`<path d="M${r2(s*.12)} ${r2(s*.3)}l${r2(s*.16)} ${r2(-s*.08)}M${r2(s*.58)} ${r2(s*.22)}l${r2(s*.12)} ${r2(s*.1)}M${r2(s*.34)} ${r2(s*.72)}l${r2(s*.18)} ${r2(-s*.04)}M${r2(s*.8)} ${r2(s*.66)}l${r2(s*.06)} ${r2(s*.14)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
 else if(kind==='contour')g=`<path d="M0 ${r2(s*.7)}Q${r2(s*.5)} ${r2(s*.35)} ${w} ${r2(s*.7)}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
 else if(kind==='hachure')g=`<path d="M${r2(s*.1)} ${r2(s*.62)}L${r2(s*.3)} ${r2(s*.3)}L${r2(s*.5)} ${r2(s*.62)}M${r2(s*.55)} ${r2(s*.95)}L${r2(s*.75)} ${r2(s*.63)}L${r2(s*.95)} ${r2(s*.95)}" fill="none" stroke="${col}" stroke-width="${r2(Math.max(.12,s*.06))}" stroke-linejoin="round"/>`;
 else if(kind==='tufts')g=`<path d="M${r2(s*.2)} ${r2(s*.5)}h${r2(s*.3)}M${r2(s*.28)} ${r2(s*.5)}v${r2(-s*.14)}M${r2(s*.35)} ${r2(s*.5)}v${r2(-s*.2)}M${r2(s*.42)} ${r2(s*.5)}v${r2(-s*.14)}M${r2(s*.6)} ${r2(s*.95)}h${r2(s*.3)}M${r2(s*.75)} ${r2(s*.95)}v${r2(-s*.18)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
 else if(kind==='waves')g=`<path d="M0 ${r2(s*.5)}q${r2(s*.25)} ${r2(-s*.12)} ${r2(s*.5)} 0t${r2(s*.5)} 0" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
 else if(kind==='stipple')g=`<circle cx="${r2(s*.2)}" cy="${r2(s*.3)}" r="${r2(s*.035)}" fill="${col}"/><circle cx="${r2(s*.7)}" cy="${r2(s*.55)}" r="${r2(s*.035)}" fill="${col}"/><circle cx="${r2(s*.4)}" cy="${r2(s*.85)}" r="${r2(s*.035)}" fill="${col}"/>`;
 else if(kind==='blocks')g=`<rect x="${r2(s*.15)}" y="${r2(s*.15)}" width="${r2(s*.3)}" height="${r2(s*.25)}" fill="${col}"/><rect x="${r2(s*.6)}" y="${r2(s*.55)}" width="${r2(s*.25)}" height="${r2(s*.3)}" fill="${col}"/>`;
 else if(kind==='rows')g=`<path d="M0 ${r2(s*.25)}H${w}M0 ${r2(s*.75)}H${w}" stroke="${col}" stroke-width="${sw}" stroke-dasharray="${r2(s*.2)} ${r2(s*.1)}"/>`;
 DEFS[id]=`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${w}">${g}</pattern>`;return id}
/* paint one terrain into a closed path (a hex, a swatch); s = pattern cell size */
function terrainFill(L,kind,d,s,lk){const T_=TERRAIN[kind];const LF=L[lk?.fill||'terrain'],LP=L[lk?.pat||'tpattern'];if(!T_||!T_.p)return;const col=plate(T_.p),m=S.terrainMark,spot=S.mapInks==='spot';if(S.lowInk&&T_.k)s*=T_.k;
 const fc=mix(col,spot?T_.t*.9:T_.t,S.paper),hasPat=m!=='fill'&&!!T_.pat;if(m!=='pattern')LF.push(`<path d="${d}" fill="${fc}"/>`);
 /* what tells this terrain apart, for the colour-as-only-cue check: its fill, and its pattern when one is drawn */
 if(REP)REP.terrain[kind]={fill:m==='pattern'?null:fc,pat:hasPat?T_.pat:null};
 if(m!=='fill'&&T_.pat){const pc=m==='pattern'?col:mix(col,Math.min(1,T_.t+.42),S.paper);LP.push(`<path d="${d}" fill="url(#${terrainPat(T_.pat,pc,s)})"/>`)}}
/* settlement symbols: towns a filled square of culture ink, cities an outlined built-up block with a ring — a circle marks the major place (Simonsen) */
function placeMark(L,kind,cx,cy,r,lk){const c=plate('culture'),LM=L[lk||'marks'];if(kind==='town')LM.push(`<rect x="${r2(cx-r*.22)}" y="${r2(cy-r*.22)}" width="${r2(r*.44)}" height="${r2(r*.44)}" fill="${c}"/>`);
 else if(kind==='city'){LM.push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r*.42)}" fill="none" stroke="${c}" stroke-width="${r2(Math.max(.2,r*.06))}"/><rect x="${r2(cx-r*.2)}" y="${r2(cy-r*.2)}" width="${r2(r*.4)}" height="${r2(r*.4)}" fill="${c}"/>`)}}

/* ---------- Hex map ----------
   Hex-map convention (wargame and board-game maps): flat-topped hexes by default; four-digit column-row numbers (0101, 0102…) printed small at
   the top of each hex; terrain fills the hex; rivers, escarpments and borders follow hexsides; roads and railways run
   centre to centre; edge hexes can be cut by the map edge. Sizes match the counters that play on it:
   a square lies whole in a hex, either way up, when the hex is at least 1.366 (half of 1 + √3) times as wide, 17.35 mm for 1/2" counters, 19.52 for
   9/16" and 21.69 for 5/8". The presets add about 1 mm for hand cutting: 18.5, 21 and 23 mm. */
/* 0304; also 304, as spreadsheets drop the zero in front */
const hexId=t=>{const m=String(t).match(/^(\d{2,3})\.?(\d{2,3})$/)||String(t).match(/^(\d)(\d{2})$/);return m?[+m[1]-1,+m[2]-1]:null};
/* What a designer writes for one of a field's values: that value in any case, one more or less than one ("hill", "forests"), or another
   common name for it. null when it is none of them */
const SAME={wood:'forest',tree:'forest',plain:'clear',open:'clear',grass:'clear',grassland:'clear',ocean:'sea',field:'farm',farmland:'farm',railroad:'rail',highway:'road',village:'town',armoured:'armor',armored:'armor',engineers:'engineer',paratroops:'airborne',headquarters:'hq',mechanized:'mech',mechanised:'mech',motorised:'motorized'};
const readWord=(v,L)=>{const w=String(v).trim().toLowerCase().replace(/[\s_-]+/g,''),one=w.replace(/s$/,'');for(const x of [w,one,w.replace(/es$/,''),w+'s',SAME[w],SAME[one]])if(x!==undefined&&L.includes(x))return x;return null};
/* something the designer asked for is not in the drawing: listed with the element, and asked about before an export */
const lose=m=>{if(!REP)return;if(!REP.warn.includes(m))REP.warn.push(m);REP.lost=true};
/* the words a line of a map's text may start with: things on hexsides, ways through hexes, places, and terrain */
const EDGE=['river','majorriver','stream','escarpment','border','cliff'],WAY=['road','minorroad','rail','railway','track'],SPOT=['city','town','label','entry','objective'],mapWord=w=>readWord(w,[...SPOT,...EDGE,...WAY,...Object.keys(TERRAIN)]);
B.hexmap=p=>{const L=lay(),C=Math.max(1,Math.min(60,p.cols|0)),R=Math.max(1,Math.min(60,p.rows|0)),H=+p.hex,flat=p.orient!=='pointy',rad=H/Math.sqrt(3),up=p.offset==='up'?1:0;
 const cen=(c,r)=>flat?[rad+c*1.5*rad,H/2+r*H+(((c+up)%2)?H/2:0)]:[H/2+c*H+(((r+up)%2)?H/2:0),rad+r*1.5*rad];
 const corners=(c,r)=>{const [x,y]=cen(c,r);return Array.from({length:6},(_,i)=>{const a=Math.PI/180*(flat?60*i:60*i-30);return[x+rad*Math.cos(a),y+rad*Math.sin(a)]})};
 const hp=(c,r)=>'M'+corners(c,r).map(q=>r2(q[0])+' '+r2(q[1])).join('L')+'Z';
 /* terrain spec: "forest: 0203 0204 0305-0308" (ranges fill the rectangle between two hexes); default from p.base */
 const TER={},PL=[],SIDES=[],RT=[],own=p.terrain!==T.hexmap.def.terrain/* the sample may reach past a smaller map */,on=q=>q[0]>=0&&q[1]>=0&&q[0]<C&&q[1]<R;
 for(const ln of String(p.terrain||'').split('\n')){if(!ln.trim()||/^\s*(#|\/\/)/.test(ln))continue;const m=ln.replace(/[–—]/g,'-').replace(/->|→/g,'>').match(/^\s*([a-z _]+?)\s*:\s*(.*)$/i),say=ln.trim().slice(0,40);if(!m){lose(`“${say}”: write a name, a colon and the hexes, as in “forest: 0203 0304”`);continue}
  const body=m[2],k=mapWord(m[1]),bad=[],off=[],apart=[],get=(t,q=hexId(t))=>{if(!q)bad.push(t);return q};
  if(!k){lose(`“${m[1].trim()}” is no terrain, line or place the map knows, so “${say}” is not drawn`);continue}
  if(EDGE.includes(k)){body.split(/[\s,;]+/).filter(Boolean).forEach(t=>{const [a,b]=t.split(/[\/-]/).map(hexId);if(!a||!b)return bad.push(t);const [x,y]=cen(a[0],a[1]),[u,v]=cen(b[0],b[1]);if(Math.abs(Math.hypot(x-u,y-v)-H)>H*.02)return apart.push(t);if(!on(a)&&!on(b))return off.push(t);SIDES.push([k,a,b])})}
  else if(WAY.includes(k)){body.split(/[,;]+/).filter(t=>t.trim()).forEach(ch=>{const P=ch.trim().split(/[>\s-]+/).filter(Boolean).map(t=>get(t)).filter(Boolean);if(P.length>1)RT.push([k,P]);else if(P.length)bad.push(ch.trim())})}
  else if(SPOT.includes(k)){body.split(/[,;]\s*/).filter(t=>t.trim()).forEach(t=>{const q=t.trim().match(/^(\d{3,6})(?:\s*=\s*|\s+|$)(.*)$/),h=q&&hexId(q[1]);if(!h)return bad.push(t.trim());if(!on(h))return off.push(t.trim());PL.push([k,h,q[2].replace(/_/g,' ').trim()]);if(k==='city'||k==='town')TER[h.join()]=TER[h.join()]||k})}
  else{body.split(/[\s,;]+/).filter(Boolean).forEach(t=>{const P=t.split('-').map(x=>hexId(x));if(P.some(q=>!q)||P.length>2)return bad.push(t);const a=P[0],b=P[1]||a,c0=Math.min(a[0],b[0]),r0=Math.min(a[1],b[1]);if(c0>=C||r0>=R)return off.push(t);for(let c=c0;c<=Math.max(a[0],b[0]);c++)for(let r=r0;r<=Math.max(a[1],b[1]);r++)TER[c+','+r]=k})}
  const L3=L=>L.slice(0,4).map(t=>`“${t}”`).join(', ')+(L.length>4?` and ${L.length-4} more`:'');
  if(bad.length)lose(`${m[1].trim()}: cannot read ${L3(bad)}${WAY.includes(k)?'; join the hexes of one line with >, as in 0105>0205':EDGE.includes(k)?'; a hexside is two neighbours, as in 0405/0505':''}`);if(apart.length)lose(`${m[1].trim()}: ${L3(apart)} ${apart.length>1?'are':'is'} not between neighbours`);if(off.length&&own)lose(`${m[1].trim()}: ${L3(off)} ${off.length>1?'lie':'lies'} off this map of ${C} × ${R} hexes`)}
 const W=flat?rad*(1.5*C+.5):H*(C+.5),HH=flat?H*(R+.5):rad*(1.5*R+.5),cut=p.edge==='half';
 const cx0=cut?(flat?rad:H/2):0,cy0=cut?(flat?H/2:rad):0,cx1=cut?(flat?W-rad:W-H/2):W,cy1=cut?(flat?HH-H/2:HH-rad):HH;
 const clip='hm'+C+'x'+R+'_'+Math.round(H*100)+(flat?'f':'p')+up+(cut?'c':'w');if(!DEFS[clip])DEFS[clip]=`<clipPath id="${clip}"><rect x="${r2(cx0)}" y="${r2(cy0)}" width="${r2(cx1-cx0)}" height="${r2(cy1-cy0)}"/></clipPath>`;
 const ps=H*.3;let grid='';HEXES={H,at:[]};
 for(let c=0;c<C;c++)for(let r=0;r<R;r++){const d=hp(c,r),k=TER[c+','+r]||p.base;if(k&&k!=='clear')terrainFill(L,k,d,ps);grid+=d;HEXES.at.push([...cen(c,r),c,r])}
 const gc=mix(S.ink,.62,S.paper),gw=Math.max(.12,S.sw*.55);L.hexgrid.push(`<path d="${grid}" fill="none" stroke="${gc}" stroke-width="${r2(gw)}" stroke-linejoin="round"/>`);
 /* hexsides: the edge two neighbours share */
 const shared=(a,b)=>{const A=corners(a[0],a[1]),[bx,by]=cen(b[0],b[1]);const dist=A.map((q,i)=>[Math.hypot(q[0]-bx,q[1]-by),i]).sort((u,v)=>u[0]-v[0]);return[A[dist[0][1]],A[dist[1][1]]]};
 SIDES.forEach(([k,a,b])=>{const [u,v]=shared(a,b);const w0=k==='majorriver'?H*.11:k==='river'?H*.065:k==='stream'?H*.035:H*.05;
  if(k==='river'||k==='majorriver'||k==='stream')L.hexsides.push(`<path d="M${r2(u[0])} ${r2(u[1])}L${r2(v[0])} ${r2(v[1])}" stroke="${plate('water')}" stroke-width="${r2(w0)}" stroke-linecap="round"/>`);
  else if(k==='escarpment'||k==='cliff'){const [ax,ay]=cen(a[0],a[1]),n=6;let d=`M${r2(u[0])} ${r2(u[1])}L${r2(v[0])} ${r2(v[1])}`;for(let i=1;i<n;i++){const t=i/n,px=u[0]+(v[0]-u[0])*t,py=u[1]+(v[1]-u[1])*t,dx=ax-px,dy=ay-py,l=Math.hypot(dx,dy)||1;d+=`M${r2(px)} ${r2(py)}l${r2(dx/l*H*.08)} ${r2(dy/l*H*.08)}`}L.hexsides.push(`<path d="${d}" stroke="${plate('relief')}" stroke-width="${r2(H*.025)}" stroke-linecap="round"/>`)}
  else if(k==='border')L.hexsides.push(`<path d="M${r2(u[0])} ${r2(u[1])}L${r2(v[0])} ${r2(v[1])}" stroke="${plate('culture')}" stroke-width="${r2(H*.04)}" stroke-dasharray="${r2(H*.12)} ${r2(H*.05)} ${r2(H*.02)} ${r2(H*.05)}"/>`)});
 /* roads: USGS primary roads are a black casing with a red fill; railways a black line with cross ties */
 /* hexes whose top side a way runs through: their number stands beside it */
 const topWay=new Set();if(flat)RT.forEach(([,P])=>P.forEach((q,i)=>{const b=P[i+1];if(b&&b[0]===q[0]&&Math.abs(b[1]-q[1])===1)topWay.add(q[0]+','+Math.max(q[1],b[1]))}));
 RT.forEach(([k,P])=>{const d='M'+P.map(q=>{const [x,y]=cen(q[0],q[1]);return r2(x)+' '+r2(y)}).join('L');
  if(k==='rail'||k==='railway'){L.routes.push(`<path d="${d}" fill="none" stroke="${plate('culture')}" stroke-width="${r2(H*.03)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${plate('culture')}" stroke-width="${r2(H*.1)}" stroke-dasharray="${r2(H*.02)} ${r2(H*.1)}"/>`)}
  else if(k==='road'){L.routes.push(`<path d="${d}" fill="none" stroke="${plate('culture')}" stroke-width="${r2(H*.075)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${S.mapInks==='spot'?S.paper:plate('road')}" stroke-width="${r2(H*.045)}" stroke-linecap="round" stroke-linejoin="round"/>`)}
  else L.routes.push(`<path d="${d}" fill="none" stroke="${plate('culture')}" stroke-width="${r2(H*.03)}" stroke-dasharray="${r2(H*.08)} ${r2(H*.05)}" stroke-linecap="round"/>`)});
 /* places, set-up / entry marks */
 PL.forEach(([k,q,name])=>{let [x,y]=cen(q[0],q[1]);/* marks and names stay whole inside the map edge, even on a cut edge hex */const mr=k==='entry'?rad*.34:k==='objective'?rad*.34:rad*.45;x=Math.max(cx0+mr,Math.min(cx1-mr,x));y=Math.max(cy0+mr,Math.min(cy1-mr,y));if(k==='city'||k==='town')placeMark(L,k,x,y,rad);
  if(k==='entry'||k==='objective'){const r=rad*.32;L.marks.push(k==='objective'?`<path d="M${r2(x)} ${r2(y-r)}L${r2(x+r*.95)} ${r2(y-r*.31)}L${r2(x+r*.59)} ${r2(y+r*.81)}L${r2(x-r*.59)} ${r2(y+r*.81)}L${r2(x-r*.95)} ${r2(y-r*.31)}Z" fill="${S.accent}"/>`:`<rect x="${r2(x-r)}" y="${r2(y-r*.7)}" width="${r2(r*2)}" height="${r2(r*1.4)}" fill="${S.paper}" stroke="${S.accent}" stroke-width="${r2(H*.03)}"/>`)}
  if(name){const ty=k==='entry'?y:y+rad*.62,cap=Math.max(1.4,H*.1);
   /* place names may cross hexsides (as in the LaTeX wargame package, where town graphics extend beyond the hex), up to 2.6 hex radii; near the map edge the name slides inward rather than shrinking past the fit floor */
   let nx=x,mw=k==='entry'?rad*.6:Math.max(rad,Math.min(rad*2.6,2*Math.min(x-cx0,cx1-x)-1));
   if(k!=='entry'){const want=Math.min(rad*2.6,cx1-cx0-1),w=textW(name,Math.max(FIT_FLOOR,cap*.85),'label');if(w>mw&&want>mw){const ww=Math.min(want,w);nx=Math.max(cx0+.5+ww/2,Math.min(cx1-.5-ww/2,x));mw=ww}}
   txt(L,name,nx,ty,cap,{role:'label',layer:'caps',maxW:mw,halo:S.paper,haloW:r2(cap*.32),color:S.ink,bg:S.paper})}});
 /* hex numbers: small, at the top of the hex */
 if(p.numbers!=='none'){const nz=Math.max(1.2,H*.085);for(let c=0;c<C;c++)for(let r=0;r<R;r++){const [x,y]=cen(c,r),id=gridRef(c,r,p.numbers==='custom'?p:p.numbers==='dotted'?{numCols:'num',numRows:'num',numColStart:1,numRowStart:1,numZeros:1,numSep:'.'}:{numCols:'num',numRows:'num',numColStart:1,numRowStart:1,numZeros:2,numSep:''},{C,R,staggered:(p.offset==='up')!==(c%2===1)&&flat}).ref;const tk_=TERRAIN[TER[c+','+r]||p.base],tb=S.terrainMark==='pattern'||!tk_||!tk_.p?S.paper:mix(plate(tk_.p),(S.mapInks==='spot'?.9:1)*(tk_.t||0),S.paper);const idw=textW(id,nz)/2;/* on a half hex at the map edge the number moves in, so it is never cut */txt(L,id,Math.max(cx0+idw+nz*.4,Math.min(cx1-idw-nz*.4,x-(topWay.has(c+','+r)?idw+H*.06+nz*.2:0))),y-(flat?H/2:rad*.866)+nz*(topWay.has(c+','+r)?2:1.05),nz,{weight:500,halo:tb,haloW:r2(nz*.35),color:mix(S.ink,.8,S.paper),bg:tb})}}
 /* everything drawn so far sits inside the map edge */
 const inner=['terrain','tpattern','hexgrid','hexsides','routes','text'];inner.forEach(k=>{if(L[k].length)L[k]=[`<g clip-path="url(#${clip})">${L[k].join('')}</g>`]});
 if(p.frame)L.lines.push(`<rect x="${r2(cx0)}" y="${r2(cy0)}" width="${r2(cx1-cx0)}" height="${r2(cy1-cy0)}" fill="none" stroke="${S.ink}" stroke-width="${r2(S.sw*S.outer)}"/>`);
 bb(cx0,cy0,cx1-cx0,cy1-cy0);cb(cx0,cy0,cx1-cx0,cy1-cy0);return L};

/* ---------- Images and data ----------
   The engine never fetches: the editor hands it a registry of images (uploaded files, fetched URLs) and of data
   sources (CSV tables). An image reference is resolved like a data-merge image field: an icon name (sword, i:sword),
   a filename in the project's image library (matched on the file name alone, any folder path dropped, the way
   InDesign users are told to keep merge images), or a URL the editor has already fetched. Anything unresolved draws
   a visible placeholder and is reported, never silently skipped. */
let IMG={},IMGL={},IMGV=0;const IMG_VAR={};let REP=null;
const repNew=()=>({missing:[],used:[],warn:[],req:[],terrain:{},accent:null});
function setImages(m){IMG=m&&typeof m==='object'?m:{};IMGL={};Object.keys(IMG).forEach(k=>IMGL[k.toLowerCase()]=k);IMGV++}
let DATA={},DATAV=0;function setData(m){DATA=m&&typeof m==='object'?m:{};DATAV++}
function resolveImg(ref){let s=String(ref??'').trim();if(!s||s==='none')return null;
 if(/^[ia]:/.test(s)){const n=s.slice(2);return isIcon(n)?{kind:'icon',name:n,accent:s[0]==='a'}:{kind:'missing',name:s}}
 {const m=s.match(/^(game|game-icons|ph|phosphor|tabler|tb):([a-z0-9-]+)$/i);if(m){const pk={game:'game-icons',phosphor:'ph',tb:'tabler'}[m[1].toLowerCase()]||m[1].toLowerCase(),hit=Object.keys(CUST).find(k=>CUST[k]&&CUST[k].src&&CUST[k].src.pack===pk&&CUST[k].src.name===m[2]);return hit?{kind:'icon',name:hit}:{kind:'missing',name:s,lib:[pk,m[2]]}}}
 const key=IMG[s]?s:IMGL[s.toLowerCase()]||IMGL[s.split(/[\\/]/).pop().toLowerCase()];if(key)return{kind:'img',name:key,rec:IMG[key]};
 if(isIcon(s))return{kind:'icon',name:s};return{kind:'missing',name:s}}
/* art treatments: as printed, or redrawn in the style's own inks the way a duotone is printed from a greyscale plate */
function imgHref(r,treat){if(!treat||treat==='asis')return r.rec.href;const key=r.name+'|'+treat+'|'+(treat==='plates'?S.ink+S.accent+S.paper:S.ink+S.paper);if(IMG_VAR[key])return IMG_VAR[key];
 if(REP)REP.req.push({key,name:r.name,treat,ink:S.ink,paper:S.paper,accent:S.accent});return r.rec.href}
function imageSlot(L,ref,x,y,w,h,o={}){const r=resolveImg(ref);if(!r||w<=0||h<=0)return false;const lk=o.layer||'art',lay=L[lk];
 if(r.kind==='icon'){icon(L,r.name,x+w/2,y+h/2,Math.min(w,h)*(o.iconScale||.86),{color:o.tint||(r.accent?S.accent:S.ink),layer:lk});return true}
 if(r.kind==='missing'){if(REP)REP.missing.push(r.lib?{name:r.name,lib:r.lib}:r.name);const c=faint(),sw=Math.max(.12,S.sw*.5);lay.push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="none" stroke="${c}" stroke-width="${r2(sw)}" stroke-dasharray="${r2(sw*4)} ${r2(sw*3)}"/><path d="M${r2(x)} ${r2(y)}L${r2(x+w)} ${r2(y+h)}M${r2(x+w)} ${r2(y)}L${r2(x)} ${r2(y+h)}" stroke="${c}" stroke-width="${r2(sw*.6)}"/>`);
  if(w>8&&h>5)txt(L,r.name.slice(0,24),x+w/2,y+h/2,Math.min(2.2,h*.18),{maxW:w*.9,role:'label',bg:S.paper,deco:true});return false}
 const rec=r.rec,fit=o.fit||'contain',al=o.focus==='top'?'xMidYMin':o.focus==='bottom'?'xMidYMax':o.focus==='left'?'xMinYMid':o.focus==='right'?'xMaxYMid':'xMidYMid';
 if(REP)REP.used.push({name:r.name,w,h,pw:rec.w||0,ph:rec.h||0,fit});
 const cid=clipFor(o.shape||'square',x,y,w,h,{}),href=imgHref(r,o.treatment);
 lay.push(`<image href="${esc(href)}" x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" preserveAspectRatio="${fit==='stretch'?'none':al+' '+(fit==='cover'?'slice':'meet')}" clip-path="url(#${cid})"/>`);return true}
B.image=p=>{const L=lay(),w=+p.w,h=+p.h,k=p.shape||'square';if(p.frame)shp(L,k,0,0,w,h,{single:true,noShadow:true});const pad=p.frame?Math.max(.6,S.sw*2):0;
 imageSlot(L,p.src,pad,pad,w-2*pad,h-2*pad,{fit:p.fit,shape:k,focus:p.focus,treatment:p.treatment,tint:p.tint==='accent'?S.accent:p.tint==='paper'?S.paper:S.ink});bb(0,0,w,h);cb(0,0,w,h);return L};

/* ---------- One hex ----------
   A single map hex as a printed map draws it: terrain fills the hex, hexside features sit on its edges, roads and
   railways leave through edge midpoints, a settlement mark and name, the hex number at the top, an optional icon
   or image (a symbol in the middle, or art filling the whole hex). Edges are named by compass point: flat-topped
   hexes have N NE SE S SW NW, pointy-topped have NE E SE SW W NW. */
const HEX_EDGES={flat:['se','s','sw','nw','n','ne'],pointy:['e','se','sw','w','nw','ne']};
const TONES=['accent','accent2','ink','1','2','3','4','5','6'];
const HEX_SIDES=['','river','majorriver','stream','escarpment','border'];
/* width of a hexagon at offset t from its centre (down or up): flat-top narrows from the middle, pointy-top only below half the radius */
const hexChord=(G,flat,t)=>{t=Math.abs(t);const r=G.rad;return flat?Math.max(0,2*r-2*t/Math.sqrt(3)):t<=r/2?Math.sqrt(3)*r:Math.max(0,Math.sqrt(3)*r*(r-t)/(r/2))};
function hexGeom(H,flat){const rad=H/Math.sqrt(3),cx=flat?rad:H/2,cy=flat?H/2:rad,C=Array.from({length:6},(_,i)=>{const a=Math.PI/180*(flat?60*i:60*i-30);return[cx+rad*Math.cos(a),cy+rad*Math.sin(a)]});
 return{rad,cx,cy,C,w:flat?2*rad:H,h:flat?H:2*rad,d:'M'+C.map(q=>r2(q[0])+' '+r2(q[1])).join('L')+'Z'}}
/* Track on a tile, drawn the way route-building tile games draw it: every path runs between two edge midpoints (or an
   edge and the stop in the middle) and crosses the edge at right angles, so tiles join in any rotation. Two edges that
   meet give the sharp curve (an arc about their shared corner, radius half a side); edges one apart give the gentle
   curve (an arc about the point where their lines meet, radius 1.5 sides); opposite edges give the straight. Each path
   is laid with a paper casing, so a later path passes over an earlier one. A city is a white token circle per space
   (1-4); a town is a bar across the track when one or two paths reach it and a dot otherwise (the convention the
   18xx.games tile grammar documents); the value sits in a small circle in the clearest corner. */
function trackPaths(spec,G,E){const cx=G.cx,cy=G.cy,mid=i=>{const u=G.C[i],v=G.C[(i+1)%6];return[(u[0]+v[0])/2,(u[1]+v[1])/2]},end=t=>{t=t.trim().toLowerCase();if(t==='c'||t==='stop'||t==='city'||t==='town')return'c';const i=E.indexOf(t);return i<0?null:i};
 const P=[];String(spec||'').split(/[,;]+/).forEach(pr=>{const q=pr.split(/[-–>]+/);if(q.length!==2)return;const a=end(q[0]),b=end(q[1]);if(a===null||b===null||a===b)return;
  if(a==='c'||b==='c'){const e=a==='c'?b:a,m=mid(e);P.push({pts:[m,[cx,cy]],stop:true,edge:e});return}
  const m0=mid(a),m1=mid(b),d=(b-a+6)%6,sep=Math.min(d,6-d);if(sep===3){P.push({pts:[m0,m1]});return}
  /* centre of the arc: where the two edge lines meet */
  const L1=[G.C[a],G.C[(a+1)%6]],L2=[G.C[b],G.C[(b+1)%6]],x1=L1[0][0],y1=L1[0][1],x2=L1[1][0],y2=L1[1][1],x3=L2[0][0],y3=L2[0][1],x4=L2[1][0],y4=L2[1][1],den=(x1-x2)*(y3-y4)-(y1-y2)*(x3-x4),t=((x1-x3)*(y3-y4)-(y1-y3)*(x3-x4))/den,O=[x1+t*(x2-x1),y1+t*(y2-y1)],R=Math.hypot(m0[0]-O[0],m0[1]-O[1]);
  let a0=Math.atan2(m0[1]-O[1],m0[0]-O[0]),a1=Math.atan2(m1[1]-O[1],m1[0]-O[0]),da=a1-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;const pts=[];for(let k=0;k<=24;k++){const u=a0+da*k/24;pts.push([O[0]+R*Math.cos(u),O[1]+R*Math.sin(u)])}P.push({pts,arc:{R,sweep:da>0?1:0,m1}})});return P}
function trackStop(L,cx,cy,rad,tw,stop,slots,spokes){const ink=S.ink,used=[];
 if(stop==='city'){const n=Math.max(1,Math.min(4,slots|0||1)),r=rad*.24,sp=r*2,pos=n===1?[[0,0]]:n===2?[[-r,0],[r,0]]:n===3?[[0,-r*1.15],[-r,r*.58],[r,r*.58]]:[[-r,-r],[r,-r],[-r,r],[r,r]];
  if(n===2)L.marks.push(`<rect x="${r2(cx-r)}" y="${r2(cy-r)}" width="${r2(2*r)}" height="${r2(2*r)}" fill="${S.paper}"/><path d="M${r2(cx-r)} ${r2(cy-r)}H${r2(cx+r)}M${r2(cx-r)} ${r2(cy+r)}H${r2(cx+r)}" stroke="${ink}" stroke-width="${r2(tw*.45)}"/>`);
  else if(n===3)L.marks.push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r*2.16)}" fill="${S.paper}" stroke="${ink}" stroke-width="${r2(tw*.45)}"/>`);
  else if(n===4)L.marks.push(`<rect x="${r2(cx-2*r)}" y="${r2(cy-2*r)}" width="${r2(4*r)}" height="${r2(4*r)}" rx="${r2(r)}" fill="${S.paper}" stroke="${ink}" stroke-width="${r2(tw*.45)}"/>`);
  pos.forEach(([dx,dy])=>L.marks.push(`<circle cx="${r2(cx+dx)}" cy="${r2(cy+dy)}" r="${r2(r)}" fill="${S.paper}" stroke="${ink}" stroke-width="${r2(tw*.45)}"/>`));pos.forEach(([dx,dy])=>used.push([cx+dx,cy+dy,r]));if(n===3)used.push([cx,cy,r*2.16])}
 else if(stop==='town'){if(spokes.length>=1&&spokes.length<=2){const a=spokes[0],dx=cx-a[0],dy=cy-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,hl=tw*1.9,hw=tw*.75;
   L.marks.push(`<polygon points="${[[-hw,-hl],[hw,-hl],[hw,hl],[-hw,hl]].map(([u,v])=>r2(cx+u*ux-v*uy)+','+r2(cy+u*uy+v*ux)).join(' ')}" fill="${ink}"/>`)}
  else L.marks.push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(tw*1.45)}" fill="${ink}" stroke="${S.paper}" stroke-width="${r2(tw*.4)}"/>`);used.push([cx,cy,tw*2])}
 return used}
function hexTrack(L,p,G,E,H){const P=trackPaths(p.track,G,E),stop=p.stop==='town'||p.stop==='city'?p.stop:'';if(!P.length&&!stop)return;
 const tw=Math.max(.5,H*.075),cas=tw*1.9,ink=S.ink,cx=G.cx,cy=G.cy,pd=q=>q.arc?`M${r2(q.pts[0][0])} ${r2(q.pts[0][1])}A${r2(q.arc.R)} ${r2(q.arc.R)} 0 0 ${q.arc.sweep} ${r2(q.arc.m1[0])} ${r2(q.arc.m1[1])}`:`M${r2(q.pts[0][0])} ${r2(q.pts[0][1])}L${r2(q.pts[1][0])} ${r2(q.pts[1][1])}`;
 const ground=S.paper;
 /* casing then track, path by path; casings stop short of the edge so neighbouring tiles' track meets cleanly */
 P.forEach(q=>{const d=pd(q),len=(()=>{let t=0;for(let k=1;k<q.pts.length;k++)t+=Math.hypot(q.pts[k][0]-q.pts[k-1][0],q.pts[k][1]-q.pts[k-1][1]);return t})(),gp=r2(Math.min(30,cas/len*100));
  L.routes.push(`<path d="${d}" fill="none" stroke="${ground}" stroke-width="${r2(cas)}" pathLength="100" stroke-dasharray="0 ${gp} ${r2(100-2*gp)} ${gp}" stroke-linecap="butt"/><path d="${d}" fill="none" stroke="${ink}" stroke-width="${r2(tw)}" stroke-linecap="butt"/>`)});
 const near=(x,y)=>Math.min(...P.flatMap(q=>q.pts.length>2?q.pts:[0,.25,.5,.75,1].map(t=>[q.pts[0][0]+(q.pts[1][0]-q.pts[0][0])*t,q.pts[0][1]+(q.pts[1][1]-q.pts[0][1])*t])).map(([a,b])=>Math.hypot(a-x,b-y)),99);
 const rad=G.rad;let used;
 used=trackStop(L,cx,cy,rad,tw,stop,p.slots,P.filter(q=>q.stop).map(q=>q.pts[0]));const big=(p.slots|0)>=3&&stop==='city';
 /* value circle and tile label take the corner directions furthest from track, the name and the number */
 const cand=G.C.map(([x,y])=>[cx+(x-cx)*(big?.72:.64),cy+(y-cy)*(big?.72:.64)]),flat=Math.abs(G.C[0][1]-cy)<.01,blocked=([x,y])=>(String(p.number||'').trim()&&y<cy-rad*.5&&Math.abs(x-cx)<rad*.6)||(String(p.name||'').trim()&&y>cy+rad*.3)||used.some(([a,b,r])=>Math.hypot(x-a,y-b)<r+rad*.15+tw*.5);
 const order=cand.map((c,i)=>({c,i,d:near(c[0],c[1])-(blocked(c)?99:0)})).sort((a,b)=>b.d-a.d);
 const rv=String(p.revenue||'').trim();if(rv&&(stop||P.length)){const c=order.shift().c,rr=rad*.15;L.marks.push(`<circle cx="${r2(c[0])}" cy="${r2(c[1])}" r="${r2(rr)}" fill="${S.paper}" stroke="${ink}" stroke-width="${r2(tw*.35)}"/>`);txt(L,rv,c[0],c[1],rr*.95,{weight:700,maxW:rr*1.7,layer:'caps'})}
 const lb=String(p.tileLabel||'').trim();if(lb){const c=order.shift().c;txt(L,lb,c[0],c[1],rad*.2,{role:'title',maxW:rad*.6,halo:S.paper,haloW:r2(rad*.05),layer:'caps'})}}
/* a tone that gives a hex a border colour: any but the default, and not a word for nothing */
const bordered=t=>t!=='accent'&&!!String(t||'').trim()&&!NOTHING.test(String(t).trim()),BORDER=.045,RIVER={stream:.035,river:.065,majorriver:.11};/* widths, × hex */
/* the corners of a closed run of hexsides, each side moved inward by its own amount; it runs clockwise round what it encloses */
const inset=(C,d)=>C.map((v,i)=>{const n=C.length,j=(i+n-1)%n,nrm=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(a[1]-b[1])/l,(b[0]-a[0])/l]},[ax,ay]=nrm(C[j],v),[bx,by]=nrm(v,C[(i+1)%n]),k=ax*by-ay*bx;return[v[0]+(d[j]*by-d[i]*ay)/k,v[1]+(d[i]*ax-d[j]*bx)/k]});
B.hex=p=>{const L=lay(),H=+p.hex,flat=p.orient!=='pointy',G=hexGeom(H,flat),E=HEX_EDGES[flat?'flat':'pointy'];
 if(p.terrain&&p.terrain!=='clear')terrainFill(L,p.terrain,G.d,H*.3);
 if(String(p.art||'').trim()){if(p.artMode==='fill')imageSlot(L,p.art,0,0,G.w,G.h,{fit:'cover',shape:flat?'hexflat':'hexagon',treatment:p.treatment,layer:'terrain'});else{const s=H*(+p.artSize||.45);imageSlot(L,p.art,G.cx-s/2,G.cy-s/2+H*.04,s,s,{fit:'contain',treatment:p.treatment})}}
 /* whose hex it is: a band just inside the outline, and beside a river on it, under roads, so two neighbours each show their own colour */
 const w=bordered(p.tone)?H*BORDER:0,wet=w?p.wet||E.map(nm=>(RIVER[p[nm]]||0)*H/2):[];
 if(w&&!p.joined)L.hexsides.push(`<path d="M${inset(G.C,wet.map(d=>d+w/2)).map(q=>r2(q[0])+' '+r2(q[1])).join('L')}Z" fill="none" stroke="${S.accent}" stroke-width="${r2(w)}" stroke-linejoin="miter"/>`);
 E.forEach((nm,i)=>{const k=p[nm];if(!k)return;const u=G.C[i],v=G.C[(i+1)%6];
  if(RIVER[k]){const w0=H*RIVER[k];L.hexsides.push(`<path d="M${r2(u[0])} ${r2(u[1])}L${r2(v[0])} ${r2(v[1])}" stroke="${plate('water')}" stroke-width="${r2(w0)}" stroke-linecap="round"/>`)}
  else if(k==='escarpment'){let d=`M${r2(u[0])} ${r2(u[1])}L${r2(v[0])} ${r2(v[1])}`;for(let j=1;j<6;j++){const t=j/6,px=u[0]+(v[0]-u[0])*t,py=u[1]+(v[1]-u[1])*t,dx=G.cx-px,dy=G.cy-py,l=Math.hypot(dx,dy)||1;d+=`M${r2(px)} ${r2(py)}l${r2(dx/l*H*.08)} ${r2(dy/l*H*.08)}`}L.hexsides.push(`<path d="${d}" stroke="${plate('relief')}" stroke-width="${r2(H*.025)}" stroke-linecap="round"/>`)}
  else if(k==='border')L.hexsides.push(`<path d="M${r2(u[0])} ${r2(u[1])}L${r2(v[0])} ${r2(v[1])}" stroke="${plate('culture')}" stroke-width="${r2(H*.04)}" stroke-dasharray="${r2(H*.12)} ${r2(H*.05)} ${r2(H*.02)} ${r2(H*.05)}"/>`)});
 const mid=nm=>{const i=E.indexOf(nm);if(i<0)return null;const u=G.C[i],v=G.C[(i+1)%6];return[(u[0]+v[0])/2,(u[1]+v[1])/2]};
 const ways=(list,kind)=>String(list||'').toLowerCase().split(/[\s,]+/).filter(Boolean).forEach(nm=>{const m=mid(nm);if(!m)return;const d=`M${r2(G.cx)} ${r2(G.cy)}L${r2(m[0])} ${r2(m[1])}`;
  if(kind==='rail')L.routes.push(`<path d="${d}" stroke="${plate('culture')}" stroke-width="${r2(H*.03)}"/><path d="${d}" stroke="${plate('culture')}" stroke-width="${r2(H*.1)}" stroke-dasharray="${r2(H*.02)} ${r2(H*.1)}"/>`);
  else L.routes.push(`<path d="${d}" stroke="${plate('culture')}" stroke-width="${r2(H*.075)}" stroke-linecap="round"/><path d="${d}" stroke="${S.mapInks==='spot'?S.paper:plate('road')}" stroke-width="${r2(H*.045)}" stroke-linecap="round"/>`)});
 ways(p.roads,'road');ways(p.rails,'rail');hexTrack(L,p,G,E,H);
 if(p.settlement==='town'||p.settlement==='city')placeMark(L,p.settlement,G.cx,G.cy,G.rad);
 if(p.grid)L.hexgrid.push(`<path d="${G.d}" fill="none" stroke="${mix(S.ink,.62,S.paper)}" stroke-width="${r2(Math.max(.12,S.sw*.55))}" stroke-linejoin="round"/>`);
 const tk_=TERRAIN[p.terrain],tb=S.terrainMark==='pattern'||!tk_||!tk_.p?S.paper:mix(plate(tk_.p),(S.mapInks==='spot'?.9:1)*(tk_.t||0),S.paper);
 if(String(p.number||'').trim()){const nz=Math.max(1.2,H*.085),up=flat&&/(^|[\s,])n($|[\s,])/i.test(p.roads+','+p.rails);/* a way out through the top side takes the middle, so the number stands beside it, away from a border moved in by a river, a little lower where the hex is wider */txt(L,p.number,G.cx+(up?textW(p.number,nz)/2+H*.06+nz*.2:0)*(wet[3]>wet[5]?1:-1),G.cy-(flat?H/2:G.rad*.866)+nz*(up?2:1.05)+(w&&w/2+(flat?wet[4]:Math.max(wet[4],wet[5])/.866))/* its halo clears the band */,nz,{weight:500,halo:tb,haloW:r2(nz*.35),color:mix(S.ink,.8,S.paper),bg:tb})}
 if(String(p.name||'').trim()){const cap=Math.max(1.4,H*.1);const ny=G.rad*.62,artB=String(p.art||'').trim()&&p.artMode!=='fill'?H*.04+H*(+p.artSize||.45)/2:-1e9,room=Math.min(G.rad*.5,(ny-artB-.4)*1.25);txt(L,p.name,G.cx,G.cy+ny,cap,{role:'label',maxWAt:d=>hexChord(G,flat,ny+d)*.9-cap*.4,maxH:Math.max(0,room),wrap:'up',halo:tb,haloW:r2(cap*.32),color:S.ink,bg:tb})}
 bb(0,0,G.w,G.h);cb(0,0,G.w,G.h);return L};

/* ---------- One counter ----------
   A single unit counter, every field a plain property so a data source can fill it. art replaces the NATO frame with
   an icon or image (a silhouette, a portrait, a marker symbol); the size marks and values stay. */
/* factors filled from a template like {att}-{def}-{mov} lose the separators of empty values */
const cleanF=v=>/\//.test(v)?String(v).replace(/(^|\/)\s*-(?=[\d.])/g,'$1−').replace(/-/g,'–').trim():String(v??'').replace(/-/g,'–').replace(/–{2,}/g,'–').replace(/^–+|–+$/g,'').trim();
B.counter=p=>{const L=lay(),d=+p.size,u={types:String(p.type||'infantry').toLowerCase().split(/[+\s,]+/).map(x=>UT_ALIAS[x]||readWord(x,UNIT_TYPES)).filter(Boolean),ech:String(p.echelon||'').replace(/\./g,'•'),id:p.id||'',parent:p.parent||'',f:cleanF(p.factors),b:cleanF(p.back),hex:p.hex||'',turn:p.turn||'',tone:'',label:p.label||'',art:p.art||'',artFit:p.artFit,treatment:p.treatment};
 if((p.symbol||'nato')==='nato'&&!String(p.art||'').trim()&&String(p.type||'').trim()&&!NOTHING.test(String(p.type).trim())&&!u.types.length)lose(`“${String(p.type).trim()}” is no unit type the counters have a symbol for, so infantry is shown`);if(!u.types.length)u.types=['infantry'];const face=counterFace(L,u,0,0,d,p,p.face==='back'?'back':'front');
 const bl=+p.bleed;if(bl>0)L.bleed.push(`<rect x="${r2(-bl)}" y="${r2(-bl)}" width="${r2(d+2*bl)}" height="${r2(d+2*bl)}" fill="${face}"/>`);
 if(p.dieLines)dieLine(L,`M0 0H${r2(d)}V${r2(d)}H0Z`,'cut',p.dieColor==='magenta'?'magenta':'ink',{w:.12});return L};

/* ---------- Data merge ----------
   A template (any element type) × the rows of a data source, like InDesign's Data Merge: column headers are field
   names, an @ column holds image references, and each row becomes one instance. Fields link to columns (bind), and
   any text field can carry {Column} placeholders. Layouts:
     sheet — instances on a grid: abutting for die-cut counters (one die line between neighbours) or spaced with crop
             marks for cards; optional mirrored backs for duplex printing; a qty column repeats a row.
     map   — hex template placed by its hex number (xxyy) or column/row fields: a map as a mosaic of hexes.
     table — the rows printed as a table (combat results, reinforcement schedules, orders of battle). */
const toneInk=t=>/^#[0-9a-f]{6}$/i.test(t)?t:t==='accent2'?S.accent2:t==='ink'?S.ink:/^[1-6]$/.test(t)?S.palette[+t-1]:S.accent;
function subBuild(type,P0){const P={...T[type].def,...P0},keep=S.accent;S.accent=toneInk(P.tone);
 ['shape','node','endShape','specialShape'].forEach(k=>{if(P[k]==='auto'&&!(type==='banner'&&k==='shape'))P[k]=S.cellShape});
 const sB=BB,sC=CB;BB={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};CB={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};let L;try{L=runB(type,P);koApply(L)}finally{S.accent=keep}
 const bbx=BB.x0<BB.x1?{x:BB.x0,y:BB.y0,w:BB.x1-BB.x0,h:BB.y1-BB.y0}:{x:0,y:0,w:1,h:1},cbx=CB.x0<CB.x1?{x:CB.x0,y:CB.y0,w:CB.x1-CB.x0,h:CB.y1-CB.y0}:bbx;BB=sB;CB=sC;return{L,bb:bbx,cb:cbx,P}}
/* n: the number of the cut piece this is, as in the build's pieces, so a print can lift it out whole */
function place(L,inst,dx,dy,tag,n){Object.keys(inst.L).forEach(k=>{if(inst.L[k].length&&L[k])L[k].push(`<g transform="translate(${r2(dx)} ${r2(dy)})" data-inst="${esc(tag)}"${n===undefined?'':` data-piece="${n}"`}>${inst.L[k].join('')}</g>`)});bb(inst.bb.x+dx,inst.bb.y+dy,inst.bb.w,inst.bb.h);cb(inst.cb.x+dx,inst.cb.y+dy,inst.cb.w,inst.cb.h)}
/* a short name for a text. An image inside it can be megabytes and is on many cards, so each is read once */
const hash=s=>{let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,33)+c)|0}return(a>>>0).toString(36)+'.'+(b>>>0).toString(36)};
const SEEN=new Map(),seen=h=>{let k=SEEN.get(h);if(!k){if(SEEN.size>400)SEEN.clear();k=hash(h);SEEN.set(h,k)}return k};
/* what a cut piece looks like, wherever it lies on its sheet: two pieces with the same name print the same */
const drawn=s=>hash(s.replace(/href="(data:[^"]*)"/g,(m,h)=>seen(h))),drawnL=L=>drawn(Object.keys(L).filter(k=>Array.isArray(L[k])&&k[0]!=='_').map(k=>k+L[k].join('')).join('|'));
const MERGE_TYPES=()=>Object.keys(T).filter(k=>!['merge','backdrop','cutmarks'].includes(k));
function rowVal(src,row,name){const n=String(name||'').trim().toLowerCase().replace(/^@/,'');if(!n)return undefined;const i=src.cols.findIndex(c=>String(c).trim().toLowerCase().replace(/^@/,'')===n);return i<0?undefined:row[i]??''}
/* The sides of a counter sheet, as the designer's list calls them (tp.sides, noted by the editor): Red, Blue team, Harbour guild. One
   that names a colour gets the style's area colour nearest to it, or that colour itself when the style has none like it; the others
   get what is left. In a sheet without noted sides such a word prints in the accent, as it always has */
const HUES={red:[4,'#c8372d'],crimson:[350,'#b3233f'],orange:[28,'#e07b1f'],yellow:[50,'#e3b81c'],gold:[46,'#c99a1e'],green:[130,'#2f8f4e'],teal:[178,'#1f8a85'],cyan:[188,'#1f9ab0'],blue:[215,'#2b63c6'],navy:[222,'#22407f'],purple:[270,'#7b4bb3'],violet:[272,'#7b4bb3'],pink:[325,'#d9589b'],magenta:[310,'#b8379b']},PLAIN={black:'ink',white:'#f1efe8',grey:'#9b9b97',gray:'#9b9b97',silver:'#b4b6b8',brown:'#7d4e2d'};
function hueOf(hex){const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),m=Math.max(r,g,b),d=m-Math.min(r,g,b);return d<.12?null:60*(((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)+6)%6)}
let SIDES={k:'',m:{}};
function sideTone(sides,v){const k=sides.join('|')+'#'+S.palette.join();if(SIDES.k!==k){const m={},free=new Set([0,1,2,3,4,5]),named=(w,L)=>w.split(/[^a-z]+/).find(x=>Object.hasOwn(L,x)),rest=[];
  sides.forEach(w=>{if(/^#[0-9a-f]{6}$/.test(w)){m[w]=w;return}const h=named(w,HUES),n=named(w,PLAIN);if(!h){if(n)m[w]=PLAIN[n];else rest.push(w);return}
   const far=i=>{const a=hueOf(S.palette[i]),d=a===null?180:Math.abs(a-HUES[h][0]);return Math.min(d,360-d)},i=[...free].sort((a,b)=>far(a)-far(b))[0];if(i!==undefined&&far(i)<=30){m[w]=String(i+1);free.delete(i)}else m[w]=HUES[h][1]});
  rest.forEach((w,i)=>{const f=[...free][0];m[w]=String((f??i%6)+1);free.delete(f)});SIDES={k,m}}
 return SIDES.m[v.toLowerCase()]||'accent'}
/* the ready-made counter sheet and hex map link more columns than most lists have */
const SPARE={counter:['parent','echelon','art'],hex:['n','ne','se','s','sw','nw','roads','rails','settlement','name','art']};
const spare=(type,k,c)=>(SPARE[type]||[]).includes(k)&&T.merge.pre.some(q=>q[1].tpl===type&&(q[1].bind||{})[k]===c);
/* a cell for a field with a fixed set of values */
const NOTHING=/^([-–—]+|none|no|0|n\/a)$/i;
function pickWord(f,v){const L=(f[3]||[]).map(o=>Array.isArray(o)?o[0]:o);if(!v||!L.length||L.includes(v)||f[0]==='echelon'||NOTHING.test(v))return v;const w=readWord(v,L);if(w===null)lose(`${f[1]}: “${v.slice(0,30)}” is none of ${L.filter(Boolean).slice(0,30).join(', ')}`);return w??v}
function fillTemplate(type,tp,bind,src,row){const t=T[type],P={...t.def,...tp};
 for(const f of t.f){const [k,,kind]=f;if(k==='#')continue;
  if(bind&&bind[k]){const v=rowVal(src,row,bind[k]);if(v===undefined){if(REP&&!spare(type,k,bind[k]))REP.warn.push(`no column “${bind[k]}”`);continue}
   P[k]=kind==='n'?(isFinite(parseFloat(v))?parseFloat(v):P[k]):kind==='c'?/^(1|true|yes|y|x|on)$/i.test(String(v).trim()):kind==='tone'&&tp.sides&&!TONES.includes(String(v).trim())?sideTone(tp.sides,String(v).trim()):kind==='s'?pickWord(f,String(v).trim()):String(v).trim()}
  else if(typeof P[k]==='string'&&P[k].includes('{'))P[k]=P[k].replace(/\{([^{}]+)\}/g,(m,c)=>{const v=rowVal(src,row,c);if(v===undefined&&REP&&(type==='counter'||type==='hex'))REP.warn.push(`no column “${c}”, so ${m} is printed as it is`);return v===undefined?m:String(v).trim()})}
 /* a deck made with New deck of cards leaves out what is not written yet: no empty price, no icon nobody chose */
 if(tp.hideBlank&&type==='card'){if(bind&&bind.costText&&!String(P.costText).trim())P.cost=false;if(bind&&bind.artIcon&&!String(P.artIcon).trim())P.artMode='none'}
 if(bind)Object.keys(bind).forEach(k=>{if(t.f.some(f=>f[0]===k)||!bind[k])return;const v=rowVal(src,row,bind[k]);if(v!==undefined)P[k]=String(v).trim()});
 return P}
B.merge=p=>{const L=lay(),src=DATA[p.source];if(!src||!Array.isArray(src.rows)||!src.rows.length){txt(L,src?'This data source has no rows':'Choose a data source',0,3,3,{anchor:'start',role:'label',color:faint()});bb(0,0,70,6);return L}
 const type=T[p.tpl]?p.tpl:'counter',tp=p.tp||{},bind=p.bind||{};let rows=[];src.rows.forEach(r=>{const q=p.qtyCol&&p.layout!=='table'?parseInt(rowVal(src,r,p.qtyCol)):1;if(p.qtyCol&&p.qtyCol!=='qty'&&p.layout!=='table'&&REP&&rowVal(src,r,p.qtyCol)===undefined)REP.warn.push(`no column “${p.qtyCol}” for copies`);if(q>50)lose(`“${p.qtyCol}” asks for ${q} copies of a row; 50 is the most`);for(let i=0;i<Math.max(0,Math.min(50,isFinite(q)?q:1));i++)rows.push(r)});
 if(rows.length>600)lose(`${rows.length} pieces asked for; the first 600 are made`);rows=rows.slice(0,600);
 if(!rows.length&&p.layout!=='map'){txt(L,`Every row has 0 in “${p.qtyCol}”`,0,3,3,{anchor:'start',role:'label',color:faint()});bb(0,0,70,6);return L}
 const nameOf=(r,i)=>p.nameCol?String(rowVal(src,r,p.nameCol)||i+1):String(i+1);
 if(p.layout==='table'){const ci=String(p.tableCols||'').trim()?list(p.tableCols).map(c=>src.cols.findIndex(x=>String(x).toLowerCase().replace(/^@/,'')===c.toLowerCase().replace(/^@/,''))).filter(i=>i>=0):src.cols.map((_,i)=>i);
  const sz0=+((type==='table'&&tp.size)||2.8),cwid=ci.map(i=>{const vals=[String(src.cols[i]).replace(/^@/,''),...src.rows.map(r=>String(r[i]??''))];return r2(Math.max(8,Math.min(48,Math.max(...vals.map((v,j)=>textW(v,j?sz0:sz0*.8,j?undefined:'label')))+3)))});
  const inst=subBuild('table',{...(type==='table'?tp:{}),colW:type==='table'&&String(tp.colW||'').trim()&&tp.colW!==T.table.def.colW?tp.colW:cwid.join(','),cols:ci.map(i=>String(src.cols[i]).replace(/^@/,'')).join(','),rows:'',corner:'',totalRow:false,totalCol:false,cells:src.rows.map(r=>ci.map(i=>String(r[i]??'').replace(/\|/g,'/')||'_').join(' | ')).join('\n')});place(L,inst,0,0,'table');return L}
 if(p.layout==='map'){/* each row is one hex placed by its number; the hex template's size and orientation set the grid */
  const H0=+((tp.hex!=null)?tp.hex:T.hex.def.hex),flat=(tp.orient||T.hex.def.orient)!=='pointy',rad=H0/Math.sqrt(3),up=p.offset==='up'?1:0,seen={},nohex=[],cells=[],G=hexGeom(H0,flat);HEXES={H:H0,at:[]};
  const E=HEX_EDGES[flat?'flat':'pointy'],opp={n:'s',s:'n',ne:'sw',sw:'ne',nw:'se',se:'nw',e:'w',w:'e'},nb=(c,rr,nm)=>{const odd=((flat?c:rr)+up)%2;if(flat){const D={n:[0,-1],s:[0,1],ne:[1,odd?0:-1],se:[1,odd?1:0],nw:[-1,odd?0:-1],sw:[-1,odd?1:0]}[nm];return D?[c+D[0],rr+D[1]]:null}const D={e:[1,0],w:[-1,0],ne:[odd?1:0,-1],nw:[odd?0:-1,-1],se:[odd?1:0,1],sw:[odd?0:-1,1]}[nm];return D?[c+D[0],rr+D[1]]:null};
  rows.forEach((r,i)=>{if(r.every(v=>!String(v??'').trim()))return;let c,rr;if(p.colCol&&p.rowCol){c=parseInt(rowVal(src,r,p.colCol))-1;rr=parseInt(rowVal(src,r,p.rowCol))-1}else{const v=String(rowVal(src,r,p.hexCol||'hex')??'').trim(),id=hexId(v);if(!id){nohex.push(`row ${i+1}${v?` “${v.slice(0,12)}”`:''}`);return}[c,rr]=id}
   if(!isFinite(c)||!isFinite(rr)||c<0||rr<0){nohex.push(`row ${i+1}`);return}if(seen[c+','+rr])lose(`hex ${String(c+1).padStart(2,'0')}${String(rr+1).padStart(2,'0')} is in more than one row; the last one is on top`);const P=fillTemplate('hex',tp,bind,src,r);P.hex=H0;P.orient=flat?'flat':'pointy';P.joined=!!bind.tone;if(!P.number&&p.numbers!==false)P.number=String(c+1).padStart(2,'0')+String(rr+1).padStart(2,'0');
   const cx=flat?rad+c*1.5*rad:H0/2+c*H0+(((rr+up)%2)?H0/2:0),cy=flat?H0/2+rr*H0+(((c+up)%2)?H0/2:0):rad+rr*1.5*rad;
   cells.push(seen[c+','+rr]={P,c,rr,name:nameOf(r,i),x:cx-G.cx,y:cy-G.cy,own:bind.tone&&bordered(P.tone)?String(rowVal(src,r,bind.tone)??P.tone).trim().toLowerCase():''});HEXES.at.push([cx,cy,c,rr])});
  if(nohex.length)lose(`${nohex.length} of ${rows.length} rows have no hex number like 0304, so they are not on the map: ${nohex.slice(0,4).join(', ')}${nohex.length>4?' …':''}`);if(!Object.keys(seen).length){txt(L,'No row has a hex number: choose the map’s table, and its hex column',0,3,3,{anchor:'start',role:'label',color:faint()});bb(0,0,90,6)}
  /* owners from a column: one outline round each territory, a band inside the sides where it ends, or beside the river there. Owners are
     told apart by their word, as more than six share colours. One path each, so no hairline shows where two hexes meet */
  const land={},at=([x,y])=>[x*2/(flat?rad:H0),y*2/(flat?H0:rad)].map(Math.round).join();
  cells.forEach(o=>{const {P,c,rr,x,y,own}=o,next=E.map(nm=>{const q=nb(c,rr,nm);return q&&seen[q[0]+','+q[1]]}),ends=next.map(q=>!P.joined||!q||q.own!==own);
   /* either of its two hexes may name the river on a side */
   P.wet=E.map((nm,i)=>ends[i]?Math.max(RIVER[P[nm]]||0,next[i]&&RIVER[next[i].P[opp[nm]]]||0)*H0/2:0);
   if(own&&seen[c+','+rr]===o){const V=G.C.map(v=>[x+v[0],y+v[1]]);ends.forEach((e,i)=>{if(e)(land[own]=land[own]||{t:P.tone,from:new Map()}).from.set(at(V[i]),{v:V[i],to:at(V[(i+1)%6]),wet:P.wet[i]})})}
   place(L,subBuild('hex',P),x,y,o.name)});
  /* a hole in a territory has a dashed outline, or it reads as a hex somebody owns. Sides run clockwise round their own hex, so a loop
     round a hole runs the other way and its area is negative; three hexes meet in a corner, so only one side starts there */
  const bw=H0*BORDER,outline=from=>{let d='';const piece=q=>{d+='M'+q.map(v=>r2(v[0])+' '+r2(v[1])).join('L')+'Z'},on=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
   while(from.size){const loop=[];let k=from.keys().next().value,o;while(o=from.get(k)){from.delete(k);loop.push(o);k=o.to}
    const C=loop.map(o=>o.v),a=inset(C,loop.map(o=>o.wet)),b=inset(C,loop.map(o=>o.wet+bw)),hole=C.reduce((s,v,i)=>{const q=C[(i+1)%C.length];return s+v[0]*q[1]-q[0]*v[1]},0)<0;
    a.forEach((v,i)=>{const j=(i+1)%a.length;(hole?[[0,.14],[.29,.43],[.57,.71],[.86,1]]:[[0,1]]).forEach(([s,t])=>piece([on(v,a[j],s),on(v,a[j],t),on(b[i],b[j],t),on(b[i],b[j],s)]))})}return d};
  L.hexsides.unshift(...Object.values(land).map(o=>`<path d="${outline(o.from)}" fill="${toneInk(o.t)}"/>`));
  /* a hexside described differently by its two hexes is reported, not silently resolved */
  Object.values(seen).forEach(({P,c,rr})=>E.forEach(nm=>{const q=nb(c,rr,nm),o=q&&seen[q[0]+','+q[1]];if(!o)return;const a=P[nm]||'',b=o.P[opp[nm]]||'';if(a&&b&&a!==b&&(c<q[0]||(c===q[0]&&rr<q[1]))&&REP)REP.warn.push(`hexside ${String(c+1).padStart(2,'0')}${String(rr+1).padStart(2,'0')}/${String(q[0]+1).padStart(2,'0')}${String(q[1]+1).padStart(2,'0')}: ${a} vs ${b}`)}));
  return L}
 /* sheet */
 const cols=Math.max(1,Math.min(rows.length,p.cols|0)),g=+p.gap,per=p.perSheet>0?p.perSheet|0:rows.length,nSheets=Math.ceil(rows.length/per),hasFace=T[type].f.some(f=>f[0]==='face');
 const backP=p.backFrom==='none'?null:p.backFrom&&p.backFrom!=='face'&&/^\d+$/.test(p.backFrom)&&T[type].pre[+p.backFrom]?T[type].pre[+p.backFrom][1]:hasFace?{face:'back'}:null;
 const sides=p.faces==='duplex'&&backP?['front','back']:p.faces==='back'&&backP?['back']:['front'];
 const first=subBuild(type,fillTemplate(type,tp,bind,src,rows[0])),cw=first.cb.w,ch=first.cb.h,sep=Math.max(8,cw*.5);
 /* cards with the same code get the same back, or a colour from the list would tell what is on the front */const backs={};
 for(let sh=0;sh<nSheets;sh++){const R=rows.slice(sh*per,(sh+1)*per),nr=Math.ceil(R.length/cols),W=cols*cw+(cols-1)*g,Hs=nr*ch+(nr-1)*g,oy=sh*(Hs+16);
  sides.forEach((sd,si)=>{const ox=si*(W+sep),shaped=[];R.forEach((r,i)=>{const rr=Math.floor(i/cols),c0=i%cols,c=sd==='back'?cols-1-c0:c0;let P=fillTemplate(type,tp,bind,src,r);if(sd==='back'&&type==='card'&&String(P.deck||'').trim()){const code=String(P.deck).trim();P=backs[code]||(backs[code]=P)}if(sd==='back')P={...P,...backP,...Object.fromEntries(['format','w','h','size'].filter(k=>k in P).map(k=>[k,P[k]]))};if(hasFace&&type==='counter'&&p.dieLines)P.dieLines=false;
    const inst=subBuild(type,P),dx=ox+c*(cw+g)-inst.cb.x,dy=oy+rr*(ch+g)-inst.cb.y;const cut=type==='card'||type==='counter';place(L,inst,dx,dy,nameOf(r,sh*per+i)+(sd==='back'?'-back':''),cut?PIECES.length:undefined);if(cut)PIECES.push({type,x:inst.cb.x+dx,y:inst.cb.y+dy,w:inst.cb.w,h:inst.cb.h,bleed:+inst.P.bleed||0,side:sd,key:drawnL(inst.L),row:src.rows.indexOf(r),...(type==='counter'?startsAt(P):{}),name:p.nameCol?nameOf(r,sh*per+i):String(P.titleText||P.id||nameOf(r,sh*per+i))});if(PIECE_CUT[type])shaped.push(PIECE_CUT[type]({...T[type].def,...P},dx,dy))});
   if(p.dieLines){const cells=R.map((_,i)=>{const rr=Math.floor(i/cols),c=sd==='back'?cols-1-i%cols:i%cols;return[ox+c*(cw+g),oy+rr*(ch+g),cw,ch]});dieLine(L,shaped.length?(g>0?shaped.map(q=>q.closed).join(''):dieShared(shaped.flatMap(q=>q.prims))):dieCells(cells,g>0),p.cut==='kiss'?'kiss':'cut',p.dieColor==='magenta'?'magenta':'ink',{w:.12});
    /* a sticker sheet: stickers are kiss-cut through the face stock only; the backing is trimmed around them with a margin to peel from */
    if(p.cut==='kiss'){const m=Math.max(3,g),x1=Math.max(...cells.map(q=>q[0]+q[2])),y1=Math.max(...cells.map(q=>q[1]+q[3]));dieLine(L,`M${r2(ox-m)} ${r2(oy-m)}H${r2(x1+m)}V${r2(y1+m)}H${r2(ox-m)}Z`,'cut',p.dieColor==='magenta'?'magenta':'ink',{w:.12});bb(ox-m,oy-m,x1-ox+2*m,y1-oy+2*m)}}
   if(p.cropMarks&&g>0){/* crop marks at every cut position, outside the sheet: printed trim guides, so they sit with the art, not the die */let d='';const m=4,o=1.2;for(let c=0;c<cols;c++)[ox+c*(cw+g),ox+c*(cw+g)+cw].forEach(x=>{d+=`M${r2(x)} ${r2(oy-o)}v${r2(-m)}M${r2(x)} ${r2(oy+Hs+o)}v${r2(m)}`});for(let r=0;r<nr;r++)[oy+r*(ch+g),oy+r*(ch+g)+ch].forEach(y=>{d+=`M${r2(ox-o)} ${r2(y)}h${r2(-m)}M${r2(ox+W+o)} ${r2(y)}h${r2(m)}`});L.guides.push(`<path d="${d}" stroke="${S.ink}" stroke-width=".2"/>`);L.lines.push(`<path d="${d}" stroke="${S.ink}" stroke-width=".2"/>`);bb(ox-o-m,oy-o-m,W+2*(o+m),Hs+2*(o+m))}
   if(String(p.sheetLabel||'').trim()||nSheets>1){const t=(String(p.sheetLabel||'').trim()||'Sheet')+(nSheets>1?` ${sh+1} of ${nSheets}`:'')+(sides.length>1?(sd==='back'?' · back':' · front'):'');txt(L,t,ox,oy+Hs+(p.cropMarks&&g>0?7:3.4),1.8,{anchor:'start',role:'label'});bb(ox,oy+Hs,W,(p.cropMarks&&g>0?8:4.6))}})}
 return L};
/* ---------- Hex-and-counter wargame units ----------
   Unit counters as wargames print them (SPI, Avalon Hill, GMT conventions): a square die-cut face in the side's colour,
   the NATO land-unit symbol (APP-6: friendly 1.5:1 rectangle, hostile diamond, neutral square, unknown quatrefoil;
   echelon marks above the frame; designation left of the frame, parent formation right of it), combat factors along
   the foot, optional set-up hex and turn-of-entry in the top corners. Backs carry the reduced factors on a paler face
   with a reduction stripe. Sheets abut with no gutter so one die line serves two counters; the backs are mirrored
   left-right so a duplex print or a glued sheet lines up. */
const UNIT_TYPES=['infantry','armor','mech','cavalry','recon','artillery','motorized','engineer','airborne','mountain','hq','antitank','supply','signal','marine','unknown'];
const UT_ALIAS={inf:'infantry',arm:'armor',armour:'armor',tank:'armor',mech:'mech',cav:'cavalry',rec:'recon',art:'artillery',arty:'artillery',mot:'motorized',eng:'engineer',para:'airborne',abn:'airborne',mtn:'mountain',at:'antitank',sup:'supply',sig:'signal',mar:'marine'};
/* odd: words of the line that are not on the counter; n: copies. Both only when there are any, as what was printed before is known by the rest */
function parseUnit(line){const u={types:[],ech:'',id:'',parent:'',f:'',b:'',hex:'',turn:'',tone:'',label:''},odd=[];let back=false,word='',spell='';const dashed=/\d[\])*]?[-–][\[(]?\d/.test(line);
 (String(line).replace(/[“”]/g,'"').replace(/->|→/g,' > ').match(/"[^"]*"?|[^\s"]+/g)||[]).forEach(t=>{if(t==='>'||((t==='/'||t==='|')&&u.f)){back=true;return}if(t==='/'||t==='|')return;
  const kinds=t.toLowerCase().split('+'),known=kinds.map(x=>UT_ALIAS[x]||x);if(known.every(x=>UNIT_TYPES.includes(x))){u.types=known;return}
  const like=kinds.map(x=>UT_ALIAS[x]||readWord(x,UNIT_TYPES));if(!u.types.length&&like.every(Boolean)){u.types=like;spell=t;return}/* "Marines": the type, and the name when the line has no other */
  if(/^(•{1,3}|\.{1,3}|Ø|I{1,3}|X{1,5})$/i.test(t)){u.ech=t.toUpperCase().replace(/\./g,'•');return}
  if(/^@\w+$/.test(t)){u.hex=t.slice(1);return}if(/^T\d+$/i.test(t)){u.turn=t.slice(1);return}if(/^#[1-6]$/.test(t)){u.tone=t.slice(1);return}
  if(/^([x×]\d{1,2}|\d{1,2}[x×])$/i.test(t)){u.n=+t.replace(/\D/g,'');return}
  if(/^[\[(]?\d+[\])*]?([-–][\[(]?\d+[\])*]?){1,4}$/.test(t)||(!dashed&&/^\d+(\/\d+){2,4}$/.test(t))||(back&&/^\d+$/.test(t))){const v=t.replace(/[-/]/g,'–');if(back)u.b=v;else u.f=v;return}
  if(/^"/.test(t)){u.label=t.replace(/"/g,'').replace(/_/g,' ').trim();return}
  if(t.includes('/')&&/[^/]\/[^/]/.test(t)){const [a,b,...more]=t.split('/');if(word)odd.push(word);odd.push(...more);word='';u.id=a.replace(/_/g,' ');u.parent=b.replace(/_/g,' ');return}if(!u.id){u.id=t.replace(/_/g,' ');word=t}else odd.push(t)});
 if(!u.id&&spell)u.id=spell.replace(/_/g,' ');if(odd.length)u.odd=odd;if(!u.types.length)u.types=['infantry'];return u}
/* frame outline for an affiliation, centred on cx,cy; w is the friendly frame width */
function natoFrame(aff,cx,cy,w){const h=w/1.5;if(aff==='hostile'){const r=h*.72;return{k:'d',d:`M${r2(cx)} ${r2(cy-r)}L${r2(cx+r)} ${r2(cy)}L${r2(cx)} ${r2(cy+r)}L${r2(cx-r)} ${r2(cy)}Z`,x:cx-r*.5,y:cy-r*.5,w:r,h:r,top:cy-r,bot:cy+r,l:cx-r,rt:cx+r}}
 if(aff==='neutral'){const a=h*1.1;return{k:'s',d:`M${r2(cx-a/2)} ${r2(cy-a/2)}h${r2(a)}v${r2(a)}h${r2(-a)}Z`,x:cx-a/2,y:cy-a/2,w:a,h:a,top:cy-a/2,bot:cy+a/2,l:cx-a/2,rt:cx+a/2}}
 if(aff==='unknown'){const r=h*.38,o=h*.34;const arc=(x,y,sx,sy,ex,ey)=>`A${r2(r)} ${r2(r)} 0 0 1 ${r2(ex)} ${r2(ey)}`;const d=`M${r2(cx-o)} ${r2(cy-o)}${arc(0,0,0,0,cx+o,cy-o)}${arc(0,0,0,0,cx+o,cy+o)}${arc(0,0,0,0,cx-o,cy+o)}${arc(0,0,0,0,cx-o,cy-o)}Z`;return{k:'q',d,x:cx-o,y:cy-o,w:o*2,h:o*2,top:cy-o-r*.55,bot:cy+o+r*.55,l:cx-o-r*.55,rt:cx+o+r*.55}}
 return{k:'r',d:`M${r2(cx-w/2)} ${r2(cy-h/2)}h${r2(w)}v${r2(h)}h${r2(-w)}Z`,x:cx-w/2,y:cy-h/2,w,h,top:cy-h/2,bot:cy+h/2,l:cx-w/2,rt:cx+w/2}}
/* APP-6 land icons, drawn inside the frame's icon box (clipped to the frame) */
function natoIcon(t,F,col,sw){const {x,y,w,h}=F,cx=x+w/2,cy=y+h/2,P=d=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(sw)}" stroke-linecap="butt" stroke-linejoin="round"/>`;
 switch(t){case'infantry':return P(`M${r2(x)} ${r2(y)}L${r2(x+w)} ${r2(y+h)}M${r2(x)} ${r2(y+h)}L${r2(x+w)} ${r2(y)}`);
  case'armor':{const rw=w*.62,rh=h*.5,rr=rh/2;return`<rect x="${r2(cx-rw/2)}" y="${r2(cy-rh/2)}" width="${r2(rw)}" height="${r2(rh)}" rx="${r2(rr)}" fill="none" stroke="${col}" stroke-width="${r2(sw)}"/>`}
  case'mech':return natoIcon('infantry',F,col,sw)+natoIcon('armor',F,col,sw);
  case'cavalry':case'recon':return P(`M${r2(x)} ${r2(y+h)}L${r2(x+w)} ${r2(y)}`);
  case'artillery':return`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(Math.min(w,h)*.13)}" fill="${col}"/>`;
  case'motorized':return P(`M${r2(cx)} ${r2(y)}V${r2(y+h)}`);
  case'engineer':{const ew=w*.5,eh=h*.34,ex=cx-ew/2,ey=cy-eh/2;return P(`M${r2(ex)} ${r2(ey+eh)}V${r2(ey)}H${r2(ex+ew)}V${r2(ey+eh)}M${r2(cx)} ${r2(ey)}V${r2(ey+eh)}`)}
  case'airborne':{const aw=w*.22,ay=y+h*.78;return P(`M${r2(cx-aw*2)} ${r2(ay)}Q${r2(cx-aw)} ${r2(ay-h*.22)} ${r2(cx)} ${r2(ay)}Q${r2(cx+aw)} ${r2(ay-h*.22)} ${r2(cx+aw*2)} ${r2(ay)}`)}
  case'mountain':{const mw=w*.22,mh=h*.26;return`<path d="M${r2(cx-mw/2)} ${r2(y+h)}L${r2(cx)} ${r2(y+h-mh)}L${r2(cx+mw/2)} ${r2(y+h)}Z" fill="${col}"/>`}
  case'antitank':return P(`M${r2(x)} ${r2(y+h)}L${r2(cx)} ${r2(y)}L${r2(x+w)} ${r2(y+h)}`);
  case'supply':return P(`M${r2(x)} ${r2(y+h*.8)}H${r2(x+w)}`);
  case'signal':return P(`M${r2(x)} ${r2(y)}L${r2(cx-w*.06)} ${r2(y+h*.72)}L${r2(cx+w*.06)} ${r2(y+h*.28)}L${r2(x+w)} ${r2(y+h)}`);
  case'marine':{const r=h*.2;return P(`M${r2(cx)} ${r2(y+h*.15)}V${r2(y+h*.82)}M${r2(cx-r*1.4)} ${r2(y+h*.6)}Q${r2(cx-r*1.2)} ${r2(y+h*.86)} ${r2(cx)} ${r2(y+h*.86)}Q${r2(cx+r*1.2)} ${r2(y+h*.86)} ${r2(cx+r*1.4)} ${r2(y+h*.6)}M${r2(cx-r)} ${r2(y+h*.3)}H${r2(cx+r)}`)}
  case'unknown':return'';default:return''}}
/* echelon marks: dots (team–platoon), bars (company–regiment), crosses (brigade and up), centred above the frame */
function natoEchelon(e,cx,yb,sz,col,sw){if(!e)return'';const n=e.length,g=sz*.32;let out='';const tot=n*sz*(e[0]==='X'?.62:e[0]==='•'?.42:.28)+(n-1)*g*.3;let x=cx-tot/2;
 for(let i=0;i<n;i++){if(e[0]==='•'){const r=sz*.2;out+=`<circle cx="${r2(x+r)}" cy="${r2(yb-r)}" r="${r2(r)}" fill="${col}"/>`;x+=sz*.42+g*.3}
  else if(e[0]==='I'){out+=`<path d="M${r2(x+sz*.14)} ${r2(yb)}V${r2(yb-sz)}" stroke="${col}" stroke-width="${r2(sw)}"/>`;x+=sz*.28+g*.3}
  else if(e[0]==='X'){const a=sz*.31;out+=`<path d="M${r2(x)} ${r2(yb)}L${r2(x+a*2)} ${r2(yb-sz)}M${r2(x)} ${r2(yb-sz)}L${r2(x+a*2)} ${r2(yb)}" stroke="${col}" stroke-width="${r2(sw)}" stroke-linecap="butt"/>`;x+=sz*.62+g*.3}
  else if(e==='Ø'){out+=`<circle cx="${r2(x+sz*.3)}" cy="${r2(yb-sz*.5)}" r="${r2(sz*.32)}" fill="none" stroke="${col}" stroke-width="${r2(sw)}"/>`}}
 return out}
function counterFace(L,u,x,y,d,p,side){const back=side==='back',tone=u.tone||p.tone,base=/^[1-6]$/.test(tone)?S.palette[+tone-1]:tone==='accent2'?S.accent2:tone==='paper'?S.paper:S.accent,
  /* a low-ink print: as pale as the six sides can be and still be told apart in every style, front and back */
  face=S.lowInk?mix(base,back?.34:.4,S.paper):back?mix(base,.55,S.paper):base,fg=onColor(face,4.5),sw=Math.max(.16,d*.016),aff=String(p.affiliation).replace(/\W/g,'');
 /* flat face by default: printed counters are a solid field so the die can cut anywhere inside its tolerance; the style's cell skin is opt-in */
 if(p.faceStyle==='skin')shp(L,'square',x,y,d,d,{fill:face,noShadow:true,single:true});else{L.cells.push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(d)}" height="${r2(d)}" fill="${face}"/>`);if(p.edge)L.lines.push(`<rect x="${r2(x+S.sw/2)}" y="${r2(y+S.sw/2)}" width="${r2(d-S.sw)}" height="${r2(d-S.sw)}" fill="none" stroke="${onColor(face,3)}" stroke-width="${r2(S.sw)}"/>`)}bb(x,y,d,d);cb(x,y,d,d);
 if(back&&p.stripe&&u.b){const sy=y+d*.6,sh=d*.07;L.marks.push(`<rect x="${r2(x)}" y="${r2(sy-sh/2)}" width="${r2(d)}" height="${r2(sh)}" fill="${fg}" opacity=".85"/>`)}
 const hasF=!!(back?u.b:u.f),hq=u.types.includes('hq'),cx=x+d/2,sTop=y+d*.235,sBot=y+d*(hasF?.64:.9)-(u.label?d*.12:0)-(hq?d*.05:0);
 /* fit the frame to the free band between the echelon marks and the factors, whatever its affiliation shape */
 const lc=Math.max(d*.095,1.2),sideWof=r=>Math.max(u.id?textW(caseOf(u.id,spec(r)),lc,r):0,u.parent?textW(caseOf(u.parent,spec(r)),lc,r):0),room=(d-d*.3)/2-d*.105;
 /* a wide label face (a pixel or display face, wide tracking) can leave no room beside even the smallest frame; the designations then take the body face, as numerals take the small-numeral face */
 const sideRole=sideWof('label')*.85<=room||sideWof('body')>=sideWof('label')?'label':'body',sideW=sideWof(sideRole);
 /* designations keep reading size: the frame gives way before the type shrinks */
 /* the frame gives way first, down to 30% of the counter; a long designation (LIII, 2 Gd) may take it to 22% before the type shrinks.
    Room is measured from the frame's real extent: a hostile diamond or unknown quatrefoil is wider than its nominal width. */
 const ext=(F1=>F1.rt-F1.l)(natoFrame(aff,0,0,1)),fitW=k=>(d-2*(sideW*k+d*.105))/ext;
 let fw=Math.max(d*(fitW(.85)<d*.3?.22:.3),Math.min(d*(hasF?.46:.56),fitW(1))),F0=natoFrame(aff,0,0,fw);const fk=Math.min(1,(sBot-sTop)/(F0.bot-F0.top));fw*=fk;const fcy=(sTop+sBot)/2,F=natoFrame(aff,cx,fcy,fw),sf=p.symbolFill==='auto'?(S.unitSymbol==='filled'?'tint':S.unitSymbol==='outline'?'none':'paper'):p.symbolFill,frameFill=sf==='paper'?(back?S.paper:mix(S.paper,.92,face)):sf==='none'?'none':mix(face,.6,S.paper);
 const icol=frameFill==='none'?fg:onColor(frameFill,3),clip='nf'+aff+Math.round(fw*100)+'_'+Math.round(fcy*100)+'_'+Math.round(cx*100);
 if(!DEFS[clip])DEFS[clip]=`<clipPath id="${clip}"><path d="${F.d}"/></clipPath>`;
 const mode=p.symbol||'nato',hasArt=mode!=='none'&&!!String(u.art||'').trim();
 let sym='';if(hasArt){/* icon or image; with a unit symbol it stands in for the NATO frame (leaders, markers) */const ah=Math.min(sBot-sTop,d*.48),aw=Math.min(d*.6,ah*1.4);imageSlot(L,u.art,cx-aw/2,fcy-ah/2,aw,ah,{fit:u.artFit||'contain',treatment:u.treatment,tint:fg,layer:'symbols'})}else if(mode==='nato'){sym=`<path d="${F.d}" fill="${frameFill}" stroke="${icol===S.paper&&frameFill==='none'?fg:S.ink}" stroke-width="${r2(sw*1.15)}" stroke-linejoin="miter"/>`;
 sym+=`<g clip-path="url(#${clip})">${u.types.map(t=>natoIcon(t,F.k==='r'?F:{x:F.l,y:F.top,w:F.rt-F.l,h:F.bot-F.top},icol,sw)).join('')}</g>`;
 }
 if(hq&&mode==='nato'&&!hasArt)sym+=`<path d="M${r2(F.l)} ${r2(F.bot)}V${r2(F.bot+d*.05)}" stroke="${fg}" stroke-width="${r2(sw*1.15)}"/>`;
 const es=d*.085;if(mode==='nato')sym+=natoEchelon(u.ech,cx,F.top-d*.03,es,fg,sw);L.symbols.push(sym);

 if(u.id)txt(L,u.id,F.l-d*.035,fcy,lc,{anchor:'end',color:fg,role:sideRole,maxW:Math.max(1,F.l-x-d*.07),bg:face,need:3});
 if(u.parent)txt(L,u.parent,F.rt+d*.035,fcy,lc,{anchor:'start',color:fg,role:sideRole,maxW:Math.max(1,x+d-F.rt-d*.07),bg:face,need:3});
 const cz=d*.08;if(u.hex&&!back)txt(L,u.hex,x+d*.06,y+d*.06+cz/2,cz,{anchor:'start',color:fg,bg:face,need:3});if(u.turn&&!back)txt(L,(p.turnPrefix||'')+u.turn,x+d-d*.06,y+d*.06+cz/2,cz,{anchor:'end',color:fg,bg:face,need:3});
 /* nothing in the centre: the name and value take the face instead of leaving the symbol band empty */
 const open=!hasArt&&mode!=='nato',fv=back?u.b:u.f;
 if(u.label)txt(L,u.label,cx,open?y+d*(fv?.34:.5):F.bot+(hq?d*.05:0)+d*.065,open&&!fv?d*.12:d*.08,{color:fg,role:'label',maxW:d*.84,bg:face,need:3});
 if(fv)txt(L,fv,cx,open?y+d*(u.label?.64:.52):y+d*.8,open?d*(u.label?.26:.36):d*.19,{color:fg,weight:S.weight>=700?S.weight:700,maxW:d*.88,bg:face});return face}
const UNITS_MAX=600;
function unitList(text){const out=[];let all=0;String(text||'').split('\n').map(l=>l.trim()).filter(Boolean).forEach(l=>{const {odd,n=1,...u}=parseUnit(l);if(odd)lose(`“${l.slice(0,40)}”: ${odd.map(t=>`“${t}”`).join(', ')} not read`);all+=n;for(let i=0;i<n&&out.length<UNITS_MAX;i++)out.push(u)});if(all>UNITS_MAX)lose(`${all} counters asked for; the first ${UNITS_MAX} are made. Put the rest in another element`);return out}
B.counters=p=>{const L=lay(),U=unitList(p.units),d=+p.size,n=U.length,cols=Math.max(1,Math.min(n,p.cols|0)),rows=Math.ceil(n/cols),g=+p.gap,W=cols*d+(cols-1)*g,H=rows*d+(rows-1)*g,sides=p.faces==='duplex'?['front','back']:[p.faces==='back'?'back':'front'],sep=Math.max(6,d*.6),look=JSON.stringify(['size','affiliation','symbolFill','stripe','edge','turnPrefix','bleed','faceStyle','tone'].map(k=>p[k]));
 sides.forEach((sd,si)=>{const ox=si*(W+sep);U.forEach((u,i)=>{const r=Math.floor(i/cols),c0=i%cols,c=sd==='back'&&p.faces==='duplex'?cols-1-c0:c0,X0=ox+c*(d+g),Y0=r*(d+g),had=Object.keys(L).map(k=>[k,L[k].length]),face=counterFace(L,u,X0,Y0,d,p,sd);
   /* each counter in a group of its own, so a print can lift it out whole */had.forEach(([k,m])=>{if(L[k].length>m)L[k].push(`<g data-piece="${PIECES.length}">${L[k].splice(m).join('')}</g>`)});PIECES.push({type:'counter',x:X0,y:Y0,w:d,h:d,bleed:+p.bleed||0,side:sd,key:sd+look+JSON.stringify(u),...startsAt(u),name:[u.id,u.parent].filter(Boolean).join('/')||u.label||u.types.join('+')});
   /* bleed: a face on the outside of the sheet (or every face, when counters are spaced) runs past its die line so a slightly-off cut never shows white */
   const bl=+p.bleed;if(bl>0){const l=g>0||c===0?bl:0,t=g>0||r===0?bl:0,rr=g>0||c===cols-1||(i===n-1&&sd==='front')?bl:0,bt=g>0||r===rows-1||i+cols>=n?bl:0;if(l||t||rr||bt)L.bleed.push(`<rect x="${r2(X0-l)}" y="${r2(Y0-t)}" width="${r2(d+l+rr)}" height="${r2(d+t+bt)}" fill="${face}"/>`)}});
  if(p.dieLines){const cells=U.map((u,i)=>{const r=Math.floor(i/cols),c=sd==='back'&&p.faces==='duplex'?cols-1-i%cols:i%cols;return[ox+c*(d+g),r*(d+g),d,d]});dieLine(L,dieCells(cells,g>0),'cut',p.dieColor==='magenta'?'magenta':'ink',{w:.12})}
  if(String(p.sheetLabel||'').trim()){const t=p.sheetLabel+(p.faces==='duplex'?(sd==='back'?' · back':' · front'):'');txt(L,t,ox,H+Math.max(0,+p.bleed)+2.2,1.8,{anchor:'start',role:'label'});bb(ox,H,W,Math.max(0,+p.bleed)+3.4)}});
 return L};
/* Route tile: rail / road / river spokes, curves, stations and overpasses (route dice, network maps). sides = N,E,S,W letters R rail, H road, W river, - none */
/* r:curve · r:tee@90 · r:-RHR (sides N,E,S,W) · r:-RHR! (custom with station) */
const routeTok=t=>{const [a,b]=String(t).split('@'),rot=+b||0;if(ROUTE_KINDS[a])return{kind:a,rotate:rot};const st=/!$/.test(a);return{kind:'custom',sides:a.replace(/!$/,''),station:st,overpass:/^(RHRH|HRHR)$/i.test(a)&&!st,rotate:rot}};
const ROUTE_KINDS={straight:'-R-R',curve:'--RR',tee:'-RRR',cross:'RRRR',dead:'---R',station:'-RHR',stationCurve:'--HR',overpass:'RHRH',roadStraight:'-H-H',roadCurve:'--HH',roadTee:'-HHH',river:'-W-W'};
B.route=p=>{const L=lay(),s=+p.size;
 if(p.frame!=='none'){shp(L,p.frame==='auto'?'square':p.frame,0,0,s,s,{plain:p.frame==='die'?false:undefined})}else bb(0,0,s,s);
 routeArt(L,0,0,s,p);return L};
/* route artwork in an s×s square at ox,oy — used by Route tile, cell token r:kind[@deg] and die faces */
function routeArt(L0,ox,oy,s,p){const L=lay(),kinds=ROUTE_KINDS;
 let sd=(p.kind==='custom'?String(p.sides||'----'):kinds[p.kind]||'-R-R').toUpperCase().padEnd(4,'-').slice(0,4).split('');const rot=((+p.rotate||0)/90|0)%4;for(let i=0;i<rot;i++)sd.unshift(sd.pop());
 const c=s/2,M=[[c,0],[s,c],[c,s],[0,c]],on=sd.map(v=>v!=='-'),cnt=on.filter(Boolean).length,types=[...new Set(sd.filter(v=>v!=='-'))],stopK=p.stop==='town'||p.stop==='city'?p.stop:'',station=!!stopK||p.kind==='station'||p.kind==='stationCurve'||(p.kind==='custom'&&p.station)||(types.length>1&&p.kind!=='overpass');
 const runs=[];// [{pts,type}]
 const arc=(a,b,type)=>{const corner=[[s,0],[s,s],[0,s],[0,0]][[[0,1],[1,2],[2,3],[3,0]].findIndex(q=>q[0]===Math.min(a,b)&&q[1]===Math.max(a,b)||(Math.min(a,b)===0&&Math.max(a,b)===3&&q[0]===3))],P=[];const A=M[a],B2=M[b];
  const a0=Math.atan2(A[1]-corner[1],A[0]-corner[0]),a1=Math.atan2(B2[1]-corner[1],B2[0]-corner[0]);let da=a1-a0;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;for(let i=0;i<=16;i++){const t=a0+da*i/16;P.push([corner[0]+c*Math.cos(t),corner[1]+c*Math.sin(t)])}runs.push({pts:P,type})};
 if(p.kind==='overpass'||(p.kind==='custom'&&p.overpass&&cnt===4&&sd[0]===sd[2]&&sd[1]===sd[3])){runs.push({pts:[M[3],M[1]],type:sd[1]});runs.push({pts:[M[0],M[2]],type:sd[0],over:true})}
 else if(cnt===2&&!station&&on[0]===on[2]&&sd[0]===sd[2]&&sd[1]===sd[3]){const i=on[0]?0:1;runs.push({pts:[M[i],M[i+2]],type:sd[i]})}
 else if(cnt===2&&!station&&sd.filter(v=>v!=='-').every(v=>v===types[0])){const idx=on.map((v,i)=>v?i:-1).filter(i=>i>=0);arc(idx[0],idx[1],types[0])}
 else sd.forEach((v,i)=>{if(v!=='-')runs.push({pts:[M[i],[c,c]],type:v,spoke:true,dead:cnt===1})});
 const len=P=>{let d=0;for(let i=1;i<P.length;i++)d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return d},at=(P,t)=>{let d=0;for(let i=1;i<P.length;i++){const sg=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(d+sg>=t){const u=(t-d)/(sg||1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*u,P[i-1][1]+(P[i][1]-P[i-1][1])*u,(P[i][0]-P[i-1][0])/(sg||1),(P[i][1]-P[i-1][1])/(sg||1)]}d+=sg}const n=P.length-1;return[P[n][0],P[n][1],1,0]};
 const pd=P=>'M'+P.map(q=>r2(q[0])+' '+r2(q[1])).join('L'),lw=Math.max(S.sw,s*.035),rw=s*.27,ink=S.ink,river=S.palette[3]||S.accent2,roadFill=p.roadFill==='tint'?mix(S.accent,.25):S.paper;
 // pass 1: road bodies (ink), river; pass 2: road fills (paper) + centre dashes; pass 3: rails with ties
 const ext=(r,P,w)=>r.spoke&&!r.dead?[P[0],[c+(c-P[0][0])/c*w/2,c+(c-P[0][1])/c*w/2]]:P;// spokes run half a band past centre so junctions close with butt caps
 const order=[...runs].sort((a,b)=>(a.over?1:0)-(b.over?1:0)),bridge=runs.find(r=>r.over);
 const drawRun=r=>{const P=r.pts;
  if(r.type==='W'){const L2=len(P),N=Math.max(6,Math.round(L2/(s*.08)));let d='';for(let i=0;i<=N;i++){const [x,y,dx,dy]=at(P,L2*i/N),w=Math.sin(i/N*Math.PI*(r.spoke?2:4))*s*.035*(i&&i<N?1:0);d+=(i?'L':'M')+r2(x-dy*w)+' '+r2(y+dx*w)}L.lines.push(`<path d="${d}" fill="none" stroke="${river}" stroke-width="${r2(s*.12)}" stroke-linejoin="round"/>`)}
  if(r.type==='H'){const Q=ext(r,P,rw);L.lines.push(`<path d="${pd(Q)}" fill="none" stroke="${ink}" stroke-width="${r2(rw)}"/>`);if(!r.batch)L.lines.push(`<path d="${pd(Q)}" fill="none" stroke="${roadFill}" stroke-width="${r2(rw-2*lw)}"/>`)}
  if(r.type==='R'){const Q=ext(r,P,lw*1.2),L2=len(P),N=Math.max(2,Math.floor(L2/(s*.11)));L.lines.push(`<path d="${pd(Q)}" fill="none" stroke="${ink}" stroke-width="${r2(lw*1.2)}"/>`);let t='';for(let i=0;i<N;i++){const [x,y,dx,dy]=at(P,(i+.5)*L2/N),h=s*.09;if((cnt>2||stopK)&&!r.over&&Math.hypot(x-c,y-c)<s*(stopK?.2:.12))continue;t+=`M${r2(x-dy*h)} ${r2(y+dx*h)}L${r2(x+dy*h)} ${r2(y-dx*h)}`}if(t)L.lines.push(`<path d="${t}" stroke="${ink}" stroke-width="${r2(lw)}"/>`)}};
 // road centre dashes drawn after all road bodies so junctions read as one surface
 order.forEach(r=>{if(r.over){const vert=Math.abs(r.pts[0][0]-r.pts[1][0])<.01,bw2=Math.max(rw,s*.22)*.5+lw*1.6,bl=rw*.5+lw*2;L.lines.push(`<rect x="${r2(vert?c-bw2:c-bl)}" y="${r2(vert?c-bl:c-bw2)}" width="${r2(2*(vert?bw2:bl))}" height="${r2(2*(vert?bl:bw2))}" fill="${S.paper}"/>`)}
  if(r.type==='H'&&!r.over){const grp=order.filter(q=>q.type==='H'&&!q.over);if(r!==grp[0])return;grp.forEach(q=>{q.batch=1;drawRun(q)});grp.forEach(q=>L.lines.push(`<path d="${pd(ext(q,q.pts,rw-2*lw))}" fill="none" stroke="${roadFill}" stroke-width="${r2(rw-2*lw)}"/>`));return}
  drawRun(r)});
 const dashes=r=>{const Q=r.pts;let P=Q;if(bridge&&bridge!==r){const u=[Math.sign(Q[1][0]-Q[0][0]),Math.sign(Q[1][1]-Q[0][1])],g=Math.max(rw,s*.22)*.5+lw*1.6;return[[Q[0],[c-u[0]*g,c-u[1]*g]],[[c+u[0]*g,c+u[1]*g],Q[1]]]}return[P]};
 runs.filter(r=>r.type==='H').forEach(r=>dashes(r).forEach(P=>L.lines.push(`<path d="${pd(P)}" fill="none" stroke="${ink}" stroke-width="${r2(lw*.7)}" stroke-dasharray="${r2(s*.06)} ${r2(s*.05)}"/>`)));
 if(bridge){const vert=Math.abs(bridge.pts[0][0]-bridge.pts[1][0])<.01,bw2=Math.max(rw,s*.22)*.5+lw*.8,bl=rw*.5+lw*1.6;const seg=vert?`M${r2(c-bw2)} ${r2(c-bl)}V${r2(c+bl)}M${r2(c+bw2)} ${r2(c-bl)}V${r2(c+bl)}`:`M${r2(c-bl)} ${r2(c-bw2)}H${r2(c+bl)}M${r2(c-bl)} ${r2(c+bw2)}H${r2(c+bl)}`;L.marks.push(`<path d="${seg}" stroke="${ink}" stroke-width="${r2(lw)}" stroke-linecap="round"/>`)}
 if(stopK)trackStop(L,c,c,c,Math.max(lw*1.6,s*.065),stopK,p.slots,M.filter((_,i)=>on[i]));else if(station){const q=Math.max(rw,s*.22)+lw*1.2;L.marks.push(`<rect x="${r2(c-q/2)}" y="${r2(c-q/2)}" width="${r2(q)}" height="${r2(q)}" fill="${ink}"/>`)}
 if(runs.length&&runs.every(r=>r.dead)){const r=runs[0],[a,b]=r.pts,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,h=(r.type==='H'?rw*.5+lw*2:s*.14);L.marks.push(`<path d="M${r2(c-dy/l*h)} ${r2(c+dx/l*h)}L${r2(c+dy/l*h)} ${r2(c-dx/l*h)}" stroke="${ink}" stroke-width="${r2(lw*2)}" stroke-linecap="round"/>`)}
 if(p.centre)L.marks.push(`<circle cx="${r2(c)}" cy="${r2(c)}" r="${r2(s*.06)}" fill="${S.accent}"/>`);
 const tr=`translate(${r2(ox)} ${r2(oy)})`;['lines','marks'].forEach(q=>{if(L[q].length)L0[q].push(`<g transform="${tr}">${L[q].join('')}</g>`)});
 /* the value goes in the corner between the two quietest sides */
 const rv=String(p.revenue||'').trim();if(rv&&stopK){const k=[0,1,2,3].map(i=>({i,u:(on[i]?1:0)+(on[(i+1)%4]?1:0)})).sort((a,b)=>a.u-b.u)[0].i,e=CORNERED.includes(S.cellSkin)?.25:.2,K=[[1-e,e],[1-e,1-e],[e,1-e],[e,e]][k].map(v=>v*s),rr=s*.11;
  L0.marks.push(`<circle cx="${r2(ox+K[0])}" cy="${r2(oy+K[1])}" r="${r2(rr)}" fill="${S.paper}" stroke="${S.ink}" stroke-width="${r2(Math.max(lw*.5,s*.018))}"/>`);txt(L0,rv,ox+K[0],oy+K[1],rr*.95,{weight:700,maxW:rr*1.7,layer:'caps'})}}
/* Legend / key: token = explanation rows. Token uses the cell grammar (5, i:star, a:coin, d:4, s:8/4, *, #). */
B.legend=p=>{const L=lay(),rows=String(p.items||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,40).map(l=>{const m=l.match(/^(\S+)\s*(?:=|\|)?\s*(.*)$/)||['',l,''];return[m[1],m[2]]}),sz=+p.size,tk=+p.tokenSize,rh=Math.max(tk,sz*1.6)+ +p.rowGap,nc=Math.max(1,p.columns|0),per=Math.ceil(rows.length/nc),sep=p.separator;
 const tw=Math.max(1,...rows.map(r=>textW(r[1],sz,'body'))),sw=sep==='none'?1.8:sz*.8+3.2,colW=tk+sw+tw+ +p.colGap;
 rows.forEach(([a,b],i)=>{const c=Math.floor(i/per),r=i%per,x=c*colW,y=r*rh;if(/^\d+$/.test(a)||/^[~s]:?/.test(a)||/^[ia]:|^d:|^[*#]$/.test(a))shp(L,p.tokenShape==='none'?'square':p.tokenShape,x,y,tk,tk,p.tokenShape==='none'?{fill:'none',stroke:'none',noShadow:true,plain:true}:{});
  cell(L,a,x,y,tk,tk,tk*.5,{shape:p.tokenShape==='none'?undefined:p.tokenShape});
  if(sep==='equals')opMark(L,'=',x+tk+sw/2,y+tk/2,sz*.8);else if(sep==='arrow')L.marks.push(`<path d="M${r2(x+tk+.7)} ${r2(y+tk/2)}h${r2(sw-2.4)}m-1 -1l1 1l-1 1" fill="none" stroke="${S.ink}" stroke-width="${r2(S.sw)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  txt(L,b,x+tk+sw,y+tk/2,sz,{anchor:'start',role:'body',maxW:+p.textWidth>0?+p.textWidth:0})});return L};
/* Season / phase scoring: repeated groups of slot boxes with operators and a subtotal, then a grand total (Cartographers-style footers). */
B.seasons=p=>{const L=lay(),G=list(p.groups),sl=list(p.slots),ops=list(p.ops),w=+p.boxW,h=+p.boxH,gg=+p.groupGap,sz=+p.size,tabH=sz*2,os=Math.min(h*.45,4.2);let x=0;const subs=[];
 const slotTok=t=>/^[ia]:/.test(t)||isIcon(t)?t:t;
 G.forEach((g,gi)=>{const x0=x;sl.forEach((t,i)=>{if(i){const op=ops[i-1]||'+',ow=opW(op,os*.8)+1.6;opMark(L,op,x+ow/2,tabH+h/2,os*.8);x+=ow}
   shp(L,'square',x,tabH,w,h);if(isIcon(t.replace(/^[ia]:/,''))){const q=cornerSpot('square',x,tabH,w,h,Math.min(w,h)*.3,'tl');icon(L,t.replace(/^[ia]:/,''),q.x+q.cap/2,q.y,q.cap,{color:q.color||faint()})}else{const q=cornerSpot('square',x,tabH,w,h,Math.min(w,h)*.2,'tl');txt(L,t,q.x,q.y,q.cap,{anchor:'start',color:q.color||faint(),role:'label',maxW:w*.7})}x+=w});
  const ow=opW('=',os*.8)+1.6;opMark(L,'=',x+ow/2,tabH+h/2,os*.8);x+=ow;const tw=w*1.15;shp(L,'square',x,tabH,tw,h,{sw:S.outer});x+=tw;subs.push(x-tw/2);
  const t=tabShape(L,S.tab==='rules'||S.tab==='underline'?'plain':S.tab==='ribbon'||S.tab==='flag'||S.tab==='arrow'||S.tab==='tab'?'plain':S.tab,x0,0,x-x0,tabH*.86,{fill:pickTone(p.tones,gi),stroke:pickTone(p.tones,gi),layer:'caps'});cb(x0,0,x-x0,tabH*.86);txt(L,g,x0+(x-x0)/2,tabH*.43,sz,{color:t.fg,role:'title',maxW:x-x0-2});x+=gg});
 if(p.grand&&G.length){const ow=opW('=',os)+1.6;x-=gg;x+=.6;opMark(L,'=',x+ow/2,tabH+h/2,os);x+=ow;const gw=w*1.5;shp(L,'square',x,tabH-1,gw,h+2,{sw:S.outer*1.4});txt(L,p.grandLabel,x+gw/2,tabH/2-1.2,sz*.8,{role:'label',maxW:gw})}
 return L};
const pickTone=(spec,i)=>{const t=list(spec)[i];return /^[1-6]$/.test(t||'')?S.palette[+t-1]:t==='ink'?S.ink:S.accent};

/* Write-in field: label + writing line or box (player name, title, notes). */
B.field=p=>{const L=lay(),labs=String(p.labels||'').split('\n').map(t=>t.trim()).filter(Boolean).slice(0,20).map(t=>t==='_'?'':t),sz=+p.size,W=+p.width,lh=+p.lineGap,st=p.lineStyle,lw=p.labelPos==='above'?0:Math.max(0,...labs.map(l=>textW(l,sz,'label')))+1.6;
 labs.forEach((l,i)=>{const y=i*(lh+(p.labelPos==='above'?sz*1.6:0)),ly=p.labelPos==='above'?y:st==='box'?y+lh/2:y+lh-sz*.55,fy=p.labelPos==='above'?y+sz*1.6:y,fx=lw,fw=Math.max(4,W-lw);
  if(l)txt(L,l,0,ly,sz,{anchor:'start',role:'label',color:p.labelTone==='accent'?S.accent:S.ink});
  if(paneOf()&&st!=='box')L.cells.push(`<rect x="${r2(fx)}" y="${r2(fy)}" width="${r2(fw)}" height="${r2(lh+S.sw)}" fill="${paneOf()}"/>`);/* on a dark ground the write-in line sits on a light strip, so pencil shows */
  if(st==='box')shp(L,'square',fx,fy,fw,lh,{});
  else paneDo(()=>{if(st==='dotted'){const y2=fy+lh;L.lines.push(`<path d="M${r2(fx)} ${r2(y2)}H${r2(fx+fw)}" stroke="${S.ink}" stroke-width="${r2(S.sw*1.3)}" stroke-linecap="round" stroke-dasharray="0 ${r2(S.sw*3)}"/>`);bb(fx,fy,fw,lh)}
  else{const y2=fy+lh;ln(L,fx,y2,fx+fw,y2,{sw:st==='heavy'?1.8:1});bb(fx,fy,fw,lh)}});
  if(p.combs>0&&st==='box'){const n=p.combs|0;for(let k=1;k<n;k++){const x=fx+fw*k/n;L.lines.push(`<path d="M${r2(x)} ${r2(fy+lh*.62)}V${r2(fy+lh)}" stroke="${S.ink}" stroke-width="${r2(S.sw*.8)}"/>`)}}});
 return L};
/* Checklist: tick box + text + optional points (objectives, achievements, city plans). */
B.checklist=p=>{const L=lay(),rows=String(p.items||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,40).map(l=>{const m=l.match(/^(.*?)(?:\s*[|=]\s*([^|=]*))?$/);return[m[1],m[2]||'']}),sz=+p.size,bs=+p.boxSize,rh=Math.max(bs,sz*1.6)+ +p.rowGap,tw=Math.max(...rows.map(r=>textW(r[0],sz,'body')),1),W=+p.width>0?+p.width:bs+1.8+tw+(rows.some(r=>r[1])?bs*1.4+3.2:0);
 const ptsW=rows.some(r=>r[1])?bs*1.4:0;
 rows.forEach(([t,pv],i)=>{const y=i*rh;shp(L,p.boxShape,0,y,bs,bs,{});txt(L,t,bs+1.8,y+bs/2,sz,{anchor:'start',role:'body',maxW:W-bs-1.8-(ptsW?ptsW+3.2:0)});
  if(p.leader&&ptsW){const x1=bs+1.8+Math.min(textW(t,sz,'body'),W-bs-1.8-ptsW-2.4)+1,x2=W-ptsW-1;if(x2>x1+1)L.lines.push(`<path d="M${r2(x1)} ${r2(y+bs*.7)}H${r2(x2)}" stroke="${faint()}" stroke-width="${r2(S.sw)}" stroke-linecap="round" stroke-dasharray="0 ${r2(S.sw*3)}"/>`)}
  if(ptsW){const x=W-ptsW;if(p.pointsStyle==='badge')badgeMark(L,'auto',x+ptsW/2,y+bs/2,Math.min(bs*1.1,ptsW),pv);else{shp(L,'square',x,y,ptsW,bs,{});cell(L,pv,x,y,ptsW,bs,bs*.5,{shape:'square'})}}});
 return L};

/* word-wrap to a width using measured widths */
/* Rules text in a card's text box, w by h: centred, or from the top, or in a narrower column, whichever first keeps clear of the
   icon in the lower right corner; then up to 15% smaller. Text that still does not fit ends in an ellipsis and is marked (cut). */
function cardText(t,size,w,h,icon){const lo=Math.min(size,Math.max(FIT_FLOOR,size*.85));
 for(const sz of [size,(size+lo)/2,lo])for(const [W,middle] of [[w,1],[w,0],[w-2*Math.max(0,icon-1.6),1]]){const lh=sz*1.55,lines=wrapLines(t,W,sz,'body'),free=h-lines.length*lh,top=middle?free/2:0;
  if(free<-.01||icon&&lines.some((l,i)=>top+lh*(i+1)>h+1.4-icon+.4&&textW(l,sz,'body')/2>w/2+1.6-icon))continue;return{sz,lh,W,lines,top}}
 const lh=lo*1.55,all=wrapLines(t,w,lo,'body'),n=Math.max(1,Math.floor(h/lh+.01)),lines=all.slice(0,n),cut=all.length>n;if(cut)lines[n-1]=lines[n-1].replace(/[\s.,;:]*\S*$/,'')+'…';
 return{sz:lo,lh,W:w,lines,top:Math.max(0,(h-lines.length*lh)/2),cut}}
function wrapLines(t,w,sz,role){const out=[];String(t||'').split('\n').forEach(par=>{let cur='';par.split(/\s+/).filter(Boolean).forEach(wd=>{const nx=cur?cur+' '+wd:wd;if(cur&&textW(nx,sz,role)>w){out.push(cur);cur=wd}else cur=nx});out.push(cur)});return out}
/* Tiers: thresholds and what each tier is worth — stairs, chevrons, podium or stacked bars. */
B.tiers=p=>{const L=lay(),TH=list(p.thresholds),RW_=list(p.rewards),n=Math.max(1,Math.min(12,Math.max(TH.filter(Boolean).length,RW_.filter(Boolean).length))),w=+p.stepW,g=+p.gap,sz=+p.size,ls=sz*.62,h0=+p.minH,h1=Math.max(h0,+p.maxH),st=p.style;
 const tint=i=>p.fill?mix(S.accent,.1+.3*(n>1?i/(n-1):1)):undefined,lab=(t,x,y)=>txt(L,t,x,y,ls,{role:'label',color:S.ink,maxW:w-1});
 if(st==='podium'){const ord=n>=3?[1,0,2,...Array.from({length:n-3},(_,i)=>i+3)]:[...Array(n).keys()],H=i=>h1-(h1-h0)*(i/(Math.max(1,n-1)));let x=0;
  ord.forEach(i=>{const hh=H(i),y=h1-hh+ls*2;shp(L,'square',x,y,w,hh,{fill:tint(n-1-i)});onBg(tint(n-1-i),()=>cell(L,RW_[i]||'',x,y,w,hh,Math.min(sz,hh*.5,w*.5),{shape:'square'}));lab(TH[i]||'',x+w/2,y-ls*1.1);x+=w+g});return L}
 if(st==='chevron'){const a=Math.min(w*.28,h1*.45);for(let i=0;i<n;i++){const x=i*(w+g-a*.35),hh=h1,P=[[x,0],[x+w-a,0],[x+w,hh/2],[x+w-a,hh],[x,hh],...(i?[[x+a,hh/2]]:[])];
   L.cells.push(`<polygon points="${P.map(q=>q.map(r2).join(',')).join(' ')}" fill="${tint(i)||S.paper}" stroke="${S.ink}" stroke-width="${r2(S.sw)}" stroke-linejoin="round"/>`);bb(x,0,w,hh);cb(x,0,w,hh);
   const cx=x+(i?a*.5:0)+(w-a-(i?a*.5:0))/2+a*.15;onBg(tint(i),()=>{txt(L,TH[i]||'',cx,hh*.27,ls,{role:'label',maxW:w-a*1.6});cell(L,RW_[i]||'',cx-(w-a*1.6)/2,hh*.42,w-a*1.6,hh*.5,Math.min(sz,hh*.36))})}return L}
 if(st==='bars'){let prev=0;for(let i=0;i<n;i++){const y=i*(h0+g),need=textW(TH[i]||'',ls,'label')+h0+3.2,bw=Math.max(need,w+(w*2.2)*(n>1?i/(n-1):1),prev?prev+w*.5:0);prev=bw;shp(L,'square',0,y,bw,h0,{fill:tint(i)});onBg(tint(i),()=>{txt(L,TH[i]||'',1.4,y+h0/2,ls,{role:'label',anchor:'start'});cell(L,RW_[i]||'',bw-h0,y,h0,h0,Math.min(sz,h0*.5),{shape:'square'})})}return L}
 // stairs: rising blocks, threshold under each, reward inside
 for(let i=0;i<n;i++){const hh=n>1?h0+(h1-h0)*i/(n-1):h1,x=i*(w+g),y=h1-hh;shp(L,'square',x,y,w,hh,{fill:tint(i)});onBg(tint(i),()=>cell(L,RW_[i]||'',x,y,w,hh,Math.min(sz,hh*.5,w*.5),{shape:'square'}));lab(TH[i]||'',x+w/2,h1+1.2+ls*.6)}
 return L};
/* Steps: a numbered turn sequence for player aids and sheet margins. */
B.steps=p=>{const L=lay(),rows=String(p.items||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,12).map(l=>{const m=l.split(/\s*\|\s*/);return[m[0]||'',m.slice(1).join(' | ')]}),sz=+p.size,bs=+p.badge,w=+p.stepW,g=+p.gap,hz=p.layout==='row',ts=sz*1.15,lh=sz*1.55,bo=p.numbering==='icons'?0:badgeOver(bs,'1');
 let maxH=0;const blocks=rows.map(([t,b])=>{const tw=hz?w:w-bs-2-bo,ln_=b?wrapLines(b,tw,sz,'body'):[];const hh=(hz?bs+1.6:0)+ts*1.6+ln_.length*lh;maxH=Math.max(maxH,hh);return{t,ln:ln_,hh}});
 let y=0;blocks.forEach((B_,i)=>{const x=hz?i*(w+g):0,yy=hz?0:y,num=p.numbering==='letters'?colName(i):p.numbering==='icons'?'':String(i+1);
  const bx=hz?x+w/2-bs/2:x,by=yy;const ic=p.numbering==='icons'?list(p.icons)[i]||'star':'';
  if(ic)icon(L,ic,bx+bs/2,by+bs/2,bs,{color:S.accent});else badgeMark(L,'auto',bx+bs/2,by+bs/2,bs,num);
  const tx=hz?x+w/2:x+bs+2+bo,an=hz?'middle':'start',ty=hz?by+bs+1.6+ts*.6:by+Math.max(ts*.6,bs*.3);
  txt(L,B_.t,tx,ty,ts,{role:'title',anchor:an,maxW:hz?w:w-bs-2-bo});B_.ln.forEach((l,k)=>{const ly=ty+ts*.9+lh*(k+.55);txt(L,l,tx,ly,sz,{role:'body',anchor:an});bb(tx,ly-sz,0,sz*2)});
  if(i<blocks.length-1){if(hz){const ax=x+w+g/2,ay=by+bs/2;L.marks.push(`<path d="M${r2(ax-g*.3)} ${r2(ay)}H${r2(ax+g*.3)}M${r2(ax+g*.3-1)} ${r2(ay-1)}L${r2(ax+g*.3)} ${r2(ay)}L${r2(ax+g*.3-1)} ${r2(ay+1)}" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(.3,S.sw*1.2))}" stroke-linecap="round" stroke-linejoin="round"/>`)}
   else{const yn=y+Math.max(B_.hh,bs)+g;ln(L,bx+bs/2,by+bs+.8,bx+bs/2,yn-.8,{stroke:mix(S.accent,.6),sw:1.2,layer:'connectors'})}}
  y+=Math.max(B_.hh,bs)+g});return L};
/* Token sheet: punch / cut-out tokens in rows with gutters and crop marks. */
B.tokens=p=>{const L=lay(),n=Math.max(1,Math.min(200,p.count|0)),cols=Math.max(1,Math.min(n,p.cols|0)),d=+p.size,g=+p.gutter,V=list(p.values).filter(v=>v!==''),k=p.shape==='auto'?S.cellShape:p.shape;
 for(let i=0;i<n;i++){const c=i%cols,r=Math.floor(i/cols),x=c*(d+g),y=r*(d+g),fill=p.fill==='accent'?S.accent:p.fill==='tint'?mix(S.accent,.25):undefined;
  shp(L,k,x,y,d,d,{fill,sw:p.cutLine?1.2:1,noShadow:true});if(p.ring){const q=d*.1;L.marks.push(geo(k,x+q,y+q,d-2*q,d-2*q,{},`fill="none" stroke="${p.fill==='accent'?S.paper:S.accent}" stroke-width="${r2(S.sw*.8)}"`))}
  const v=V.length?V[i%V.length]:'';if(v){if(p.fill==='accent'&&!/^[ia]:/.test(v)&&!/^[sr~#*]/.test(v))txt(L,v,x+d/2,y+d*(OPT_CY[k]||.5),d*.36,{color:onColor(S.accent,needFor(d*.36,S.weight)),bg:S.accent});else if(p.fill==='accent'&&/^[ia]:/.test(v))icon(L,v.slice(2),x+d/2,y+d*(OPT_CY[k]||.5),d*.55,{color:onColor(S.accent,3)});else cell(L,v,x,y,d,d,d*.36,{shape:k})}}
 if(p.cropMarks){const rows=Math.ceil(n/cols),W=cols*(d+g)-g,H=rows*(d+g)-g,m=Math.min(3,g*.45+2),st=`stroke="${S.ink}" stroke-width="0.15"`;let path='';
  for(let c=0;c<=cols;c++){const x=c===0?-g/2:c===cols?W+g/2:c*(d+g)-g/2;path+=`M${r2(x)} ${r2(-g/2-m)}V${r2(-g/2-.6)}M${r2(x)} ${r2(H+g/2+.6)}V${r2(H+g/2+m)}`}
  for(let r=0;r<=rows;r++){const y=r===0?-g/2:r===rows?H+g/2:r*(d+g)-g/2;path+=`M${r2(-g/2-m)} ${r2(y)}H${r2(-g/2-.6)}M${r2(W+g/2+.6)} ${r2(y)}H${r2(W+g/2+m)}`}
  L.guides.push(`<path d="${path}" fill="none" ${st}/>`);bb(-g/2-m,-g/2-m,W+g+2*m,H+g+2*m)}
 return L};

/* one token for recipe / unlock rows: optional count (2×), then cell grammar (i:log, a:star, 5, text) */
function tokItem(L,raw,x,cy,h,o={}){let t=String(raw).trim(),n='';const m=t.match(/^(\d+)\s*[×x*]\s*(.+)$/);if(m){n=m[1];t=m[2].trim()}let w=0;const cap=h*.5;
 if(n){txt(L,n,x+textW(n,cap)/2,cy,cap,{weight:700});w+=textW(n,cap)+h*.12}
 const isTok=/^[ia]:|^d:|^r:|^s:|^~|^[*#]$/.test(t)||/^[+\-−]?\d+$/.test(t),fr=o.frame||'none';
 if(isTok){if(fr!=='none'){shp(L,fr==='circle'?'circle':fr==='auto'?'auto':'square',x+w,cy-h/2,h,h,{single:true});cell(L,t,x+w,cy-h/2,h,h,h*.5,{shape:fr==='circle'?'circle':'square'})}else{bb(x+w,cy-h/2,h,h);if(/^[ia]:/.test(t))icon(L,t.slice(2),x+w+h/2,cy,h*.9,{color:t[0]==='a'?S.accent:S.ink});else cell(L,t,x+w,cy-h/2,h,h,h*.62,{shape:'square'})}w+=h}
 else{const tw=textW(t,cap*.9,'label');txt(L,t,x+w+tw/2,cy,cap*.9,{role:'label'});w+=tw}
 return w}
/* Recipes: conversions and costs — "2×i:log + i:brick → 3×a:star / i:coin". Inputs, arrow, outputs; '/' is an OR choice. */
B.recipe=p=>{const L=lay(),rows=String(p.items||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,24),h=+p.size,gap=h*.28,rg=+p.rowGap;let y=0;
 rows.forEach(line=>{const sides=line.split(/\s*(?:→|->|=>)\s*/),cy=y+h/2;let x=0;
  sides.forEach((side,si)=>{if(si){const aw=h*1.15;L.marks.push(`<path d="M${r2(x+gap)} ${r2(cy)}H${r2(x+aw-gap)}M${r2(x+aw-gap-h*.28)} ${r2(cy-h*.24)}L${r2(x+aw-gap)} ${r2(cy)}L${r2(x+aw-gap-h*.28)} ${r2(cy+h*.24)}" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(S.sw*1.4,h*.07))}" stroke-linecap="round" stroke-linejoin="round"/>`);bb(x,cy-h/2,aw,h);x+=aw}
   side.split(/\s*\/\s*/).forEach((alt,ai)=>{if(ai){const ow=p.orWord||'/',sw_=textW(ow,h*.34,'label')+h*.6;txt(L,ow,x+sw_/2,cy,h*.34,{role:'label',color:faint()});x+=sw_}
    alt.split(/\s*\+\s*/).filter(Boolean).forEach((it,ii)=>{if(ii){const ow=opW('+',h*.42)+gap*2;opMark(L,'+',x+ow/2,cy,h*.42);x+=ow}x+=tokItem(L,it,x,cy,h,{frame:p.frame})})})});
  y+=h+rg});return L};
/* Unlock rows: buildings, tools, licences — label, boxes to fill (cost icons faint inside), then what completing them gives. */
B.unlock=p=>{const L=lay(),rows=String(p.items||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,24).map(l=>l.split(/\s*\|\s*/)),b=+p.boxSize,g=+p.gap,rg=+p.rowGap,sz=+p.labelSize,lw=p.labels?Math.max(0,...rows.map(r=>textW(r[0]||'',sz,'label')))+2.4:0;
 rows.forEach((r,i)=>{const [lab,spec,rew,note]=r,y=i*(b+rg),cy=y+b/2;if(p.labels&&lab)txt(L,lab,0,cy,sz,{role:'label',anchor:'start'});
  const cells=/^\d+$/.test(String(spec||'').trim())?Array(Math.min(30,+spec)).fill(''):list(spec).slice(0,30);let x=lw;
  cells.forEach((c,k)=>{shp(L,p.shape,x,y,b,b);if(c)cell(L,/^[ia]:/.test(c)?'~'+c:c,x,y,b,b,b*.42,{shape:p.shape,style:'faint'});x+=b+(k<cells.length-1?g:0)});
  if(rew){const aw=b*1.1;L.marks.push(`<path d="M${r2(x+b*.25)} ${r2(cy)}H${r2(x+aw-b*.25)}M${r2(x+aw-b*.47)} ${r2(cy-b*.2)}L${r2(x+aw-b*.25)} ${r2(cy)}L${r2(x+aw-b*.47)} ${r2(cy+b*.2)}" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(S.sw*1.3,b*.06))}" stroke-linecap="round" stroke-linejoin="round"/>`);bb(x,y,aw,b);x+=aw;
   const d=b*1.05;if(/^[ia]:/.test(rew))icon(L,rew.slice(2),x+d/2,cy,d*.9,{color:rew[0]==='a'?S.accent:S.ink});else{const bo=badgeOver(d,rew);badgeMark(L,'auto',x+bo+d/2,cy,d,rew);x+=2*bo}x+=d}
  if(note){txt(L,note,x+1.6,cy,sz*.95,{role:'body',anchor:'start'})}});return L};
/* Forked track: a stem that splits into two lanes, each with its own end reward (split tracks, upgrade paths). */
B.fork=p=>{const L=lay(),b=+p.boxSize,g=+p.gap,lg=+p.laneGap,S1=Math.max(0,Math.min(30,p.stem|0)),A=Math.max(1,Math.min(30,p.upper|0)),Bc=Math.max(1,Math.min(30,p.lower|0)),VS=vals(p.stemValues,S1),VA=vals(p.upperValues,A),VB=vals(p.lowerValues,Bc),cyS=(b+lg)/2+b/2,ts=b*.42;
 const row=(n,V,x0,y0)=>{for(let i=0;i<n;i++){const x=x0+i*(b+g);shp(L,p.shape,x,y0,b,b);cell(L,V[i],x,y0,b,b,ts,{shape:p.shape})}return x0+n*(b+g)-g};
 const se=row(S1,VS,0,cyS-b/2),jx=se+(S1?b*.9:0),ua=row(A,VA,jx,0),lb=row(Bc,VB,jx,b+lg);
 const sw=Math.max(S.sw*1.2,.3),c=S.accent;if(S1){L.connectors.push(`<path d="M${r2(se+.3)} ${r2(cyS)}L${r2(se+b*.35)} ${r2(cyS)}M${r2(se+b*.35)} ${r2(cyS)}L${r2(jx-.4)} ${r2(b/2)}M${r2(se+b*.35)} ${r2(cyS)}L${r2(jx-.4)} ${r2(b+lg+b/2)}" fill="none" stroke="${c}" stroke-width="${r2(sw)}" stroke-linecap="round" stroke-linejoin="round"/>`)}
 const end=(x,cy,tok)=>{if(!tok)return;const d=b*1.05,ex=x+g+b*.25+d/2+(/^[ia]:/.test(tok)?0:badgeOver(d,tok));if(/^[ia]:/.test(tok))icon(L,tok.slice(2),ex,cy,d*.9,{color:tok[0]==='a'?S.accent:S.ink});else badgeMark(L,'auto',ex,cy,d,tok)};
 end(ua,b/2,p.upperEnd);end(lb,b+lg+b/2,p.lowerEnd);
 if(p.upperLabel)txt(L,p.upperLabel,jx,-1.2-+p.labelSize*.5,+p.labelSize,{role:'label',anchor:'start'});if(p.lowerLabel)txt(L,p.lowerLabel,jx,2*b+lg+1.2+ +p.labelSize*.6,+p.labelSize,{role:'label',anchor:'start'});
 return L};
/* Compass / direction key: which die result moves which way (Voyages-style movement, drift, wind). */
B.compass=p=>{const L=lay(),n=[4,6,8].includes(+p.points)?+p.points:8,R=+p.size/2,lab=list(p.labels),tk=+p.tokenSize,cx=R+tk*.7,cy=cx,a0=n===6?-Math.PI/2:-Math.PI/2;
 for(let i=0;i<n;i++){const a=a0+i*2*Math.PI/n,major=n!==8||i%2===0,rr=major?R:R*.68,w=R*(major?.2:.15),tip=[cx+rr*Math.cos(a),cy+rr*Math.sin(a)],l=[cx+w*Math.cos(a-Math.PI/2),cy+w*Math.sin(a-Math.PI/2)],r=[cx+w*Math.cos(a+Math.PI/2),cy+w*Math.sin(a+Math.PI/2)];
  L.marks.push(`<path d="M${r2(cx)} ${r2(cy)}L${r2(l[0])} ${r2(l[1])}L${r2(tip[0])} ${r2(tip[1])}Z" fill="${major?S.accent:S.ink}"/><path d="M${r2(cx)} ${r2(cy)}L${r2(r[0])} ${r2(r[1])}L${r2(tip[0])} ${r2(tip[1])}Z" fill="${major?mix(S.accent,.45):mix(S.ink,.45,S.paper)}"/><path d="M${r2(l[0])} ${r2(l[1])}L${r2(tip[0])} ${r2(tip[1])}L${r2(r[0])} ${r2(r[1])}" fill="none" stroke="${S.ink}" stroke-width="${r2(S.sw*.7)}" stroke-linejoin="round"/>`);
  const t=lab[i];if(t){const d=tk,lx=cx+(R+tk*.7)*Math.cos(a),ly=cy+(R+tk*.7)*Math.sin(a);if(p.tokenFrame!=='none')shp(L,p.tokenFrame==='circle'?'circle':'square',lx-d/2,ly-d/2,d,d,{single:true});else bb(lx-d/2,ly-d/2,d,d);cell(L,t,lx-d/2,ly-d/2,d,d,d*.5,{shape:'square'})}}
 if(p.ring)L.lines.push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R*.42)}" fill="none" stroke="${S.ink}" stroke-width="${r2(S.sw)}"/>`);
 L.marks.push(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R*.07)}" fill="${S.paper}" stroke="${S.ink}" stroke-width="${r2(S.sw*.8)}"/>`);bb(cx-R,cy-R,2*R,2*R);cb(cx-R,cy-R,2*R,2*R);return L};

/* Map path: rivers, roads, rails, borders, trails and areas (islands, lakes, districts) drawn through points, optionally smoothed. */
/* ---------- Course: spaces along a path ----------
   Spaces laid end to end along a loop or a drawn path, split across their width into lanes. After protograf's Track
   (shapes at positions along a circle, polygon or polyline, numbered in sequence) and racing boards such as Flamme Rouge,
   whose squares run along the track and are split lengthwise into two lanes, a thick line between squares and a thin
   one between lanes. Spaces are measured along the centre line, so they keep equal length round the bends. */
function courseLine(p){const tw=+p.width,sh=p.shape;let P=[],closed=true;
 if(sh==='points'){const raw=String(p.points||'').trim().split(/\s+/).map(t=>t.split(',').map(Number)).filter(q=>q.length===2&&q.every(isFinite)).slice(0,200);closed=!!p.closed&&raw.length>2;if(raw.length<2)return{P:[[0,0],[40,0]],closed:false};
  if(p.smooth&&raw.length>2){const n=raw.length,g=i=>closed?raw[(i+n)%n]:raw[Math.max(0,Math.min(n-1,i))],seg=closed?n:n-1;for(let i=0;i<seg;i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);for(let t=0;t<1;t+=1/24){const t2=t*t,t3=t2*t,f=k=>.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);P.push([f(0),f(1)])}}if(!closed)P.push(raw[n-1])}else P=raw.slice()}
 else{/* the centre line sits half a track width inside the outline, and bends never get tighter than the track is wide */const W=Math.max(+p.w-tw,tw*2.2),H=Math.max(+p.h-tw,tw*2.2),cx=+p.w/2,cy=+p.h/2;
  if(sh==='circle'){const r=Math.min(W,H)/2;for(let i=0;i<360;i++){const a=-Math.PI/2+i*Math.PI/180;P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}}
  else{const r=sh==='oval'?Math.min(W,H)/2:Math.max(tw*1.1,Math.min(W,H)*.22),x0=cx-W/2+r,x1=cx+W/2-r,y0=cy-H/2+r,y1=cy+H/2-r,arc=(ax,ay,a0)=>{for(let i=0;i<=24;i++){const a=a0+i*Math.PI/48;P.push([ax+r*Math.cos(a),ay+r*Math.sin(a)])}};
   /* clockwise from the start of the top straight */P.push([x0,cy-H/2]);P.push([x1,cy-H/2]);arc(x1,y0,-Math.PI/2);P.push([cx+W/2,y1]);arc(x1,y1,0);P.push([x0,cy+H/2]);arc(x0,y1,Math.PI/2);P.push([cx-W/2,y0]);arc(x0,y0,Math.PI)}}
 if(p.reverse)P.reverse();return{P,closed}}
B.course=p=>{const L=lay(),{P,closed}=courseLine(p),tw=+p.width,lanes=Math.max(1,Math.min(6,p.lanes|0)),n=Math.max(2,Math.min(200,p.count|0)),gap=Math.max(0,+p.gap||0);
 const Q=(closed?P.concat([P[0]]):P).filter((q,i,A)=>!i||Math.hypot(q[0]-A[i-1][0],q[1]-A[i-1][1])>1e-6),cum=[0];for(let i=1;i<Q.length;i++)cum.push(cum[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));const LEN=cum[cum.length-1];
 const at=s=>{s=Math.max(0,Math.min(LEN,s));let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m}const d=cum[hi]-cum[lo]||1e-9,t=(s-cum[lo])/d,a=Q[lo],b=Q[hi],tx=(b[0]-a[0])/d,ty=(b[1]-a[1])/d;return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,tx,ty,nx:-ty,ny:tx}};
 const off=(q,o)=>[q.x+q.nx*o,q.y+q.ny*o],step=LEN/n,V=list(p.values).filter(v=>v!==''),MK=parseMap(p.marks),ts=+p.textSize,every=p.numbers==='each'?1:p.numbers==='every5'?5:p.numbers==='every10'?10:0;
 let xs=[],ys=[];const keep=q=>{xs.push(q[0]);ys.push(q[1])};
 for(let i=0;i<n;i++){const s0=i*step+gap/2,s1=(i+1)*step-gap/2,m=Math.max(2,Math.ceil((s1-s0)/1.2)),out=[],inn=[];for(let k=0;k<=m;k++){const q=at(s0+(s1-s0)*k/m);out.push(off(q,tw/2));inn.push(off(q,-tw/2))}
  const poly=out.concat(inn.reverse());poly.forEach(keep);const d='M'+poly.map(q=>r2(q[0])+' '+r2(q[1])).join('L')+'Z',num=V.length?V[i%V.length]:(every&&((i+(+p.start||0))%every===0||every===1))?String(i+(+p.start||0)):'';
  L.cells.push(`<path d="${d}" fill="${surfaceFill()==='none'?'none':S.paper}" stroke="${S.ink}" stroke-width="${r2(S.sw*1.2)}" stroke-linejoin="round"/>`);
  for(let j=1;j<lanes;j++){const o=-tw/2+j*tw/lanes,ln_=[];for(let k=0;k<=m;k++)ln_.push(off(at(s0+(s1-s0)*k/m),o));L.lines.push(`<path d="M${ln_.map(q=>r2(q[0])+' '+r2(q[1])).join('L')}" fill="none" stroke="${S.ink}" stroke-width="${r2(Math.max(LINE_MIN,S.sw*.45))}"/>`)}
  /* the number sits in the outer lane, clear of the lane lines; marks in the next lane in */
  const mid=at((s0+s1)/2),lw=tw/lanes,oNum=lanes>1?tw/2-lw/2:0,oMk=lanes>2?tw/2-lw*1.5:lanes===2?-tw/2+lw/2:0,rot=p.upright?0:Math.atan2(mid.ty,mid.tx)*180/Math.PI,room=Math.min(lw,s1-s0)*.8;
  const mk=MK[i],hasMk=mk!=null&&mk!=='';
  if(num){const [x,y]=off(mid,hasMk&&lanes===1?tw*.25:oNum),cap=Math.min(ts,lw*(hasMk&&lanes===1?.3:.5),(s1-s0)*.5);if(rot)L.text.push(`<g transform="rotate(${r2(rot)} ${r2(x)} ${r2(y)})">`);txt(L,num,x,y,cap,{maxW:hasMk&&lanes===1?room*.55:room,bg:S.paper});if(rot)L.text.push('</g>')}
  if(hasMk){const [x,y]=off(mid,num&&lanes===1?-tw*.25:oMk),ms=Math.min(lw,s1-s0)*(num&&lanes===1?.36:.62);if(/^[+\-−×x]?\d+$/.test(mk))badgeMark(L,'auto',x,y,ms,mk);else if(isIcon(mk.replace(/^[ia]:/,'')))icon(L,mk.replace(/^[ia]:/,''),x,y,ms*.9,{color:/^i:/.test(mk)?S.ink:S.accent});else txt(L,mk,x,y,ms*.45,{color:S.accent,weight:800})}}
 if(p.startLine){const q=at(0),a=off(q,tw/2+.8),b=off(q,-tw/2-.8),c=off({...q,x:q.x+q.tx*.9,y:q.y+q.ty*.9},tw/2+.8),e=off({...q,x:q.x+q.tx*.9,y:q.y+q.ty*.9},-tw/2-.8);L.marks.push(`<path d="M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}M${r2(c[0])} ${r2(c[1])}L${r2(e[0])} ${r2(e[1])}" stroke="${S.accent}" stroke-width="${r2(Math.max(.35,S.sw*1.4))}" fill="none"/>`);[a,b].forEach(keep);
  if(!closed){const z=at(LEN),f1=off(z,tw/2+.8),f2=off(z,-tw/2-.8);L.marks.push(`<path d="M${r2(f1[0])} ${r2(f1[1])}L${r2(f2[0])} ${r2(f2[1])}" stroke="${S.accent}" stroke-width="${r2(Math.max(.5,S.sw*2))}" fill="none"/>`)}}
 if(p.arrow){const q=at(Math.min(LEN,step*1.5)),[x,y]=off(q,tw/2+2.6),u=1.6;const tip=[x+q.tx*u,y+q.ty*u],l=[x-q.tx*u+q.nx*u*.8,y-q.ty*u+q.ny*u*.8],r=[x-q.tx*u-q.nx*u*.8,y-q.ty*u-q.ny*u*.8];L.marks.push(`<path d="M${r2(l[0])} ${r2(l[1])}L${r2(tip[0])} ${r2(tip[1])}L${r2(r[0])} ${r2(r[1])}" fill="none" stroke="${S.accent}" stroke-width="${r2(Math.max(.3,S.sw*1.2))}" stroke-linecap="round" stroke-linejoin="round"/>`);keep(off(q,tw/2+4.4))}
 const x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);bb(x0,y0,x1-x0,y1-y0);cb(x0,y0,x1-x0,y1-y0);return L};

B.path=p=>{const L=lay(),raw=String(p.points||'').trim().split(/\s+/).map(t=>t.split(',').map(Number)).filter(q=>q.length===2&&q.every(isFinite)).slice(0,200),w=+p.width,st=p.style,closed=!!p.closed&&raw.length>2;
 if(raw.length<2){bb(0,0,10,10);return L}
 let P=raw;if(p.smooth&&raw.length>2){P=[];const n=raw.length,g=i=>closed?raw[(i+n)%n]:raw[Math.max(0,Math.min(n-1,i))],seg=closed?n:n-1;for(let i=0;i<seg;i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);for(let t=0;t<1;t+=1/12){const t2=t*t,t3=t2*t;P.push([.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)])}}if(!closed)P.push(raw[n-1])}
 const d='M'+P.map(q=>r2(q[0])+' '+r2(q[1])).join('L')+(closed?'Z':''),lw=Math.max(S.sw,w*.08),water=/^[1-6]$/.test(String(p.tone))?S.palette[+p.tone-1]:p.tone==='accent'?S.accent:(S.palette[3]||mix(S.accent,.4)),pth=(attrs)=>`<path d="${d}" fill="none" stroke-linejoin="round" stroke-linecap="${closed?'butt':'round'}" ${attrs}/>`;
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),pad=st==='island'?w*1.6:w/2+lw;bb(Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)-Math.min(...xs)+2*pad,Math.max(...ys)-Math.min(...ys)+2*pad);
 if(closed&&(st==='area'||st==='island'||st==='lake')){const fill=st==='lake'?mix(water,.45,S.paper):st==='island'?mix(S.accent,.12):mix(S.accent,p.tint/100);
  if(st==='island')L.band.push(pth(`stroke="${mix(water,.35,S.paper)}" stroke-width="${r2(w*3)}"`));L.cells.push(`<path d="${d}" fill="${fill}" stroke="${st==='lake'?water:S.ink}" stroke-width="${r2(lw)}" stroke-linejoin="round"/>`);return L}
 if(st==='river'){L.lines.push(pth(`stroke="${S.ink}" stroke-width="${r2(w)}"`));L.lines.push(pth(`stroke="${mix(water,.55,S.paper)}" stroke-width="${r2(Math.max(.2,w-2*lw))}"`))}
 else if(st==='road'){L.lines.push(pth(`stroke="${S.ink}" stroke-width="${r2(w)}"`));L.lines.push(pth(`stroke="${S.paper}" stroke-width="${r2(Math.max(.2,w-2*lw))}"`));L.lines.push(pth(`stroke="${S.ink}" stroke-width="${r2(lw*.7)}" stroke-dasharray="${r2(w*.5)} ${r2(w*.45)}"`))}
 else if(st==='rail'){L.lines.push(pth(`stroke="${S.ink}" stroke-width="${r2(lw*1.3)}"`));let tot=0;const seg=[];for(let i=1;i<P.length;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);seg.push([P[i-1],P[i],tot,l]);tot+=l}const step=w*.9;let t='';for(let s0=step/2;s0<tot;s0+=step){const q=seg.find(z=>s0>=z[2]&&s0<=z[2]+z[3]);if(!q)continue;const u=(s0-q[2])/(q[3]||1),x=q[0][0]+(q[1][0]-q[0][0])*u,y=q[0][1]+(q[1][1]-q[0][1])*u,dx=(q[1][0]-q[0][0])/(q[3]||1),dy=(q[1][1]-q[0][1])/(q[3]||1),h=w*.5;t+=`M${r2(x-dy*h)} ${r2(y+dx*h)}L${r2(x+dy*h)} ${r2(y-dx*h)}`}if(t)L.lines.push(`<path d="${t}" stroke="${S.ink}" stroke-width="${r2(lw)}"/>`)}
 else if(st==='border')L.lines.push(pth(`stroke="${S.accent}" stroke-width="${r2(Math.max(lw,w*.25))}" stroke-dasharray="${r2(w*1.6)} ${r2(w*.6)} ${r2(w*.2)} ${r2(w*.6)}"`));
 else if(st==='trail')L.lines.push(`<path d="${d}" fill="none" stroke="${S.ink}" stroke-width="${r2(Math.max(lw,w*.35))}" stroke-linecap="round" stroke-dasharray="0 ${r2(w*.9)}"/>`);
 else if(st==='wall')L.lines.push(pth(`stroke="${S.ink}" stroke-width="${r2(w)}" stroke-linecap="square"`));
 else L.lines.push(pth(`stroke="${S.ink}" stroke-width="${r2(Math.max(lw,w*.3))}"`));
 if(p.ends&&!closed){[raw[0],raw[raw.length-1]].forEach(q=>L.marks.push(`<circle cx="${r2(q[0])}" cy="${r2(q[1])}" r="${r2(w*.55)}" fill="${S.paper}" stroke="${S.ink}" stroke-width="${r2(lw)}"/>`))}
 return L};

/* ---------- registry ---------- */
const SH=['auto',...SHAPES];
const ICO=ICON_NAMES;
const T={
box:{name:'Write-in box',cat:'Fields',ui:'<rect x="4" y="4" width="16" height="16" rx="2"/>',def:{value2:'',shape:'auto',w:10,h:10,content:'value',value:'6',size:4.2,icon:'star',iconColor:'ink'},
 f:[['#','Shape'],['shape','Shape','s',SH],['w','Width','n',[2,120,.5],'mm'],['h','Height','n',[2,120,.5],'mm'],['#','Content'],['content','Content','s',['empty','value','faint','corner','below','icon','slot','split']],['value','Value / label','t'],['value2','Second value (split)','t'],['size','Text size','n',[1,30,.1],'mm'],['icon','Icon','icon'],['iconColor','Icon colour','s',['ink','accent']]],
 pre:[['Write-in square',{shape:'auto',w:10,h:10,content:'empty'}],['Faint pre-printed 5',{shape:'auto',w:10,h:10,content:'faint',value:'5'}],['Circle bubble',{shape:'circle',w:8,h:8,content:'empty'}],['Shield with value',{shape:'shield',w:10,h:12,content:'value',value:'3'}],['Cost corner box',{shape:'rounded',w:14,h:12,content:'corner',value:'4'}],['Ability score',{shape:'auto',w:15,h:15,content:'below',value:'STR',size:3.4}],['Labelled resource',{shape:'octagon',w:11,h:11,content:'below',value:'ORE',size:3.4}],['Icon slot',{shape:'hexagon',w:11,h:12,content:'icon',icon:'gem',iconColor:'accent'}],['First / later points',{shape:'square',w:12,h:12,content:'split',value:'8',value2:'4',size:4.2}]]},
track:{name:'Box track',cat:'Fields',ui:'<rect x="1" y="8" width="6" height="8"/><rect x="9" y="8" width="6" height="8"/><rect x="17" y="8" width="6" height="8"/>',
 def:{boxShapes:'',count:11,values:'2-12',shape:'auto',boxW:9,boxH:9,gap:1.6,perRow:0,rowGap:3,serpentine:false,groupEvery:0,groupGap:2,connector:'none',relations:'',valueStyle:'value',textSize:3.6,above:'',marks:'',bonusAt:'',bonusMark:'auto',bonusText:'+1',bonusIcon:'star',bonusPos:'below',startCap:'none',startLabel:'RED',capIcon:'star',endCap:'lock',endLabel:'',container:'auto',bandPad:1.6},
 f:[['#','Boxes'],['count','Count','n',[1,200,1]],['shape','Shape','s',SH],['boxShapes','Box shape overrides','t',null,'box:shape, e.g. 3:circle, 6:circle (harvest spots) · positions take runs and steps: 3-9, 5-25/5, */5'],['boxW','Width','n',[2,40,.5],'mm'],['boxH','Height','n',[2,40,.5],'mm'],['gap','Gap','n',[0,20,.1],'mm'],
  ['#','Content'],['values','Values','t',null,'2-12, 12-2 or a list. Cell syntax: 5 · ~5 faint · i:star icon · a:star accent icon · d:4 pips · * tint · # hatch · _ blank · 5|×2 corner tag'],['valueStyle','Plain values as','s',['value','faint','corner']],['textSize','Text size','n',[0,20,.1],'0 = auto'],['above','Above each box','t',null,'e.g. 0,2,4,7,11 (points scale)'],
  ['#','Between boxes'],['connector','Connector','s',['none','line','arrow','chevron','plus','dot','fence']],['relations','Relations','t',null,'< for all gaps, or one per gap: <,>,='],
  ['#','Layout'],['perRow','Wrap after','n',[0,100,1],'0 = off'],['rowGap','Row gap','n',[0,30,.5],'mm'],['serpentine','Serpentine','c'],['groupEvery','Group every','n',[0,50,1],'0 = off'],['groupGap','Group gap','n',[0,20,.5],'mm'],
  ['#','Markers'],['marks','Per-box markers','t',null,'box:token, e.g. 3:+1, 6:a:coin, 9:* · positions take runs and steps: 3-9, 5-25/5, */5'],['bonusAt','Quick markers on','t',null,'e.g. 3,6,9 (uses mark style below) · positions take runs and steps: 3-9, 5-25/5, */5'],['bonusMark','Mark style','s',['auto','star','circle','square','diamond','hexagon','shield','tab','text','icon']],['bonusText','Quick text','t'],['bonusIcon','Quick icon','icon'],['bonusPos','Position','s',['below','above','corner']],
  ['#','Caps & container'],['startCap','Start cap','s',['none','label','arrow','icon']],['startLabel','Start label','t'],['capIcon','Cap icon','icon'],['endCap','End cap','s',['none','lock','star','flag','total']],['endLabel','Total label','t'],['container','Container','s',['auto','band','frame','none']],['bandPad','Padding','n',[0,10,.1],'mm']],
 pre:[['Turn record track (wargame)',{count:12,values:'1-12',boxW:12,boxH:12,gap:1.2,perRow:6,rowGap:6,valueStyle:'corner',above:'Sep,,,Oct,,,,Nov,,,,Dec',marks:'',bonusPos:'below',boxShapes:'',connector:'none',startCap:'none',endCap:'none',textSize:0,container:'auto'}],['Boat row with harvest circles',{count:9,values:'',boxShapes:'3:circle,6:circle,9:circle',marks:'3:i:fish,6:i:fish,9:a:coin',bonusPos:'below',endCap:'none',startCap:'icon',capIcon:'ship',container:'auto'}],['Ascending 2–12 + lock',{count:11,values:'2-12',endCap:'lock',container:'auto',connector:'none',relations:'',bonusAt:'',marks:'',above:'',perRow:0,startCap:'none',valueStyle:'value',groupEvery:0,shape:'auto',gap:1.6}],
  ['Descending 12–2 + lock',{count:11,values:'12-2',endCap:'lock',container:'auto',connector:'none',relations:'',bonusAt:'',marks:'',above:'',perRow:0,startCap:'none',valueStyle:'value',groupEvery:0,shape:'auto',gap:1.6}],
  ['Threshold row + bonuses',{count:11,values:'≥1,≥1,≥2,≥2,≥3,≥3,≥4,≥4,≥5,≥5,≥6',valueStyle:'faint',marks:'3:+1,6:a:reroll,9:a:star,11:+2',bonusAt:'',bonusMark:'auto',bonusPos:'below',endCap:'none',container:'auto',startCap:'label',startLabel:'A',perRow:0,groupEvery:0,shape:'auto',relations:'',connector:'none',above:'',gap:1.6}],
  ['Ascending row with < relations',{count:11,values:'',relations:'<',gap:3.6,endCap:'none',container:'auto',startCap:'label',startLabel:'P',marks:'4:a:coin,7:+1,10:a:star',bonusAt:'',bonusPos:'below',connector:'none',above:'',shape:'auto',valueStyle:'value'}],
  ['Write-in row with multipliers',{count:11,values:'_,_,_|×2,_,_,_|×2,_,_|×2,_,_|×3,_',relations:'',gap:1.6,endCap:'total',endLabel:'SUM',container:'frame',startCap:'label',startLabel:'O',marks:'',bonusAt:'',connector:'none',above:'',shape:'auto'}],
  ['Street with fence slots',{count:10,values:'',boxW:10,boxH:12,gap:3,connector:'fence',relations:'',marks:'3:a:drop,6:a:drop,8:a:drop',bonusAt:'',bonusPos:'above',above:'',container:'frame',startCap:'label',startLabel:'ST 1',endCap:'none',shape:'auto',perRow:0,groupEvery:0}],
  ['Points scale (cross left to right)',{count:7,values:'',above:'0,2,4,7,11,16,22',shape:'circle',boxW:7,boxH:7,gap:2.4,connector:'line',relations:'',marks:'',bonusAt:'',container:'none',startCap:'icon',capIcon:'tree',endCap:'none',perRow:0}],
  ['Die-face row',{count:6,values:'d:1,d:2,d:3,d:4,d:5,d:6',shape:'rounded',boxW:9,boxH:9,gap:2,connector:'none',relations:'',marks:'',bonusAt:'',above:'',container:'none',startCap:'none',endCap:'none',perRow:0}],
  ['Serpentine 1–30',{count:30,values:'1-30',valueStyle:'corner',perRow:10,serpentine:true,connector:'arrow',relations:'',endCap:'flag',container:'none',startCap:'arrow',marks:'',bonusAt:'5,15,25',bonusMark:'star',bonusPos:'corner',groupEvery:0,shape:'auto',above:''}],
  ['Blank write-in row',{count:12,values:'',container:'none',endCap:'total',endLabel:'',groupEvery:4,groupGap:2.5,connector:'none',relations:'',marks:'',bonusAt:'',above:'',startCap:'label',startLabel:'ROUND',perRow:0,shape:'auto'}],
  ['Chained circles',{count:10,values:'',shape:'circle',boxW:8,boxH:8,gap:3,connector:'line',relations:'',container:'none',endCap:'star',marks:'4:×2,8:×2',bonusAt:'',bonusMark:'tab',bonusPos:'above',above:'',startCap:'icon',capIcon:'heart',perRow:0,groupEvery:0}]]},
bank:{name:'Checkbox bank',cat:'Fields',ui:'<circle cx="5" cy="12" r="3"/><circle cx="12" cy="12" r="3"/><circle cx="19" cy="12" r="3"/>',
 def:{count:10,perRow:0,shape:'circle',size:4.5,gap:1.2,groupEvery:5,groupGap:2.5,rowGap:1.5,label:'Health',labelPos:'left',labelSize:3,maxText:'',special:''},
 f:[['#','Boxes'],['count','Count','n',[1,300,1]],['shape','Shape','s',SH],['size','Size','n',[1,30,.1],'mm'],['gap','Gap','n',[0,10,.1],'mm'],['perRow','Per row','n',[0,100,1],'0 = all'],['rowGap','Row gap','n',[0,10,.1],'mm'],['groupEvery','Group every','n',[0,50,1]],['groupGap','Group gap','n',[0,10,.1],'mm'],['special','Special boxes','t',null,'box:token, e.g. 5:star, 10:+2 · positions take runs and steps: 3-9, 5-25/5, */5'],
  ['#','Label'],['label','Label','t'],['labelPos','Position','s',['left','above','none']],['labelSize','Size','n',[1,12,.1],'mm'],['maxText','Trailing text','t']],
 pre:[['Health hearts',{count:10,shape:'heart',size:5,gap:1,groupEvery:0,label:'Health',labelPos:'left',maxText:'',special:''}],['Resource pips (5s)',{count:15,shape:'circle',size:4,gap:1,groupEvery:5,groupGap:2.5,label:'Gold',labelPos:'left',maxText:'max 15',special:'5:coin,10:coin,15:coin'}],['Penalty boxes',{count:4,shape:'auto',size:6,gap:1.6,groupEvery:0,label:'Misses',labelPos:'left',maxText:'−5 each',special:''}],['Tally block 5×4',{count:20,perRow:5,shape:'diamond',size:4.5,gap:.8,groupEvery:0,label:'Supplies',labelPos:'above',maxText:'',special:''}],['Action uses (icons to cross)',{count:6,shape:'rounded',size:7,gap:1.4,groupEvery:0,label:'Rerolls',labelPos:'left',maxText:'',special:'1:reroll,2:reroll,3:reroll,4:reroll,5:reroll,6:reroll'}]]},
equation:{name:'Number slots',cat:'Fields',ui:'<rect x="1" y="7" width="7" height="10"/><path d="M10 12h4M12 10v4"/><rect x="16" y="7" width="7" height="10"/>',
 def:{pattern:'[] [] []\n− [] [] []\n_\n= [] [] []',shape:'auto',slotW:9,slotH:9,gap:1.4,rowGap:1.6,opSize:4,align:'right'},
 f:[['#','Pattern'],['pattern','Pattern','ta',null,'[] slot · [5] faint value · [d:3] pips · [i:star] icon · _ rule · one row per line'],['align','Align rows','s',['right','left','center']],['#','Slots'],['shape','Shape','s',SH],['slotW','Width','n',[2,40,.5],'mm'],['slotH','Height','n',[2,40,.5],'mm'],['gap','Gap','n',[0,10,.1],'mm'],['rowGap','Row gap','n',[0,10,.1],'mm'],['opSize','Operator size','n',[1,20,.1],'mm']],
 pre:[['Subtraction block',{pattern:'[] [] []\n− [] [] []\n_\n= [] [] []',align:'right'}],['Sum row',{pattern:'[] + [] + [] = []',align:'left'}],['Multiply pair',{pattern:'[] × [] = [] []',align:'left'}],['Ascending chain',{pattern:'[] ≤ [] ≤ [] ≤ [] ≤ []',align:'left'}],['Pre-filled targets',{pattern:'[12] [] []\n[] [7] []\n[] [] [3]',align:'left'}],['Dice pair to sum',{pattern:'[d:3] + [d:5] = []',align:'left'}]]},
pyramid:{name:'Number pyramid',cat:'Fields',ui:'<rect x="9" y="3" width="6" height="5"/><rect x="5" y="10" width="6" height="5"/><rect x="13" y="10" width="6" height="5"/><rect x="1" y="17" width="6" height="5"/><rect x="9" y="17" width="6" height="5"/><rect x="17" y="17" width="6" height="5"/>',
 def:{rows:4,shape:'auto',boxW:9,boxH:9,gap:1.6,rowGap:3,invert:false,connectors:true,values:'',valueStyle:'value',textSize:3.6},
 f:[['#','Structure'],['rows','Rows','n',[1,20,1]],['invert','Inverted','c'],['connectors','Connectors','c'],['#','Boxes'],['shape','Shape','s',SH],['boxW','Width','n',[2,40,.5],'mm'],['boxH','Height','n',[2,40,.5],'mm'],['gap','Gap','n',[0,20,.1],'mm'],['rowGap','Row gap','n',[-5,30,.1],'mm'],['#','Values'],['values','Values','t',null,'top to bottom, left to right. Cell syntax: 5 · ~5 faint · i:star icon · a:star accent icon · d:4 pips · * tint · # hatch · _ blank · 5|×2 corner tag'],['valueStyle','Style','s',['value','faint']],['textSize','Text size','n',[1,20,.1],'mm']],
 pre:[['Sum pyramid 4',{rows:4,connectors:true,invert:false,values:''}],['Skill tree 5',{rows:5,shape:'circle',boxW:8,boxH:8,rowGap:4,connectors:true,invert:true,values:''}],['Hex stack',{rows:5,shape:'hexagon',boxW:9,boxH:10,gap:.8,rowGap:-1.2,connectors:false,values:''}]]},
dial:{name:'Radial dial',cat:'Fields',ui:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5"/><path d="M12 2v5M22 12h-5M12 22v-5M2 12h5"/>',
 def:{segments:12,outer:26,inner:16,gap:1.2,start:-90,values:'1-12',highlight:'',textSize:4,center:'text',centerText:'TIME',centerGap:1.5,centerIcon:'clock',pointer:false},
 f:[['#','Ring'],['segments','Segments','n',[2,72,1]],['outer','Outer radius','n',[5,150,.5],'mm'],['inner','Inner radius','n',[1,149,.5],'mm'],['gap','Gap','n',[0,6,.1],'mm'],['start','Start angle','n',[-360,360,5],'°'],['#','Content'],['values','Values','t'],['highlight','Highlight segments','t',null,'e.g. 4,8,12 · positions take runs and steps: 3-9, 5-25/5, */5'],['textSize','Text size','n',[1,20,.1],'mm'],['#','Centre'],['center','Centre','s',['none','circle','text','icon']],['centerText','Centre text','t'],['centerIcon','Centre icon','icon'],['centerGap','Centre gap','n',[0,20,.1],'mm'],['pointer','Start pointer','c']],
 pre:[['Clock 1–12',{segments:12,values:'1-12',center:'text',centerText:'TIME',highlight:'',inner:16}],['Round tracker 8',{segments:8,values:'1-8',center:'icon',centerIcon:'reroll',highlight:'4,8',inner:14,outer:22}],['Score ring 0–49',{segments:50,values:'0-49',outer:45,inner:39,textSize:2.6,gap:0,center:'none',highlight:'1,11,21,31,41'}],['Blank wheel 6',{segments:6,values:'',center:'circle',gap:2,outer:22,inner:10}],['Progress clock, 4 segments',{segments:4,values:'',center:'none',gap:.8,outer:11,inner:1}],['Progress clock, 6 segments',{segments:6,values:'',center:'none',gap:.8,outer:13,inner:1}],['Progress clock, 8 segments',{segments:8,values:'',center:'none',gap:.8,outer:15,inner:1}]]},
grid:{name:'Grid field',cat:'Maps',ui:'<rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
 def:{links:'none',walls:'',kind:'square',cols:11,rows:11,cell:7,coords:true,coordsAt:'edges',numCols:'alpha',numRows:'num',numColStart:0,numRowStart:1,numZeros:1,numColDesc:false,numRowDesc:false,numOrder:'col',numSep:'',region:0,outer:0,mask:'',regionTint:false,values:'',content:'none',marked:'C2, H4, E8, I9',markStyle:'hatch',markIcon:'mountain',rowEnds:'',colEnds:'',endShape:'auto',exits:'',exitStyle:'arrow',zone:'',orient:'pointy'},
 f:[['#','Grid'],['kind','Kind','s',['square','hex']],['orient','Hex orientation','s',['pointy','flat']],['cols','Columns','n',[1,60,1]],['rows','Rows','n',[1,60,1]],['cell','Cell size','n',[2,40,.1],'mm'],['region','Heavy line every','n',[0,20,1],'square, no mask'],['outer','Outer weight ×','n',[0,5,.1],'0 = style'],
  ['#','Shape mask'],['regionTint','Tint regions','c'],['mask','Mask','ta',null,'One line per row. . or space = no cell · o = cell · # blocked · * highlight · letters = regions (heavy borders between them). Overrides columns and rows.'],
  ['#','Cell content'],['values','Cell values','ta',null,'Rows on lines, cells separated by spaces. Cell syntax: 5 · ~5 faint · i:star icon · a:star accent icon · d:4 pips · * tint · # hatch · _ blank · 5|×2 corner tag'],['coords','Coordinates','c'],['coordsAt','Show coordinates','s',[['edges','Along the edges'],['cells','In each cell']]],['#','Numbering'],['numCols','Columns as','s',[['num','Numbers'],['alpha','Letters (A–Z, AA, AB…)']]],['numRows','Rows as','s',[['num','Numbers'],['alpha','Letters (A–Z, AA, AB…)']]],['numColStart','First column','n',[0,99,1],'A is 0'],['numRowStart','First row','n',[0,99,1],'A is 0'],['numZeros','Minimum digits','n',[1,4,1]],['numColDesc','Columns count down','c'],['numRowDesc','Rows count down','c'],['numOrder','Reference order','s',[['col','Column first'],['row','Row first']]],['numSep','Separator','t',null,'between column and row; empty for 0412'],['content','Empty cells show','s',['none','dot','index','coord']],['marked','Pre-marked cells','t',null,'A1, C3…'],['markStyle','Mark style','s',['hatch','fill','cross','dot','star','icon']],['markIcon','Mark icon','icon'],
  ['#','Row & column ends'],['rowEnds','After each row','t',null,'comma list of tokens, e.g. a:coin,+1,_,*'],['colEnds','Below each column','t',null,'comma list of tokens'],['endShape','End slot shape','s',SH],
  ['#','Edges & zones'],['exits','Edge exits','t',null,'T2, L4:rail, B6:road, R3:star…'],['exitStyle','Default exit','s',['arrow','rail','road','dot']],['zone','Highlighted zone','t',null,'e.g. C3:E5'],['walls','Walls & doors','t',null,'cell + side (N E S W), e.g. C3E, D4S:door, B2N:open'],['links','Neighbour links','s',['none','guides','slots']]],
 pre:[['11×11 map',{kind:'square',cols:11,rows:11,cell:7,coords:true,region:0,content:'none',marked:'C2, H4, E8, I9',markStyle:'icon',markIcon:'mountain',mask:'',values:'',rowEnds:'',colEnds:'',exits:'',zone:''}],
  ['Bonus-edge 4×4 grid',{kind:'square',cols:4,rows:4,cell:9,coords:false,region:0,content:'none',marked:'',mask:'',values:'3 6 5 #\n2 1 # 5\n1 # 2 4\n# 3 4 6',rowEnds:'a:coin,+1,a:reroll,*',colEnds:'a:star,+2,a:drop,a:coin',endShape:'auto',exits:'',zone:''}],
  ['3×3 number card',{kind:'square',cols:3,rows:3,cell:11,coords:false,region:0,content:'none',marked:'',mask:'',values:'4 9 2\n3 5 7\n8 1 6',rowEnds:'a:bolt,a:star,3',colEnds:'a:moon,a:star,a:bolt',endShape:'rounded',exits:'',zone:''}],
  ['Route board 7×7 with exits',{kind:'square',cols:7,rows:7,cell:9,coords:false,region:0,content:'none',marked:'',mask:'',values:'',rowEnds:'',colEnds:'',exits:'T2:road,T4:rail,T6:road,L2:rail,L4:road,L6:rail,R2:rail,R4:road,R6:rail,B2:road,B4:rail,B6:road',zone:'C3:E5'}],
  ['Irregular island with regions',{kind:'square',coords:false,regionTint:true,cell:7,content:'none',marked:'',values:'',rowEnds:'',colEnds:'',exits:'',zone:'',mask:'...aaabb..\n..aaaabbb.\n.ccaa#bbb.\nccccaabbdd\ncc*ceeeddd\n.cceeeedd.\n..eeee*d..\n...ee.....'}],
  ['9×9 regions of 3',{kind:'square',cols:9,rows:9,cell:7,coords:false,region:3,content:'none',marked:'',mask:'',values:'',rowEnds:'',colEnds:'',exits:'',zone:''}],
  ['Hex flower',{kind:'hex',orient:'pointy',cell:10,coords:false,content:'none',marked:'',values:'',mask:'.oo.\noooo\n.o*o\n.oo.'}],
  ['Dungeon rooms with doors',{kind:'square',cols:9,rows:7,cell:7,coords:false,content:'none',marked:'',mask:'',values:'',rowEnds:'',colEnds:'',exits:'',zone:'',walls:'C1E,C2E,C3E:door,C4E,C5E,C6E,C7E,F1E,F2E:door,F3E,F4E,F5E,F6E,F7E,A4S,B4S,C4S:open,G3S,H3S:door,I3S',values:'_ _ _ _ _ _ _ _ _\n_ i:skull _ _ _ _ _ _ i:key\n_ _ _ _ i:potion _ _ _ _\n_ _ _ _ _ _ _ _ _\n_ _ _ _ _ _ _ i:skull _\n_ i:coin _ _ _ _ _ _ _\n_ _ _ _ _ _ _ _ i:crown'}],['Trail island (hex, linked spaces)',{kind:'hex',orient:'pointy',cols:8,rows:7,cell:9,coords:false,content:'none',marked:'',links:'guides',mask:'..xxxx..\n.xxxxxx.\nxxxxxxx\nxxxxxxxx\n.xxxxxxx\n.xxxxxx\n..xxxx..',values:'_ i:tree _ i:mountain _ _ _ _\n_ _ i:wave _ _ i:tree _ _\nA _ _ i:mountain _ _ B\n_ i:tree _ _ i:wave _ _ _\n_ _ i:mountain _ _ i:tree C _\n_ _ _ i:wave _ _ _\n_ _ D _ _ _ _ _',regionTint:false}],['Fence slots (square)',{kind:'square',cols:8,rows:6,cell:8,coords:false,content:'none',marked:'',links:'slots',mask:'',values:''}],['Hex districts',{kind:'hex',orient:'pointy',cell:9,coords:false,content:'none',marked:'',values:'',regionTint:true,mask:'aaabbb\naaabbbc\nddeeecc\ndddeecc\nfffegg\nfff.gg'}],['Hex 8×6 with coords',{kind:'hex',orient:'pointy',cols:8,rows:6,cell:9,coords:true,content:'coord',marked:'D3, F5',markStyle:'fill',mask:'',values:''}]]},
nodemap:{name:'Node map',cat:'Maps',ui:'<circle cx="12" cy="4" r="2.5"/><circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><circle cx="12" cy="20" r="2.5"/><path d="M11 6L6 10M13 6l5 4M6 14l5 4M18 14l-5 4"/>',
 def:{layers:'1,3,4,3,4,2,1',direction:'up',spacingX:16,spacingY:14,node:'auto',shapeMix:'',nodeSize:8,links:'adjacent',linkWeight:1,linkDash:false,labels:'none',specials:'1:flag, 18:skull, 8:coin, 12:star',specialFill:true},
 f:[['#','Structure'],['layers','Nodes per layer','t',null,'e.g. 1,3,4,3,1'],['direction','Direction','s',['up','down','right']],['spacingX','Node spacing','n',[4,60,.5],'mm'],['spacingY','Layer spacing','n',[4,60,.5],'mm'],['links','Links','s',['adjacent','all']],['linkWeight','Link weight ×','n',[.2,4,.1]],['linkDash','Dashed links','c'],['#','Nodes'],['node','Shape','s',SH],['shapeMix','Mixed shapes','t',null,'comma list, spread evenly: e.g. square,triangle,pentagon,circle'],['nodeSize','Size','n',[2,30,.5],'mm'],['labels','Labels','s',['none','index','letters']],['specials','Special nodes','t',null,'index:icon or text · positions take runs and steps: 3-9, 5-25/5, */5'],['specialFill','Tint specials','c']],
 pre:[['Branching path up',{layers:'1,3,4,3,4,2,1',direction:'up',links:'adjacent',node:'auto'}],['Left-to-right route',{layers:'1,2,3,2,3,2,1',direction:'right',links:'adjacent',node:'hexagon',labels:'index',specials:''}],['Full lattice',{layers:'3,3,3,3',links:'all',direction:'down',node:'square',labels:'letters',specials:''}],['Station network (mixed shapes)',{layers:'4,5,4,5,4',direction:'down',links:'adjacent',node:'circle',shapeMix:'square,triangle,pentagon,circle',specials:'7:star,12:star',nodeSize:6,spacingX:12,spacingY:12,specialFill:false}]]},
ladder:{name:'Scoring ladder',cat:'Scoring',ui:'<rect x="2" y="7" width="20" height="10"/><path d="M2 12h20M7 7v10M12 7v10M17 7v10"/>',
 def:{values:'1,3,6,10,15,21,28,36,45,55',headers:'Marks|Points',topRow:true,cellW:9,cellH:6.5,orient:'horizontal',size:3},
 f:[['#','Table'],['values','Point values','t'],['topRow','Count row','c'],['headers','Headers','t',null,'top|bottom'],['orient','Orientation','s',['horizontal','vertical']],['cellW','Cell width','n',[3,30,.5],'mm'],['cellH','Cell height','n',[3,30,.5],'mm'],['size','Text size','n',[1,10,.1],'mm']],
 pre:[['Triangular 1–55',{values:'1,3,6,10,15,21,28,36,45,55',topRow:true}],['Linear ×2',{values:'2,4,6,8,10,12,14,16,18,20',topRow:true}],['Escalating 0–50',{values:'0,1,3,6,10,15,20,30,40,50',topRow:true}],['Vertical table',{values:'1,3,6,10,15,21',orient:'vertical',topRow:true,cellW:12,cellH:6}],['Points strip only',{values:'−2,−1,0,1,2,3,5,8',topRow:false,headers:'|Points'}]]},
summary:{name:'Score summary',cat:'Scoring',ui:'<rect x="1" y="8" width="5" height="8"/><rect x="9" y="8" width="5" height="8"/><rect x="17" y="6" width="6" height="12"/>',
 def:{labels:'Red,Yellow,Green,Blue',palette:'',op:'+',boxW:14,boxH:11,totalScale:1.5,swatch:'tab',penalty:true,penaltyLabel:'Misses',totalLabel:'Total',size:2.8},
 f:[['#','Areas'],['labels','Labels','t',null,'comma separated'],['palette','Palette','t',null,'empty = game style areas; or hex list'],['op','Operator','s',['+','×','−']],['swatch','Swatch','s',['tab','bar','dot','none']],['#','Boxes'],['boxW','Width','n',[4,40,.5],'mm'],['boxH','Height','n',[4,40,.5],'mm'],['totalScale','Total box ×','n',[1,3,.1]],['penalty','Penalty box','c'],['penaltyLabel','Penalty label','t'],['totalLabel','Total label','t'],['size','Label size','n',[1,10,.1],'mm']],
 pre:[['4 colours + penalty',{labels:'Red,Yellow,Green,Blue',swatch:'tab',penalty:true}],['3 areas, bars',{labels:'Fields,Forest,Water',palette:'',swatch:'bar',penalty:false}],['Rounds sum',{labels:'I,II,III,IV',palette:'',op:'+',swatch:'dot',penalty:false,totalLabel:'Score'}]]},
dieFace:{name:'Die face',cat:'Components',ui:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="16" cy="16" r="1.4"/>',
 def:{shape:'rounded',size:14,value:'5',mode:'pips'},
 f:[['shape','Shape','s',['square','rounded','circle','hexagon','octagon']],['size','Size','n',[4,60,.5],'mm'],['value','Face','t',null,'1–6 pips · n:12 number · i:star icon · r:curve route · s:8/4 split'],['mode','Digits as','s',['pips','number']]],
 pre:[['Pip 5',{value:'5',mode:'pips'}],['Number 12',{value:'n:12',mode:'number'}],['Icon face',{value:'i:skull'}],['Blank',{value:'-'}],['Route face',{value:'r:curve',shape:'rounded'}]]},
dieNet:{name:'Die net (d6)',cat:'Components',ui:'<path d="M8 2h8v6h6v8h-6v6H8v-6H2V8h6z"/>',
 def:{size:16,faces:'1,2,3,5,4,6',mode:'pips',tabs:true,folds:true,dieColor:'ink'},
 f:[['size','Face size','n',[6,60,.5],'mm'],['faces','Faces','t',null,'in order top, left, front, right, back, bottom (opposite faces: top–bottom, left–right, front–back; a standard d6 sums each pair to 7) · 1–6 · n:7 · i:icon · r:curve route · -'],['mode','Digits as','s',['pips','number']],['tabs','Glue tabs','c'],['folds','Fold lines','c'],DIE_FIELD],
 pre:[['Standard d6',{faces:'1,2,3,5,4,6',mode:'pips'}],['Custom spread',{faces:'1,2,2,3,3,i:cross',mode:'pips'}],['Resource die',{faces:'i:coin,i:tree,i:mountain,i:drop,i:star,-'}],['Number die',{faces:'n:0,n:1,n:2,n:4,n:3,n:5',mode:'number'}],['Route die (rails & roads)',{faces:'r:straight,r:curve,r:tee,r:roadStraight,r:roadCurve,r:roadTee',size:16}],['Junction die',{faces:'r:station,r:stationCurve,r:overpass,r:station,r:stationCurve,r:overpass',size:16}]]},
card:{name:'Card frame',cat:'Components',ui:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M7 5h10M7 15h10v5H7z"/>',
 def:{orWord:'or',deck:'',artMode:'placeholder',artImage:'',artFit:'cover',artFocus:'center',treatment:'asis',artPattern:'##.\\n.##',artIcon:'star',artValue:'5',artIcons:'',textBody:'',textSize:2.4,coinIcon:'coin',format:'poker',w:63,h:88,bleed:3,bleedFill:false,cutMarks:true,cutLine:true,cornerR:3,inset:2.5,title:true,titleText:'CARD TITLE',titleH:7,titleFill:true,cost:true,costText:'3',artBox:true,textBox:true,textRatio:.33,ruled:false,cornerIcon:'star',safe:false,safeMargin:3},
 f:[['#','Format'],['format','Size','size','card'],['w','Custom width','n',[20,300,.5],'mm'],['h','Custom height','n',[20,300,.5],'mm'],['cornerR','Corner radius','n',[0,8,.1],'mm'],
  ['#','Print'],['bleed','Bleed','n',[0,6,.5],'mm'],['bleedFill','Full-bleed accent','c'],['cutMarks','Crop marks','c'],['cutLine','Dashed cut line','c'],['safe','Safe-area guide','c'],['safeMargin','Safe margin','n',[0,10,.5],'mm'],
  ['#','Layout'],['inset','Frame inset','n',[0,10,.1],'mm'],['title','Title bar','c'],['titleText','Title','t'],['titleH','Title height','n',[3,20,.5],'mm'],['titleFill','Filled title','c'],['cost','Cost badge','c'],['costText','Cost','t'],['artBox','Art placeholder','c'],['textBox','Text box','c'],['textRatio','Text box share','n',[.1,.8,.01]],['ruled','Ruled text box','c'],['cornerIcon','Corner icon','iconn'],['deck','Deck code','t',null,'printed small in the corner; cards with the same code get the same back'],['#','Content'],['artMode','Art area','s',['placeholder','image','shape','icon','value','none']],['artImage','Art image','t',null,'image file name from the project library, an icon name, or a {column}'],['artFit','Art fit','s',[['cover','Fill (crop)'],['contain','Fit whole'],['stretch','Stretch']]],['artFocus','Crop focus','s',['center','top','bottom','left','right']],['treatment','Art inks','s',[['asis','As supplied'],['ink','Ink duotone'],['plates','Style plates']]],['orWord','Between shapes','t',null,'word printed between alternatives, e.g. or · o · ou'],['artPattern','Shape pattern','t',null,'rows with \\n, # filled, @ coin, . empty; | for an OR choice'],['artIcon','Art icon','icon'],['coinIcon','Coin icon','icon'],['artValue','Art value','t'],['artIcons','Terrain icons','t',null,'comma list under the art; cell syntax, e.g. tree, wave, a:coin, 2'],['textBody','Card text','ta'],['textSize','Text size','n',[1,6,.1],'mm']],
 pre:[['Card back',{format:'poker',title:false,cost:false,artMode:'icon',artIcon:'star',artIcons:'',textBox:false,cornerIcon:'none',cutMarks:false}],['Explore card (shape + terrain)',{format:'poker',title:true,titleText:'FARMLAND',cost:true,costText:'1',artMode:'shape',artPattern:'@#\\n.#|###',artIcons:'wheat,tree',textBox:false,cornerIcon:'none',cutMarks:true}],['Objective card',{format:'poker',deck:'OBJ',titleText:'SENTINEL WOOD',cost:false,artMode:'shape',artPattern:'#..\\n##.\\n.##',artIcons:'',textBox:true,textRatio:.3,textBody:'Earn one star for each forest space adjacent to the edge of the map.',cornerIcon:'star'}],['Certificate (landscape)',{format:'custom',w:88,h:63,titleText:'COMPANY NAME',titleH:8,cost:false,artMode:'value',artValue:'20%',artBox:false,textBox:true,textRatio:.26,textBody:'Two shares. Par value 100.',cornerIcon:'none',deck:''}],['Event card',{format:'poker',titleText:'STORM',cost:true,costText:'2',artMode:'icon',artIcon:'cloud',textBox:true,textRatio:.32,textBody:'Every player crosses off one box in their harbour.',cornerIcon:'none'}],['Poker card',{format:'poker',title:true,cost:true,artBox:true,textBox:true,bleedFill:false}],['Mini objective card',{format:'mini',title:true,cost:false,artBox:false,textBox:true,textRatio:.55,ruled:true,titleH:6}],['Tarot event',{format:'tarot',title:true,cost:false,artBox:true,textBox:true,textRatio:.3}],['Full-bleed back',{format:'poker',title:false,cost:false,artBox:false,textBox:false,bleedFill:true,cornerIcon:'none'}]]},
icon:{name:'Icon',cat:'Graphics',ui:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 def:{icon:'star',size:8,mode:'style',color:'ink',badge:'none',badgeFill:'paper'},
 f:[['icon','Icon','icon'],['size','Size','n',[2,80,.5],'mm'],['mode','Drawing','s',['style','filled','outline']],['color','Colour','s',['ink','accent','paper']],['#','Badge'],['badge','Badge','s',['none','auto',...SHAPES]],['badgeFill','Badge fill','s',['paper','accent','ink','theme']]],
 pre:[['Coin',{icon:'coin',color:'accent',badge:'none'}],['Skull in circle',{icon:'skull',color:'paper',badge:'circle',badgeFill:'ink'}],['Reroll badge',{icon:'reroll',color:'ink',badge:'rounded',badgeFill:'theme'}],['Star in shield',{icon:'star',color:'paper',badge:'shield',badgeFill:'accent'}]]},
arrow:{name:'Arrow',cat:'Graphics',ui:'<path d="M3 12h16M14 7l5 5-5 5"/>',
 def:{kind:'straight',length:30,offset:0,weight:1.5,head:'triangle',tail:'none',headScale:1,dash:false,color:'ink'},
 f:[['kind','Kind','s',['straight','elbow','curve']],['length','Length','n',[2,300,.5],'mm'],['offset','Vertical offset','n',[-200,200,.5],'mm'],['weight','Weight ×','n',[.3,8,.1]],['head','Head','s',['triangle','open','dot','bar','none']],['tail','Tail','s',['none','triangle','open','dot','bar']],['headScale','Head size ×','n',[.3,4,.1]],['dash','Dashed','c'],['color','Colour','s',['ink','accent']]],
 pre:[['Straight',{kind:'straight',offset:0,head:'triangle',tail:'none'}],['Elbow down',{kind:'elbow',offset:12,head:'triangle'}],['Curve',{kind:'curve',offset:-12,head:'open',dash:true}],['Double-ended',{kind:'straight',offset:0,head:'triangle',tail:'triangle'}]]},
banner:{name:'Label tab',cat:'Layout',ui:'<path d="M2 7h15l5 5-5 5H2z"/>',def:{text:'ROUND',iconPos:'none',icon:'star',shape:'auto',w:0,h:8,size:3.6,pad:3,filled:true},
 f:[['text','Text','t'],['shape','Style','s',['auto',...TABS]],['iconPos','Icon','s',['none','left','right']],['icon','Icon glyph','icon'],['filled','Filled','c'],['h','Height','n',[3,40,.5],'mm'],['w','Width','n',[0,200,.5],'0 = auto'],['pad','Padding','n',[0,20,.1],'mm'],['size','Text size','n',[1,20,.1],'mm']],
 pre:[['Section tab',{text:'ROUND',shape:'auto',filled:true}],['Ribbon heading',{text:'SCORING',shape:'ribbon',filled:true,h:9}],['Outline pill',{text:'BONUS',shape:'pill',filled:false}],['Arrow marker',{text:'START',shape:'arrow',filled:true}],['Resource label',{text:'Wood',iconPos:'left',icon:'log',shape:'pill',filled:true}],['Phase heading with icon',{text:'Harvest',iconPos:'left',icon:'wheat',shape:'ribbon',h:9}]]},
table:{name:'Table',cat:'Layout',ui:'<rect x="2" y="4" width="20" height="16"/><path d="M2 9h20M8 4v16M14 4v16M2 14.5h20"/>',
 def:{cols:'1,2,3,4,5,6,7,Total',rows:'Networks,Longest rail,Longest road,Centre,Errors,Total',corner:'Round',cells:'',colW:'10',rowH:7,firstW:0,header:true,headerFill:true,zebra:false,totalRow:true,totalCol:true,outer:0,size:2.8},
 f:[['#','Structure'],['cols','Columns','t',null,'comma list'],['rows','Row labels','t',null,'comma list; leave empty for none'],['corner','Corner label','t'],['header','Header row','c'],['headerFill','Tint header','c'],['zebra','Zebra rows','c'],['totalRow','Total row','c'],['totalCol','Total column','c'],
  ['#','Sizes'],['colW','Column widths','t',null,'mm; one value, or one per column e.g. 9,60'],['rowH','Row height','n',[3,30,.5],'mm'],['firstW','Label column','n',[0,120,.5],'0 = auto'],['outer','Outer weight ×','n',[0,5,.1],'0 = style'],['size','Text size','n',[0,10,.1],'0 = auto'],
  ['#','Cells'],['cells','Cell content','ta',null,'Rows on lines, cells separated by spaces. GRAMMAR']],
 pre:[['Combat results (odds × d6)',{cols:'d6,1–3,1–2,1–1,2–1,3–1,4–1,5–1,6–1',rows:'',corner:'',cells:'d:1 AE AE AR AR DR DR DE DE\nd:2 AE AR AR DR DR DE DE DE\nd:3 AR AR DR DR EX DE DE DE\nd:4 AR DR DR EX DE DE DE DE\nd:5 DR DR EX DE DE DE DE DE\nd:6 DR EX DE DE DE DE DE DE',colW:'8',rowH:7,firstW:0,header:true,headerFill:true,zebra:true,totalRow:false,totalCol:false,size:2.6}],
  ['Terrain effects (TEC)',{cols:',Terrain,Move,Combat',rows:'',corner:'',cells:'t:clear | Clear | 1 | —\nt:forest | Forest | 2 | 1L\nt:hills | Hills | 2 | 1L\nt:mountain | Mountain | 3 | 2L\nt:marsh | Marsh | 3 | 1L\nt:town | Town | 1 | 1L\nt:city | City | 1 | 2L\nh:river | River hexside | +1 | 1L\nh:road | Road | ½ | —',colW:'9,28,14,14',rowH:9,firstW:0,header:true,headerFill:true,zebra:false,totalRow:false,totalCol:false,size:2.6}],
  ['Category × round score',{cols:'1,2,3,4,5,6,7,Total',rows:'Networks,Longest rail,Longest road,Centre,Errors,Total',corner:'Round',cells:'',colW:10,firstW:0,totalRow:true,totalCol:true,header:true}],
  ['Player score pad',{cols:'1,2,3,4,5,Total',rows:'_____,_____,_____,_____,_____',corner:'Player',cells:'',colW:12,firstW:30,totalRow:false,totalCol:true,header:true,zebra:true}],
  ['Solo ranking',{cols:'Score,Rank',rows:'',corner:'',cells:'0–44 | Unlucky\n45–59 | Getting there\n60–64 | Skilled\n65–69 | Expert\n70+ | Legend',colW:'18,40',rowH:7,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false,zebra:true}],['d6 lookup with effects',{cols:'Roll,Effect',rows:'',corner:'',cells:'d:1 | Gain a wood\nd:2 | Gain a stone\nd:3 | Move one space\nd:4 | Build a fence\nd:5 | Cross a bonus box\nd:6 | Any of the above',colW:'9,52',rowH:8,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false,zebra:true}],['d6 lookup table',{cols:'Roll,Effect',rows:'',corner:'',cells:'d:1\nd:2\nd:3\nd:4\nd:5\nd:6',colW:'9,60',rowH:8,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false,zebra:true}],
  ['Random table, d20',{cols:'d20,Result',rows:'',corner:'',cells:'1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11\n12\n13\n14\n15\n16\n17\n18\n19\n20',colW:'11,75',rowH:7,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false,zebra:true}],['Gear and slots',{cols:'Gear,Slots',rows:'',corner:'',cells:'_\n_\n_\n_\n_\n_\n_\n_',colW:'52,14',rowH:7,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false}],['Foes in a fight',{cols:'Foe,Armour,Hit points,Notes',rows:'',corner:'',cells:'_\n_\n_\n_\n_\n_',colW:'34,18,34,44',rowH:9,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false}],
  ['Objective checklist',{cols:'Done,Points',rows:'Complete a row,Fill a column,Lock two colours,No misses',corner:'Objective',cells:'_ ~3\n_ ~5\n_ ~8\n_ ~10',colW:14,firstW:42,totalRow:false,totalCol:false,header:true}],
  ['Estate value columns',{cols:'1,2,3,4,5,6',rows:'',corner:'',cells:'~1 ~2 ~3 ~4 ~5 ~6\n~3 ~4 ~5 ~6 ~7 ~8\n~4 ~5 ~6 ~7 ~8 ~10\n~5 ~6 ~7 ~8 ~10 ~12',colW:9,rowH:7,firstW:0,header:true,headerFill:true,totalRow:false,totalCol:false}]]},
dots:{name:'Dot lattice',cat:'Maps',ui:'<circle cx="5" cy="5" r="1.5"/><circle cx="12" cy="5" r="1.5"/><circle cx="19" cy="5" r="1.5"/><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/><circle cx="5" cy="19" r="1.5"/><circle cx="12" cy="19" r="1.5"/><circle cx="19" cy="19" r="1.5"/><path d="M5 5h7v7"/>',
 def:{kind:'square',cols:9,rows:7,spacing:8,dot:1.3,style:'dot',frame:true,segments:'',segWeight:1.4,specials:'1:a:house, 63:a:flag, 23:a:tree, 41:a:mountain, 31:*',specialShape:'auto',labels:false},
 f:[['#','Lattice'],['kind','Kind','s',['square','triangle']],['cols','Columns','n',[1,60,1]],['rows','Rows','n',[1,60,1]],['spacing','Spacing','n',[2,40,.5],'mm'],['dot','Dot size','n',[.3,6,.1],'mm'],['style','Dot style','s',['dot','ring','cross']],['frame','Frame','c'],['labels','Number dots','c'],
  ['#','Printed content'],['specials','Special points','t',null,'index:token, e.g. 1:a:house, 20:* · positions take runs and steps: 3-9, 5-25/5, */5'],['specialShape','Special shape','s',SH],['segments','Pre-drawn segments','t',null,'pairs like 1-2 2-11'],['segWeight','Segment weight','n',[.5,4,.1],'× stroke']],
 pre:[['Route lattice with towns',{kind:'square',cols:9,rows:7,specials:'1:a:house, 63:a:flag, 23:a:tree, 41:a:mountain, 31:*',segments:'',labels:false,style:'dot'}],['Triangle lattice',{kind:'triangle',cols:10,rows:8,specials:'',segments:'',style:'dot',labels:false}],['Numbered connect-the-dots',{kind:'square',cols:6,rows:5,spacing:10,specials:'',labels:true,style:'ring',segments:''}],['Pre-drawn network',{kind:'square',cols:7,rows:5,specials:'1:a:flag,35:a:star',segments:'1-2 2-3 3-10 10-17 17-24',style:'dot',labels:false}]]},
shape:{name:'Shape pattern',cat:'Components',ui:'<path d="M3 3h12v6h6v6h-6v6H9v-6H3z"/>',
 def:{pattern:'##.\n.##\n.#.',cell:7,fillMode:'tint',inner:true,outer:1.8,icon:'star'},
 f:[['pattern','Pattern','ta',null,'# filled · X solid ink · o empty · a–e shades · @ icon · digits printed · . nothing'],['cell','Cell size','n',[2,40,.5],'mm'],['fillMode','# fill','s',['tint','solid','theme']],['inner','Inner lines','c'],['outer','Outline weight ×','n',[.5,5,.1]],['icon','@ icon','icon']],
 pre:[['Pentomino',{pattern:'##.\n.##\n.#.',fillMode:'tint'}],['Objective pattern',{pattern:'X.X\n.X.\nX.X',fillMode:'tint'}],['Tetromino with icon',{pattern:'#@#\n.#.',fillMode:'tint',icon:'coin'}],['Shaded patch',{pattern:'aab\nacb\nccb',fillMode:'tint'}],['Empty silhouette',{pattern:'oooo\noo..\no...',inner:true}]]},
panel:{name:'Panel',cat:'Layout',ui:'<rect x="2.5" y="6" width="19" height="15" rx="1"/><path d="M5 3.5h8v3H5z"/>',
 def:{w:120,h:60,title:'Harvest',titleMode:'auto',titleSize:3.2,skin:'auto',fill:'surface'},
 f:[['#','Panel'],['w','Width','n',[10,400,.5],'mm'],['h','Height','n',[10,400,.5],'mm'],['skin','Frame skin','s',['auto',...FRAME_SKINS]],['fill','Fill','s',['surface','paper','tint','none']],['#','Title'],['title','Title','t'],['titleMode','Title style','s',['auto','tab','band','inline','rules','none']],['titleSize','Title size','n',[1.5,12,.1],'mm']],
 pre:[['Section panel',{w:120,h:60,title:'Harvest',titleMode:'auto',skin:'auto'}],['Wide header band',{w:186,h:40,title:'Round track',titleMode:'band'}],['Untitled frame',{w:90,h:50,title:'',skin:'auto'}],['Tinted callout',{w:80,h:30,title:'Bonus',fill:'tint',titleMode:'inline'}]]},
divider:{name:'Divider',cat:'Layout',ui:'<path d="M2 12h7M15 12h7"/><path d="M12 9l3 3-3 3-3-3z"/>',
 def:{kind:'auto',length:80,height:4,weight:1,color:'accent'},
 f:[['kind','Kind','s',['auto',...DIVIDERS]],['length','Length','n',[5,400,.5],'mm'],['height','Height','n',[1,20,.1],'mm'],['weight','Weight ×','n',[.3,5,.1]],['color','Colour','s',['accent','ink']]],
 pre:[['Style divider',{kind:'auto'}],['Flourish',{kind:'flourish'}],['Diamond rule',{kind:'diamond'}],['Wave',{kind:'wave'}],['Leader dots',{kind:'leader'}],['Chain',{kind:'chain'}]]},
backdrop:{name:'Page texture',cat:'Layout',ui:'<rect x="3" y="2" width="18" height="20" rx="1"/><path d="M6 6h.01M10 9h.01M7 13h.01M14 6h.01M16 12h.01M11 17h.01M17 18h.01"/>',
 def:{kind:'auto',w:210,h:297,intensity:1},
 f:[['kind','Texture','s',['auto',...PAGES]],['w','Width','n',[10,600,.5],'mm'],['h','Height','n',[10,600,.5],'mm'],['intensity','Intensity','n',[0,3,.05]]],
 pre:[['A4 style page',{kind:'auto',w:210,h:297}],['Letter style page',{kind:'auto',w:215.9,h:279.4}],['Poker card back',{kind:'auto',w:63,h:88}],['Parchment',{kind:'parchment'}],['Blueprint',{kind:'blueprint'}],['Halftone fade',{kind:'halftone'}]]},
column:{name:'Column track',cat:'Fields',ui:'<rect x="8" y="2" width="8" height="5"/><rect x="8" y="9" width="8" height="5"/><rect x="8" y="16" width="8" height="5"/><path d="M19 6l-2-2-2 2"/>',
 def:{labels:'Builders',tones:'',count:8,values:'',shape:'auto',boxW:9,boxH:7,gap:1.2,colGap:4,direction:'up',arrow:true,valueStyle:'value',textSize:0,marks:'2:+1,4:i:coin,6:*,7:+2',bonusSide:'right',groupEvery:0,container:'auto',labelPos:'bottom',labelSize:2.4},
 f:[['#','Columns'],['labels','Column labels','t',null,'comma list; one column each'],['tones','Column tones','t',null,'1-6 per column, e.g. 1,2,3'],['count','Boxes per column','n',[1,60,1]],['direction','Fill direction','s',['up','down']],['arrow','Direction arrow','c'],['colGap','Column gap','n',[0,40,.5],'mm'],
  ['#','Boxes'],['shape','Shape','s',SH],['boxW','Width','n',[2,40,.5],'mm'],['boxH','Height','n',[2,40,.5],'mm'],['gap','Gap','n',[0,20,.1],'mm'],['values','Values','t',null,'bottom to top for up; cell syntax'],['valueStyle','Plain values as','s',['value','faint','corner']],['textSize','Text size','n',[0,20,.1],'0 = auto'],['groupEvery','Divider every','n',[0,30,1]],
  ['#','Bonuses'],['marks','Per-box bonuses','t',null,'box:token — +1, i:coin, a:star, *, text · positions take runs and steps: 3-9, 5-25/5, */5'],['bonusSide','Bonus side','s',['right','left']],['#','Look'],['container','Container','s',['auto','band','frame','none']],['labelPos','Label','s',['bottom','top']],['labelSize','Label size','n',[1,8,.1],'mm']],
 pre:[['Citizen track',{labels:'Builders',count:8,marks:'2:+1,4:i:coin,6:*,7:+2'}],['Four citizen tracks',{labels:'Builders,Soldiers,Servants,Patrons',tones:'1,2,3,4',count:8,marks:'3:+1,6:+2'}],['Altitude 1–10',{labels:'Altitude',count:10,values:'1-10',marks:'4:i:flag,9:i:star',boxW:10,boxH:6}],['Thermometer',{labels:'Heat',count:12,shape:'circle',boxW:6,boxH:6,gap:.8,values:'',marks:'5:i:fire,11:i:skull',arrow:true}],['Descending supply',{labels:'Supply',direction:'down',count:6,values:'6-1',marks:'',arrow:true}]]},
route:{name:'Route tile',cat:'Components',ui:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M9 6h6M9 10h6M9 14h6M9 18h6"/>',
 def:{kind:'straight',sides:'-R-R',station:false,overpass:false,rotate:0,size:12,frame:'auto',roadFill:'paper',centre:false,stop:'none',slots:1,revenue:''},
 f:[['kind','Route','s',['straight','curve','tee','cross','dead','station','stationCurve','overpass','roadStraight','roadCurve','roadTee','river','custom']],['sides','Sides N,E,S,W','t',null,'custom only: R rail · H road · W river · - none, e.g. -RHR'],['station','Station (custom)','c'],['overpass','Overpass (custom)','c'],['rotate','Rotate','s',['0','90','180','270']],['size','Size','n',[4,60,.5],'mm'],['frame','Frame','s',['auto','rounded','square','circle','none']],['roadFill','Road fill','s',['paper','tint']],['centre','Centre dot','c'],['stop','Stop','s',[['none','None'],['town','Town'],['city','City']]],['slots','City spaces','n',[1,4,1]],['revenue','Value','t',null,'printed in a circle']],
 pre:[['Rail straight',{kind:'straight'}],['Rail curve',{kind:'curve'}],['Rail T-junction',{kind:'tee'}],['Road straight',{kind:'roadStraight'}],['Road curve',{kind:'roadCurve'}],['Road T-junction',{kind:'roadTee'}],['Station',{kind:'station'}],['Curved station',{kind:'stationCurve'}],['Overpass',{kind:'overpass'}],['River',{kind:'river'}],['Dead end',{kind:'dead'}],['Mixed custom (-RHR)',{kind:'custom',sides:'HRHR',station:true}],['City on rail',{kind:'custom',sides:'RRR-',stop:'city',revenue:'20'}],['Town on rail',{kind:'straight',stop:'town',revenue:'10'}]]},
legend:{name:'Legend / key',cat:'Layout',ui:'<rect x="3" y="4" width="5" height="5"/><rect x="3" y="14" width="5" height="5"/><path d="M11 6.5h10M11 16.5h8"/>',
 def:{items:'i:coin = 1 point per coin\na:star = Bonus action\ns:8/4 = First / later players\n# = Blocked space',size:2.6,tokenSize:6,tokenShape:'auto',separator:'equals',rowGap:1.4,columns:1,colGap:6,textWidth:0},
 f:[['items','Rows','ta',null,'one per line: token = text. Tokens use the cell syntax'],['columns','Columns','n',[1,4,1]],['size','Text size','n',[1,10,.1],'mm'],['tokenSize','Token size','n',[2,20,.5],'mm'],['tokenShape','Token shape','s',['auto',...SHAPES,'none']],['separator','Separator','s',['equals','arrow','none']],['rowGap','Row gap','n',[0,10,.1],'mm'],['colGap','Column gap','n',[0,30,.5],'mm'],['textWidth','Max text width','n',[0,200,1],'0 = none']],
 pre:[['Icon key',{}],['Two-column key',{columns:2,items:'i:tree = Forest\ni:drop = Water\ni:house = Village\ni:wheat = Farm\ni:skull = Monster\ni:mountain = Mountain'}],['Point values',{items:'1 = per crossed box\n3 = per completed row\n5 = per completed column\ns:8/4 = city plans',separator:'arrow',tokenShape:'circle'}]]},
seasons:{name:'Season scores',cat:'Scoring',ui:'<rect x="2" y="9" width="4" height="6"/><rect x="8" y="9" width="4" height="6"/><rect x="15" y="8" width="7" height="8"/><path d="M2 5h10"/>',
 def:{groups:'Spring,Summer,Autumn,Winter',tones:'3,2,6,4',slots:'A,B,a:coin,i:skull',ops:'+,+,−',boxW:9,boxH:9,groupGap:4,size:2.6,grand:true,grandLabel:'Total'},
 f:[['#','Groups'],['groups','Groups','t',null,'comma list, e.g. seasons or rounds'],['tones','Group tones','t',null,'1-6, ink or accent per group'],['#','Slots'],['slots','Slots','t',null,'comma list: letters or icons (a:coin)'],['ops','Operators','t',null,'between slots: +, −, ×'],['boxW','Box width','n',[3,40,.5],'mm'],['boxH','Box height','n',[3,40,.5],'mm'],['groupGap','Group gap','n',[0,30,.5],'mm'],['size','Label size','n',[1,8,.1],'mm'],['grand','Grand total','c'],['grandLabel','Grand total label','t']],
 pre:[['Four seasons',{}],['Three rounds',{groups:'Round 1,Round 2,Round 3',tones:'accent,accent,accent',slots:'a:star,i:coin',ops:'+',grand:true}],['Edict pairs',{groups:'Spring,Summer,Autumn,Winter',slots:'A,B,a:coin,i:skull',ops:'+,+,−',boxW:8,boxH:8}]]},
field:{name:'Write-in field',cat:'Fields',ui:'<path d="M3 9h4M9 10h12M3 17h4M9 18h12"/>',
 def:{labels:'Cartographer\nTitle',size:2.6,width:70,lineGap:8,lineStyle:'line',labelPos:'left',labelTone:'ink',combs:0},
 f:[['labels','Fields','ta',null,'one label per line; _ for a line without one'],['width','Width','n',[10,300,1],'mm'],['lineGap','Line height','n',[2,40,.5],'mm'],['lineStyle','Writing area','s',['line','heavy','dotted','box']],['combs','Letter combs (box)','n',[0,30,1]],['labelPos','Label','s',['left','above']],['labelTone','Label colour','s',['ink','accent']],['size','Label size','n',[1,10,.1],'mm']],
 pre:[['Name and title',{}],['Player name box',{labels:'Player',lineStyle:'box',lineGap:8,width:60}],['Character name, class, level',{labels:'Name\nClass\nLevel'}],['Notes lines',{labels:'Notes\n_\n_',labelPos:'left',lineStyle:'dotted',width:80}],['Initials combs',{labels:'Initials',lineStyle:'box',combs:3,width:30,lineGap:7}]]},
checklist:{name:'Checklist',cat:'Scoring',ui:'<rect x="3" y="4" width="5" height="5"/><rect x="3" y="14" width="5" height="5"/><path d="M11 7h7M11 17h7"/>',
 def:{items:'Complete a row | 3\nFill every corner | 5\nSurround a mountain | 2\nConnect two exits | 4',size:2.6,boxSize:5,boxShape:'auto',rowGap:1.6,width:0,leader:true,pointsStyle:'box'},
 f:[['items','Rows','ta',null,'one per line: text | points (points optional, cell syntax)'],['width','Width','n',[0,300,1],'0 = fit'],['size','Text size','n',[1,10,.1],'mm'],['boxSize','Box size','n',[2,20,.5],'mm'],['boxShape','Box shape','s',SH],['rowGap','Row gap','n',[0,10,.1],'mm'],['leader','Dotted leader','c'],['pointsStyle','Points as','s',['box','badge']]],
 pre:[['Objectives',{}],['Achievements (badges)',{pointsStyle:'badge',boxShape:'circle'}],['Conditions',{items:'Tired\nHungry\nScared\nHurt\nPoisoned',leader:false}],['Plain to-do',{items:'Draw a forest\nDraw a village\nDraw a lake',leader:false}]]},
tiers:{name:'Tiers',cat:'Scoring',ui:'<rect x="2" y="15" width="5" height="6"/><rect x="9.5" y="10" width="5" height="11"/><rect x="17" y="4" width="5" height="17"/>',
 def:{style:'stairs',thresholds:'2+,4+,6+,8+',rewards:'1,3,6,10',stepW:10,gap:1.2,minH:7,maxH:16,size:3.6,fill:true},
 f:[['style','Style','s',['stairs','chevron','podium','bars']],['thresholds','Tier labels','t',null,'comma list: 3+, 5+, 1st…'],['rewards','Tier values','t',null,'comma list; cell syntax (a:coin, 5|×2…)'],['stepW','Step width','n',[4,40,.5],'mm'],['gap','Gap','n',[0,10,.1],'mm'],['minH','Lowest step','n',[3,40,.5],'mm'],['maxH','Highest step','n',[3,60,.5],'mm'],['size','Value size','n',[1,12,.1],'mm'],['fill','Graded tint','c']],
 pre:[['Set collection stairs',{}],['Majority podium',{style:'podium',thresholds:'1st,2nd,3rd',rewards:'8,5,2',stepW:11,minH:6,maxH:13}],['Escalating chevrons',{style:'chevron',thresholds:'3+,5+,7+,9+',rewards:'2,5,9,a:star',stepW:14,maxH:11}],['Bonus bars',{style:'bars',thresholds:'1 set,2 sets,3 sets',rewards:'3,8,15',stepW:12,minH:7}]]},
steps:{name:'Turn steps',cat:'Layout',ui:'<circle cx="5" cy="6" r="3"/><path d="M11 6h10M11 10h7"/><circle cx="5" cy="17" r="3"/><path d="M11 17h10"/>',
 def:{items:'Roll | Roll all six dice.\nChoose | Pick one die and mark it in its colour area.\nShare | Pass the unused dice to the other players.',layout:'column',numbering:'numbers',icons:'die,check,person',stepW:62,gap:3,badge:6,size:2.4},
 f:[['items','Steps','ta',null,'one per line: Title | description'],['layout','Layout','s',['column','row']],['numbering','Markers','s',['numbers','letters','icons']],['icons','Icons','t',null,'comma list, when markers are icons'],['stepW','Step width','n',[20,200,1],'mm'],['gap','Gap','n',[0,20,.5],'mm'],['badge','Marker size','n',[3,20,.5],'mm'],['size','Text size','n',[1,8,.1],'mm']],
 pre:[['Turn order',{}],['Phase row',{layout:'row',stepW:34,items:'Flip | Reveal the top card.\nDraw | Everyone draws the shape.\nCheck | Season over? Score it.'}],['Icon steps',{numbering:'icons',icons:'die,hourglass,crown',items:'Roll\nWait\nScore',stepW:40,layout:'row'}]]},
image:{name:'Image',cat:'Graphics',ui:'<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="M3 18l6-5 4 3 3-2 5 4"/>',
 def:{tone:'accent',src:'',w:30,h:30,fit:'contain',shape:'square',focus:'center',treatment:'asis',tint:'ink',frame:false},
 f:[['src','Image','t',null,'file name from the project image library, an icon name (sword, i:sword), or a {column} in a data merge'],['w','Width','n',[2,400,.5],'mm'],['h','Height','n',[2,400,.5],'mm'],['fit','Fit','s',[['contain','Fit whole'],['cover','Fill (crop)'],['stretch','Stretch']]],['focus','Crop focus','s',['center','top','bottom','left','right']],['shape','Clip shape','s',SH.filter(x=>x!=='auto')],['treatment','Inks','s',[['asis','As supplied'],['ink','Ink duotone'],['plates','Style plates']]],['tint','Icon colour','s',['ink','accent','paper']],['frame','Frame','c']],
 pre:[['Card art box',{w:57,h:40,fit:'cover'}],['Square icon',{src:'sword',w:12,h:12}],['Round portrait',{w:24,h:24,shape:'circle',fit:'cover'}]]},
hex:{name:'Hex',cat:'Maps',ui:'<path d="M7 3h10l5 9-5 9H7l-5-9z"/>',
 def:{tone:'accent',hex:19,orient:'flat',terrain:'forest',n:'',ne:'',se:'river',s:'',sw:'',nw:'',e:'',w:'',roads:'n,s',track:'',stop:'none',slots:1,revenue:'',tileLabel:'',rails:'',settlement:'none',name:'',number:'0412',art:'',artMode:'symbol',artSize:.45,treatment:'asis',grid:true},
 f:[['hex','Size','n',[8,80,.5],'mm across flats'],['orient','Orientation','s',[['flat','Flat top'],['pointy','Pointy top']]],['terrain','Terrain','s',TERRAINS],['tone','Border colour','tone',[['accent','None'],...TONES.slice(1)]],['#','Hexsides'],['n','N','s',HEX_SIDES],['ne','NE','s',HEX_SIDES],['e','E','s',HEX_SIDES],['se','SE','s',HEX_SIDES],['s','S','s',HEX_SIDES],['sw','SW','s',HEX_SIDES],['w','W','s',HEX_SIDES],['nw','NW','s',HEX_SIDES],['#','Features'],['roads','Roads leave by','t',null,'edges, e.g. n, se'],['rails','Railways leave by','t',null,'edges'],['#','Track'],['track','Track','t',null,'edge pairs, e.g. n-s, se-nw; c = the stop'],['stop','Stop','s',[['none','None'],['town','Town'],['city','City']]],['slots','City spaces','n',[1,4,1]],['revenue','Value','t',null,'printed in a circle'],['tileLabel','Tile label','t',null,'a letter or short code'],['settlement','Settlement','s',['none','town','city']],['name','Name','t'],['number','Hex number','t'],['#','Art'],['art','Icon or image','t',null,'icon name, image file name, or a {column}'],['artMode','Art','s',[['symbol','Symbol in the middle'],['fill','Fills the hex']]],['artSize','Symbol size','n',[.1,.9,.01],'× hex'],['treatment','Inks','s',[['asis','As supplied'],['ink','Ink duotone'],['plates','Style plates']]],['grid','Hex outline','c']],
 pre:[['Forest with river',{}],['Clear with road',{terrain:'clear',se:'',roads:'nw,se',number:'0305'}],['City',{terrain:'city',settlement:'city',name:'Orsha',se:'',roads:'n,se,sw',number:'0704'}],['Mountain pass',{terrain:'mountain',se:'',n:'escarpment',roads:'sw,ne',number:'1104'}],['Icon hex (pointy)',{orient:'pointy',terrain:'clear',se:'',roads:'',art:'shield',number:''}],
  ['Track: straight',{terrain:'clear',se:'',roads:'',number:'',track:'n-s',stop:'none'}],
  ['Track: gentle curve',{terrain:'clear',se:'',roads:'',number:'',track:'n-se',stop:'none'}],
  ['Track: sharp curve',{terrain:'clear',se:'',roads:'',number:'',track:'n-ne',stop:'none'}],
  ['Track: crossing',{terrain:'clear',se:'',roads:'',number:'',track:'n-s, ne-sw',stop:'none'}],
  ['Town on track',{terrain:'clear',se:'',roads:'',number:'',track:'n-c, s-c',stop:'town',revenue:'10'}],
  ['City, one space',{terrain:'clear',se:'',roads:'',number:'',track:'n-c, se-c, sw-c',stop:'city',slots:1,revenue:'20'}],
  ['City, two spaces',{terrain:'clear',se:'',roads:'',number:'',track:'n-c, s-c, ne-c, sw-c',stop:'city',slots:2,revenue:'30',tileLabel:'B'}]]},
counter:{name:'Counter',cat:'Components',ui:'<rect x="4" y="4" width="16" height="16" rx="1"/><rect x="8" y="7" width="8" height="5"/><path d="M8 7l8 5M8 12l8-5M9 17h6"/>',
 def:{size:'15.875',face:'front',symbol:'art',type:'infantry',echelon:'',id:'',parent:'',factors:'3',back:'',hex:'',turn:'',label:'',art:'shield',artFit:'contain',treatment:'asis',affiliation:'friendly',symbolFill:'auto',tone:'accent',stripe:true,faceStyle:'flat',edge:false,dieLines:true,dieColor:'ink',bleed:0,turnPrefix:'T'},
 f:[['size','Size','s',[['12.7','1/2 in (12.7 mm)'],['14.2875','9/16 in (14.3 mm)'],['15.875','5/8 in (15.9 mm)'],['19.05','3/4 in (19.1 mm)'],['25.4','1 in (25.4 mm)']]],['face','Face','s',[['front','Front'],['back','Back (reduced)']]],['#','Content'],['symbol','Centre','s',[['art','Icon or image'],['nato','Unit symbol (NATO)'],['none','Nothing']]],['art','Icon or image','t',null,'icon name, image file name or {column}; with a unit symbol it stands in for the frame'],['artFit','Art fit','s',[['contain','Fit whole'],['cover','Fill (crop)']]],['treatment','Art inks','s',[['asis','As supplied'],['ink','Ink duotone'],['plates','Style plates']]],['factors','Values','t',null,'e.g. 3, or 4-4-6'],['back','Back values','t'],['label','Name','t'],['id','Left of centre','t',null,'a designation, cost or short tag'],['parent','Right of centre','t'],['hex','Top-left corner','t',null,'set-up space, location'],['turn','Top-right corner','t',null,'arrival turn, round'],['#','Unit symbol (NATO APP-6)'],['type','Unit type','t',null,UNIT_TYPES.join(', ')+'; join with +'],['echelon','Echelon','s',['','•','••','•••','I','II','III','X','XX','XXX','XXXX']],['affiliation','Frame','s',[['friendly','Friendly (rectangle)'],['hostile','Hostile (diamond)'],['neutral','Neutral (square)'],['unknown','Unknown (quatrefoil)']]],['symbolFill','Symbol box','s',[['auto','Style default'],['paper','Paper'],['tint','Tint'],['none','No fill']]],['#','Look'],['tone','Colour','tone',['accent','accent2','ink','1','2','3','4','5','6']],['faceStyle','Face','s',[['flat','Flat print'],['skin','Style cell skin']]],['stripe','Back stripe','c'],['edge','Printed edge line','c'],['#','Print'],['dieLines','Die line','c'],['dieColor','Die line colour','s',[['ink','Ink'],['magenta','Printer magenta']]],['bleed','Bleed','n',[0,4,.1],'mm'],['turnPrefix','Turn prefix','t']],
 pre:[['Plain counter',{}],['Value and name',{art:'',factors:'5',label:'Garrison'}],['Two-sided marker',{art:'flag',factors:'',label:'Control',back:'',face:'back'}],['Marker (icon only)',{art:'skull',factors:'',label:'Disrupted'}],['Unit: infantry division (NATO)',{symbol:'nato',art:'',type:'infantry',echelon:'XX',id:'12',parent:'II',factors:'4-4-6',back:'2-2-6'}],['Unit: armour, back side (NATO)',{symbol:'nato',art:'',type:'armor',echelon:'XX',id:'7',parent:'III',factors:'8-5-8',back:'4-3-8',face:'back'}],['Unit: hostile artillery (NATO)',{symbol:'nato',art:'',type:'artillery',echelon:'III',id:'152',parent:'ART',factors:'4-2-3',back:'2-1-3',affiliation:'hostile',tone:'2'}],['Leader with portrait',{symbol:'nato',art:'crown',factors:'2',label:'Konev'}]]},
merge:{name:'Data merge',cat:'Data',ui:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
 def:{source:'',tpl:'counter',tp:{},bind:{},tone:'accent',layout:'sheet',cols:6,gap:0,faces:'front',backFrom:'face',perSheet:0,dieLines:true,dieColor:'ink',cut:'die',cropMarks:false,sheetLabel:'',qtyCol:'',nameCol:'',hexCol:'hex',colCol:'',rowCol:'',offset:'down',tableCols:''},
 f:[['source','Data source','src'],['tpl','Template','s',[]],['layout','Layout','s',[['sheet','Sheet (counters, cards, tokens)'],['map','Map (hex per row)'],['table','Table']]],['#','Sheet'],['cols','Per row','n',[1,40,1]],['gap','Gap','n',[0,20,.5],'mm; 0 = abutting die-cut'],['faces','Faces','s',[['front','Fronts'],['back','Backs'],['duplex','Fronts + mirrored backs']]],['backFrom','Back design','s',[['face','Template back face'],['0','The template\u2019s first preset (a card back)'],['none','None']]],['perSheet','Per sheet','n',[0,500,1],'0 = all on one'],['dieLines','Die lines','c'],['dieColor','Die line colour','s',[['ink','Printed (cut by hand)'],['magenta','Printer die (magenta, not printed)']]],['cut','Cut','s',[['die','Through cut (die line)'],['kiss','Kiss cut (sticker sheet)']]],['cropMarks','Crop marks','c'],['sheetLabel','Sheet label','t'],['qtyCol','Copies column','t',null,'repeat a row this many times'],['nameCol','Name column','t',null,'names each instance in the export'],['#','Map'],['hexCol','Hex number column','t',null,'xxyy, e.g. 0412'],['colCol','Column field','t',null,'instead of a hex number'],['rowCol','Row field','t'],['offset','Odd columns','s',[['down','Shifted down'],['up','Shifted up']]],['#','Table'],['tableCols','Columns','t',null,'comma list; empty = all']],
 pre:[['Counter sheet',{tpl:'counter',bind:{id:'id',parent:'parent',type:'type',echelon:'echelon',tone:'side',art:'@art'},tp:{symbol:'nato',art:'',factors:'{att}-{def}-{mov}',back:'{batt}-{bdef}-{mov}'},qtyCol:'qty',nameCol:'id',cols:6,gap:0}],['Counter sheet + mirrored backs',{tpl:'counter',bind:{id:'id',parent:'parent',type:'type',echelon:'echelon',tone:'side',art:'@art'},tp:{symbol:'nato',art:'',factors:'{att}-{def}-{mov}',back:'{batt}-{bdef}-{mov}'},qtyCol:'qty',nameCol:'id',cols:4,gap:0,faces:'duplex'}],['Sticker sheet (kiss cut)',{tpl:'counter',bind:{id:'id',type:'type',echelon:'echelon',tone:'side',art:'@art'},tp:{symbol:'nato',art:'',factors:'{att}-{def}-{mov}',back:'',bleed:0,dieLines:false},cols:6,gap:3,cut:'kiss',dieColor:'magenta',nameCol:'id'}],['Card deck (crop marks)',{tpl:'card',bind:{titleText:'name',costText:'cost',textBody:'text',artImage:'@art'},tp:{artMode:'image',artFit:'contain',textBox:true,cutMarks:false,bleed:0},cols:3,gap:4,cropMarks:true,dieLines:false,backFrom:'0',nameCol:'name',qtyCol:'qty'}],['Hex map from rows',{tpl:'hex',layout:'map',bind:{terrain:'terrain',n:'n',ne:'ne',se:'se',s:'s',sw:'sw',nw:'nw',roads:'roads',rails:'rails',settlement:'settlement',name:'name',art:'@icon'},tp:{terrain:'clear',se:'',roads:'',number:'',hex:23}}],['Table from rows',{tpl:'table',layout:'table'}]]},
hexmap:{name:'Hex map',cat:'Maps',ui:'<path d="M7 3h5l2.5 4.3L12 11.6H7L4.5 7.3z M14.5 7.3h5L22 11.6l-2.5 4.3h-5L12 11.6z M7 11.6h5l2.5 4.3L12 20.2H7l-2.5-4.3z"/>',
 def:{cols:9,rows:7,hex:23/* holds the default 5/8 in counter whole, with the hex number in sight */,orient:'flat',offset:'down',edge:'half',numbers:'xxyy',numCols:'num',numRows:'num',numColStart:1,numRowStart:1,numZeros:2,numColDesc:false,numRowDesc:false,numOrder:'col',numSep:'',numOddHigher:false,base:'clear',frame:true,
  terrain:'forest: 0203-0305 0802 0903\nhills: 0606-0708\nmountain: 1104 1105\nmarsh: 0208 0308\nwater: 1208 1209 1108\nriver: 0405/0505 0505/0506 0506/0606 0606/0607 0607/0707\nescarpment: 1003/1103 1004/1104\nroad: 0105>0205>0304>0404>0504>0604>0704>0804>0905>1005>1106\nrail: 0102>0202>0302>0402>0503>0603>0703>0803\ncity: 0704=Orsha\ntown: 0304=Krasny, 1005=Dubrovno\nentry: 0106=A\nobjective: 1106'},
 f:[['cols','Columns','n',[1,60,1]],['rows','Rows','n',[1,60,1]],['hex','Hex size','n',[8,60,.5],'mm across flats'],['orient','Hex orientation','s',[['flat','Flat top'],['pointy','Pointy top']]],['offset','Odd columns','s',[['down','Shifted down'],['up','Shifted up']]],['edge','Map edge','s',[['half','Cut through edge hexes'],['whole','Whole hexes']]],['numbers','Hex numbers','s',[['xxyy','0101 (column, row)'],['dotted','1.1'],['custom','Custom'],['none','None']]],['#','Numbering'],['numCols','Columns as','s',[['num','Numbers'],['alpha','Letters (A–Z, AA, AB…)']]],['numRows','Rows as','s',[['num','Numbers'],['alpha','Letters (A–Z, AA, AB…)']]],['numColStart','First column','n',[0,99,1],'A is 0'],['numRowStart','First row','n',[0,99,1],'A is 0'],['numZeros','Minimum digits','n',[1,4,1]],['numColDesc','Columns count down','c'],['numRowDesc','Rows count down','c'],['numOrder','Reference order','s',[['col','Column first'],['row','Row first']]],['numSep','Separator','t',null,'between column and row; empty for 0412'],['numOddHigher','Shifted columns start one higher','c'],['base','Base terrain','s',TERRAINS],['frame','Map edge line','c'],
  ['terrain','Map','ta',null,'one feature per line. Terrain: "forest: 0203 0305-0308" (ranges fill a rectangle). Hexsides: "river: 0405/0505" (also majorriver, stream, escarpment, border). Lines: "road: 0105>0205>0304" (also rail, track). Places: "city: 0704=Orsha", "town:", "entry: 0106=A", "objective: 1106". Terrains: '+TERRAINS.join(', ')]],
 pre:[['5/8-inch counters (23 mm hexes)',{hex:23,cols:9,rows:7}],['9/16-inch counters (21 mm hexes)',{hex:21,cols:10,rows:8}],['1/2-inch counters (18.5 mm hexes)',{hex:18.5,cols:12,rows:9}],['Blank numbered sheet',{terrain:'',cols:10,rows:8}],['Pointy-top, whole hexes',{orient:'pointy',edge:'whole'}]]},
counters:{name:'Unit counters (list)',cat:'Legacy',ui:'<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="7" y="7" width="10" height="7"/><path d="M7 7l10 7M7 14l10-7M9 18h6"/>',
 def:{units:'inf XX 12/II 4-4-6 > 2-2-6 @0412\narm XX 7/III 8-5-8 > 4-3-8 @0513\nmech III 3/7 6-6-8 > 3-3-8 T2\nart III 101/XXX 3-2-4 > 1-1-4\ncav II A/7 2-2-10 > 1-1-10\nhq XXX "Lowe" 0-1-6 T3',size:15.875,cols:6,gap:0,faces:'front',affiliation:'friendly',symbolFill:'auto',stripe:true,edge:false,dieLines:true,dieColor:'ink',sheetLabel:'',turnPrefix:'T',bleed:1.6,faceStyle:'flat',tone:'accent'},
 f:[['units','Units','ta',null,'one counter per line: type (inf, arm, mech, art, cav, recon, mot, eng, para, mtn, hq, at, sup, sig, mar; join with +), echelon (• •• ••• I II III X XX XXX XXXX), ID/parent, front factors (4-4-6), > back factors, @0412 set-up hex, T3 turn of entry, #2 colour, x3 copies, "Label"'],['size','Counter size','s',[['12.7','1/2 in (12.7 mm)'],['14.2875','9/16 in (14.3 mm)'],['15.875','5/8 in (15.9 mm)'],['19.05','3/4 in (19.1 mm)'],['25.4','1 in (25.4 mm)']]],['cols','Per row','n',[1,20,1]],['gap','Gap','n',[0,10,.5],'mm'],['faces','Faces','s',[['front','Fronts'],['back','Backs'],['duplex','Fronts + mirrored backs']]],['affiliation','Frame','s',[['friendly','Friendly (rectangle)'],['hostile','Hostile (diamond)'],['neutral','Neutral (square)'],['unknown','Unknown (quatrefoil)']]],['symbolFill','Symbol box','s',[['auto','Style default'],['paper','Paper (classic)'],['tint','Tint of side colour'],['none','No fill']]],['faceStyle','Face','s',[['flat','Flat print'],['skin','Style cell skin']]],['stripe','Back stripe','c'],['edge','Printed edge line','c'],['dieLines','Die lines','c'],['bleed','Bleed','n',[0,4,.1],'mm'],['dieColor','Die line colour','s',[['ink','Ink'],['magenta','Printer magenta']]],['sheetLabel','Sheet label','t',null,'e.g. Countersheet 1 of 4'],['turnPrefix','Turn prefix','t']],
 pre:[['Mixed division',{}],['Half-inch corps sheet',{size:'12.7',cols:10,units:Array.from({length:20},(_,i)=>`${['inf','inf','arm','mech','art'][i%5]} ${i%5===4?'III':'XX'} ${i+1}/${['I','II','III','IV'][i%4]} ${[[4,4,6],[3,4,6],[7,5,8],[6,6,8],[3,2,4]][i%5].join('-')} > ${[[2,2,6],[1,2,6],[3,2,8],[3,3,8],[1,1,4]][i%5].join('-')}`).join('\n'),sheetLabel:'Countersheet 1 of 2'}],['Duplex print (fronts + backs)',{faces:'duplex',cols:3,units:'inf XX 12/II 4-4-6 > 2-2-6\narm XX 7/III 8-5-8 > 4-3-8\nmech III 3/7 6-6-8 > 3-3-8',sheetLabel:'Sheet A'}],['Opposing force',{affiliation:'hostile',tone:'2',units:'inf XX 45/LIII 5-5-4 > 2-3-4\narm XX 2_Gd/4 9-6-8 > 5-3-8\nart III 152/ART 4-2-3 > 2-1-3'}],['Large 3/4-inch',{size:'19.05',cols:4,units:'inf III 21/7 3-3-4 @0805 > 1-2-4\npara+inf II 2/505 2-3-5 T2 > 1-1-5\nmtn+inf II 1/99 2-3-3 > 1-2-3\neng II 82/7 1-2-5 > 0-1-5'}]]},
tokens:{name:'Token sheet',cat:'Components',ui:'<circle cx="6" cy="6" r="4"/><circle cx="18" cy="6" r="4"/><circle cx="6" cy="18" r="4"/><circle cx="18" cy="18" r="4"/>',
 def:{count:12,cols:4,shape:'circle',size:16,gutter:4,values:'1,2,3,a:coin',fill:'paper',ring:true,cutLine:true,cropMarks:true},
 f:[['count','Count','n',[1,200,1]],['cols','Per row','n',[1,40,1]],['shape','Shape','s',SH],['size','Size','n',[4,60,.5],'mm'],['gutter','Gutter','n',[0,20,.5],'mm'],['values','Faces','t',null,'comma list, cycles; cell syntax'],['fill','Fill','s',['paper','tint','accent']],['ring','Inner ring','c'],['cutLine','Heavy cut line','c'],['cropMarks','Crop marks','c']],
 pre:[['Coin tokens',{}],['Hex markers',{shape:'hexagon',values:'i:house,i:tree,i:wave,i:mountain',count:8,cols:4,fill:'tint',ring:false}],['Square score chits',{shape:'square',values:'5,10,25,50',count:16,cols:4,size:14,fill:'accent',ring:false}],['Player markers',{shape:'circle',values:'1,2,3,4',count:4,cols:4,size:12,fill:'accent'}]]},
recipe:{name:'Recipes',cat:'Scoring',ui:'<rect x="2" y="9" width="5" height="6"/><path d="M9 12h5m-2-2 2 2-2 2"/><circle cx="19" cy="12" r="3"/>',
 def:{items:'2×i:log + i:brick → 3×a:star\ni:wheat / i:fish → i:coin\ni:coin + i:coin → a:reroll',size:7,rowGap:2.4,frame:'none',orWord:'or'},
 f:[['items','Rows','ta',null,'one per line: inputs → outputs. + joins, / is an OR, 2× is a count. Tokens use cell syntax (i:log, a:star, 5)'],['size','Token size','n',[3,30,.5],'mm'],['rowGap','Row gap','n',[0,20,.2],'mm'],['frame','Token frame','s',['none','box','circle','auto']],['orWord','OR mark','t']],
 pre:[['Conversions',{}],['Boxed costs',{frame:'box',items:'i:log + i:log → 2\ni:brick + i:log + i:wheat → 5\n3×i:coin → a:star',size:8}],['Market prices',{items:'i:fish → 2×i:coin\ni:wheat → i:coin\ni:apple → 3×i:coin',frame:'circle',size:7}]]},
unlock:{name:'Unlock rows',cat:'Fields',ui:'<rect x="2" y="5" width="4" height="4"/><rect x="7" y="5" width="4" height="4"/><path d="M13 7h4"/><circle cx="20" cy="7" r="2"/><rect x="2" y="15" width="4" height="4"/><path d="M8 17h4"/><circle cx="15" cy="17" r="2"/>',
 def:{items:'Sawmill | i:log,i:log,i:brick | a:hammer | +1 wood each harvest\nGranary | i:wheat,i:wheat,i:wheat,i:coin | 3 | store 2 food\nHarbour | 5 | a:ship | launch a boat',labels:true,shape:'auto',boxSize:7,gap:1.2,rowGap:2.4,labelSize:2.6},
 f:[['items','Rows','ta',null,'Label | boxes (a count, or cost tokens) | reward | note'],['labels','Show labels','c'],['shape','Box shape','s',SH],['boxSize','Box size','n',[3,30,.5],'mm'],['gap','Box gap','n',[0,10,.1],'mm'],['rowGap','Row gap','n',[0,20,.2],'mm'],['labelSize','Text size','n',[1,8,.1],'mm']],
 pre:[['Buildings',{}],['Licence levels',{items:'Cod | 3 | 2 | launch 2 boats\nShrimp | 3 | 3 | double catch\nTuna | 3 | 5 | +1 coin\nLobster | 3 | 7',boxSize:6.5}],['Tool tracks',{labels:false,items:' | 4 | a:hammer\n | 3 | a:key\n | 5 | 8\n | 2 | i:star',shape:'circle',boxSize:6}]]},
fork:{name:'Forked track',cat:'Fields',ui:'<rect x="2" y="10" width="4" height="4"/><rect x="7" y="10" width="4" height="4"/><path d="M11 12l3-5M11 12l3 5"/><rect x="15" y="4" width="4" height="4"/><rect x="15" y="16" width="4" height="4"/>',
 def:{stem:3,upper:4,lower:4,stemValues:'',upperValues:'',lowerValues:'',upperEnd:'a:star',lowerEnd:'5',upperLabel:'',lowerLabel:'',shape:'auto',boxSize:8,gap:1.4,laneGap:3,labelSize:2.4},
 f:[['#','Stem'],['stem','Stem boxes','n',[0,30,1]],['stemValues','Stem values','t',null,'cell syntax'],['#','Lanes'],['upper','Upper boxes','n',[1,30,1]],['upperValues','Upper values','t'],['upperEnd','Upper reward','t',null,'a:star, i:coin, 5…'],['upperLabel','Upper label','t'],['lower','Lower boxes','n',[1,30,1]],['lowerValues','Lower values','t'],['lowerEnd','Lower reward','t'],['lowerLabel','Lower label','t'],['#','Boxes'],['shape','Shape','s',SH],['boxSize','Box size','n',[3,30,.5],'mm'],['gap','Gap','n',[0,10,.1],'mm'],['laneGap','Lane gap','n',[0,20,.2],'mm'],['labelSize','Label size','n',[1,8,.1],'mm']],
 pre:[['Split path',{}],['Apiary split (honey / wax)',{stem:2,upper:5,lower:3,upperLabel:'Honey',lowerLabel:'Wax',upperEnd:'8',lowerEnd:'a:star',shape:'hexagon',boxSize:8}],['Choose a specialisation',{stem:0,upper:5,lower:5,upperValues:'1,2,3,4,5',lowerValues:'2,4,6,8,10',upperLabel:'Merchant',lowerLabel:'Warrior',upperEnd:'a:coin',lowerEnd:'a:sword'}]]},
compass:{name:'Compass key',cat:'Graphics',ui:'<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
 def:{points:8,size:22,labels:'d:1,,d:2,,d:3,,d:4,',tokenSize:5,tokenFrame:'box',ring:true},
 f:[['points','Directions','s',['4','6','8']],['size','Rose size','n',[8,120,1],'mm'],['labels','Labels','t',null,'clockwise from north; cell syntax (d:1, N, i:wave) — leave blanks to skip'],['tokenSize','Label size','n',[2,20,.5],'mm'],['tokenFrame','Label frame','s',['box','circle','none']],['ring','Inner ring','c']],
 pre:[['Die → direction (8)',{}],['Six directions (d6)',{points:6,labels:'d:1,d:2,d:3,d:4,d:5,d:6'}],['Cardinal N E S W',{points:4,labels:'N,E,S,W',tokenFrame:'none',size:18}]]},
course:{name:'Course (spaces along a path)',cat:'Maps',ui:'<rect x="3" y="5" width="18" height="14" rx="7"/><rect x="7" y="9" width="10" height="6" rx="3"/><path d="M12 5v4M3 12h4M17 12h4M12 15v4"/>',
 def:{shape:'oval',w:180,h:110,points:'10,70 50,20 110,10 160,40 150,90 90,105 40,95',smooth:true,closed:false,count:40,width:14,lanes:2,gap:0,numbers:'every5',start:1,values:'',marks:'',textSize:2.6,upright:true,startLine:true,arrow:true,reverse:false},
 f:[['#','Course'],['shape','Shape','s',[['oval','Oval (stadium)'],['circle','Circle'],['rect','Rounded rectangle'],['points','Drawn path']]],['w','Width','n',[30,600,1],'mm'],['h','Height','n',[20,600,1],'mm'],['points','Path points','ta',null,'x,y pairs in mm, for a drawn path'],['smooth','Smooth the path','c'],['closed','Close the path into a loop','c'],['reverse','Run the other way','c'],
  ['#','Spaces'],['count','Spaces','n',[2,200,1]],['width','Track width','n',[4,60,.5],'mm'],['lanes','Lanes','n',[1,6,1]],['gap','Gap between spaces','n',[0,5,.1],'mm'],
  ['#','Content'],['numbers','Numbers','s',[['each','Every space'],['every5','Every 5th'],['every10','Every 10th'],['none','None']]],['start','First number','n',[0,999,1]],['values','Values','t',null,'comma list, repeated round the course; replaces numbers'],['marks','Marks','t',null,'space:mark, e.g. 5:star, 12:+2, 20:i:flag'],['textSize','Number size','n',[1,10,.1],'mm'],['upright','Keep numbers upright','c'],['startLine','Start line (finish line on an open path)','c'],['arrow','Direction arrow','c']],
 pre:[['Two-lane loop',{shape:'oval',lanes:2,count:40,numbers:'none',width:14}],['Three-lane oval, numbered',{shape:'oval',lanes:3,count:36,numbers:'every5',width:18,w:220,h:130}],['Single-lane ring',{shape:'circle',w:140,h:140,lanes:1,count:24,numbers:'each',width:12}],['Rounded score loop',{shape:'rect',w:190,h:130,lanes:1,count:50,numbers:'every5',width:10}],['Winding path',{shape:'points',lanes:1,count:24,numbers:'each',width:10,marks:'8:star,16:+2,24:i:flag'}],['Two-lane road',{shape:'points',lanes:2,count:30,numbers:'none',width:12,closed:false}]]},
path:{name:'Map path',cat:'Graphics',ui:'<path d="M3 18c4-1 4-8 9-8s5 6 9 5"/>',
 def:{points:'0,20 18,12 34,22 52,10 70,16',tone:'auto',style:'river',width:3,smooth:true,closed:false,ends:false,tint:15},
 f:[['points','Points','ta',null,'x,y pairs in mm, separated by spaces'],['style','Style','s',['river','road','rail','trail','border','wall','line','area','island','lake']],['width','Width','n',[.3,20,.1],'mm'],['smooth','Smooth','c'],['closed','Closed shape','c'],['ends','End dots','c'],['tint','Area tint','n',[0,80,1],'%'],['tone','Water colour','s',['auto','accent','1','2','3','4','5','6']]],
 pre:[['River',{}],['Road',{style:'road',width:3.4}],['Rail line',{style:'rail',width:2.4,points:'0,10 25,4 50,14 75,6'}],['Dotted trail',{style:'trail',width:2,ends:true,points:'0,0 12,14 30,10 44,24 60,18'}],['District border',{style:'border',width:1.6,points:'0,0 30,4 46,22 40,44 10,40 0,20',closed:false,smooth:false}],['Island',{style:'island',width:2,closed:true,points:'10,8 30,2 50,10 56,28 40,44 18,40 4,26'}],['Lake',{style:'lake',width:1,closed:true,points:'0,8 14,0 30,6 32,18 18,26 4,20'}],['District area',{style:'area',closed:true,smooth:false,width:1,tint:18,points:'0,0 40,0 40,24 20,24 20,40 0,40'}]]},
perimeter:{name:'Edge score track',cat:'Scoring',ui:'<rect x="3" y="3" width="18" height="18"/><path d="M3 8h18M3 16h18M8 3v18M16 3v18"/>',
 def:{cols:14,rows:10,cell:8,gap:0,valueStyle:'value',textSize:0,start:0,step:1,every:5,values:'',bonus:'',shape:'square',arrow:true,inner:true},
 f:[['cols','Cells across','n',[3,40,1]],['rows','Cells down','n',[3,40,1]],['cell','Cell size','n',[3,30,.5],'mm'],['gap','Gap','n',[0,6,.1],'mm'],['start','First number','n',[-99,999,1]],['step','Step','n',[1,50,1]],['every','Highlight every','n',[0,50,1],'0 = none'],['values','Custom faces','t',null,'comma list in track order; overrides numbers'],['bonus','Bonuses','t',null,'printed number: token, e.g. 20:star, 40:a:coin, 10-90/10:+1'],['shape','Cell shape','s',['auto','square','circle','hexagon','octagon']],['valueStyle','Numbers as','s',['value','faint','corner']],['textSize','Text size','n',[0,20,.1],'0 = auto'],['arrow','Start arrow','c'],['inner','Show free inner area','c']],
 pre:[['Score track 0–43',{}],['Points 0–99 round a sheet',{cols:26,rows:26,cell:7.2,every:10,bonus:'25:star,50:star,75:star'}],['Small 0–19 with bonuses',{cols:6,rows:6,cell:10,every:0,bonus:'5:coin,10:star,15:coin'}],['Circle steps',{cols:9,rows:6,cell:9,gap:1,shape:'circle'}]]},
slot:{name:'Placement slot',cat:'Layout',ui:'<rect x="4" y="3" width="11" height="15" rx="1.5" stroke-dasharray="2 2"/><rect x="9" y="6" width="11" height="15" rx="1.5" stroke-dasharray="2 2"/>',
 def:{kind:'card',badge:'auto',w:63,h:88,count:1,gap:6,line:'dashed',icon:'none',labels:'Draw pile',costs:'',tags:''},
 f:[['kind','Holds','size','all'],['w','Width','n',[5,300,.5],'mm'],['h','Height','n',[5,300,.5],'mm'],['count','Slots','n',[1,12,1]],['gap','Gap','n',[0,40,.5],'mm'],['line','Outline','s',['dashed','solid','tint']],['icon','Icon','iconn'],['labels','Labels','t',null,'comma list, one per slot (cycles); i:icon or a:icon puts an icon in that slot instead'],['costs','Costs below','t',null,'comma list, e.g. 0,1,2,3 or i:coin'],['tags','Tags','t',null,'comma list of letters/numbers, e.g. A,B,C'],['badge','Cost and tag badge','s',['auto','circle','square','diamond','hexagon','octagon','shield','star','tab']]],
 pre:[['Draw pile',{}],['Market row 0–3',{count:4,kind:'card',labels:'',costs:'0,1,2,3',icon:'none',line:'solid'}],['Objective slots A–C',{count:3,kind:'mini',labels:'Objective',tags:'A,B,C'}],['Dice tray (6)',{kind:'die',count:6,gap:3,labels:'',line:'tint',tags:'1,2,3,4,5,6'}],['Token spots',{kind:'token',count:4,gap:4,labels:'',icon:'coin',line:'dashed'}],['Shop with coin costs',{count:3,kind:'mini-euro',labels:'',costs:'i:coin,2,3',badge:'hexagon',line:'solid'}],['Discard + draw',{count:2,labels:'Draw,Discard',icon:'none'}],['Resource spots by icon',{kind:'token',count:4,gap:4,labels:'i:wheat,i:log,i:brick,a:coin',line:'dashed'}]]},
cutmarks:{name:'Crop marks',cat:'Components',ui:'<path d="M6 2v3M18 2v3M6 19v3M18 19v3M2 6h3M2 18h3M19 6h3M19 18h3"/><rect x="6" y="6" width="12" height="12" stroke-dasharray="1.5 1.5"/>',
 def:{cols:3,rows:3,size:'custom',w:63,h:88,gutter:0,len:5,offset:2,weight:.15,cross:true,trim:true,color:'ink'},
 f:[['cols','Across','n',[1,20,1]],['rows','Down','n',[1,20,1]],['size','Piece size','size','all'],['w','Piece width','n',[5,300,.1],'mm'],['h','Piece height','n',[5,300,.1],'mm'],['gutter','Gutter','n',[0,20,.5],'mm'],['len','Mark length','n',[2,15,.5],'mm'],['offset','Gap to trim','n',[0,10,.5],'mm'],['weight','Line weight','n',[.08,1,.01],'mm'],['cross','Cross-hairs between pieces','c'],['trim','Trim guides','c'],['color','Colour','s',['ink','registration']]],
 pre:[['Poker 3×3',{size:'poker'}],['Mini Euro 4×3',{cols:4,size:'mini-euro'}],['Tarot 2×2',{cols:2,rows:2,size:'tarot'}],['Tiles 4×5, 4 mm gutter',{cols:4,rows:5,w:40,h:40,gutter:4,cross:false}]]},
tuckbox:{name:'Tuck box',cat:'Components',ui:'<path d="M3 8h5v10H3zM8 8h4v10H8zM12 8h7v10h-7zM8 8V4h4v4"/>',
 def:{size:'custom',notchR:10,panelNames:'Back,Front,Top,Bottom,Glue',w:63,h:88,depth:15,clearance:1,tuck:14,glue:7,notch:true,labels:true,dieColor:'ink'},
 f:[['size','Cards','size','card'],['w','Card width','n',[20,200,.5],'mm'],['h','Card height','n',[20,300,.5],'mm'],['depth','Deck thickness','n',[2,80,.5],'mm'],['clearance','Clearance','n',[0,4,.1],'mm'],['tuck','Tuck flap','n',[5,40,.5],'mm'],['glue','Glue tab','n',[4,15,.5],'mm'],['notch','Thumb notch','c'],['notchR','Notch radius','n',[2,30,.5],'mm'],['labels','Panel labels (guides)','c'],['panelNames','Panel names','t',null,'back, front, top, bottom, glue'],DIE_FIELD],
 pre:[['Poker deck (54 cards)',{size:'poker'}],['Mini Euro deck',{size:'mini-euro',depth:10,tuck:10}],['Tarot deck',{size:'tarot',depth:18,tuck:16}],['Thin poker deck (18 cards)',{size:'poker',depth:6,tuck:12}],['Euro deck',{size:'euro'}]]},
volvelle:{name:'Wheel chart',cat:'Components',ui:'<circle cx="9" cy="12" r="7"/><circle cx="9" cy="12" r="3"/><circle cx="19" cy="12" r="4"/><path d="M19 8V5"/>',
 def:{size:90,segments:8,outer:'1,2,3,4,5,6,7,8',inner:'i:coin,2,i:star,i:skull,3,i:wheat,1,i:heart',title:'Turn to the round',dieColor:'ink'},
 f:[['size','Diameter','n',[40,200,1],'mm'],['segments','Segments','n',[2,24,1]],['outer','Outer ring (read at the pointer)','t',null,'comma list, cell syntax'],['inner','Inner ring (shown in the window)','t',null,'comma list, cell syntax'],['title','Top disc label','t'],DIE_FIELD],
 pre:[['Round wheel',{}],['d6 results',{segments:6,outer:'1,2,3,4,5,6',inner:'i:wheat,i:log,i:brick,i:coin,i:star,i:skull'}],['Weather wheel',{segments:12,outer:'1,2,3,4,5,6,7,8,9,10,11,12',inner:'i:sun,i:sun,i:cloud,i:wave,i:sun,i:cloud,i:wave,i:wave,i:sun,i:cloud,i:sun,i:cloud',title:'Month'}]]},
note:{name:'Banknote',cat:'Components',ui:'<rect x="2" y="6" width="20" height="12" rx="1"/><circle cx="8" cy="12" r="3"/><path d="M15 10h4M15 14h3"/>',
 def:{w:120,h:60,corners:'two',value:'5',currency:'Crowns',title:'Bank of the Valley',serial:'A 004127',tone:'accent',rosette:true,portrait:true,tint:true},
 f:[['w','Width','n',[40,200,.5],'mm'],['h','Height','n',[20,120,.5],'mm'],['value','Value','t'],['currency','Currency word','t'],['title','Issuer','t'],['serial','Serial','t'],['tone','Colour','s',['accent','accent2','ink']],['corners','Corner values','s',['two','four','none']],['rosette','Guilloché rosette','c'],['portrait','Portrait oval','c'],['tint','Tinted paper','c']],
 pre:[['5 Crowns',{}],['20 Crowns',{value:'20',tone:'accent2',serial:'B 118302'}],['100 Crowns',{value:'100',tone:'ink',serial:'C 990041'}],['Small 1 coin note',{w:90,h:45,value:'1',portrait:false,serial:''}],['50 Crowns, four corners',{value:'50',corners:'four',tone:'accent2'}],['Plain note, no corners',{value:'2',corners:'none',rosette:false}]]},
rondel:{name:'Rondel',cat:'Fields',ui:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M20.5 9.5l-4.7 1.5M17.3 19.3l-2.9-4M6.7 19.3l2.9-4M3.5 9.5l4.7 1.5"/>',
 def:{size:90,badge:'auto',spaces:6,hub:.38,gap:1.6,icons:'wheat,log,brick,coin,star,house',labels:'Farm,Chop,Build,Trade,Score,Rest',costs:'',title:'Actions',arrows:true,startTint:false},
 f:[['size','Diameter','n',[30,200,1],'mm'],['spaces','Spaces','n',[3,16,1]],['hub','Hub size','n',[.25,.7,.01],'share of the radius'],['gap','Gap','n',[.6,6,.1],'mm'],['icons','Icons','t',null,'comma list, one per space; cell syntax (star, a:coin, 3, d:2)'],['labels','Labels','t',null,'comma list'],['costs','Costs','t',null,'comma list on the rim, e.g. ,,,1,2,3'],['title','Hub title','t'],['badge','Cost badge','s',['auto','circle','square','diamond','hexagon','octagon','shield','star','tab']],['arrows','Direction chevrons','c'],['startTint','Tint the first space','c']],
 pre:[['Six actions',{}],['Eight actions, costs to skip',{spaces:8,icons:'wheat,log,brick,coin,star,house,heart,skull',labels:'Farm,Chop,Build,Trade,Score,Rest,Heal,Raid',costs:',,,,1,2,3,4',startTint:true}],['Icons only',{spaces:5,labels:'',title:'',hub:.3,icons:'sun,cloud,wave,tree,mountain'}],['Mixed tokens',{spaces:6,icons:'a:coin,3,d:2,star,+1,i:heart',labels:'Earn,Move,Roll,Score,Grow,Heal'}]]},
letters:{name:'Letter tiles',cat:'Fields',ui:'<rect x="2" y="6" width="9" height="9" rx="1"/><rect x="13" y="6" width="9" height="9" rx="1"/><path d="M4.5 13l2-5 2 5M5.2 11.5h2.6"/>',
 def:{mode:'row',cell:10,gap:1,shape:'square',length:8,premium:'2L@2,3W@5,2W@8',valueBox:true,total:true,letters:'A1,E1,I1,O1,R1,S1,T1,K5,Q10,Z10',cols:5},
 f:[['mode','Kind','s',['row','tiles']],['cell','Tile size','n',[5,30,.5],'mm'],['gap','Gap','n',[0,6,.1],'mm'],['shape','Shape','s',['auto','square','circle','hexagon','octagon']],['length','Letters in the row','n',[1,30,1]],['premium','Premium squares','t',null,'label@positions[:tone], e.g. 2L@2, 3W@5:accent, x2@4-8/4:3 (default: W labels accent, others accent 2)'],['valueBox','Value box in each square','c'],['total','Word total box','c'],['letters','Tiles','t',null,'letter + value, e.g. A1, Q10, or just letters'],['cols','Tiles per row','n',[1,26,1]]],
 pre:[['Word row with premiums',{}],['Plain word row',{premium:'',valueBox:false,length:6,total:false}],['Row with coloured premiums',{length:10,premium:'2L@2,3W@5:accent,x2@7-9/2:3'}],['Letter tiles with values',{mode:'tiles'}],['Alphabet strip',{mode:'tiles',letters:'A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S,T,U,V,W,X,Y,Z',cols:13,cell:8}]]},
clues:{name:'Clue grid',cat:'Maps',ui:'<rect x="8" y="8" width="13" height="13"/><path d="M8 14.5h13M14.5 8v13M3 11h3M3 17h3M11 3v3M17 3v3"/>',
 def:{cell:6,region:5,colClues:'1|3|1 1|5|1 1 1|2 2|1|3 1|1 1|4',rowClues:'2|1 1|3 1|5|1 3|1 1|4|1 1|2 2|1',tintClues:true},
 f:[['cell','Cell size','n',[3,15,.1],'mm'],['colClues','Column clues','ta',null,'one column per line (or separated by |); numbers separated by spaces'],['rowClues','Row clues','ta',null,'one row per line (or separated by |); numbers separated by spaces'],['region','Heavy line every','n',[0,20,1],'cells; 0 = outline only'],['tintClues','Tint the clue areas','c']],
 pre:[['10 × 10 picture',{}],['5 × 5 starter',{cell:8,colClues:'1|3|5|3|1',rowClues:'1|3|5|3|1'}]]},
fold:{name:'Fold-up piece',cat:'Components',ui:'<path d="M4 20L12 4l8 16M8 12h8"/>',
 def:{kind:'tent',glueText:'glue',w:90,h:50,base:0,title:'Turn summary',slot:true,dieColor:'ink'},
 f:[['kind','Piece','s',['tent','standee']],['w','Width','n',[15,200,.5],'mm'],['h','Face height','n',[15,200,.5],'mm'],['base','Base / glue flap','n',[0,40,.5],'mm'],['title','Title on both faces','t'],['glueText','Glue flap text','t',null,'printed on the flaps; empty for none'],['slot','Slots in the base tabs','c'],DIE_FIELD],
 pre:[['Tent card (player aid)',{}],['Tent card with glue flaps',{base:10}],['Standee 25 × 40',{kind:'standee',w:25,h:40,base:12,title:''}],['Standee 35 × 55',{kind:'standee',w:35,h:55,base:15,title:'Hero'}]]},
text:{name:'Text block',cat:'Layout',ui:'<path d="M5 6h14M12 6v13M5 12h4M15 12h4"/>',
 def:{text:'Cross off one box per turn.\nLocked rows score double.',font:'body',size:2.6,lineHeight:1.25,weight:'auto',align:'left',width:0,frame:'none',pad:2,color:'ink',caps:false},
 f:[['text','Text','ta'],['font','Type role','s',['body','title','label','numeral']],['size','Cap height','n',[1,30,.1],'mm'],['lineHeight','Line height','n',[.8,3,.05]],['weight','Weight','s',['auto','100','200','300','400','500','600','700','800','900']],['align','Align','s',['left','center','right']],['width','Width','n',[0,300,.5],'0 = auto'],['color','Colour','s',['ink','accent','faint']],['caps','All caps','c'],['frame','Frame','s',['none','box','ledger']],['pad','Frame padding','n',[0,10,.1],'mm']],
 pre:[['Rules note',{text:'Cross off one box per turn.\nLocked rows score double.',size:2.6,weight:'auto',frame:'none',caps:false}],['Heading',{text:'Expedition log',font:'title',size:6,weight:'auto',frame:'none',caps:false}],['Framed callout',{text:'End of round: score\nevery completed column.',frame:'box',size:2.8,weight:'auto'}]]}};
T.merge.f.find(f=>f[0]==='tpl')[3]=MERGE_TYPES().map(k=>[k,T[k].name]);
const CATS=['Fields','Maps','Scoring','Components','Data','Layout','Graphics'];

/* ---------- build ---------- */
const LN={bleed:'bleed',shadow:'shadow',band:'band',terrain:'terrain',tpattern:'terrain-pattern',hexgrid:'hex-grid',hexsides:'hexsides',routes:'roads-rail',art:'art',cells:'cells',lines:'rules',marks:'marks',connectors:'connectors',caps:'caps',symbols:'unit-symbols',text:'text',die:'die-lines',crease:'crease',perf:'perforation',kiss:'kiss-cut',guides:'guides'};
Object.values(T).forEach(t=>{if(t===T.merge)return;if(!('tone' in t.def))t.def.tone='accent';if(!t.f.some(f=>f[0]==='tone'))t.f.unshift(['#','Colour'],['tone','Tone','tone',TONES])});
/* fields a type keeps in its definition but edits in its own panel, not the inspector's field list (the element contract allows these) */
T.merge.internal=['tp','bind','tone'];
/* the thinnest line a press holds is 0.25 pt (0.09 mm; Tradeprint, Onlineprinters): minor rules drawn as a fraction of a fine
   style line weight are raised to it. Surface finishes (data-fin) and scaled glyphs, which use their own units, are left as drawn. */
const LINE_MIN=.25*25.4/72;
const printableLines=b=>b.replace(/(<g data-fin="1"[\s\S]*?<\/g>)|(<g transform="[^"]*scale\([\s\S]*?<\/g>)|stroke-width="(\d*\.?\d+)"/g,(m,fin,sc,w)=>fin||sc?m:+w>0&&+w<LINE_MIN?`stroke-width="${Math.ceil(LINE_MIN*1000)/1000}"`:m);
/* cut pieces placed by a merged sheet, in sheet coordinates: {type,x,y,w,h,bleed}, for the print checks */
let CELLS=[],PIECES=[],SPACES=[],HEXES=null;/* CELLS: every box that is drawn, once, whatever a style adds to it, in the order they are drawn: [x, y, w, h] *//* SPACES: the boxes of a slot, a track, a score track or a square grid, where a piece can lie: [x, y, w, h, label] *//* where a map's hexes lie: {H, at: [[x, y, column, row], …]}, so a counter can be put in the middle of one */
/* where a counter starts and when it comes: its set-up hex as [column, row], and its turn */
const startsAt=u=>({hex:hexId(u.hex??''),turn:parseInt(u.turn)||0});
/* Write space and text size: a style scales what players write in, and the words, on every piece alike, so a sheet stays consistent.
   A figure printed in a box goes with its box. Nothing goes under the floors (4 mm to tick, FIT_FLOOR for capitals) that was not
   under them before, and pieces with a physical size (cards, dice, counters, tokens, letter tiles) are not listed. */
const WRITES={box:['w','h','size'],track:['boxW','boxH','textSize'],equation:['slotW','slotH','opSize'],pyramid:['boxW','boxH','textSize'],column:['boxW','boxH','textSize'],bank:['size'],summary:['boxW','boxH'],seasons:['boxW','boxH'],grid:['cell'],table:['rowH'],perimeter:['cell','textSize'],clues:['cell'],field:['lineGap'],checklist:['boxSize'],unlock:['boxSize'],fork:['boxSize'],letters:['cell']},
 WORDS={text:['size'],bank:['labelSize'],column:['labelSize'],summary:['size'],seasons:['size'],ladder:['size'],table:['size'],panel:['titleSize'],banner:['size','h'],field:['size'],checklist:['size'],legend:['size'],steps:['size'],unlock:['labelSize'],fork:['labelSize']};
const within=(v,a,b)=>v>0?Math.max(a,Math.min(b,v)):1;
/* what a style multiplies on a piece: {write, words}, 1 where it leaves the piece alone */
const scalesOf=(type,p,st)=>({write:WRITES[type]&&!(type==='letters'&&p.mode==='tiles')&&!(type==='perimeter'&&p.round)?within(+st.write,.8,1.3):1,words:WORDS[type]?within(+st.textScale,.85,1.3):1});
function scaleSizes(type,P){const {write,words}=scalesOf(type,P,S),by=(keys,k,floor)=>{if(k!==1)keys.forEach(f=>{const one=v=>+v>0?Math.max(+v*k,Math.min(+v,floor)):v;P[f]=typeof P[f]==='string'?P[f].split(',').map(v=>v.trim()===''?v:one(v)).join(','):one(P[f])})};
 by(WRITES[type]||[],write,ROOM_MIN);if(type==='table')by(['colW'],Math.max(1,write),0);/* a column is no narrower than its heading was given */by(WORDS[type]||[],words,FIT_FLOOR);S.shrunk=Math.min(1,write,words)}
/* Breathing room: in a roomy style each box gives a little of its size to the gap after it. The distance from one box to the
   next stays the same, so a piece keeps its length (within .3 mm). A box is never taken under 4 mm (BOX_MIN in checks.js), boxes that touch on
   purpose keep touching, and pieces with a physical size (cards, dice, counters, letter tiles) are not listed. */
const ROOM_GIVES=.07,ROOM_MIN=4,ROOMY={track:[['boxW','gap'],['boxH','rowGap']],pyramid:[['boxW','gap'],['boxH','rowGap']],equation:[['slotW','gap'],['slotH','rowGap']],column:[['boxH','gap']],bank:[['size','gap','rowGap']],unlock:[['boxSize','gap','rowGap']],fork:[['boxSize','gap','laneGap']],letters:[['cell','gap']]};
function giveRoom(type,P){const room=Math.max(0,Math.min(1,S.room||0));if(!room||!ROOMY[type]||(type==='letters'&&P.mode==='tiles')||!(P.gap>0))return;
 ROOMY[type].forEach(([box,...gaps])=>{const give=Math.max(0,Math.min(P[box]*ROOM_GIVES*room,P[box]-ROOM_MIN));P[box]-=give;gaps.forEach(g=>P[g]+=give)})}
function build(type,p,style,opt={}){CELLS=[];PIECES=[];SPACES=[];HEXES=null;S=resolve(style);REP=repNew();BB={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};CB={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};const P={...T[type].def,...p};
 /* every field binds to data, and a data merge hands values over as text: numbers and checkboxes are read back here, once, so no builder sees "8" for 8 */
 for(const f of T[type].f){const k=f[0],v=P[k];if(typeof v!=='string')continue;if(f[2]==='n'&&v.trim()!==''&&isFinite(+v))P[k]=+v;else if(f[2]==='c')P[k]=!['','0','false','no','off'].includes(v.trim().toLowerCase())}
 scaleSizes(type,P);giveRoom(type,P);
 const tn=P.tone;if(tn==='accent2')S.accent=S.accent2;else if(tn==='ink')S.accent=S.ink;else if(/^[1-6]$/.test(tn))S.accent=S.palette[+tn-1];REP.accent=S.accent;
 /* 'auto' shapes follow the cell shape — except a banner's, which follows the style's label treatment */
 ['shape','node','endShape','specialShape'].forEach(k=>{if(P[k]==='auto'&&!(type==='banner'&&k==='shape'))P[k]=S.cellShape});
 const L=runB(type,P);koApply(L);if(BB.x0>BB.x1)BB={x0:0,y0:0,x1:1,y1:1};
 const DK=['die','crease','perf','kiss'],keys=Object.keys(L).filter(k=>L[k].length&&!(opt.noGuides&&k==='guides')&&!(opt.die==='none'&&DK.includes(k))&&!(opt.die==='only'&&!DK.includes(k)));
 const body=printableLines(keys.map(k=>`<g id="${opt.prefix||type}-${LN[k]}">${L[k].join('')}</g>`).join(''));
 const core=CB.x0<CB.x1?{x:CB.x0,y:CB.y0,w:CB.x1-CB.x0,h:CB.y1-CB.y0}:null;
 const report=REP;REP=null;return{x:BB.x0,y:BB.y0,w:BB.x1-BB.x0,h:BB.y1-BB.y0,body,core,report,hexes:HEXES,cells:CELLS,spaces:SPACES.length&&['slot','track','perimeter','grid'].includes(type)?SPACES:null,/* cuts: pieces a print may lift out; pieces: those the print checks look at one by one too */cuts:PIECES.length?PIECES:null,pieces:PIECES.length&&type!=='counters'?PIECES:null}}

/* Style specimen: a fixed composition that shows a game style at a glance. */
function compose(items,style){const parts=[];let defs='';items.forEach(it=>{const b=build(it.type,it.p,style);defs+=takeDefs();parts.push({...it,b})});
 const x0=Math.min(...parts.map(q=>q.x)),y0=Math.min(...parts.map(q=>q.y)),x1=Math.max(...parts.map(q=>q.x+q.b.w)),y1=Math.max(...parts.map(q=>q.y+q.b.h));
 return{w:x1-x0,h:y1-y0,defs,body:parts.map(q=>`<g transform="translate(${r2(q.x-q.b.x-x0)} ${r2(q.y-q.b.y-y0)})">${q.b.body}</g>`).join('')}}
function panelInset(p){const tm=p.titleMode==='auto'?S.panelTitle:p.titleMode,ts=+p.titleSize,th=ts*2.1,has=!!String(p.title||'').trim()&&tm!=='none',sk=p.skin&&p.skin!=='auto'?p.skin:S.frameSkin,fi=frameInset(sk,+p.w,+p.h);
 const frameTop=has&&tm==='tab'?th*.8:has&&tm==='rules'?th+.6:0,bandG=sk==='plain'||sk==='none'||sk==='bracket'||sk==='registration'?0:fi-.4;
 return{frameTop,top:frameTop+(has&&tm==='band'?bandG+th:fi)+(has&&tm==='inline'?ts*.5:0),side:fi}}
/* Specimen: measured layout. Every piece is built first, then placed from its real bounds,
   so columns align, gutters are equal and nothing collides, whatever the style does to sizes. */
const SPEC_P={
 panel:{title:'Harvest',titleMode:'auto',titleSize:3,skin:'auto',fill:'surface'},
 tA:{count:6,values:'1-6',boxW:8,boxH:8,gap:2.2,startCap:'label',startLabel:'A',endCap:'lock',marks:'3:+1,5:*',bonusPos:'below',container:'auto'},
 tB:{tone:'4',count:6,values:'',relations:'<',boxW:8,boxH:8,gap:2.2,startCap:'label',startLabel:'B',endCap:'lock',marks:'',container:'auto'},
 box:{w:11,h:11,content:'icon',icon:'star',iconColor:'accent'},
 icon:{icon:'skull',size:7,color:'paper',badge:'auto',badgeFill:'accent'},
 grid:{kind:'square',cols:4,rows:3,cell:8,coords:false,region:0,content:'none',marked:'',mask:'',values:'3 ~6 5 #\n2 1 * 5\na:star 4 2 6',rowEnds:'',colEnds:'',endShape:'auto',exits:'',zone:''},
 bank:{count:8,size:4.2,gap:1,groupEvery:4,groupGap:2.2,label:'Gold',labelPos:'above',labelSize:2.6,special:'4:coin,8:coin'},
 banner:{text:'Bonus',size:2.6,h:6.5,pad:2.4,filled:true},
 summary:{labels:'A,B,C',boxW:7,boxH:7,totalScale:1.4,swatch:'tab',penalty:false,totalLabel:'Σ',size:2.2}};
const SPECIMEN=Object.entries(SPEC_P).map(([k,p])=>({type:k==='tA'||k==='tB'?'track':k,p}));
function specimen(style,o={}){let defs='';const G=5,PAD=4.5,parts=[];
 const mk=(type,p)=>{const b=build(type,p,style);defs+=takeDefs();return b},put=(b,X,Y)=>{parts.push({b,X,Y});return{X,Y,w:b.w,h:b.h}};
 const tA=mk('track',SPEC_P.tA),tB=mk('track',SPEC_P.tB),bx=mk('box',SPEC_P.box),ic=mk('icon',SPEC_P.icon);
 build('panel',{...SPEC_P.panel,w:40,h:40},style);takeDefs();const ins=panelInset(SPEC_P.panel);
 const tw=Math.max(tA.w,tB.w),cw=Math.max(bx.w,ic.w),gutC=G*1.6,innerW=tw+gutC+cw,innerH=tA.h+G*.8+tB.h;
 const pw=innerW+2*(ins.side+PAD),ph=(ins.top-ins.frameTop)+PAD+innerH+PAD+ins.side;
 const pan=mk('panel',{...SPEC_P.panel,w:pw,h:ph});put(pan,pan.x,pan.y);
 const cx0=ins.side+PAD,cy0=ins.top+PAD,a=put(tA,cx0,cy0),b2=put(tB,cx0,cy0+tA.h+G*.8),colC=cx0+tw+gutC+cw/2;
 put(bx,colC-bx.w/2,a.Y+a.h/2-bx.h/2);put(ic,colC-ic.w/2,b2.Y+b2.h/2-ic.h/2);
 const panBottom=ins.frameTop+ph,dv=mk('divider',{kind:'auto',length:pw,height:4,weight:1,color:'accent'}),dvY=panBottom+G*.8;put(dv,0,dvY);
 const rowY=dvY+dv.h+G*.8,gr=mk('grid',SPEC_P.grid),sm=mk('summary',SPEC_P.summary),bn=mk('banner',SPEC_P.banner);
 const colX=gr.w+G*1.6,colW=pw-colX;let bkP={...SPEC_P.bank},bk=mk('bank',bkP);
 for(const n of [6,4]){if(bk.w<=colW)break;bkP={...bkP,count:n,groupEvery:n/2,special:`${n/2}:coin,${n}:coin`};bk=mk('bank',bkP)}
 put(gr,0,rowY);put(bk,colX,rowY);const smY=Math.max(rowY+bk.h+G*.8,rowY+gr.h-sm.h);put(sm,colX,smY);if(sm.w+G*1.2+bn.w<=colW)put(bn,pw-bn.w,smY+sm.h-bn.h);else if(bk.w+G*1.2+bn.w<=colW)put(bn,pw-bn.w,rowY+bk.h-bn.h);else put(bn,colX,smY+sm.h+G*.8);
 const x0=Math.min(...parts.map(q=>q.X)),y0=Math.min(...parts.map(q=>q.Y)),x1=Math.max(...parts.map(q=>q.X+q.b.w)),y1=Math.max(...parts.map(q=>q.Y+q.b.h));
 const body=parts.map(q=>`<g transform="translate(${r2(q.X-q.b.x-x0)} ${r2(q.Y-q.b.y-y0)})">${q.b.body}</g>`).join(''),W=x1-x0,H=y1-y0;
 if(o.page===false)return{w:W,h:H,defs,body};const m=6,pg=build('backdrop',{kind:'auto',w:W+2*m,h:H+2*m,intensity:1},style);defs+=takeDefs();
 return{w:W+2*m,h:H+2*m,defs,body:`<g transform="translate(${r2(-pg.x)} ${r2(-pg.y)})">${pg.body}</g><g transform="translate(${m} ${m})">${body}</g>`}}
const takeDefs=()=>{const d=Object.values(DEFS).join('');DEFS={};return d};
const peekDefs=()=>Object.values(DEFS).join('');

/* Fields that only matter for some settings: [controlling key, predicate]. The editor hides them otherwise. */
const SHOW={
 pyramid:{valueStyle:['values',v=>!!String(v||'').trim()],textSize:['values',v=>!!String(v||'').trim()]},
 arrow:{tone:['color',v=>v==='accent']},
 box:{value:['content',v=>!['empty','icon','slot'].includes(v)],size:['content',v=>!['empty','icon','slot'].includes(v)],value2:['content',v=>v==='split'],icon:['content',v=>v==='icon'],iconColor:['content',v=>v==='icon']},
 track:{rowGap:['perRow',v=>+v>0],serpentine:['perRow',v=>+v>0],groupGap:['groupEvery',v=>+v>0],bonusMark:['bonusAt',(v,p={})=>!!String(v||'').trim()||!!String(p.marks||'').trim(),['marks']],bonusIcon:['bonusAt',(v,p={})=>!!String(v||'').trim()&&p.bonusMark==='icon',['bonusMark']],bonusText:['bonusAt',(v,p={})=>!!String(v||'').trim()&&!['icon','star'].includes(p.bonusMark),['bonusMark']],startLabel:['startCap',v=>v==='label'],capIcon:['startCap',v=>v==='icon']},
 bank:{rowGap:['perRow',v=>+v>0],groupGap:['groupEvery',v=>+v>0]},
 dial:{centerText:['center',v=>v==='text'],centerIcon:['center',v=>v==='icon']},
 grid:{orient:['kind',v=>v==='hex'],region:['kind',v=>v==='square'],markIcon:['markStyle',v=>v==='icon'],exitStyle:['exits',v=>!!String(v||'').trim()]},
 summary:{penaltyLabel:['penalty',v=>!!v]},
 slot:{w:['kind',v=>v==='custom'],h:['kind',v=>v==='custom'],badge:['costs',(v,p={})=>!!String(v||'').trim()||!!String(p.tags||'').trim(),['tags']]},
 rondel:{badge:['costs',v=>!!String(v||'').replace(/[,\s]/g,'')]},
 cutmarks:{w:['size',v=>!v||v==='custom'],h:['size',v=>!v||v==='custom']},
 letters:{shape:['mode',()=>true],length:['mode',v=>v==='row'],premium:['mode',v=>v==='row'],valueBox:['mode',v=>v==='row'],total:['mode',v=>v==='row'],letters:['mode',v=>v==='tiles'],cols:['mode',v=>v==='tiles']},
 fold:{slot:['kind',v=>v==='standee'],glueText:['base',(v,p={})=>+v>0&&p.kind!=='standee',['kind']]},
 tuckbox:{w:['size',v=>!v||v==='custom'],h:['size',v=>!v||v==='custom'],panelNames:['labels',v=>!!v],notchR:['notch',v=>!!v]},
 image:{fit:['src',v=>!!String(v||'').trim()],focus:['src',v=>!!String(v||'').trim(),['fit']],shape:['src',v=>!!String(v||'').trim()],treatment:['src',v=>!!String(v||'').trim()]},
 hex:{slots:['stop',v=>v==='city'],s:['orient',v=>v!=='pointy'],e:['orient',v=>v==='pointy'],w:['orient',v=>v==='pointy'],artMode:['art',v=>!!String(v||'').trim()],artSize:['art',v=>!!String(v||'').trim()],treatment:['art',v=>!!String(v||'').trim()]},
 counter:{turnPrefix:['turn',v=>!!String(v||'').trim()],art:['symbol',v=>v!=='none'],artFit:['art',v=>!!String(v||'').trim()],treatment:['art',v=>!!String(v||'').trim()],type:['symbol',v=>v==='nato'],echelon:['symbol',v=>v==='nato'],affiliation:['symbol',v=>v==='nato'],symbolFill:['symbol',v=>v==='nato'],dieColor:['dieLines',v=>!!v]},
 merge:{cols:['layout',v=>v==='sheet'],gap:['layout',v=>v==='sheet'],faces:['layout',v=>v==='sheet'],backFrom:['layout',v=>v==='sheet',['faces']],perSheet:['layout',v=>v==='sheet'],dieLines:['layout',v=>v==='sheet'],dieColor:['layout',v=>v==='sheet'],cut:['layout',v=>v==='sheet'],cropMarks:['layout',v=>v==='sheet'],sheetLabel:['layout',v=>v==='sheet'],qtyCol:['layout',v=>v!=='table'],hexCol:['layout',v=>v==='map'],colCol:['layout',v=>v==='map',['rowCol']],rowCol:['layout',v=>v==='map',['colCol']],offset:['layout',v=>v==='map'],tableCols:['layout',v=>v==='table']},
 card:{w:['format',v=>v==='custom'],h:['format',v=>v==='custom'],artImage:['artMode',v=>v==='image'],artFit:['artMode',v=>v==='image',['artImage']],artFocus:['artMode',v=>v==='image',['artImage','artFit']],treatment:['artMode',v=>v==='image',['artImage']],artPattern:['artMode',v=>v==='shape'],artIcon:['artMode',v=>v==='icon'],artValue:['artMode',v=>v==='value'],artIcons:['artMode',v=>v!=='placeholder'&&v!=='none'],titleText:['title',v=>!!v],titleH:['title',v=>!!v],titleFill:['title',v=>!!v],costText:['cost',v=>!!v],safeMargin:['safe',v=>!!v],bleedFill:['bleed',v=>+v>0]},
 panel:{titleMode:['title',v=>!!String(v||'').trim()],titleSize:['title',v=>!!String(v||'').trim()]},
 banner:{icon:['iconPos',v=>v&&v!=='none']},
 route:{slots:['stop',v=>v==='city'],station:['kind',v=>v==='custom'],overpass:['kind',v=>v==='custom']},
 legend:{colGap:['columns',v=>+v>1]},
 seasons:{grandLabel:['grand',v=>!!v]},
 field:{combs:['lineStyle',v=>v==='box']},
 text:{pad:['frame',v=>v!=='none']},
 column:{rowGap:['perRow',v=>+v>0]},
 course:{w:['shape',v=>v!=='points'],h:['shape',v=>v!=='points'],points:['shape',v=>v==='points'],smooth:['shape',v=>v==='points'],closed:['shape',v=>v==='points'],start:['numbers',v=>v!=='none']},
 grid:Object.fromEntries(['coordsAt','numCols','numRows','numColStart','numRowStart','numZeros','numColDesc','numRowDesc','numOrder','numSep'].map(k=>[k,['coords',v=>!!v]])),
 hexmap:Object.fromEntries(['numCols','numRows','numColStart','numRowStart','numZeros','numColDesc','numRowDesc','numOrder','numSep','numOddHigher'].map(k=>[k,['numbers',v=>v==='custom']]))};
for(const k in SHOW)if(T[k]){const f=new Set(T[k].f.map(x=>x[0]));T[k].show=Object.fromEntries(Object.entries(SHOW[k]).filter(([q])=>f.has(q)))}

/* ---------- extension API: ext/<pack>.js files call these before the editor starts ---------- */
const extName=n=>{n=String(n||'');if(!/^[a-z][a-z0-9]{1,23}$/.test(n))throw new Error('ext: names are lower-case letters/digits, 2-24 long: '+n);return n};
/* element fields that offer a copy of a treatment list (e.g. ['auto',...TABS]) get the new name too */
function extOpt(list,name){for(const t of Object.values(T))for(const f of t.f||[]){const o=f[3];if(!Array.isArray(o)||o===list||o.includes(name))continue;if(list.slice(0,3).every(v=>v===name||o.includes(v))){const i=o.indexOf('none');if(i>=0)o.splice(i,0,name);else o.push(name)}}}
const EXT_API={
 cell(name,spec){name=extName(name);if(CELL_SKINS.includes(name)&&!EXT.cell[name])throw new Error('ext: cell skin exists: '+name);EXT.cell[name]=spec;if(!CELL_SKINS.includes(name))CELL_SKINS.push(name);extOpt(CELL_SKINS,name)},
 frame(name,spec){name=extName(name);if(FRAME_SKINS.includes(name)&&!EXT.frame[name])throw new Error('ext: frame skin exists: '+name);EXT.frame[name]=spec;if(!FRAME_SKINS.includes(name))FRAME_SKINS.splice(FRAME_SKINS.indexOf('none'),0,name);extOpt(FRAME_SKINS,name);
  if(spec.minor&&!MINOR_OK.includes(name))MINOR_OK.push(name);if(spec.decor&&!FRAME_DECOR.includes(name))FRAME_DECOR.push(name)},
 divider(name,spec){name=extName(name);if(DIVIDERS.includes(name)&&!EXT.divider[name])throw new Error('ext: divider exists: '+name);EXT.divider[name]=spec;if(!DIVIDERS.includes(name))DIVIDERS.push(name);extOpt(DIVIDERS,name)},
 page(name,spec){name=extName(name);if(PAGES.includes(name)&&!EXT.page[name])throw new Error('ext: page exists: '+name);EXT.page[name]=spec;if(!PAGES.includes(name))PAGES.push(name);extOpt(PAGES,name)},
 tab(name,spec){name=extName(name);if(TABS.includes(name)&&!EXT.tab[name])throw new Error('ext: label style exists: '+name);EXT.tab[name]=spec;if(!TABS.includes(name))TABS.splice(TABS.indexOf('none'),0,name);if(spec.outline&&!OUTLINE_TABS.includes(name))OUTLINE_TABS.push(name);extOpt(TABS,name)},
 style(st){if(!st||!st.name||!st.style)throw new Error('ext: style needs name and style');if(STYLES.some(x=>x.name===st.name))throw new Error('ext: style exists: '+st.name);STYLES.push({name:st.name,blurb:st.blurb||'',style:st.style});STYLE_PRE[st.name]=st.style},
 font(family,weights,cls){family=fam0(family);if(!family)return;if(!FONT_META[family]){FONT_META[family]=weights.join(';');FONTS.splice(FONTS.length-3,0,family)}if(cls)EXT_FC[family]=cls;(window.RW_PDF_EXTRA=window.RW_PDF_EXTRA||{})[family]=weights.map(Number)},
 /* drawing helpers, the same ones the built-in treatments use */
 h:{r2,esc,geo:(...a)=>geo(...a),pts:(...a)=>pts(...a),wob:(...a)=>wob(...a),rough:(...a)=>rough(...a),scaledO,mix:(...a)=>mix(...a),lcg:(...a)=>lcg(...a),seedOf:(...a)=>seedOf(...a),bb:(...a)=>bb(...a),cb:(...a)=>cb(...a),
  rrOf:(...a)=>rrOf(...a),shp:(...a)=>shp(...a),txt:(...a)=>txt(...a),onColor:(...a)=>onColor(...a),shCol:()=>shCol(),longRect:(...a)=>longRect(...a),RECTS,get S(){return S},get DEFS(){return DEFS},def(id,svg){if(!DEFS[id])DEFS[id]=svg;return id}}};
window.RW={FIT_FLOOR,scalesOf,pieceCut:(t,p,dx,dy)=>PIECE_CUT[t]?PIECE_CUT[t]({...T[t].def,...p},dx,dy):null,fitLog:on=>{const l=FITLOG;FITLOG=on?[]:null;return l},ext:EXT_API,setIcons:m=>{CUST=m&&typeof m==='object'?m:{};iconV++},get iconV(){return iconV},get CUST(){return CUST},allIconNames,isIcon,measureFace,fontReady,MET,get metV(){return metV},panelBox:(p,style)=>{build('panel',{...T.panel.def,...p},style);takeDefs();return panelInset({...T.panel.def,...p})},compose,specimen,SHOW,OLDSTYLE,SIZES,sizeList,sizeOf,setUserSizes:o=>{USER_SIZES=o&&typeof o==='object'?o:{}},clearWidths:()=>WC.clear(),CELL_SKINS,FRAME_SKINS,DIVIDERS,PAGES,TABS,STYLES,FONT_META,SHAPES,TONES,T,CATS,build,takeDefs,peekDefs,STYLE_DEF,STYLE_PRE,SF,STYLE_SCHEMA_V,styleSchema,normStyle,sfFields,FONTS,ICONS,get ICON_NAMES(){return allIconNames()},icon:(name,size,color)=>{S=resolve({});BB={x0:0,y0:0,x1:0,y1:0};const L=lay();icon(L,name,size/2,size/2,size,{color});return L.marks.join('')},esc,r2};
window.RW.vision={CVD,crViews,legScore,needFor,toLab,fromLab,legible};
Object.assign(window.RW,{setImages,setData,hash,drawn,isUnit:v=>String(v).toLowerCase().split(/[+\s,]+/).filter(Boolean).every(x=>UNIT_TYPES.includes(UT_ALIAS[x]||x)),addVariant:(k,h)=>{IMG_VAR[k]=h;IMGV++},resolveImg,MERGE_TYPES,HEX_SIDES,TERRAINS,hexId,mapWord,MAP_WORDS:{edge:EDGE,way:WAY,spot:SPOT}});
/* live counters: getters, so the editor's build cache sees new images, treatments and data */
Object.defineProperties(window.RW,{imgVars:{get:()=>Object.keys(IMG_VAR)},imgV:{get:()=>IMGV},dataV:{get:()=>DATAV}});
})();
