// Every element shows in Insert: its category must be one of RW.CATS (only Legacy may sit outside), and no category is
// named for a genre — elements are filed by what they are, whatever game they came from.
global.window={};require('/home/claude/rw-forge/icons/core.js');require('/home/claude/rw-forge/engine.js');const RW=window.RW;
const out=Object.entries(RW.T).filter(([k,T])=>T.cat!=='Legacy'&&!RW.CATS.includes(T.cat)).map(([k,T])=>k+':'+T.cat);
const genre=RW.CATS.filter(c=>/wargame|euro|roll|deck|rpg|dungeon/i.test(c));
console.log('cats',RW.CATS.join(','),out.length||genre.length?'FAIL '+JSON.stringify({out,genre}):'pass');
