// Pure scoring helpers for the isolated P13 migration test. No production I/O.
function p13PrepareRegistry(entries) {
  const ids = new Map(), aliases = new Map();
  const clean = value => String(value ?? "").trim();
  const key = value => clean(value).normalize("NFC").toLocaleLowerCase("sv-SE");
  for (const entry of entries) {
    const id = clean(entry.id), name = clean(entry.name);
    if (!id || !name || ids.has(id)) throw new Error("Missing or repeated participant identity");
    const person = {id, name, active: entry.active === true};
    ids.set(id, person);
    for (const alias of [name, ...(entry.aliases ?? [])]) {
      const k = key(alias);
      if (!k || (aliases.has(k) && aliases.get(k).id !== id))
        throw new Error("Ambiguous historical display name");
      aliases.set(k, person);
    }
  }
  return {ids, aliases, clean, key};
}

function p13ResolveNewPass(payload, registry) {
  const id = registry.clean(payload?.playerId);
  let player = id ? registry.ids.get(id) : registry.aliases.get(registry.key(payload?.playerName));
  if (!player?.active) throw new Error("Participant is not active");
  // The recorded display name comes from the approved registry, not the client.
  return {playerId: player.id, playerName: player.name};
}

function p13AggregatePasses(rows, registry) {
  const totals = new Map();
  for (const row of rows) {
    const id = registry.clean(row.playerId), name = registry.clean(row.playerName);
    const score = row.score === "" || row.score == null ? NaN : Number(row.score);
    if (!name || !Number.isFinite(score)) throw new Error("Invalid score row; stop and reconcile");
    // Never use a name to override an already recorded ID. Never edit old rows.
    const person = id ? registry.ids.get(id) : registry.aliases.get(registry.key(name));
    const key = person ? "id:" + person.id : id ? "unresolved-id:" + id : "legacy:" + name;
    const total = totals.get(key) ?? {name: person?.name ?? name, score: 0, registeredIdentity: Boolean(person)};
    total.score += score;
    totals.set(key, total);
  }
  return [...totals.values()].sort((a,b) => b.score - a.score || a.name.localeCompare(b.name, "sv"));
}

module.exports = {p13PrepareRegistry, p13ResolveNewPass, p13AggregatePasses};

// Run directly with Node to verify the synthetic migration without Google Sheets.
if (require.main === module) {
  const results = (() => {

const check = (v, name) => {if(!v) throw Error(name); return name;};
const rejects = fn => {try {fn();return false;}catch{return true;}};
const entries = [
  {id:"test-1",name:"Nytt Visningsnamn",active:true,aliases:["Tidigare Namn"]},
  {id:"test-2",name:"Avslutad Test",active:false},
  {id:"test-3",name:"Ny Test",active:true}
];
const reg=p13PrepareRegistry(entries);
const rows=Object.freeze([
  Object.freeze({playerName:"Tidigare Namn",score:90}),
  Object.freeze({playerId:"test-1",playerName:"Inaktuellt Namn",score:21}),
  Object.freeze({playerName:"Avslutad Test",score:37}),
  Object.freeze({playerName:"Omappad Historik",score:11}),
  Object.freeze({playerId:"okänt",playerName:"Tidigare Namn",score:2})
]);
const out=p13AggregatePasses(rows,reg);
return [
check(out.find(p=>p.name==="Nytt Visningsnamn").score===111,"Namnbyte behåller historik och nya poäng"),
check(out.find(p=>p.name==="Avslutad Test").score===37,"Tidigare spelare kvar på topplistan"),
check(out.find(p=>p.name==="Omappad Historik").score===11,"Omatchad historik bevaras separat"),
check(out.some(p=>p.name==="Tidigare Namn"&&p.score===2),"Okänt registrerat ID matchas inte på namn"),
check(out.reduce((s,p)=>s+p.score,0)===161,"Oförändrad kontrollsumma"),
check(rejects(()=>p13ResolveNewPass({playerId:"test-2"},reg)),"Avslutad spelare kan inte registrera nya pass"),
check(p13ResolveNewPass({playerId:"test-3",playerName:"Fel namn"},reg).playerName==="Ny Test","Nya pass använder rätt visningsnamn"),
check(rejects(()=>p13PrepareRegistry([...entries,{id:"test-4",name:"Tidigare Namn"}])),"Dubbeltydig mappning stoppas"),
check(p13ResolveNewPass({playerName:"Tidigare Namn"},reg).playerId==="test-1","Gammal klient kan fortsätta under övergång"),
check(rejects(()=>p13AggregatePasses([{playerName:"Test",score:""}],reg)),"Ogiltig poäng stoppar avstämningen")
];
  })();
  for (const result of results) console.log("OK " + result);
}
