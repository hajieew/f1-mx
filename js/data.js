// img: image slug on media.formula1.com · url: team page slug on formula1.com · titles: constructors' championships
// logo: full-colour team logo URL (shown on a light plate) · logoLight: optional white version (dark backgrounds).
//   Load order: assets/logos/<key>.png (logoLight: <key>-light.png) → .svg → these URLs → initials badge in team colours. Leave a URL "" to skip it.
// Map tiles. Default (CARTO_KEY empty): keyless OpenFreeMap vector tiles (needs WebGL + internet), darkened with CSS.
// Optional: paste a free CARTO key (https://carto.com/basemaps/apikey/ , emailed instantly, no account) to use the CARTO dark raster map instead.
const CARTO_KEY = "";
// Track layouts (red lines). Default: GitHub raw file (MIT, OpenStreetMap data). For offline use, download it to assets/circuits/f1-circuits.geojson and set this to that path (serve via http://localhost).
const TRACKS_URL = "https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson";
// livery: key of a texture in assets/liveries/ · body / trim: wing, endplate and mirror colours (main / second element) · skin: optional UV layout overrides (see car3d.js)
// ===== EDIT THIS FILE to update teams, drivers, circuits, maps =====
const TEAMS = {
  redbull:{img:"redbullracing",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/redbullracing/2026redbullracinglogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/redbullracing/2026redbullracinglogowhite.png",url:"red-bull-racing",titles:6,name:"Red Bull Racing",livery:"redbull",body:"#1b2358",trim:"#d8102a",c1:"#1e41ff",c2:"#ff1801",info:"Milton Keynes, UK — Four-time consecutive constructors' era."},
  ferrari:{img:"ferrari",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/ferrari/2026ferrarilogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/ferrari/2026ferrarilogowhite.png",url:"ferrari",titles:16,name:"Ferrari",c1:"#dc0000",c2:"#fff200",livery:"ferrari",body:"#c8000a",trim:"#f4f4f4",info:"Maranello, Italy — The most successful team in F1 history."},
  mercedes:{img:"mercedes",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/mercedes/2026mercedeslogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/mercedes/2026mercedeslogowhite.png",url:"mercedes",titles:8,name:"Mercedes",livery:"mercedes",body:"#111316",trim:"#00a19b",c1:"#00d2be",c2:"#c0c0c0",info:"Brackley, UK — Eight consecutive constructors' titles (2014–21)."},
  mclaren:{img:"mclaren",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/mclaren/2026mclarenlogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/mclaren/2026mclarenlogowhite.png",url:"mclaren",titles:10,name:"McLaren",livery:"mclaren",body:"#ff7300",trim:"#151515",c1:"#ff8000",c2:"#47c7fc",info:"Woking, UK — Papaya-orange racing heritage since 1966."},
  astonmartin:{img:"astonmartin",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/astonmartin/2026astonmartinlogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/astonmartin/2026astonmartinlogowhite.png",url:"aston-martin",titles:0,name:"Aston Martin",livery:"astonmartin",body:"#00594f",trim:"#cedc00",c1:"#006f62",c2:"#cedc00",info:"Silverstone, UK — Green ambition with a new factory."},
  alpine:{img:"alpine",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/alpine/2026alpinelogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/alpine/2026alpinelogowhite.png",url:"alpine",titles:2,name:"Alpine",livery:"alpine",body:"#0a72c8",trim:"#ff7fb8",c1:"#0090ff",c2:"#ff87bc",info:"Enstone, UK — French-badged team with long heritage."},
  williams:{img:"williams",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/williams/2026williamslogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/williams/2026williamslogowhite.png",url:"williams",titles:9,name:"Williams",livery:"williams",body:"#0d47c9",trim:"#37c0ff",c1:"#005aff",c2:"#00a0de",info:"Grove, UK — Nine constructors' titles."},
  haas:{img:"haasf1team",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/haasf1team/2026haasf1teamlogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/haasf1team/2026haasf1teamlogowhite.png",url:"haas",titles:0,name:"Haas",livery:"haas",body:"#16171a",trim:"#e10600",c1:"#e6002b",c2:"#b6babd",info:"Kannapolis, USA — The American team."},
  racingbulls:{img:"racingbulls",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/racingbulls/2026racingbullslogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/racingbulls/2026racingbullslogowhite.png",url:"racing-bulls",titles:0,name:"Racing Bulls",livery:"racingbulls",body:"#eef1f7",trim:"#1f3bd0",c1:"#6692ff",c2:"#ffffff",info:"Faenza, Italy — Red Bull's sister team."},
  audi:{img:"audi",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/audi/2026audilogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/audi/2026audilogowhite.png",url:"audi",titles:0,name:"Audi",livery:"audi",body:"#17181c",trim:"#d1103a",c1:"#f50537",c2:"#c8c8c8",info:"Hinwil/Neuburg — Works Audi entry from 2026."},
  cadillac:{img:"cadillac",logo:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/cadillac/2026cadillaclogo.png",logoLight:"https://media.formula1.com/image/upload/c_fit,h_256/f_png/v1740000000/common/f1/2026/cadillac/2026cadillaclogowhite.png",url:"cadillac",titles:0,name:"Cadillac",livery:"cadillac",body:"#131416",trim:"#eeeeee",c1:"#9aa0a6",c2:"#d4af37",info:"USA — The 11th team, new for 2026."}
};
// Official F1 driver photos (hotlinked from media.formula1.com). If one fails to load, the card falls back to initials.
const F1IMG = (team, code) => `https://media.formula1.com/image/upload/c_fill,w_720/q_auto/v1740000001/common/f1/2026/${team}/${code}/2026${team}${code}right.webp`;
// born: YYYY-MM-DD (age is computed). wins: VERIFY & update. photo: optional "assets/drivers/xxx.jpg"
const DRIVERS = [
 {n:"Max Verstappen",no:1,team:"redbull",cc:"nl",country:"Netherlands",born:"1997-09-30",wins:71,photo:F1IMG("redbullracing","maxver01")},
 {n:"Isack Hadjar",no:6,team:"redbull",cc:"fr",country:"France",born:"2004-09-28",wins:0,photo:F1IMG("redbullracing","isahad01")},
 {n:"Charles Leclerc",no:16,team:"ferrari",cc:"mc",country:"Monaco",born:"1997-10-16",wins:8,photo:F1IMG("ferrari","chalec01")},
 {n:"Lewis Hamilton",no:44,team:"ferrari",cc:"gb",country:"United Kingdom",born:"1985-01-07",wins:105,photo:F1IMG("ferrari","lewham01")},
 {n:"George Russell",no:63,team:"mercedes",cc:"gb",country:"United Kingdom",born:"1998-02-15",wins:5,photo:F1IMG("mercedes","georus01")},
 {n:"Kimi Antonelli",no:12,team:"mercedes",cc:"it",country:"Italy",born:"2006-08-25",wins:0,photo:F1IMG("mercedes","andant01")},
 {n:"Lando Norris",no:4,team:"mclaren",cc:"gb",country:"United Kingdom",born:"1999-11-13",wins:11,photo:F1IMG("mclaren","lannor01")},
 {n:"Oscar Piastri",no:81,team:"mclaren",cc:"au",country:"Australia",born:"2001-04-06",wins:9,photo:F1IMG("mclaren","oscpia01")},
 {n:"Fernando Alonso",no:14,team:"astonmartin",cc:"es",country:"Spain",born:"1981-07-29",wins:32,photo:F1IMG("astonmartin","feralo01")},
 {n:"Lance Stroll",no:18,team:"astonmartin",cc:"ca",country:"Canada",born:"1998-10-29",wins:0,photo:F1IMG("astonmartin","lanstr01")},
 {n:"Pierre Gasly",no:10,team:"alpine",cc:"fr",country:"France",born:"1996-02-07",wins:1,photo:F1IMG("alpine","piegas01")},
 {n:"Franco Colapinto",no:43,team:"alpine",cc:"ar",country:"Argentina",born:"2003-05-27",wins:0,photo:F1IMG("alpine","fracol01")},
 {n:"Alexander Albon",no:23,team:"williams",cc:"th",country:"Thailand",born:"1996-03-23",wins:0,photo:F1IMG("williams","alealb01")},
 {n:"Carlos Sainz",no:55,team:"williams",cc:"es",country:"Spain",born:"1994-09-01",wins:4,photo:F1IMG("williams","carsai01")},
 {n:"Esteban Ocon",no:31,team:"haas",cc:"fr",country:"France",born:"1996-09-17",wins:1,photo:F1IMG("haasf1team","estoco01")},
 {n:"Oliver Bearman",no:87,team:"haas",cc:"gb",country:"United Kingdom",born:"2005-05-08",wins:0,photo:F1IMG("haasf1team","olibea01")},
 {n:"Liam Lawson",no:30,team:"racingbulls",cc:"nz",country:"New Zealand",born:"2002-02-11",wins:0,photo:F1IMG("racingbulls","lialaw01")},
 {n:"Arvid Lindblad",no:41,team:"racingbulls",cc:"gb",country:"United Kingdom",born:"2007-08-08",wins:0,photo:F1IMG("racingbulls","arvlin01")},
 {n:"Nico Hülkenberg",no:27,team:"audi",cc:"de",country:"Germany",born:"1987-08-19",wins:0,photo:F1IMG("audi","nichul01")},
 {n:"Gabriel Bortoleto",no:5,team:"audi",cc:"br",country:"Brazil",born:"2004-10-14",wins:0,photo:F1IMG("audi","gabbor01")},
 {n:"Valtteri Bottas",no:77,team:"cadillac",cc:"fi",country:"Finland",born:"1989-08-28",wins:10,photo:F1IMG("cadillac","valbot01")},
 {n:"Sergio Pérez",no:11,team:"cadillac",cc:"mx",country:"Mexico",born:"1990-01-26",wins:6,photo:F1IMG("cadillac","serper01")}
];
// Hand-made fallback layouts [lat,lng] used by the race game when the online dataset can't be loaded (keyed by trackId).
// Baku: the 85 vertices of the OpenStreetMap centre-line in bacinger/f1-circuits. Starts on the start/finish line, anti-clockwise.
const TRACK_FALLBACKS = {"az-2016":[[40.37269,49.85325],[40.37327,49.85502],[40.37333,49.85512],[40.37341,49.85518],[40.37349,49.85519],[40.37361,49.85516],[40.37437,49.85469],[40.37522,49.85419],[40.37609,49.85368],[40.37613,49.8536],[40.37615,49.8535],[40.37563,49.8518],[40.37502,49.84972],[40.37405,49.84688],[40.37319,49.84444],[40.3731,49.84423],[40.37291,49.84419],[40.37121,49.8451],[40.3711,49.84509],[40.37089,49.84447],[40.37049,49.84324],[40.37011,49.84241],[40.36988,49.84193],[40.36969,49.84173],[40.36948,49.84174],[40.36924,49.84186],[40.36913,49.84182],[40.36901,49.84166],[40.36809,49.84007],[40.36743,49.83895],[40.36717,49.83848],[40.36707,49.83832],[40.36707,49.83817],[40.36718,49.83805],[40.36852,49.83744],[40.36873,49.83734],[40.36876,49.83724],[40.36872,49.83709],[40.3688,49.83689],[40.36886,49.83673],[40.36885,49.83643],[40.36886,49.83626],[40.36892,49.83617],[40.36905,49.83612],[40.36932,49.83601],[40.36945,49.83589],[40.36943,49.83572],[40.36924,49.83502],[40.36904,49.83438],[40.36854,49.83298],[40.36807,49.83195],[40.36792,49.83169],[40.36769,49.83154],[40.36698,49.83127],[40.36612,49.83094],[40.36596,49.83093],[40.36417,49.83107],[40.364,49.83105],[40.36391,49.83111],[40.36296,49.83348],[40.36281,49.83389],[40.36264,49.83436],[40.36254,49.83467],[40.36257,49.83484],[40.36275,49.83499],[40.36318,49.8353],[40.36366,49.83564],[40.36411,49.83595],[40.3642,49.83603],[40.36539,49.83775],[40.36556,49.83799],[40.36583,49.83814],[40.36672,49.83833],[40.36691,49.83839],[40.36707,49.83853],[40.36723,49.83882],[40.36861,49.84116],[40.36885,49.84159],[40.36896,49.84186],[40.36923,49.84262],[40.36977,49.84428],[40.3703,49.84588],[40.37082,49.84746],[40.37122,49.84868],[40.37211,49.85144]]};
// Season shown by the calendar. Entries with a different `season` (e.g. the 2027 Türkiye GP) are previews: listed with a
// "NEW 2027" badge + countdown, kept OUT of the 2026 round counts, but still on the World Map, in the F1 Race game and as a 3D map.
const SEASON = 2026;
// 2026 F1 calendar (23 rounds; Bahrain GP moved to Sepang, Saudi Arabian GP cancelled). image: optional "assets/circuits/xxx.jpg"
// Track layout fields (race game + maps): trackId = feature id in bacinger/f1-circuits (matched by id first, then by distance),
// dir = official driving direction "cw" | "ccw" ("fig8" = figure-of-eight, not checked), km = official lap length (debug verdict),
// optional startOff = metres to move the start/finish line along the lap (+ forward / - back).
const CIRCUITS = [
 {round:1,country:"Australia",cc:"au",gp:"Australian Grand Prix",circuit:"Albert Park Circuit",city:"Melbourne",lat:-37.8497,lng:144.968,trackId:"au-1953",dir:"cw",km:5.278,from:"2026-03-06",to:"2026-03-08"},
 {round:2,country:"China",cc:"cn",gp:"Chinese Grand Prix",circuit:"Shanghai International Circuit",city:"Shanghai",lat:31.3389,lng:121.2197,trackId:"cn-2004",dir:"cw",km:5.451,from:"2026-03-13",to:"2026-03-15",sprint:true},
 {round:3,country:"Japan",cc:"jp",gp:"Japanese Grand Prix",circuit:"Suzuka",city:"Suzuka",lat:34.8431,lng:136.5407,trackId:"jp-1962",dir:"fig8",km:5.807,from:"2026-03-27",to:"2026-03-29"},
 {round:4,country:"USA",cc:"us",gp:"Miami Grand Prix",circuit:"Miami International Autodrome",city:"Miami Gardens",lat:25.9581,lng:-80.2389,trackId:"us-2022",dir:"ccw",km:5.412,from:"2026-05-01",to:"2026-05-03",sprint:true},
 {round:5,country:"Canada",cc:"ca",gp:"Canadian Grand Prix",circuit:"Circuit Gilles Villeneuve",city:"Montreal",lat:45.5,lng:-73.5228,trackId:"ca-1978",dir:"cw",km:4.361,from:"2026-05-22",to:"2026-05-24",sprint:true},
 {round:6,country:"Monaco",cc:"mc",gp:"Monaco Grand Prix",circuit:"Circuit de Monaco",city:"Monte Carlo",lat:43.7347,lng:7.4206,trackId:"mc-1929",dir:"cw",km:3.337,from:"2026-06-05",to:"2026-06-07"},
 {round:7,country:"Spain",cc:"es",gp:"Barcelona-Catalunya Grand Prix",circuit:"Circuit de Barcelona-Catalunya",city:"Montmeló",lat:41.57,lng:2.2611,trackId:"es-1991",dir:"cw",km:4.657,from:"2026-06-12",to:"2026-06-14"},
 {round:8,country:"Austria",cc:"at",gp:"Austrian Grand Prix",circuit:"Red Bull Ring",city:"Spielberg",lat:47.2197,lng:14.7647,trackId:"at-1969",dir:"cw",km:4.318,from:"2026-06-26",to:"2026-06-28"},
 {round:9,country:"United Kingdom",cc:"gb",gp:"British Grand Prix",circuit:"Silverstone",city:"Silverstone",lat:52.0786,lng:-1.0169,trackId:"gb-1948",dir:"cw",km:5.891,from:"2026-07-03",to:"2026-07-05",sprint:true},
 {round:10,country:"Belgium",cc:"be",gp:"Belgian Grand Prix",circuit:"Spa-Francorchamps",city:"Stavelot",lat:50.4372,lng:5.9714,trackId:"be-1925",dir:"cw",km:7.004,z:13,from:"2026-07-17",to:"2026-07-19"},
 {round:11,country:"Hungary",cc:"hu",gp:"Hungarian Grand Prix",circuit:"Hungaroring",city:"Mogyoród",lat:47.5789,lng:19.2486,trackId:"hu-1986",dir:"cw",km:4.381,from:"2026-07-24",to:"2026-07-26"},
 {round:12,country:"Netherlands",cc:"nl",gp:"Dutch Grand Prix",circuit:"Zandvoort",city:"Zandvoort",lat:52.3888,lng:4.5409,trackId:"nl-1948",dir:"cw",km:4.259,from:"2026-08-21",to:"2026-08-23",sprint:true},
 {round:13,country:"Italy",cc:"it",gp:"Italian Grand Prix",circuit:"Monza",city:"Monza",lat:45.6156,lng:9.2811,trackId:"it-1922",dir:"cw",km:5.793,from:"2026-09-04",to:"2026-09-06"},
 {round:14,country:"Spain",cc:"es",gp:"Spanish Grand Prix",circuit:"Madring",city:"Madrid",lat:40.4647,lng:-3.6153,trackId:"es-2026",dir:"cw",km:5.474,from:"2026-09-11",to:"2026-09-13"},
 {round:15,country:"Azerbaijan",cc:"az",gp:"Azerbaijan Grand Prix",circuit:"Baku City Circuit",city:"Baku",lat:40.3725,lng:49.8533,trackId:"az-2016",dir:"ccw",km:6.003,from:"2026-09-24",to:"2026-09-26"},
 {round:16,country:"Malaysia",cc:"my",gp:"Bahrain Grand Prix (in Malaysia)",circuit:"Sepang International Circuit",city:"Sepang",lat:2.7608,lng:101.7381,trackId:"my-1999",dir:"cw",km:5.543,from:"2026-10-02",to:"2026-10-04"},
 {round:17,country:"Singapore",cc:"sg",gp:"Singapore Grand Prix",circuit:"Marina Bay Street Circuit",city:"Singapore",lat:1.2914,lng:103.8639,trackId:"sg-2008",dir:"ccw",km:4.94,from:"2026-10-09",to:"2026-10-11",sprint:true},
 {round:18,country:"USA",cc:"us",gp:"United States Grand Prix",circuit:"Circuit of the Americas",city:"Austin",lat:30.1328,lng:-97.6411,trackId:"us-2012",dir:"ccw",km:5.513,from:"2026-10-23",to:"2026-10-25"},
 {round:19,country:"Mexico",cc:"mx",gp:"Mexico City Grand Prix",circuit:"Autódromo Hermanos Rodríguez",city:"Mexico City",lat:19.4042,lng:-99.0907,trackId:"mx-1962",dir:"cw",km:4.304,from:"2026-10-30",to:"2026-11-01"},
 {round:20,country:"Brazil",cc:"br",gp:"São Paulo Grand Prix",circuit:"Interlagos",city:"São Paulo",lat:-23.7036,lng:-46.6997,trackId:"br-1940",dir:"ccw",km:4.309,from:"2026-11-06",to:"2026-11-08"},
 {round:21,country:"USA",cc:"us",gp:"Las Vegas Grand Prix",circuit:"Las Vegas Strip Circuit",city:"Las Vegas",lat:36.1147,lng:-115.1728,trackId:"us-2023",dir:"ccw",km:6.201,from:"2026-11-19",to:"2026-11-21"},
 {round:22,country:"Qatar",cc:"qa",gp:"Qatar Grand Prix",circuit:"Lusail",city:"Lusail",lat:25.49,lng:51.4542,trackId:"qa-2004",dir:"cw",km:5.419,from:"2026-11-27",to:"2026-11-29"},
 {round:23,country:"UAE",cc:"ae",gp:"Abu Dhabi Grand Prix",circuit:"Yas Marina",city:"Abu Dhabi",lat:24.4672,lng:54.6031,trackId:"ae-2009",dir:"ccw",km:5.281,from:"2026-12-04",to:"2026-12-06"},
 {country:"Saudi Arabia",cc:"sa",gp:"Saudi Arabian Grand Prix",circuit:"Jeddah Corniche Circuit",city:"Jeddah",lat:21.6319,lng:39.1044,trackId:"sa-2021",dir:"ccw",km:6.174,from:"2026-04-17",to:"2026-04-19",cancelled:true},
 // ---- 2027 preview (keep at the END: the F1 Race game saves circuits by index) ----
 // Türkiye returns in 2027 on a 5-year deal. round = label until the 2027 calendar is published.
 {round:"2027 · TBA",season:2027,next:true,country:"Türkiye",cc:"tr",gp:"Türkiye Grand Prix",circuit:"Istanbul Park",city:"Istanbul (Tuzla)",lat:40.9517,lng:29.4050,trackId:"tr-2005",dir:"ccw",km:5.338,z:13,from:"2027-10-01",to:"2027-10-03",
  facts:{length:"5.338 km",turns:14,dir:"Anti-clockwise",note:"Famous Turn 8: a long, fast multi-apex left-hander"}}
];
// Maps for the intro + Home background (Settings → Map). "baku" is built procedurally in js/baku3d.js. Add more here + a scene file.
const MAPS = [
  {id:"studio",name:"Studio",info:"Dark studio floor (default)",q:"default dark carbon plain"},
  {id:"baku",name:"Baku City Circuit",cc:"az",info:"Old City walls, Flame Towers, sunset over the Caspian",q:"azerbaijan azerbaijani grand prix icheri sheher caspian"},
  {id:"albert",name:"Albert Park (Melbourne)",cc:"au",info:"Silver lake, Melbourne skyline, palm-lined Lakeside Drive",q:"australia australian grand prix melbourne victoria"},
  {id:"shanghai",name:"Shanghai International Circuit",cc:"cn",info:"Wing-roof grandstand, lake pavilions on stilts, Chinese flags",q:"china chinese grand prix jiading"},
  {id:"suzuka",name:"Suzuka Circuit",cc:"jp",info:"Ferris wheel, cherry blossoms, crossover bridge, Mie hills",q:"japan japanese grand prix mie honda figure eight"},
  {id:"miami",name:"Miami International Autodrome",cc:"us",info:"Fake marina with yachts, Hard Rock Stadium, palms, teal & pink",q:"usa united states american florida miami gardens grand prix hard rock stadium"},
  {id:"montreal",name:"Circuit Gilles Villeneuve (Montreal)",cc:"ca",info:"Wall of Champions, Olympic basin, Biosphere, Montreal skyline",q:"canada canadian grand prix montreal quebec ile notre-dame canadien"},
  {id:"monaco",name:"Circuit de Monaco (Monte Carlo)",cc:"mc",info:"Harbour full of yachts, Casino, Prince's Palace, hillside town",q:"monaco monte-carlo monte carlo grand prix port hercule casino principality"},
  {id:"barcelona",name:"Circuit de Barcelona-Catalunya",cc:"es",info:"Main grandstand roof, timing totem, gravel traps, dry Catalan hills",q:"spain spanish grand prix montmelo montmeló catalunya catalonia espana la caixa"},
  {id:"redbullring",name:"Red Bull Ring (Spielberg)",cc:"at",info:"Bull of Spielberg, wing grandstand, orange fans, Styrian forests & Alps",q:"austria austrian grand prix spielberg styria steiermark red bull oesterreich"},
  {id:"silverstone",name:"Silverstone Circuit",cc:"gb",info:"The Wing, RAF airfield hangars, Union Jacks, English countryside",q:"uk united kingdom britain british grand prix england northamptonshire wing hangar straight"},
  {id:"spa",name:"Circuit de Spa-Francorchamps",cc:"be",info:"Ardennes forest, Raidillon hill, red/yellow run-off, misty sky",q:"belgium belgian grand prix ardennes eau rouge raidillon stavelot francorchamps la source"},
  {id:"hungaroring",name:"Hungaroring (Budapest)",cc:"hu",info:"Dry golden hills, sunflowers, Hungarian & Finnish flags",q:"hungary hungarian grand prix mogyorod mogyoród budapest finland finnish"},
  {id:"zandvoort",name:"Circuit Zandvoort",cc:"nl",info:"North Sea dunes, banked corner, orange grandstand, wind turbines",q:"netherlands dutch holland grand prix zandvoort verstappen orange dunes beach"},
  {id:"monza",name:"Autodromo Nazionale Monza",cc:"it",info:"Park trees, old concrete banking, tifosi in red, Italian flags",q:"italy italian grand prix monza ferrari tifosi parabolica park temple of speed"},
  {id:"madrid",name:"Madrid – Madring (IFEMA)",cc:"es",info:"Cuatro Torres skyline, banked wall corner, red & yellow",q:"spain spanish grand prix madring ifema madrid"},
  {id:"singapore",name:"Marina Bay Street Circuit",cc:"sg",info:"Night race: Marina Bay skyline, Singapore Flyer, floodlights",q:"singapore singaporean grand prix marina bay night flyer"},
  {id:"austin",name:"Circuit of the Americas (Austin)",cc:"us",info:"COTA tower, big hill, Texas flags, golden sun",q:"usa united states texas austin cota grand prix tower"},
  {id:"mexico",name:"Autódromo Hermanos Rodríguez",cc:"mx",info:"Foro Sol stadium, volcanoes, Mexican flags",q:"mexico mexican grand prix mexico city foro sol rodriguez"},
  {id:"interlagos",name:"Interlagos (São Paulo)",cc:"br",info:"Green hills, palms, yellow stands, Brazilian flags",q:"brazil brazilian grand prix sao paulo interlagos carlos pace"},
  {id:"lasvegas",name:"Las Vegas Strip Circuit",cc:"us",info:"Neon night, the Sphere, casino towers",q:"usa united states nevada las vegas strip sphere neon grand prix"},
  {id:"qatar",name:"Lusail International Circuit",cc:"qa",info:"Desert dusk, floodlight ring, dunes, Doha towers",q:"qatar qatari grand prix lusail doha desert"},
  {id:"abudhabi",name:"Yas Marina Circuit (Abu Dhabi)",cc:"ae",info:"Twilight, hotel arch over the track, marina yachts",q:"uae emirates abu dhabi yas marina grand prix twilight hotel"},
  {id:"bahrain",name:"Bahrain International Circuit",cc:"bh",info:"Sakhir desert, palms, sky-bridge tower",q:"bahrain sakhir grand prix desert"},
  {id:"turkiye",name:"Istanbul Park (Türkiye)",cc:"tr",info:"Tuzla hills, red grandstand, Turkish flags, minarets on the skyline",q:"turkey turkish turkiye türkiye istanbul tuzla grand prix intercity park bosphorus 2027"},
  {id:"jeddah",name:"Jeddah Corniche Circuit",cc:"sa",info:"Night race by the Red Sea, high-rise coast, neon boards",q:"saudi arabia jeddah corniche grand prix red sea night"}
];
// [id, nav label, icon, Home tile description]
const PAGES = [["home","Home","🏁",""],["drivers","Drivers","👤","Numbers, nations & wins"],["teams","Teams","🏎️","Cars, line-ups & titles"],["circuits","Grand Prix","🏟️","The full 2026 calendar"],["map","World Map","🗺️","Every circuit, real layouts"],["games","Games","🎮","Reaction test & F1 Race"],["settings","Settings","⚙️","Team, map & intro"]];
