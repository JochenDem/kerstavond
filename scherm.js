const $ = i => document.getElementById(i), TAU = Math.PI * 2;
const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32 * n; };
const kies = a => a[Math.floor(rnd(a.length))];
const klem = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- toestand: dit scherm is de baas ---------- */
const nieuw = () => ({
  code: Array.from({ length: 5 }, () => kies([...'ABCDEFGHJKMNPQRSTUVWXYZ23456789'])).join(''),
  fase: 'lobby', deel: 'kind', spel: 'rad', opdrachten: true, spelers: [], starter: null, winnaar: null, kaart: null, lijst: [], gift: null, gever: null, rij: [], plek: 0, v9: 1
});
let S, fotos = {};
try { S = JSON.parse(localStorage.kerst); fotos = JSON.parse(localStorage.kerstFotos || '{}'); } catch {}
if (!S?.code) S = nieuw();
if (['bezig', 'aftellen', 'race'].includes(S.fase)) S.fase = 'klaar';
S.lijst ||= []; S.rij ||= []; S.spel = 'rad'; S.spelers.forEach(p => p.los ??= p.gekregen);
const beeld = {}, groot = {}, metMuts = id => S.icoon?.[id] && !S.icoon[id].startsWith('eigen:'); // icoontje draagt zelf al een muts
let fotosNieuw = false;
const laadFoto = id => { const i = new Image(); i.onload = () => beeld[id] = i; i.src = fotos[id]; };
Object.keys(fotos).forEach(laadFoto);

const sp = id => S.spelers.find(p => p.id === id);
const groep = () => S.spelers.filter(p => p.groep === S.deel);
// S.lijst: pakjes met gever en ontvanger(s). p.pakjes: losse pakjes zonder gever.
const open = p => S.lijst.filter(g => !g.weg && g.voor.includes(p.id));
const rest = p => open(p).length + p.pakjes - p.los;
const rijtje = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a.at(-1);
// Eerlijk: eerst iedereen één pakje, dan pas een tweede ronde.
const pot = () => { const g = groep().filter(p => rest(p) > 0), m = Math.min(...g.map(p => p.gekregen)); return g.filter(p => p.gekregen === m); };
// Sleerace: iedereen van de groep rijdt mee. De aankomst bepaalt de volgorde
// en elke rijder krijgt daarna een pakje. S.rij = wie er nog moet krijgen.
const metPakje = () => groep().filter(p => rest(p) > 0);
const rijders = () => over(S.deel) ? (metPakje().length > 1 ? groep() : metPakje()) : [];
const spelers = () => S.spel === 'slee' ? rijders() : pot();
// Rad met pakjeslijst: draai 1 kiest de schenker, draai 2 voor wie het is.
const sleutel = g => g.gevers.join('+');
const vrijeLijst = () => S.lijst.filter(g => !g.weg && sp(g.voor[0])?.groep === S.deel);
const tweeDraai = () => S.spel === 'rad' && vrijeLijst().length > 0;
const vanGever = () => vrijeLijst().filter(g => sleutel(g) === S.gever);
const namen = ids => rijtje(ids.map(i => sp(i)?.naam || ''));
// Bij de kinderen de naam uit de lijst (opa en oma), bij de volwassenen de voornamen.
const geverNaam = () => !S.gever ? '' : S.deel === 'kind' && vanGever()[0]?.van || namen(S.gever.split('+'));
const hoofd = t => t.charAt(0).toUpperCase() + t.slice(1);
const over = d => S.lijst.filter(g => !g.weg && sp(g.voor[0])?.groep === d).length + S.spelers.filter(p => p.groep === d).reduce((s, p) => s + Math.max(0, p.pakjes - p.los), 0);

const KAARTEN = {
  kind: ['Waggel als een pinguïn naar je pakje.', 'Doe een giraffe na: maak je nek zo lang als je kan!', 'Spring als een kangoeroe naar je pakje.', 'Loop als een krab: zijwaarts!',
    'Doe een aap na en krab onder je oksels.', 'Sta als een flamingo op één been en tel tot tien.', 'Doe een kip na en leg een ei.', 'Zwaai met je armen als een inktvis.',
    'Stap als een robot: piep, piep, boem!', 'Wandel als een deftige koning of koningin.', 'Stap als een cowboy naar je pakje.', 'Loop achterstevoren naar je pakje.', 'Loop over een onzichtbaar koord. Niet vallen!'],
  volw: ['Zing het refrein van een kerstliedje. De rest beoordeelt.', 'Raad wat erin zit. Mis? Dan help jij straks afruimen.', 'Geef iemand aan tafel een oprecht compliment.',
    'Vertel je ergste kerstcadeau ooit, zonder namen.', 'Open je pakje met één hand.', 'Breng een toost uit in precies vijf woorden.',
    'Kies iemand die je pakje voor jou openmaakt.', 'Praat als de Kerstman tot het volgende pakje.', 'Kijk dolgelukkig, nog vóór je het opent.', 'Vertel je mooiste kerstherinnering in één zin.']
};
// Weetjes: enkel bij de volwassenen, af en toe, terwijl de gevers in beeld staan. Elk één keer.
const WEETJES = [
  'Wist je dat mannelijke rendieren hun gewei meestal al vóór Kerstmis verliezen? Rudolf was dus wellicht een meisje.',
  'Wist je dat geiten rechthoekige pupillen hebben?',
  'Wist je dat Jingle Bells in 1965 als eerste liedje in de ruimte werd gespeeld?',
  'Wist je dat het woord Kerstmis nergens voorkomt in de tekst van Jingle Bells?',
  'Wist je dat de ogen van een rendier in de winter van goud naar blauw verkleuren?',
  'Wist je dat sneeuw eigenlijk niet wit is, maar doorzichtig?'
];
function trekWeetje() {
  S.weetje = null; if (S.deel !== 'volw' || !S.opdrachten) return;
  S.gezienW ||= []; S.sinds = (S.sinds ?? 1) + 1;
  // Eerst de eigen weetjes van de familie (uit opdrachten.txt), daarna de rest.
  const los = l => (l || []).filter(w => !S.gezienW.includes(w)), eigen = los(S.eigenW), vrij = eigen.length ? eigen : los(WEETJES); if (!vrij.length || S.sinds < 3 || (S.sinds < 5 && rnd(1) < .5)) return;
  S.weetje = kies(vrij); S.gezienW.push(S.weetje); S.sinds = 0;
}
// Eerst alle opdrachten één keer, dan pas opnieuw; en nooit twee keer dezelfde voor één persoon
// zolang er nog andere zijn. Blijft kloppen na herladen.
const trekKaart = () => {
  const wie = S.gift.voor; S.gehad ||= []; S.kreeg ||= {};
  const had = k => wie.some(i => S.kreeg[i]?.includes(k)), keer = k => S.gehad.filter(g => g === k).length;
  // Eerst de persoonlijke teksten (versleuteld in opdrachten.txt), daarna de algemene.
  let k = wie.length === 1 && (S.persoonlijk?.[wie[0]] || []).find(k => !had(k));
  if (!k) {
    const alle = KAARTEN[S.deel], nieuw = alle.filter(k => !had(k)), v = nieuw.length ? nieuw : alle, min = Math.min(...v.map(keer));
    k = kies(v.filter(k => keer(k) === min && (v.length === 1 || k !== S.gehad.at(-1)))) || kies(v);
  }
  S.gehad.push(k); wie.forEach(i => (S.kreeg[i] ||= []).push(k)); return k;
};

const lijn = new Lijn(S.code, 'tv', ontvang, ok => $('lijn').hidden = ok);
const mee = {};
let uit = false; // staat het spel in een nieuwer venster open, dan zwijgt dit venster
function stuurStand() { if (uit) return; lijn.stuur({ t: 'stand', n: Date.now(), S: { ...S, lijst: undefined, persoonlijk: undefined, eigenW: undefined, gezienW: undefined, gehad: undefined, kreeg: undefined, icoon: undefined, geverNaam: hoofd(geverNaam()), metLijst: S.lijst.length > 0, spelers: S.spelers.map(p => ({ ...p, tot: p.gekregen + rest(p) })), pot: spelers().map(p => p.id), over: { kind: over('kind'), volw: over('volw') }, metFoto: Object.keys(fotos) } }); }
function bewaar() {
  if (uit) return;
  try { localStorage.kerst = JSON.stringify(S); if (fotosNieuw) { localStorage.kerstFotos = JSON.stringify(fotos); fotosNieuw = false; } } catch {}
  toon(); stuurStand();
}
setInterval(stuurStand, 10000);
let helloT;
function ontvang(m) {
  if (uit) return;
  if (m.pid) mee[m.pid] = Date.now();
  const vrij = !['bezig', 'aftellen', 'race'].includes(S.fase);
  if (['start', 'volgende', 'terug'].includes(m.t) && m.f && m.f !== S.fase) return; // andere gsm was eerst
  if (['deel', 'spel', 'speel', 'start'].includes(m.t)) $('begin').hidden = true;
  switch (m.t) {
    case 'reset': doeReset(); return;
    case 'hallo': clearTimeout(helloT); helloT = setTimeout(() => { toon(); stuurStand(); }, 150); return;
    case 'speler': {
      const p = sp(m.p.id), v = { naam: String(m.p.naam).slice(0, 18), groep: m.p.groep === 'volw' ? 'volw' : 'kind', pakjes: klem(m.p.pakjes | 0, 0, 20) };
      if (p) Object.assign(p, v); else S.spelers.push({ id: m.p.id, gekregen: 0, los: 0, ...v });
      break;
    }
    case 'foto': if (!/^data:image\/jpeg;base64,/.test(m.data)) return; fotosNieuw = true; fotos[m.id] = m.data; laadFoto(m.id); if (S.icoon?.[m.id]) { S.icoon[m.id] = 'eigen:' + S.icoon[m.id].replace('eigen:', ''); delete groot[m.id]; } break;
    case 'wis': if (!vrij) return; S.spelers = S.spelers.filter(p => p.id !== m.id); S.lijst.forEach(g => g.voor = g.voor.filter(i => i !== m.id)); S.lijst = S.lijst.filter(g => g.voor.length); fotosNieuw = true; delete fotos[m.id]; delete beeld[m.id]; if (S.starter === m.id) S.starter = null; if (S.winnaar === m.id) { S.winnaar = null; S.fase = 'klaar'; } break;
    case 'deel': if (!vrij) return; if (S.deel !== m.v) S.spel = 'rad'; S.deel = m.v; S.gever = null; S.starter = null; S.rij = []; S.plek = 0; S.fase = over(m.v) ? 'klaar' : 'finale'; break;
    case 'spel': if (!vrij) return; S.spel = m.v; S.gever = null; S.rij = []; if (S.fase !== 'winnaar') S.fase = over(S.deel) ? 'klaar' : 'finale'; break;
    case 'opdrachten': S.opdrachten = !!m.v; break;
    case 'lobby': if (!vrij) return; S.fase = 'lobby'; break;
    case 'speel': if (!vrij) return; S.fase = over(S.deel) ? 'klaar' : 'finale'; break;
    case 'start': start(m.kracht); return;
    case 'tik': if (race) { const r = race.find(r => r.id === m.pid); if (r) { r.tikt = true; r.tempo = klem(m.n / .5 / 7, 0, 1); r.tikT = T; } } return;
    case 'volgende': volgende(); return;
    case 'terug': if (S.fase !== 'winnaar' || !sp(S.winnaar)) return; S.gift.voor.forEach(i => sp(i) && sp(i).gekregen--); if (S.gift.id) { const g = S.lijst.find(g => g.id === S.gift.id); if (g) g.weg = false; } else sp(S.winnaar).los--; S.rij = []; S.plek = 0; S.winnaar = null; S.fase = 'klaar'; break;
    case 'opnieuw': if (!vrij) return; S.gehad = []; S.kreeg = {}; S.gezienW = []; S.sinds = 1; S.weetje = null; S.spelers.forEach(p => p.gekregen = p.los = 0); S.lijst.forEach(g => g.weg = false); S.rij = []; S.plek = 0; Object.assign(S, { fase: 'lobby', starter: null, winnaar: null }); break;
    default: return;
  }
  bewaar();
}
function volgendeUitRij() {
  while (S.rij.length) { const { id, plek } = S.rij.shift(); if (sp(id) && rest(sp(id)) > 0) { S.plek = plek; wint(id); return true; } }
  S.plek = 0; return false;
}
function volgende() { if (S.fase !== 'winnaar') return; if (volgendeUitRij()) return; S.starter = S.winnaar; S.winnaar = null; S.fase = over(S.deel) ? 'klaar' : 'finale'; if (S.fase === 'finale') { feest(); if (over(S.deel === 'kind' ? 'volw' : 'kind')) $('begin').hidden = false; } bewaar(); }
function start(kracht) {
  if (S.fase === 'gever') return draaiVoorWie(klem(+kracht || .5, 0, 1));
  if (S.fase !== 'klaar') return;
  if (tweeDraai()) {
    const v = geverVakken(); kracht = klem(+kracht || .5, 0, 1); S.gever = null;
    if (new Set(v.map(i => i.k)).size === 1) return toonGever(v[0].k);
    S.fase = 'bezig'; startRad(v, kracht, i => toonGever(i.k)); bewaar(); return;
  }
  const p = spelers(); if (!p.length) return; S.rij = []; S.plek = 0;
  kracht = klem(+kracht || .5, 0, 1);
  if (p.length === 1) return wint(p[0].id);
  if (S.spel === 'slee') { S.fase = 'aftellen'; maakRace(p); let k = 3; const tik = () => { if (k) { $('tel').textContent = k--; toonNoot(523, .25); setTimeout(tik, 900); } else { $('tel').textContent = ''; toonNoot(1046, .5); S.fase = 'race'; bewaar(); } }; tik(); }
  else { S.fase = 'bezig'; S.spel === 'boom' ? startBoom(p, kracht) : startRad(radVakken(p), kracht, i => wint(i.k)); }
  bewaar();
}
let geefNr = 0; // een timer van een vorige beurt mag deze beurt niet doen doorspringen
function toonGever(k) {
  const nr = ++geefNr;
  S.gever = k; S.fase = 'gever'; gevT = T; trekWeetje(); setTimeout(() => { if (S.fase === 'gever') { sterren(W * .7 - 200, 420, 45); sterren(W * .7 + 200, 420, 45); } }, 350); toonNoot(1046, .9); toonNoot(1318, 1.1, .15); bewaar();
  // Is er maar één mogelijkheid, dan hoeft er geen tweede draai.
  if (new Set(vanGever().map(g => g.voor.join())).size === 1) setTimeout(() => { if (nr === geefNr && S.fase === 'gever' && S.gever === k) start(.5); }, S.weetje ? 9000 : 4000);
}
function draaiVoorWie(kracht) {
  const g = vanGever(); if (!g.length) { S.gever = null; S.fase = 'klaar'; return bewaar(); }
  const v = voorVakken(); if (new Set(v.map(i => i.k)).size === 1) return wint(g[0].voor[0], g[0]);
  S.fase = 'bezig'; startRad(v, kracht, i => { const h = vanGever().find(g => g.voor.join('+') === i.k); wint(h.voor[0], h); }); bewaar();
}
function wint(id, gekozen) {
  race = null; boom = null;
  const g = gekozen || kies(open(sp(id))); S.gever = null;
  if (g) g.weg = true; else sp(id).los++;
  S.gift = g ? { id: g.id, van: g.van, gevers: g.gevers, voor: [...g.voor] } : { id: null, van: '', gevers: [], voor: [id] };
  S.rij = S.rij.filter(r => !S.gift.voor.includes(r.id)); // samen gekregen telt voor allebei
  S.gift.voor.forEach(i => sp(i).gekregen++); S.winnaar = id; S.fase = 'winnaar'; S.kaart = S.opdrachten ? trekKaart() : null; winT = T;
  melodie(); setTimeout(feest, 500); bewaar();
}
addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') { if (!$('begin').hidden) return; e.preventDefault(); S.fase === 'winnaar' ? volgende() : start(.6); } if (e.key === 'f') document.documentElement.requestFullscreen?.(); });

/* ---------- pakjeslijst uit een persoonlijke link (#lijst=...) ----------
   Namen staan zo enkel in die link en in deze browser, niet in de openbare code. */
const bytes = t => Uint8Array.from(atob(t.trim().replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function ontsleutel(bestand, sleutel) {
  const d = bytes(await (await fetch(bestand, { cache: 'no-store' })).text());
  const k = await crypto.subtle.importKey('raw', Uint8Array.from(sleutel.match(/../g), h => parseInt(h, 16)), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, k, d.slice(12))));
}
// Getekende icoontjes: klein (gezicht) voor rad en boom, groot voor de winnaar.
// De sleutel blijft in deze browser, dus nieuwe icoontjes komen mee bij herladen.
async function laadIconen() {
  let k; try { k = localStorage.kerstSleutel; } catch {} if (!k) return;
  try {
    const I = await ontsleutel('iconen.txt', k); S.icoon ||= {};
    for (const [n, o] of Object.entries(I)) {
      const p = S.spelers.find(p => p.naam.trim().toLowerCase() === n.toLowerCase()); if (!p || S.icoon[p.id] === 'eigen:' + o.v) continue;
      if (S.icoon[p.id] !== o.v || !fotos[p.id]) { S.icoon[p.id] = o.v; fotosNieuw = true; fotos[p.id] = o.k; laadFoto(p.id); }
      const g = new Image(); g.onload = () => groot[p.id] = g; g.src = o.g;
    }
    const O = await ontsleutel('opdrachten.txt', k); S.persoonlijk = {}; S.eigenW = O._weetjes;
    for (const p of S.spelers) { const o = Object.entries(O).find(([n]) => n.toLowerCase() === p.naam.trim().toLowerCase()); if (o) S.persoonlijk[p.id] = o[1]; }
    bewaar();
  } catch (e) { console.error('Icoontjes niet geladen', e); }
}
async function laadLijst() {
  // #open=<sleutel>: lijst.txt staat versleuteld online, enkel de link kan ze openen.
  const open = location.hash.match(/^#open=([0-9a-f]{32})$/);
  if (!open && !location.hash.startsWith('#lijst=')) return;
  try {
    let L;
    if (open) { L = await ontsleutel('lijst.txt', open[1]); try { localStorage.kerstSleutel = open[1]; } catch {} }
    else L = JSON.parse(new TextDecoder().decode(bytes(location.hash.slice(7))));
    const zoek = n => S.spelers.find(p => p.naam.trim().toLowerCase() === n.toLowerCase());
    for (const [naam, groep] of L.s) { const p = zoek(naam); if (p) { p.naam = naam; p.groep = groep; p.pakjes = p.los; } else S.spelers.push({ id: 'l' + Math.random().toString(36).slice(2, 9), naam, groep, pakjes: 0, gekregen: 0, los: 0 }); }
    const weg = new Set(S.lijst.filter(g => g.weg).map(g => g.id));
    S.lijst = L.g.flatMap(([van, gevers, voor, n]) => Array.from({ length: n }, (_, i) => { const id = [gevers, voor, i].join('|'); return { id, van, gevers: gevers.map(n => zoek(n).id), voor: voor.map(n => zoek(n).id), weg: weg.has(id) }; }));
    S.gever = null; if (S.fase === 'finale' || S.fase === 'gever') S.fase = 'klaar';
  } catch (e) { console.error('Lijst niet gelezen', e); }
  history.replaceState(0, '', location.pathname); bewaar();
}
addEventListener('hashchange', () => laadLijst().then(laadIconen));
try { const bc = new BroadcastChannel('kerst-tv'); bc.onmessage = () => { uit = true; $('begin').hidden = false; $('begin').innerHTML = '<h1>Kerstavond</h1><p>Het spel staat open in een ander venster. Dit venster mag je sluiten.</p>'; }; bc.postMessage(1); } catch {}

const metTel = () => { const m = groep().filter(p => mee[p.id]); return m.length ? `Telefoon klaar: ${esc(rijtje(m.map(p => p.naam)))}.` : ''; };

/* ---------- tekst ---------- */
function toon() {
  toonDelen();
  document.body.classList.toggle('race', S.spel === 'slee' && ['klaar', 'aftellen', 'race'].includes(S.fase));
  const aan = S.starter && sp(S.starter), n = over(S.deel), wie = aan ? esc(aan.naam) + ' mag' : 'Jullie mogen';
  const doe = { boom: 'het lichtje laten springen', slee: 'het startschot geven', rad: 'aan het rad draaien' }[S.spel];
  const url = new URL('telefoon.html', location.href).href + '#' + S.code;
  let h = '';
  if (S.fase === 'lobby') {
    const q = qrcode(0, 'M'); q.addData(url); q.make();
    h = `<h1>${groep().length ? DEEL[S.deel] : 'Wie viert er mee?'}</h1><div class="qr">${q.createSvgTag({ cellSize: 4, margin: 12, scalable: true })}<p>Scan met een of meer telefoons om het rad te bedienen. Code: <b>${S.code}</b></p></div><p>${groep().length ? `${groep().length} deelnemers, ${over(S.deel)} pakjes onder de boom. ${metTel()}` : 'De spelleider vult eerst de namen en foto’s in.'}</p>`;
  } else if (S.fase === 'gever') {
    const g = S.gever.split('+'), een = new Set(vanGever().map(g => g.voor.join())).size === 1;
    h = `<h1>${esc(hoofd(geverNaam()))} ${g.length > 1 ? 'zijn' : 'is'} de Kerstman!</h1><p>${een ? 'En dat pakje is voor…' : 'Tweede draai: voor wie is het pakje?'}</p>${S.weetje ? `<p class="kaart">${esc(S.weetje)}</p>` : ''}`;
  } else if (S.fase === 'klaar') {
    h = !groep().length ? `<h1>${DELEN[S.deel]}</h1><p>Voeg eerst deelnemers toe op de telefoon.</p>`
      : `<h1>${wie} ${doe}</h1><p>${DELEN[S.deel]}, nog ${n} ${n === 1 ? 'pakje' : 'pakjes'} onder de boom.${tweeDraai() ? ' Eerste draai: wie geeft?' : ''}${S.spel === 'slee' ? ' Iedereen rijdt mee en krijgt daarna een pakje. ' + metTel() : ''}</p>`;
  } else if (S.fase === 'bezig') h = S.gever ? `<h1>Voor wie?</h1><p>Een pakje van ${esc(geverNaam())}.</p>` : `<h1>${tweeDraai() ? 'Wie geeft?' : 'Wie wordt het?'}</h1>`;
  else if (S.fase === 'aftellen') h = `<h1>Op uw plaatsen</h1>`;
  else if (S.fase === 'race') h = `<h1>Tik, tik, tik!</h1>`;
  else if (S.fase === 'winnaar') { const wij = S.gift?.voor.length > 1, v = S.gift?.van; h = `<h1>${esc(rijtje((S.gift?.voor || [S.winnaar]).map(i => sp(i)?.naam || '')))}!</h1><p>${v ? `${wij ? 'Samen een' : 'Een'} pakje van ${esc(v)}.` : 'Het volgende pakje is voor jou.'}${S.plek ? ` ${S.plek}<sup>e</sup> over de streep.` : ''}</p>${S.kaart ? `<p class="kaart">${esc(S.kaart)}</p>` : ''}`; }
  else { const a = S.deel === 'kind' ? 'volw' : 'kind'; h = over(a) ? `<h1>${S.deel === 'kind' ? 'Deel 1 is klaar!' : 'Alle pakjes uitgedeeld'}</h1><p>Nu zijn de ${DELEN[a].toLowerCase()} aan de beurt.</p>` : `<h1>Vrolijk kerstfeest!</h1><p>Alle pakjes zijn uitgedeeld. Tijd voor dessert.</p>`; }
  $('tekst').innerHTML = h;
}

/* ---------- startpagina: deel 1 en deel 2 ---------- */
const DEEL = { kind: 'Deel 1: de kinderen', volw: 'Deel 2: de volwassenen' };
function toonDelen() {
  if (uit || $('begin').hidden) return;
  // Een afgewerkt deel verdwijnt van de startpagina, zolang het andere nog pakjes heeft.
  const af = d => !over(d) && S.spelers.some(q => q.groep === d && q.gekregen), alle = ['kind', 'volw'], rest = alle.filter(d => !af(d)), lijst = rest.length ? rest : alle;
  $('delen').className = lijst.length === 1 ? 'een' : '';
  $('hint').textContent = lijst.length === 1 ? (lijst[0] === 'volw' ? 'De kinderen zijn klaar. Nu zijn de volwassenen aan de beurt!' : 'De volwassenen zijn klaar. Nu zijn de kinderen aan de beurt!') : 'Kies een deel om te starten. Zet het geluid van de tv aan.';
  $('delen').innerHTML = lijst.map(d => {
    const p = S.spelers.filter(q => q.groep === d), n = over(d), gedaan = p.some(q => q.gekregen);
    return `<button class="${d}" data-deel="${d}"><span class="t">${DEEL[d]}</span><span class="g">${p.map(q => `<i ${fotos[q.id] ? `style="background-image:url(${esc(fotos[q.id])})"` : ''}>${fotos[q.id] ? '' : esc(q.naam[0] || '?')}</i>`).join('')}</span><span>${!p.length ? 'Nog geen deelnemers' : n ? `${gedaan ? 'Nog ' : ''}${n} ${n === 1 ? 'pakje' : 'pakjes'}` : gedaan ? 'Alle pakjes zijn uitgedeeld' : 'Nog geen pakjes'}</span></button>`;
  }).join('');
}
function naarDeel(d) {
  if (S.deel !== d) Object.assign(S, { deel: d, spel: 'rad', starter: null, winnaar: null, gever: null, fase: 'lobby' });
  if (S.fase === 'finale' && over(d)) S.fase = 'klaar';
  if (S.fase === 'lobby' && S.spelers.some(p => p.gekregen && p.groep === d)) S.fase = over(d) ? 'klaar' : 'finale';
}

/* Reset: alle pakjes terug onder de boom, namen en tekeningen blijven. Twee klikken nodig. */
let resetT = 0;
const resetUit = () => { clearTimeout(resetT); resetT = 0; $('reset').textContent = 'Reset'; $('reset').className = ''; };
$('reset').onclick = e => {
  e.currentTarget.blur(); if (uit) return;
  if (!resetT) { $('reset').textContent = 'Zeker? Klik nog eens, alles begint opnieuw'; $('reset').className = 'z'; resetT = setTimeout(resetUit, 4000); return; }
  doeReset();
};
// Ook de resetknop op een gsm komt hier uit; elke gsm krijgt daarna de nieuwe stand.
function doeReset() {
  resetUit(); rad.w = null; race = null; boom = null; deeltjes = []; $('tel').textContent = '';
  S.fase = 'klaar'; ontvang({ t: 'opnieuw' }); Object.assign(S, { deel: 'kind', gever: null, kaart: null, gift: null });
  S.resets = (S.resets || 0) + 1; $('begin').hidden = false; bewaar();
}

/* ---------- geluid ---------- */
let ac;
function toonNoot(f, d = .12, wanneer = 0, vol = .16, type = 'triangle') {
  if (!ac) return; const t = ac.currentTime + wanneer;
  for (const [m, v] of [[1, 1], [2.76, .25]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f * m; g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
}
// Refrein van Jingle Bells (James Pierpont, 1857)
const melodie = () => [[659, 0], [659, .22], [659, .44], [659, .88], [659, 1.1], [659, 1.32], [659, 1.76], [784, 1.98], [523, 2.2], [587, 2.42], [659, 2.64]].forEach(([f, w]) => toonNoot(f, f === 659 && w > 2.5 ? 1.6 : .5, w, .2));
const geluidAan = () => { try { ac ||= new AudioContext(); ac.resume(); } catch {} };
addEventListener('pointerdown', geluidAan);
$('delen').onclick = e => {
  const b = e.target.closest('[data-deel]'); if (!b) return;
  geluidAan(); toonNoot(784, .5); document.documentElement.requestFullscreen?.().catch(() => {});
  $('begin').hidden = true; document.activeElement?.blur(); naarDeel(b.dataset.deel); bewaar();
};

/* ---------- tekenen: hoogte is altijd 1080 ---------- */
const cv = $('c'), x = cv.getContext('2d'); let W = 1920, H = 1080, fond, T = 0, winT = 0;
const zaad = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const KL = ['#b3263a', '#1f5a42', '#fff3e8', '#d9604a', '#e9b949', '#6d1a3a'];
const kleur = id => KL[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % KL.length];
function maat() {
  const k = Math.min(1, 1080 / innerHeight) * Math.min(devicePixelRatio, 1080 / innerHeight > 1 ? 1.5 : 1);
  cv.width = innerWidth * k; cv.height = innerHeight * k; W = H * innerWidth / innerHeight; tekenFond();
}
function heuvel(c, y, amp, len, f, kl) { c.fillStyle = kl; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= W + 20; i += 20) c.lineTo(i, y + Math.sin(i / len + f) * amp + Math.sin(i / len * 2.3 + f) * amp * .35); c.lineTo(W + 20, H); c.fill(); }
function spar(c, px, py, h, kl) { c.fillStyle = kl; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(px, py - h + i * h * .24); c.lineTo(px + h * (.16 + i * .06), py - h * .5 + i * h * .22); c.lineTo(px - h * (.16 + i * .06), py - h * .5 + i * h * .22); c.fill(); } }
function tekenFond() {
  fond = document.createElement('canvas'); fond.width = cv.width; fond.height = cv.height;
  const c = fond.getContext('2d'), r = zaad(77); c.scale(cv.height / H, cv.height / H);
  const g = c.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, '#2b0815'); g.addColorStop(.5, '#6a1a2c'); g.addColorStop(.85, '#c04f43'); g.addColorStop(1, '#ec9a6b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff3e8'; for (let i = 0; i < 130; i++) { c.globalAlpha = .2 + r() * .6; c.beginPath(); c.arc(r() * W, r() * 430, .8 + r() * 1.7, 0, TAU); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = '#ffe9c9'; c.beginPath(); c.arc(W * .94, 130, 52, 0, TAU); c.fill();
  heuvel(c, 690, 38, 260, 1, '#a4454a'); for (let i = 0; i < 26; i++) spar(c, r() * W, 710 + r() * 20, 50 + r() * 50, '#7c2b3c');
  heuvel(c, 760, 26, 330, 3, '#e8b3a4');
  for (let i = 0; i < 9; i++) { // dorpje
    const px = W * (.04 + i * .115) + r() * 40, b = 62 + r() * 44, h = 46 + r() * 30, y = 790 + r() * 14;
    c.fillStyle = ['#7a2436', '#8f3a3a', '#5c1a30'][i % 3]; c.fillRect(px, y - h, b, h);
    c.beginPath(); c.moveTo(px - 10, y - h); c.lineTo(px + b / 2, y - h - 44); c.lineTo(px + b + 10, y - h); c.fillStyle = '#fff3e8'; c.fill();
    c.fillStyle = '#ffd36b'; for (let j = 0; j < 2; j++) c.fillRect(px + b * (.2 + j * .38), y - h + 14, b * .22, 18);
    if (i % 3 === 1) spar(c, px + b + 34, y + 6, 100, '#1f4a3c');
  }
  heuvel(c, 850, 22, 420, 5, '#f6d9cb'); heuvel(c, 935, 16, 520, 2, '#fff3e8');
}
const vlok = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random() * H, r: 1.5 + Math.random() * 4, v: 30 + Math.random() * 60, f: Math.random() * 6 }));
let deeltjes = [];
function sterren(px, py, n, v = 520) { for (let i = 0; i < n; i++) { const a = rnd(TAU), s = v * (.3 + rnd(.8)); deeltjes.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 150, l: 1.2 + rnd(1.4), k: kies(['#ffd36b', '#fff3e8', '#d9604a', '#2f8a63']), r: 5 + rnd(11), d: rnd(6) }); } }
function feest() { for (let i = 0; i < 6; i++) setTimeout(() => sterren(W * (.45 + rnd(.5)), 150 + rnd(380), 45), i * 380); }
function ster(px, py, r, d, kl) { x.fillStyle = kl; x.beginPath(); for (let i = 0; i < 10; i++) { const a = d + i * TAU / 10 - TAU / 4, q = i % 2 ? r * .45 : r; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } x.fill(); }
function gezicht(id, px, py, r, rand = '#fff3e8', dik = 5) {
  x.save(); x.translate(px, py); x.beginPath(); x.arc(0, 0, r + dik, 0, TAU); x.fillStyle = rand; x.fill();
  x.beginPath(); x.arc(0, 0, r, 0, TAU);
  if (beeld[id]) { x.clip(); x.drawImage(beeld[id], -r, -r, r * 2, r * 2); }
  else { const k = kleur(id); x.fillStyle = k; x.fill(); x.fillStyle = k === '#fff3e8' || k === '#e9b949' ? '#28070f' : '#fff3e8'; x.font = `${r * 1.05}px Titel,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((sp(id)?.naam || '?')[0].toUpperCase(), 0, r * .06); }
  x.restore();
}
function muts(px, py, r) {
  x.save(); x.translate(px, py); x.rotate(-.12); x.fillStyle = '#c8283c'; x.beginPath(); x.moveTo(-r * .95, -r * .55); x.quadraticCurveTo(-r * .3, -r * 2, r * .3 - r * 1.5, -r * 1.75); x.quadraticCurveTo(r * .5, -r * 2.3, r * .95, -r * .55); x.fill();
  x.fillStyle = '#fff3e8'; x.beginPath(); x.roundRect(-r * 1.08, -r * .82, r * 2.16, r * .42, r * .2); x.fill(); x.beginPath(); x.arc(-r * 1.2, -r * 1.7, r * .26, 0, TAU); x.fill(); x.restore();
}
function naam(t, px, py, m = 26, kl = '#28070f', max = 170) { x.font = `700 ${m}px Tekst,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const b = Math.min(max, x.measureText(t).width) + m; x.fillStyle = '#fff3e8'; x.beginPath(); x.roundRect(px - b / 2, py - m * .72, b, m * 1.44, m * .72); x.fill(); x.fillStyle = kl; x.fillText(t, px, py + 1, max); }

/* kerstboom */
let boom = null;
function boomPlek(n) {
  let r = 1; while (r * (r + 1) / 2 < n) r++;
  const rij = Array.from({ length: r }, (_, i) => i + 1); let te = r * (r + 1) / 2 - n;
  for (let i = r - 1; te > 0; i = i ? i - 1 : r - 1) if (rij[i] > 1) { rij[i]--; te--; } else if (rij.every(v => v <= 1)) { rij.shift(); te--; }
  const m = rij.length, uit = [], R = klem(330 / (m + 1), 40, 72);
  rij.forEach((k, i) => { const f = m === 1 ? .6 : .2 + i * .72 / (m - 1), y = 215 + f * 640, b = 90 + f * 420; for (let j = 0; j < k; j++) uit.push([k === 1 ? (i % 2 ? 26 : -20) * (m > 1) : -b / 2 + b * j / (k - 1), y + (j % 2) * 12]); });
  return { uit, R };
}
function tekenBoom(cx, wie, aan) {
  const y0 = 120, licht = zaad(9);
  x.fillStyle = '#5a2a22'; x.fillRect(cx - 34, 900, 68, 80);
  x.fillStyle = 'rgb(120 40 50/.22)'; x.beginPath(); x.ellipse(cx, 985, 330, 26, 0, 0, TAU); x.fill();
  for (let i = 4; i >= 0; i--) {
    const t = y0 + i * 135, b = t + 260, w = 145 + i * 58;
    x.beginPath(); x.moveTo(cx, t); x.quadraticCurveTo(cx + w * .35, t + 170, cx + w, b);
    for (let j = 0; j < 6; j++) { const a = cx + w - w * 2 * (j + .5) / 6, e = cx + w - w * 2 * (j + 1) / 6; x.quadraticCurveTo(a, b + 44, e, b + (j === 5 ? 0 : 12)); }
    x.quadraticCurveTo(cx - w * .35, t + 170, cx, t); x.fillStyle = ['#2b7153', '#26684b', '#225e44', '#1e553d', '#1a4b36'][i]; x.fill();
    x.strokeStyle = '#fff3e8'; x.globalAlpha = .85; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + w * .97, b + 2); for (let j = 0; j < 2; j++) { const a = cx + w - w * 2 * (j + .5) / 6, e = cx + w - w * 2 * (j + 1) / 6; x.quadraticCurveTo(a, b + 42, e, b + 11); } x.stroke(); x.globalAlpha = 1;
  }
  for (let i = 0; i < 64; i++) { const f = licht(), px = cx + (licht() - .5) * (90 + f * 560), py = 210 + f * 690, a = .35 + .65 * Math.abs(Math.sin(T * 1.6 + i * 1.7)); x.globalAlpha = a; x.fillStyle = ['#ffd36b', '#ff8d6b', '#fff3e8'][i % 3]; x.beginPath(); x.arc(px, py, 5, 0, TAU); x.fill(); } x.globalAlpha = 1;
  ster(cx, 112, 58 + Math.sin(T * 2) * 3, 0, '#ffd36b');
  const { uit, R } = boomPlek(Math.max(1, wie.length));
  wie.forEach((id, i) => {
    const [dx, py] = uit[i], px = cx + dx + Math.sin(T * 1.1 + i) * 3, op = id === aan, r = R * (op ? 1.2 : 1);
    if (op) { const g = x.createRadialGradient(px, py, r, px, py, r * 2.3); g.addColorStop(0, 'rgb(255 211 107/.9)'); g.addColorStop(1, 'rgb(255 211 107/0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 2.3, 0, TAU); x.fill(); }
    x.fillStyle = '#e9b949'; x.fillRect(px - 8, py - r - 20, 16, 18);
    x.globalAlpha = boom && !op ? .72 : 1; gezicht(id, px, py, r, op ? '#ffd36b' : '#fff3e8', op ? 9 : 5); x.globalAlpha = 1;
  });
  wie.forEach((id, i) => { if (!boom || id === aan) naam(sp(id)?.naam || '', cx + uit[i][0], uit[i][1] + R * (boom ? 1.2 : 1) + 10, R * .36, '#28070f', R * 2.1); });
  if (boom) boomStap(cx, uit);
}
function startBoom(p, kracht) {
  const ids = p.map(q => q.id), w = kies(ids), n = 16 + Math.round(kracht * 14), rij = [w];
  while (rij.length < n) { const o = ids.filter(i => i !== rij[0]); rij.unshift(kies(o)); }
  boom = { ids, rij, i: 0, tot: T + .1 };
}
function boomStap(cx, uit) {
  if (T < boom.tot) return;
  if (boom.i >= boom.rij.length - 1) { if (!boom.klaar) { boom.klaar = 1; boom.tot = T + 1.3; const j = boom.ids.indexOf(boom.rij.at(-1)); sterren(cx + uit[j][0], uit[j][1], 60); toonNoot(1318, 1); } else wint(boom.rij.at(-1)); return; }
  boom.i++; boom.tot = T + .07 + .6 * (boom.i / boom.rij.length) ** 4; toonNoot(620 + (boom.i % 5) * 90, .14, 0, .1);
}

/* rad */
let rad = { h: 0, vak: [] };
const vulAan = v => { const n = v.length; if (n) while (v.length < 8) v.push(...v.slice(0, n)); return v; };
const vak = ids => ({ k: ids.join('+'), ids });
const radVakken = p => vulAan(p.map(q => vak([q.id])));
// Wie meer pakjes geeft, krijgt meer vakken: zo is het rad eerlijk en raakt alles gelijkmatig op.
function geverVakken() {
  const t = {}; vrijeLijst().forEach(g => t[sleutel(g)] = (t[sleutel(g)] || 0) + 1);
  const rij = Object.entries(t).sort((a, b) => b[1] - a[1]).flatMap(([k, n]) => Array(Math.ceil(n / 3)).fill(k)), uit = [];
  // Eerst de even plaatsen vullen, dan de oneven: dezelfde schenker staat zo niet naast zichzelf.
  let pl = 0; for (const k of rij) { uit[pl] = vak(k.split('+')); pl += 2; if (pl >= rij.length && pl % 2 === 0) pl = 1; }
  return vulAan(uit);
}
const voorVakken = () => vulAan([...new Set(vanGever().map(g => g.voor.join('+')))].map(k => vak(k.split('+'))));
function startRad(v, kracht, klaar) {
  const s = TAU / v.length, idx = Math.floor(rnd(v.length)), van = rad.h % TAU, doel = -(idx * s) + (rnd(.76) - .38) * s, draai = 5 + Math.round(kracht * 5);
  rad = { vak: v, van, naar: doel + TAU * (draai + 1), h: van, t0: T, duur: 4.5 + kracht * 2.5, w: v[idx], klaar };
}
function tekenRad(cx, cy, vak) {
  const R = 405, s = TAU / Math.max(1, vak.length), bezig = S.fase === 'bezig' && rad.w;
  if (bezig) {
    const f = klem((T - rad.t0) / rad.duur, 0, 1), oud = Math.floor(rad.h / s + .5); rad.h = rad.van + (rad.naar - rad.van) * (1 - (1 - f) ** 3.4);
    if (Math.floor(rad.h / s + .5) !== oud) { rad.tik = T; toonNoot(880, .05, 0, .09, 'square'); }
    if (f >= 1 && T > rad.t0 + rad.duur + .9) { const w = rad.w; rad.w = null; rad.klaar(w); return; }
  } else rad.h += .0012;
  x.fillStyle = '#5a2a22'; x.beginPath(); x.moveTo(cx - 60, cy); x.lineTo(cx - 190, 1010); x.lineTo(cx - 130, 1010); x.lineTo(cx, cy + 180); x.lineTo(cx + 130, 1010); x.lineTo(cx + 190, 1010); x.lineTo(cx + 60, cy); x.fill();
  x.fillStyle = '#1f5a42'; x.beginPath(); x.arc(cx, cy, R + 44, 0, TAU); x.fill();
  for (let i = 0; i < 60; i++) { const a = i * TAU / 60; x.fillStyle = i % 2 ? '#2b7153' : '#184735'; x.save(); x.translate(cx + Math.cos(a) * (R + 38), cy + Math.sin(a) * (R + 38)); x.rotate(a + .5); x.beginPath(); x.ellipse(0, 0, 30, 11, 0, 0, TAU); x.fill(); x.restore(); }
  for (let i = 0; i < 20; i++) { const a = i * TAU / 20; x.fillStyle = (i + Math.floor(T * (bezig ? 8 : 1.5))) % 2 ? '#ffd36b' : '#c8283c'; x.beginPath(); x.arc(cx + Math.cos(a) * (R + 34), cy + Math.sin(a) * (R + 34), 11, 0, TAU); x.fill(); }
  x.save(); x.translate(cx, cy); x.rotate(rad.h);
  const vk = ['#b3263a', '#fff3e8', '#26684b', '#e9b949'], r = Math.min(74, s * R * .3);
  vak.forEach(({ ids }, i) => {
    x.save(); x.rotate(i * s); let k = vk[i % 4]; if (i === vak.length - 1 && k === vk[0]) k = vk[2];
    x.fillStyle = k; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, -TAU / 4 - s / 2, -TAU / 4 + s / 2); x.fill();
const m = ids.length, q = m === 1 ? r : m === 2 ? r * .62 : r * .54;
    ids.forEach((id, j) => gezicht(id, m === 1 ? 0 : m === 2 ? (j - .5) * q * 2.1 : (j - 1) * q * 1.15, -R + r + 26 + (m === 3 ? (j === 1 ? q * .85 : -q * .7) : 0), q, '#fff3e8', m === 1 ? 5 : 3));
    x.fillStyle = k === '#fff3e8' || k === '#e9b949' ? '#28070f' : '#fff3e8'; x.textAlign = 'center';
    const px = m === 1 ? Math.min(30, r * .46) : 25; x.font = `700 ${px}px Tekst,sans-serif`;
    ids.forEach((id, j) => { const y = -R + r * 2 + 58 + j * px * 1.12; x.fillText(sp(id)?.naam || '', 0, y, -y * s * .88); }); x.restore();
  });
  x.restore();
  x.fillStyle = '#c8283c'; x.beginPath(); x.arc(cx, cy, 62, 0, TAU); x.fill(); ster(cx, cy, 44, T * .3, '#ffd36b');
  x.save(); x.translate(cx, cy - R - 58); x.rotate(-.35 * Math.max(0, 1 - (T - (rad.tik || -9)) * 9)); x.fillStyle = '#fff3e8'; x.strokeStyle = '#28070f'; x.lineWidth = 6; x.beginPath(); x.moveTo(-34, -22); x.lineTo(34, -22); x.lineTo(0, 78); x.closePath(); x.stroke(); x.fill(); x.restore();
}

/* sleerace */
let race = null;
function maakRace(p) { race = p.map((q, i) => ({ id: q.id, p: 0, f: rnd(20), g: rnd(20), tempo: 0, boost: .4, val: 0, i })); }
function rendier(px, py, k, fase, loopt) {
  x.save(); x.translate(px, py); x.scale(k, k); x.strokeStyle = '#6b3a28'; x.lineCap = 'round'; x.lineWidth = 9;
  [[-34, 0], [-22, 2.6], [26, 1.4], [38, 4]].forEach(([bx, f]) => { const a = loopt ? Math.sin(fase + f) * .7 : 0; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx + Math.sin(a) * 24, 22); x.lineTo(bx + Math.sin(a) * 34 - 5, 48); x.stroke(); });
  x.fillStyle = '#8a4b31'; x.beginPath(); x.ellipse(0, -8, 52, 25, 0, 0, TAU); x.fill();
  x.lineWidth = 22; x.strokeStyle = '#8a4b31'; x.beginPath(); x.moveTo(38, -16); x.lineTo(58, -54); x.stroke();
  x.beginPath(); x.ellipse(72, -60, 25, 15, .25, 0, TAU); x.fill(); x.fillStyle = '#e2342f'; x.beginPath(); x.arc(95, -55, 8, 0, TAU); x.fill(); x.fillStyle = '#28070f'; x.beginPath(); x.arc(72, -65, 3.5, 0, TAU); x.fill();
  x.strokeStyle = '#5a2a22'; x.lineWidth = 5; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(58, -72); x.quadraticCurveTo(48 + d * 14, -92, 52 + d * 22, -112); x.moveTo(52 + d * 9, -92); x.lineTo(58 + d * 22, -94); x.stroke(); }
  x.fillStyle = '#c8283c'; x.fillRect(-14, -34, 26, 34); x.fillStyle = '#fff3e8'; x.beginPath(); x.arc(-54, -14, 9, 0, TAU); x.fill(); x.restore();
}
function tekenRace(dt) {
  const r = race || rijders().map((q, i) => ({ id: q.id, p: 0, i, val: 0, boost: 0 })), n = Math.max(1, r.length), top = 330, lh = Math.min(170, 700 / n), y0 = top + (700 - lh * n) / 2, k = lh / 170, loopt = S.fase === 'race';
  const x0 = 210 * k + 60, x1 = W - 190;
  x.fillStyle = '#fff3e8'; x.fillRect(0, y0 - 26, W, H); 
  const gem = race ? race.reduce((s, q) => s + q.p, 0) / n : 0;
  if (loopt) for (const q of r) {
    if (q.tikt && T - q.tikT > 1.2) q.tempo = 0;
    if (q.plek) { q.val = 0; continue; }
    const doel = q.tikt ? q.tempo : .5 + .35 * Math.sin(T * 1.3 + q.g); q.boost += (doel - q.boost) * Math.min(1, dt * 3);
    if (q.val > 0) { q.val -= dt; } else if (q.p > .12 && q.p < .82 && rnd(1) < .05 * dt) { q.val = .95; toonNoot(180, .4, 0, .2, 'sawtooth'); }
    const v = (.044 + .018 * (Math.sin(T * .9 + q.f) + Math.sin(T * 2.1 + q.f * 2)) * .6 + .024 * q.boost) * (1 - klem((q.p - gem) * 1.6, -.2, .2)) * (q.val > 0 ? .12 : 1); q.p += v * dt * (race.klaar ? 1.7 : 1); if (q.p >= 1) { q.plek = race.klaar = (race.klaar || 0) + 1; sterren(x1, y0 + (q.i + .5) * lh, 45); toonNoot(1318 - q.plek * 110, .7); }
  }
  const fx = x1; for (let j = 0; j < 2 * Math.ceil((lh * n + 10) / 26); j++) { x.fillStyle = (j + (j >> 1)) % 2 ? '#28070f' : '#fff'; x.fillRect(fx + (j % 2) * 26, y0 - 10 + (j >> 1) * 26, 26, 26); }
  for (const q of r) {
    const y = y0 + (q.i + 1) * lh - 22 * k, px = x0 + (x1 - x0) * Math.min(1, q.p) - 90 * k;
    x.strokeStyle = '#ecc7b9'; x.lineWidth = 5 * k; x.beginPath(); x.moveTo(0, y + 5); x.lineTo(px - 40 * k, y + 5); x.stroke();
    if (q.i) { x.strokeStyle = '#f3d6ca'; x.lineWidth = 2; x.setLineDash([18, 22]); x.beginPath(); x.moveTo(0, y0 + q.i * lh); x.lineTo(W, y0 + q.i * lh); x.stroke(); x.setLineDash([]); }
    const hop = loopt && !q.plek ? Math.abs(Math.sin(T * 9 + q.i)) * 5 * k : 0;
    x.strokeStyle = '#28070f'; x.lineWidth = 3 * k; x.beginPath(); x.moveTo(px + 60 * k, y - 34 * k); x.lineTo(px + 170 * k, y - 48 * k); x.stroke();
    rendier(px + 175 * k, y - 48 * k - hop, k * .95, T * 14 + q.i, loopt && !q.plek);
    x.save(); x.translate(px, y - 40 * k); if (q.val > 0) { x.rotate(-(1 - q.val / .95) * TAU); x.translate(0, -30 * k * Math.sin((1 - q.val / .95) * Math.PI)); } x.translate(0, 40 * k - hop * .5);
    x.strokeStyle = '#e9b949'; x.lineWidth = 8 * k; x.beginPath(); x.moveTo(-70 * k, -4 * k); x.lineTo(58 * k, -4 * k); x.quadraticCurveTo(88 * k, -6 * k, 80 * k, -34 * k); x.stroke();
    x.fillStyle = kleur(q.id) === '#fff3e8' ? '#b3263a' : kleur(q.id); x.beginPath(); x.moveTo(-76 * k, -78 * k); x.quadraticCurveTo(-60 * k, -44 * k, 0, -46 * k); x.quadraticCurveTo(50 * k, -46 * k, 62 * k, -64 * k); x.quadraticCurveTo(66 * k, -16 * k, 34 * k, -14 * k); x.lineTo(-50 * k, -14 * k); x.quadraticCurveTo(-84 * k, -30 * k, -76 * k, -78 * k); x.fill();
    gezicht(q.id, -8 * k, -84 * k, 46 * k, '#fff3e8', 4 * k); if (!metMuts(q.id)) muts(-8 * k, -84 * k, 46 * k); x.restore();
    if (loopt && !q.plek && Math.random() < .5) deeltjes.push({ x: px - 70 * k, y: y - 4, vx: -90 - Math.random() * 120, vy: -40 - Math.random() * 90, l: .5, k: '#ecc7b9', r: 5 * k + 1, bol: 1 });
    naam(sp(q.id)?.naam || '', q.p < .6 ? px + 390 * k + 40 : px - 230 * k - 30, y - 60 * k, 24 + 10 * k, '#28070f', 260);
  }
  for (const q of r) if (q.plek) { const y = y0 + (q.i + .5) * lh; x.fillStyle = q.plek === 1 ? '#ffd36b' : '#1f5a42'; x.beginPath(); x.arc(W - 62, y, 44 * Math.max(.6, k), 0, TAU); x.fill(); x.fillStyle = q.plek === 1 ? '#28070f' : '#fff3e8'; x.font = `${56 * Math.max(.6, k)}px Titel,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.plek, W - 62, y + 3); }
  if (loopt && race.klaar === r.length) {
    race.tot ||= T + 1.8;
    if (T > race.tot) { S.rij = [...race].sort((a, b) => a.plek - b.plek).map(q => ({ id: q.id, plek: q.plek })); race = null; if (!volgendeUitRij()) { S.fase = 'finale'; bewaar(); } }
  }
}

/* de gevers: groot in beeld tot de tweede draai begint */
let gevT = 0;
function tekenGevers(cx) {
  const ids = S.gever.split('+'), n = ids.length;
  const plek = n === 1 ? [[0, 530, 760]] : n === 2 ? [[-235, 540, 540], [235, 540, 540]] : n === 3 ? [[0, 290, 470], [-245, 730, 470], [245, 730, 470]] : ids.map((_, i) => [(i - (n - 1) / 2) * 900 / n, 540, 860 / n]);
  const g = x.createRadialGradient(cx, 540, 80, cx, 540, 620); g.addColorStop(0, 'rgb(255 211 107/.55)'); g.addColorStop(1, 'rgb(255 211 107/0)'); x.fillStyle = g; x.fillRect(cx - 620, 0, 1240, H);
  ids.forEach((id, i) => {
    const f = klem((T - gevT - i * .18) / .6, 0, 1); if (!f) return;
    const e = 1 - (1 - f) ** 3 * Math.cos(f * 7), [dx, y, h] = plek[i], G = groot[id], z = h * e;
    x.save(); x.translate(cx + dx, y + Math.sin(T * 1.6 + i) * 6); x.rotate(Math.sin(T * 1.1 + i * 2) * .025);
    if (G) { const w = z * G.width / G.height; x.drawImage(G, -w / 2, -z / 2, w, z); }
    else { gezicht(id, 0, z * .06, z * .4, '#ffd36b', 12); if (!metMuts(id)) muts(0, z * .06 - z * .11, z * .32); }
    x.restore();
  });
}

/* winnaar */
function tekenWinnaar(cx) {
  const t = T - winT, f = klem((t - .35) / .8, 0, 1), e = 1 - (1 - f) ** 3 * Math.cos(f * 7), y = 850, b = 230;
  x.fillStyle = 'rgb(120 40 50/.22)'; x.beginPath(); x.ellipse(cx, 988, 300, 26, 0, 0, TAU); x.fill();
  const schud = t < .35 ? Math.sin(t * 70) * 9 : 0;
  x.save(); x.translate(cx + schud, 0);
  const g = x.createRadialGradient(0, 480, 60, 0, 480, 560); g.addColorStop(0, `rgb(255 211 107/${.55 * f})`); g.addColorStop(1, 'rgb(255 211 107/0)'); x.fillStyle = g; x.fillRect(-600, -100, 1200, 1200);
  const v = klem((t - .35) / .9, 0, 1); // deksel vliegt opzij en landt in de sneeuw
  x.save(); x.translate(400 * v, y - 70 + 175 * v - 620 * v * (1 - v)); x.rotate(v * (TAU + .22)); x.fillStyle = '#c8283c'; x.fillRect(-b * (1 - .35 * v) - 18, -54, b * (1 - .35 * v) * 2 + 36, 56); x.fillStyle = '#e9b949'; x.fillRect(-32, -54, 64, 56);
  for (const d of [-1, 1]) { x.beginPath(); x.ellipse(d * 48, -80, 54, 26, d * -.45, 0, TAU); x.fill(); } x.restore();
  if (f > 0) { const py = 850 - 370 * e, r = 60 + 170 * Math.min(1.08, e); const wie = S.gift?.voor.length ? S.gift.voor : [S.winnaar], m = wie.length, q = m > 1 ? r * .72 : r;
    wie.forEach((id, i) => { const dx = (i - (m - 1) / 2) * q * 2.15 * f, yy = py + Math.sin(T * 1.5 + i) * 6; 
      const G = groot[id]; if (G) { const h = (m > 1 ? 500 : 640) * Math.min(1.06, e), w = h * G.width / G.height; x.drawImage(G, dx * 1.05 - w / 2, 830 - h + Math.sin(T * 1.5 + i) * 5, w, h); return; }
      gezicht(id, dx, yy, q, '#ffd36b', 14); if (!metMuts(id)) muts(dx, yy - q * .28, q * .8); }); }
  x.fillStyle = '#b3263a'; x.fillRect(-b, y - 70, b * 2, 200); x.fillStyle = '#8f1c2d'; x.fillRect(-b, y - 70, b * 2, 18); x.fillStyle = '#e9b949'; x.fillRect(-32, y - 70, 64, 200);
  const gv = S.gift?.gevers || [], z = Math.min(46, 200 / Math.max(1, gv.length)); gv.forEach((id, i) => gezicht(id, (i - (gv.length - 1) / 2) * z * 2.3, y + 40, z));
  x.restore();
}

/* lus */
let vorige = 0;
function frame(ms) {
  const dt = Math.min(.05, (ms - vorige) / 1000 || 0); vorige = ms; T += dt;
  x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(fond, 0, 0); const k = cv.height / H; x.scale(k, k);
  const cx = W * .7;
  if (!$('begin').hidden) { /* startpagina: alleen het landschap */ }
  else if (S.fase === 'winnaar' && sp(S.winnaar)) tekenWinnaar(cx);
  else if (S.fase === 'lobby') tekenBoom(cx, (groep().length ? groep() : S.spelers).map(p => p.id));
  else if (S.fase === 'finale') { tekenBoom(cx, S.spelers.map(p => p.id)); if (rnd(1) < dt * .5) sterren(W * rnd(1), 100 + rnd(300), 30); }
  else if (S.fase === 'gever' && S.gever) tekenGevers(cx);
  else if (S.spel === 'slee') tekenRace(dt);
  else if (S.spel === 'rad') tekenRad(cx, 545, S.fase === 'bezig' ? rad.vak : S.fase === 'gever' ? voorVakken() : tweeDraai() ? geverVakken() : radVakken(pot()));
  else tekenBoom(cx, boom ? boom.ids : pot().map(p => p.id), boom ? boom.rij[boom.i] : null);
  x.fillStyle = '#fffaf5'; for (const v of vlok) { v.y += v.v * dt; if (v.y > H) { v.y = -10; v.x = Math.random(); } x.globalAlpha = .75; x.beginPath(); x.arc(((v.x * W + Math.sin(T * .7 + v.f) * 24) % W + W) % W, v.y, v.r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  deeltjes = deeltjes.filter(d => (d.l -= dt) > 0); for (const d of deeltjes) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 420 * dt; d.vx *= .985; x.globalAlpha = Math.min(1, d.l * 2); if (d.bol) { x.fillStyle = d.k; x.beginPath(); x.arc(d.x, d.y, d.r, 0, TAU); x.fill(); } else ster(d.x, d.y, d.r, d.d + T * 3, d.k); } x.globalAlpha = 1;
  requestAnimationFrame(frame);
}
addEventListener('resize', maat); maat(); laadLijst().then(laadIconen); toon(); stuurStand();
document.fonts.load('40px Titel').then(() => document.fonts.load('700 20px Tekst')).finally(() => requestAnimationFrame(frame));
navigator.wakeLock?.request('screen').catch(() => {});
