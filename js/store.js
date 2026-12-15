const Store = (() => {
  const KEY = "f1mx.prefs", DEF = {team:"ferrari",map:"studio",skipIntro:false,carbon:true,volume:.7,muted:false,reaction:{best:null,times:[],total:0,jumps:0}};
  let p = {...DEF};
  try { p = {...DEF, ...JSON.parse(localStorage.getItem(KEY) || "{}")}; } catch(e){}
  // sound: volume 0–1 (older saves may hold 0–100 or a string), muted boolean; the old `sfx` switch maps to muted
  let v = typeof p.volume === "string" ? parseFloat(p.volume) : p.volume;
  if (typeof v !== "number" || !isFinite(v)) v = DEF.volume; else if (v > 1) v = v <= 100 ? v / 100 : 1;
  p.volume = Math.max(0, Math.min(1, v));
  if (typeof p.muted !== "boolean") p.muted = p.sfx === false || p.sfx === 0 || p.sfx === "off";
  delete p.sfx;
  if (typeof TEAMS !== "undefined" && !TEAMS[p.team]) p.team = DEF.team;          // stale team / map ids from older versions
  if (typeof MAPS !== "undefined" && !MAPS.some(m => m.id === p.map)) p.map = DEF.map;
  if (!p.reaction || typeof p.reaction !== "object") p.reaction = {...DEF.reaction};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch(e){} };
  return { get:k=>p[k], set(k,v){p[k]=v;save();}, reset(){p={...DEF};save();} };
})();
