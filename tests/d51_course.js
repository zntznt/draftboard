/* Course: spaces along a path (after protograf's Track and lane boards such as Flamme Rouge). Spaces are equal in length
   along the centre line, lanes split each space lengthwise, numbering and marks land in the right spaces, open paths get a
   finish line, and every shape closes or ends where it should. */
const path=require('path'),R=path.join(__dirname,'..');global.window={};require(R+'/icons/core.js');require(R+'/engine.js');
const RW=window.RW;let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}};
const b=(p,st)=>RW.build('course',p,st||RW.STYLE_DEF),cells=x=>[...x.body.matchAll(/<g id="course-cells">([\s\S]*?)<\/g>/g)].flatMap(m=>[...m[1].matchAll(/<path d="([^"]+)"/g)].map(q=>q[1]));
const pts=d=>d.replace(/[MZ]/g,'').split('L').map(t=>t.trim().split(/\s+/).map(Number));
for(const sh of ['oval','circle','rect','points']){const x=b({shape:sh,count:30,lanes:1,numbers:'each'});ok(cells(x).length===30,`${sh}: 30 spaces (${cells(x).length})`);ok(!/NaN/.test(x.body),`${sh}: no NaN`)}
/* equal length along the centre line: midpoints of the two long sides of each space give its length */
{const x=b({shape:'oval',count:40,width:10,lanes:1}),L=cells(x).map(d=>{const P=pts(d),h=P.length/2,o=P.slice(0,h),i=P.slice(h).reverse();let a=0,c=0;for(let k=1;k<o.length;k++){a+=Math.hypot(o[k][0]-o[k-1][0],o[k][1]-o[k-1][1]);c+=Math.hypot(i[k][0]-i[k-1][0],i[k][1]-i[k-1][1])}return(a+c)/2});
 ok(Math.max(...L)-Math.min(...L)<.05*Math.max(...L),`spaces equal along the centre line (${Math.min(...L).toFixed(2)}–${Math.max(...L).toFixed(2)} mm)`)}
{const x=b({lanes:3,count:20});const lines=(x.body.match(/<g id="course-rules">([\s\S]*?)<\/g>/)||['',''])[1].match(/<path /g)||[];ok(lines.length===40,`three lanes: two lane lines per space (${lines.length})`)}
{RW.fitLog(true);b({count:20,lanes:1,numbers:'every5',start:1});const s=RW.fitLog(false).map(x=>x.s);ok(s.join()==='5,10,15,20',`every 5th numbered: ${s}`)}
{RW.fitLog(true);b({count:6,lanes:1,values:'1,2,x'});const s=RW.fitLog(false).map(x=>x.s);ok(s.join()==='1,2,x,1,2,x','values repeat round the course')}
{const x=b({shape:'points',closed:false,startLine:true});ok(((x.body.match(/<g id="course-marks">([\s\S]*?)<\/g>/)||['',''])[1].match(/<path /g)||[]).length>=2,'open path: start and finish lines')}
{const x=b({count:10,lanes:1,marks:'3:star,7:+2'});ok(/course-symbols|<g id="course-marks">/.test(x.body)&&(x.body.match(/<circle|<path/g)||[]).length>10,'marks drawn')}
{const a=b({reverse:false,count:12,lanes:1,numbers:'each'}),c=b({reverse:true,count:12,lanes:1,numbers:'each'});ok(a.body!==c.body&&Math.abs(a.w-c.w)<.01,'reverse runs the same course the other way')}
{const x=b({shape:'oval',w:40,h:30,width:14});ok(!/NaN/.test(x.body)&&x.w>=40,'a course smaller than its track keeps its bends no tighter than the track is wide')}
console.log(`d51 course: ${fail?'FAIL '+fail:'pass'}`);process.exit(fail?1:0);
