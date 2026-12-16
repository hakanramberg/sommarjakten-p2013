// Runs against an in-memory Sheet. No Google access or production writes.
const {p13PrepareRegistry,p13ResolveNewPass,p13AggregatePasses}=require('./p13-score-migration.cjs');
function savePass(sheet,payload,registry,date){
  const who=p13ResolveNewPass(payload,registry);
  if(!Number.isSafeInteger(payload.score)||payload.score<1||
     !Number.isSafeInteger(payload.exerciseCount)||payload.exerciseCount<1||
     !Array.isArray(payload.exercises)||!Array.isArray(payload.badges))throw Error('Invalid pass');
  sheet.appendRow([date,who.playerName,payload.score,payload.exerciseCount,payload.exercises.join(', '),payload.badges.join(', '),String(payload.notes||''),who.playerId]);
}
function readScores(sheet,registry){
  const rows=sheet.getDataRange().getValues().slice(1);
  return {ok:true,leaderboard:p13AggregatePasses(rows.map(r=>({playerName:r[1],score:r[2],playerId:r[7]})),registry)};
}
module.exports={savePass,readScores};
if(require.main===module){
  const assert=require('node:assert/strict');
  const date=new Date('2026-07-01T10:00:00Z');
  const rows=[['Datum','Spelare','Poäng','Antal','Övningar','Märken','Notering','Spelar-ID'],
     Object.freeze([date,'Tidigare Namn',90,1,'Testövning','','']),
     Object.freeze([date,'Avslutad Test',37,1,'Testövning','',''])];
  const sheet={appendRow:r=>rows.push(r),getDataRange:()=>({getValues:()=>rows.slice()})};
  const registry=p13PrepareRegistry([{id:'test-1',name:'Nytt Namn',aliases:['Tidigare Namn'],active:true},
    {id:'test-2',name:'Avslutad Test',active:false}]);
  const pass={playerId:'test-1',playerName:'Klientnamn',score:21,exerciseCount:1,exercises:['Testövning'],badges:[]};
  const before=readScores(sheet,registry).leaderboard.reduce((sum,r)=>sum+r.score,0);
  assert.throws(()=>savePass(sheet,{...pass,playerId:'test-2'},registry,date));
  assert.equal(rows.length,3);
  savePass(sheet,pass,registry,date);
  assert.equal(rows.length,4);
  assert.equal(rows[1].length,7);
  assert.equal(rows[3][7],'test-1');
  const scores=readScores(sheet,registry).leaderboard;
  assert.equal(scores.find(r=>r.name==='Nytt Namn').score,111);
  assert.equal(scores.find(r=>r.name==='Avslutad Test').score,37);
  assert.equal(scores.reduce((sum,r)=>sum+r.score,0),before+21);
  console.log('OK: 127 historiska poäng + 21 nya = 148; inga gamla rader ändrades.');
}
