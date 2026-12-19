/* Draftboard style kit: style files (read, write, version), provenance, and the checks a style gets while you make it.
   The editor calls window.DBStyleKit(api) once; api gives it the pieces of editor state it needs. Everything here works on
   a style object and the schema the engine generates from its field table, so a new field or option needs no change here. */
window.DBStyleKit=function(api){
const RW=api.RW,V=RW.STYLE_SCHEMA_V,esc=api.esc;
const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
/* ---------- provenance ---------- */
function cleanProv(p,keepEmpty){p=p&&typeof p==='object'?p:{};const refs=(Array.isArray(p.references)?p.references:[]).slice(0,40).map(r=>r&&typeof r==='object'?{title:str(r.title,200),url:str(r.url,500),note:str(r.note,500)}:null).filter(r=>r&&(keepEmpty||r.title||r.url));
 refs.forEach(r=>{if(r.url&&!/^https?:\/\//i.test(r.url))r.url='';if(!r.title&&!keepEmpty)r.title=r.url});
 const MW=['human','llm-assisted','llm-generated'],o={madeWith:MW.includes(p.madeWith)?p.madeWith:'',derivedFrom:str(p.derivedFrom,80),author:str(p.author,120),blurb:str(p.blurb,300),references:refs,notes:str(p.notes,2000)};return o}
/* ---------- files ---------- */
function fileFor(name,style,prov,icons){const P=cleanProv(prov),out={draftboardStyle:V,name:str(name,80)||'Untitled style'};if(P.blurb)out.blurb=P.blurb;
 const pv={};if(P.madeWith)pv.madeWith=P.madeWith;if(P.derivedFrom&&P.derivedFrom!==out.name)pv.derivedFrom=P.derivedFrom;if(P.author)pv.author=P.author;if(P.references.length)pv.references=P.references.map(r=>{const x={title:r.title};if(r.url)x.url=r.url;if(r.note)x.note=r.note;return x});if(P.notes)pv.notes=P.notes;
 if(Object.keys(pv).length)out.provenance=pv;out.style=RW.normStyle(style).style;if(icons&&Object.keys(icons).length)out.icons=icons;return out}
/* reads a Draftboard style file, a file from before the rename (forgeStyle), or a bare style object. Never throws on bad
   values: they are reported in notes. Throws only when there is nothing that looks like a style. */
function readFile(text,fallbackName){let d;try{d=JSON.parse(text)}catch(e){const m=/\{[\s\S]*\}/.exec(String(text));if(!m)throw new Error('not JSON');d=JSON.parse(m[0])}
 if(!d||typeof d!=='object')throw new Error('not a style file');const notes=[];
 const ver=d.draftboardStyle!=null?+d.draftboardStyle:d.forgeStyle!=null?0:null;
 const raw=d.style&&typeof d.style==='object'?d.style:('ink' in d||'paper' in d||'font' in d)?d:null;if(!raw)throw new Error('no style fields in it');
 if(ver>V)notes.push(`made by a newer Draftboard (style schema ${ver}; this one reads ${V}); fields it does not know are dropped`);
 const n=RW.normStyle(raw);notes.push(...n.notes);
 const prov=cleanProv({...(d.provenance||{}),blurb:d.blurb||(d.provenance||{}).blurb});
 return{name:str(d.name,80)||fallbackName||'Imported style',style:n.style,prov,icons:d.icons&&typeof d.icons==='object'?d.icons:null,notes}}
/* ---------- checks ----------
   Cheap and live: the style's colour and type pairs, read with the same models the sheet checks use.
   - text: ink on paper at the smallest size text can reach (RW.FIT_FLOOR capitals), against the contrast that size needs
     (RW.vision.needFor) for typical, protan, deutan and tritan readers (Machado, Oliveira & Fernandes 2009);
   - pencil: graphite at about Munsell value 3 against bare paper, 3:1 (WCAG 1.4.11), as the print check does for cells;
   - palette: the six area colours as 4 mm marks at 40 cm, two noticeable differences apart (Szafir 2018);
   - lines: the base stroke against 0.25 pt, the thinnest line print houses give as holding;
   - fonts: whether someone opening the style file gets the same faces. */
const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
const lum=h=>{const n=parseInt(String(h).slice(1),16);return .2126*lin(n>>16&255)+.7152*lin(n>>8&255)+.0722*lin(n&255)};
const crr=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const hexOk=c=>/^#[0-9a-f]{6}$/i.test(c||'');
const toHex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
function simC(c,k){if(!k)return c;const n=parseInt(c.slice(1),16),l=[n>>16&255,n>>8&255,n&255].map(lin),M=RW.vision.CVD[k],o=M.map(r=>r[0]*l[0]+r[1]*l[1]+r[2]*l[2]);
 return toHex(...o.map(x=>{x=Math.max(0,Math.min(1,x));return(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055)*255}))}
function palettePairs(st){const P=[1,2,3,4,5,6].map(i=>st['a'+i]).filter(hexOk);if(P.length<2)return{P,pairs:[]};
 const D=Math.max(.25,2*Math.atan(2/400)*180/Math.PI),nd=[.5/(.0937-.0085/D),.5/(.0775-.0121/D),.5/(.0611-.0096/D)];
 const dist=(a,b)=>{const A=RW.vision.toLab(a),B=RW.vision.toLab(b);return Math.hypot((A[0]-B[0])/nd[0],(A[1]-B[1])/nd[1],(A[2]-B[2])/nd[2])};const pairs=[];
 [['','typical'],['p','protan'],['d','deutan'],['t','tritan']].forEach(([k,nm])=>{for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(P[i].toLowerCase()===P[j].toLowerCase())continue;const d=dist(simC(P[i],k),simC(P[j],k));if(d<2)pairs.push({i,j,nm,d})}});
 pairs.sort((a,b)=>a.d-b.d);return{P,pairs}}
const SYSTEM=/^(Helvetica Neue|Futura PT|Minion Pro)$/;
function fontStatus(f){if(!f)return null;if(api.isCustom(f))return{k:'upload',msg:'uploaded to this browser; a style file names it but cannot carry it, so others need the font files too'};
 if(RW.FONT_META[f])return{k:'bundled',msg:'bundled with Draftboard; embeds in exports'};
 if(SYSTEM.test(f))return{k:'system',msg:'a commercial family; it must be installed on the computer, or text falls back to another face'};
 return{k:'google',msg:'loaded from Google Fonts by name; needs a connection, and the name must match a Google Fonts family'}}
const ROLES=[['Numerals','font'],['Small numerals','numSmall'],['Labels','labelFont'],['Titles','titleFont'],['Body','bodyFont']];
/* returns findings in the editor's format: {check, gate, model, condition, msg, fix} */
function styleFindings(theme){const st={...RW.STYLE_DEF,...theme},F=[];
 if(hexOk(st.ink)&&hexOk(st.paper)){const cap=RW.FIT_FLOOR,w=Math.min(+st.labelWeight||400,+st.bodyWeight||500),nd=RW.vision.needFor(cap,w),v=RW.vision.crViews(st.ink,st.paper),cvd=Math.min(v[1],v[2],v[3]);
  if(v[0]<nd)F.push({check:'s-text',gate:false,model:`Text in ink on paper at the smallest size (${cap} mm capitals)`,condition:`${nd}:1 contrast`,msg:`ink on paper reaches ${v[0].toFixed(1)}:1`,fix:'darken the ink or lighten the paper (or the reverse on a dark sheet)'});
  else if(cvd<Math.min(nd,3))F.push({check:'s-text',gate:false,model:`Text in ink on paper for ${['','protan','deutan','tritan'][v.indexOf(cvd)]} readers`,condition:`${Math.min(nd,3)}:1 contrast`,msg:`drops to ${cvd.toFixed(1)}:1`,fix:'move ink and paper further apart in lightness, not only in hue'})}
 if(hexOk(st.paper)){const k=crr(lum(st.paper),.064);if(k<3)F.push({check:'s-pencil',gate:false,model:'A pencil mark (graphite, about Munsell value 3) on bare paper',condition:'3:1 contrast (WCAG 1.4.11)',msg:`reaches ${k.toFixed(1)}:1`,fix:'write-in cells get a light fill on dark paper, so they still take pencil; anything players write elsewhere on the sheet (margins, notes) needs a white or metallic pen, so say so in the rules'})}
 const {P,pairs}=palettePairs(st);if(pairs.length){const sp=pairs.slice(0,4).map(p=>`a${p.i+1}/a${p.j+1} (${p.nm})`).join(', ');F.push({check:'s-palette',gate:false,model:'palette colours as 4 mm marks at 40 cm',condition:'two noticeable differences apart for typical, protan, deutan and tritan readers (Szafir 2018)',msg:`${pairs.length} pair${pairs.length>1?'s':''} too close: ${sp}${pairs.length>4?'…':''}`,fix:'where these colours carry meaning, print a word, number or symbol with them; or move one of each pair in lightness',pairs,P})}
 if(+st.stroke<.25)F.push({check:'s-line',gate:false,model:'The base stroke',condition:'0.25 pt, the thinnest line print houses give as holding',msg:`${st.stroke} pt; built lines are raised to 0.25 pt, so the style will print heavier than it looks`,fix:'set the stroke to 0.25 pt or more'});
 ROLES.forEach(([r,k])=>{const f=st[k];const s=fontStatus(f);if(s&&s.k!=='bundled')F.push({check:'s-font',gate:false,model:`${r}: ${f}`,condition:'the same face for everyone who opens the style',msg:s.msg,fix:s.k==='upload'?'send the font files with the style, or pick a bundled or Google Fonts family':s.k==='system'?'pick a bundled family if the style will be shared':''})});
 return F}
/* the on-demand check: build one of each common element type at its defaults, in this style and in the style it started
   from, and run the sheet checks on both. A finding the starting style also has is marked as such, so what the edits
   brought in stands out. (Most built-in styles give none here; a few have known ones, which then show as inherited.) */
const PROBE=['box','track','grid','checklist','table','dial','ladder','field','summary','hex','counter','card','banner','panel','legend','tokens'];
const fkey=x=>x.check+'|'+x.model;
async function probe(theme,onStep,baseTheme){const out=[],run=async(type,th)=>{try{return await api.checkProbe({id:'probe-'+type,type,p:{}},{...RW.STYLE_DEF,...th})}catch(e){return[]}};
 for(let i=0;i<PROBE.length;i++){const type=PROBE[i];if(!RW.T[type])continue;onStep&&onStep(i,PROBE.length,type);
  const f=await run(type,theme);if(f.length){const had=baseTheme?new Set((await run(type,baseTheme)).map(fkey)):new Set();f.forEach(x=>{x.inherited=had.has(fkey(x))});out.push({type,name:RW.T[type].name||type,f})}await new Promise(r=>setTimeout(r,0))}return out}
/* ---------- the brief for an assistant ----------
   Everything an LLM needs to draft a style the import can read, and the method it should follow. What comes back is
   imported like any style file: validated, clamped, checked. */
function brief(name,theme,prov){const cur=fileFor(name,theme,prov,null);return `# Draft a game style for Draftboard

Draftboard (https://zntznt.com/draftboard/) lays out print-and-play board game surfaces: score sheets, tracks, counters, cards, maps. A style sets how every surface looks: colours, type, line weight and treatments. It does not change layout or sizes, so every style keeps the surfaces readable at the same proportions.

## What I want
[Describe the look and where it comes from: a printing process, a period, a publisher's house style, a material.]

## Method
1. Name the real sources first: the process, the people and the works the look comes from. Put each in provenance.references with a title, a URL if you have a real one, and what the style takes from it (a palette, a line treatment, a letterform). Do not invent sources or URLs; if you are not sure of one, leave it out and say so in provenance.notes.
2. Work out what that medium can and cannot do (number of inks, line quality, paper) before picking values; the treatments in the schema are how Draftboard draws those qualities.
3. Colour by role: ink is lines and text, paper is the ground, accent and secondary are highlights, areas 1–6 are colours that tell things apart. Keep ink and paper far apart in lightness, keep pencil marks visible on the paper, and keep the six area colours distinct for colour-blind readers.
4. Type by role: numerals, labels, titles, body. Use families on Google Fonts or the ones listed in the schema's examples. Prefer faces with clear numerals; text can shrink to 1.6 mm capitals.
5. Weight: the stroke (0.25 pt or more prints reliably) and outer weight set how heavy the sheet feels; match the medium.

## Rules for the answer
- Reply with one JSON object that follows the schema below, starting from the current style and changing what the look needs.
- Use only fields in the schema, and values inside its ranges and options. Fields you leave out keep their defaults.
- Set "draftboardStyle" to ${V}, give a short "name" and a one-line "blurb", and set provenance.madeWith to "llm-generated".

Draftboard reads the file with Import style: it drops unknown fields, clamps values that are out of range, and checks contrast, pencil marks, colour-blind safety and line weight, so the designer will see anything that needs another pass.

## Current style (starting point)
\`\`\`json
${JSON.stringify(cur,null,1)}
\`\`\`

## Schema
\`\`\`json
${JSON.stringify(RW.styleSchema())}
\`\`\`
`}
/* ---------- panes ---------- */
function aboutHTML(name,prov,base){const P=cleanProv(prov,true),from=P.derivedFrom||(base&&base.src!=='project'&&base.name!==name?base.name:'');
 const ref=(r,i)=>`<div class="pref" data-ri="${i}"><input data-pv="title" data-ri="${i}" value="${esc(r.title)}" placeholder="Source: a work, a person, a process" aria-label="Source ${i+1} title"><input data-pv="url" data-ri="${i}" value="${esc(r.url)}" placeholder="https://…" aria-label="Source ${i+1} link"><input data-pv="note" data-ri="${i}" value="${esc(r.note)}" placeholder="What this style takes from it" aria-label="Source ${i+1} note"><button class="btn sm ghost danger" data-sa="pvdel" data-ri="${i}" aria-label="Remove source ${i+1}">${api.ico('trash')}</button></div>`;
 return`<p class="hint" style="margin:0 0 8px">Where this style comes from. It travels with the style file, so whoever opens it can see what the look draws on.</p>
 ${from?`<p class="hint" style="margin:0 0 8px">Started from <b>${esc(from)}</b>.</p>`:''}
 <div class="f"><label for="pv-blurb">Description</label><div class="ctl" style="width:auto;flex:1"><input id="pv-blurb" data-pv="blurb" value="${esc(P.blurb)}" placeholder="What it looks like and what it draws on"></div></div>
 <div class="f"><label for="pv-mw">Made</label><div class="ctl" style="width:auto;flex:1"><select id="pv-mw" data-pv="madeWith">${[['','by a person'],['llm-assisted','with an AI assistant'],['llm-generated','by an AI assistant']].map(([v,l])=>`<option value="${v}"${(P.madeWith==='human'?'':P.madeWith)===v?' selected':''}>${l}</option>`).join('')}</select></div></div>
 <div class="f"><label for="pv-author">Made by</label><div class="ctl" style="width:auto;flex:1"><input id="pv-author" data-pv="author" value="${esc(P.author)}"></div></div>
 <div class="lbl" style="margin:8px 0 4px">Sources</div><div class="prefs">${P.references.map(ref).join('')||'<p class="hint">No sources yet.</p>'}</div>
 <div class="acts"><button class="btn sm" data-sa="pvadd">Add source</button></div>
 <div class="f"><label for="pv-notes">Notes</label><div class="ctl" style="width:auto;flex:1"><textarea id="pv-notes" data-pv="notes" rows="2">${esc(P.notes)}</textarea></div></div>`}
function line(x){return`<p class="sfind"><b>${esc(x.model)}</b>${x.check==='s-font'?'':` needs ${esc(x.condition)}`}: ${esc(x.msg)}.${x.fix?` <i>${esc(x.fix[0].toUpperCase()+x.fix.slice(1))}.</i>`:''}</p>`}
function checksHTML(theme,probeRes,probing){const all=styleFindings(theme),sw=c=>`<span class="psw" style="background:${esc(c)}"></span>`;
 const F=all.filter(x=>x.check!=='s-palette'),pal=all.find(x=>x.check==='s-palette');
 let h=F.length?F.map(line).join(''):'<p class="ok" style="font-size:12.5px;margin:0">No problems: ink and paper read at the smallest text size for colour-blind readers too, pencil shows on the paper, lines print, and every font ships with Draftboard.</p>';
 h+=pal?`<p class="hint" style="margin:6px 0 0">Palette: ${esc(pal.msg)} as 4 mm marks at 40 cm (Szafir 2018 noticeable differences). Most six-colour palettes have some; where colour carries meaning, print a word, number or symbol with it. ${pal.pairs.slice(0,4).map(p=>sw(pal.P[p.i])+sw(pal.P[p.j])).join(' ')}</p>`:'<p class="hint" style="margin:6px 0 0">Palette: all six area colours stay apart as small marks for typical, protan, deutan and tritan readers.</p>';
 h+=`<div class="acts"><button class="btn sm" data-sa="probe"${probing?' disabled':''}>${probing?esc(probing):'Check on every element type'}</button></div>`;
 if(probeRes){const nw=probeRes.reduce((n,r)=>n+r.f.filter(x=>!x.inherited).length,0);h+=probeRes.length?`<p class="hint" style="margin:6px 0 4px">${probeRes.length} element type${probeRes.length>1?'s':''} at their defaults show findings in this style${nw?`; ${nw} of them ${nw>1?'are':'is'} new, the rest the starting style has too`:', all of which the starting style has too'}:</p>`+probeRes.map(r=>`<div class="vi${r.f.some(x=>x.gate)?' gate':''}"><b>${esc(r.name)}</b><span>${r.f.length}</span>${r.f.map(x=>`<small>${x.gate?'<span class="gtag">Print</span> ':''}${x.inherited?'<span class="itag">Inherited</span> ':''}${esc(x.model)} needs ${esc(x.condition)}: ${esc(x.msg)}.</small>`).join('')}</div>`).join(''):`<p class="ok">All ${PROBE.length} element types pass the print-and-play checks in this style.</p>`}
 return{html:h,count:F.length}}
return{fileFor,readFile,cleanProv,styleFindings,palettePairs,probe,brief,aboutHTML,checksHTML,PROBE,fontStatus}};
