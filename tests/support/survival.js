/* Shared by d44: builds every style on every element and preset, as set and with 0.12 em tracking, against the default
   style. Runs wherever window.RW is loaded; in a browser with the fonts loaded, text is measured exactly. */
window.DBSurvival=function(RW){const types=Object.keys(RW.T),t0=Date.now();
const live=b=>b.body.replace(/<text[^>]*data-deco="1"[^>]*>[^<]*<\/text>/g,'');
const words=b=>[...live(b).matchAll(/<text[^>]*>([^<]+)<\/text>/g)].flatMap(m=>m[1].replace(/&[a-z#0-9]+;/gi,' ').toUpperCase().split(/\s+/).filter(Boolean));
const overs=b=>[...live(b).matchAll(/<text[^>]*data-over="1"[^>]*>([^<]*)<\/text>/g)].map(m=>m[1]);
const stress=st=>({...st,labelTracking:Math.max(+st.labelTracking||0,.12),titleTracking:st.titleTracking===''?'':Math.max(+st.titleTracking||0,.12)});
const cases=[];types.forEach(t=>{cases.push({t,name:t,p:{}});(RW.T[t].pre||[]).forEach(([nm,p])=>cases.push({t,name:t+': '+nm,p}))});
const ref={},refS={},abs=[];cases.forEach(c=>{ref[c.name]=RW.build(c.t,c.p,RW.STYLE_DEF);refS[c.name]=RW.build(c.t,c.p,stress(RW.STYLE_DEF));const o=overs(ref[c.name]);if(o.length)abs.push(`Default style / ${c.name}: overflows ${o.join(', ')}`)});
const bad=[],warn=[];let n=0;
for(const s of RW.STYLES){const st={...RW.STYLE_DEF,...s.style};for(const c of cases){for(const [mode,th,base] of [['as set',st,ref[c.name]],['0.12 em tracking',stress(st),refS[c.name]]]){n++;let b;const at=`${s.name} / ${c.name} (${mode})`;
 try{b=RW.build(c.t,c.p,th)}catch(e){bad.push(`${at}: throws ${e.message}`);continue}
 if(/NaN|undefined|Infinity/.test(b.body))bad.push(`${at}: NaN or undefined in the drawing`);
 const got=words(b),bag=new Map();got.forEach(w=>bag.set(w,(bag.get(w)||0)+1));const lost=words(base).filter(w=>{const k=bag.get(w)||0;if(k){bag.set(w,k-1);return false}return true});
 if(lost.length)bad.push(`${at}: lost ${lost.slice(0,5).join(' ')}`);
 const o=overs(b),o0=overs(base).length;if(o.length>o0)(mode==='as set'?bad:warn).push(`${at}: overflows ${o.join(', ')} (default style: ${o0})`)}}}
return{bad,warn,abs,n,cases:cases.length,styles:RW.STYLES.length,ms:Date.now()-t0}};
