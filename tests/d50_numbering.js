/* Grid numbering after VASSAL's model (Grid Numbering: axis numeric or alphabetic, starting number with A as 0, leading zeros,
   descending, order, separator; hex grids: staggered columns one higher), shared by grid fields and hex maps. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');global.window={};require(R+'/icons/core.js');require(R+'/engine.js');
const RW=window.RW;let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}};
const hexIds=p=>{RW.fitLog(true);RW.build('hexmap',{cols:3,rows:3,terrain:'',...p},RW.STYLE_DEF);return RW.fitLog(false).map(x=>x.s).filter(s=>/^[0-9A-Z][0-9A-Z.\-]*$/.test(s)&&!/^[A-Z]{3,}$/.test(s))};
const gridTx=p=>{RW.fitLog(true);RW.build('grid',{cols:3,rows:3,marked:'',...p},RW.STYLE_DEF);return RW.fitLog(false).map(x=>x.s)};
ok(hexIds({}).slice(0,4).join()==='0101,0102,0103,0201','default 0101 (column, row)');
ok(hexIds({numbers:'dotted'}).slice(0,3).join()==='1.1,1.2,1.3','dotted 1.1');
ok(hexIds({numbers:'none'}).length===0,'none');
ok(hexIds({numbers:'custom',numCols:'alpha',numColStart:0,numZeros:1,numSep:''}).slice(0,4).join()==='A1,A2,A3,B1','letters for columns: A1');
ok(hexIds({numbers:'custom',numOrder:'row',numSep:'-',numZeros:1}).slice(0,2).join()==='1-1,2-1','row first with a separator');
ok(hexIds({numbers:'custom',numRowDesc:true,numZeros:2}).slice(0,3).join()==='0103,0102,0101','rows counting down');
ok(hexIds({numbers:'custom',numColStart:10,numZeros:2}).slice(0,1).join()==='1001','starting number');
ok(hexIds({numbers:'custom',numZeros:3}).slice(0,1).join()==='001001','three digits');
ok(hexIds({numbers:'custom',numZeros:2,numOddHigher:true})[3]==='0202','shifted columns start one higher');
ok(hexIds({numbers:'custom',numZeros:2,numOddHigher:true,offset:'up'})[0]==='0102','with odd columns shifted up, the first column is the shifted one');
const g=gridTx({});ok(['A','B','C','1','2','3'].every(x=>g.includes(x)),'grid edges: A B C and 1 2 3 as before');
const g2=gridTx({numCols:'num',numColStart:1,numZeros:2});ok(['01','02','03'].every(x=>g2.includes(x)),'grid edges numeric with two digits');
const g3=gridTx({coordsAt:'cells'});ok(['A1','B2','C3'].every(x=>g3.includes(x)),'grid references in each cell');
const SH=RW.SHOW||null;if(SH){ok(SH.hexmap.numSep[1]('custom')&&!SH.hexmap.numSep[1]('xxyy'),'custom fields show only for custom numbering');ok(SH.grid.numCols[1](true)&&!SH.grid.numCols[1](false),'grid numbering fields show only with coordinates')}
console.log(`d50 numbering: ${fail?'FAIL '+fail:'pass'}`);process.exit(fail?1:0);
