const $ = i => document.getElementById(i), toon = (i, v) => $(i).hidden = !v;
let code = location.hash.slice(1).toUpperCase(), S = null, n = 0, laatst = 0, ik = {}, lijn, tab = 'deel', bezigFoto = false;
const mini = {};
const leesIk = () => { try { ik = JSON.parse(localStorage['kerst-' + code]) || {}; } catch { ik = {}; } };
const zetIk = v => { ik = v; try { localStorage['kerst-' + code] = JSON.stringify(ik); } catch {} teken(); };
const stuur = m => lijn.stuur({ ...m, pid: ik.pid });

function verbind() {
  leesIk();
  lijn = new Lijn(code, 'tel', m => {
    if (m.t !== 'stand' || m.n < n) return; n = m.n; S = m.S; laatst = Date.now(); teken();
  }, ok => ok && stuur({ t: 'hallo' }));
  stuur({ t: 'hallo' }); const t0 = Date.now();
  setInterval(() => toon('stil', Date.now() - (laatst || t0) > 25000), 2000);
  teken();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && lijn) stuur({ t: 'hallo' }); });
$('codeGo').onclick = () => { const c = $('code').value.trim().toUpperCase(); if (c.length === 5) { code = c; history.replaceState(0, '', '#' + c); verbind(); } };
addEventListener('hashchange', () => location.reload());

const speler = id => S?.spelers.find(p => p.id === id);
const rij = (p, info) => `<button class="p" data-id="${esc(p.id)}"><i ${mini[p.id] ? `style="background-image:url(${mini[p.id]})"` : ''}>${mini[p.id] ? '' : esc(p.naam[0] || '?')}</i><span>${esc(p.naam)}</span><small>${info}</small></button>`;
const druk = (sel, attr, v) => document.querySelectorAll(sel + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === v));

// Alleen vervangen als er iets wijzigt, anders kan een tik verloren gaan.
const vulHtml = (i, h) => { const e = $(i); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
function teken() {
  const gekozen = ik.leider || speler(ik.pid);
  toon('v-code', !code || !lijn); toon('v-uitsnede', bezigFoto);
  toon('v-wie', lijn && !gekozen && !bezigFoto); toon('v-leider', lijn && ik.leider && !bezigFoto);
  toon('anders', lijn && gekozen && !bezigFoto);
  const inSpel = !!S && gekozen && !bezigFoto && (!ik.leider || tab === 'spel');
  toon('v-actie', inSpel); toon('v-extra', inSpel && ik.leider);
  if (!lijn) return;
  vulHtml('wieLijst', !S ? '<p>Verbinden met het grote scherm…</p>' : S.spelers.length ? S.spelers.map(p => rij(p, DELEN[p.groep])).join('') : '<p>Er zijn nog geen namen ingevuld. De spelleider doet dat eerst.</p>');
  toon('t-deel', tab === 'deel'); toon('t-spel', tab === 'spel'); druk('#tabs', 't', tab);
  if (!S) return;
  if (S.metLijst !== teken.ml) { teken.ml = S.metLijst; if (!F.id && !$('naam').value) F.pakjes = S.metLijst ? 0 : 1; vorm(); }
  vulHtml('lijst', S.spelers.map(p => rij(p, `${p.groep === 'kind' ? 'Kind' : 'Volw.'}, ${p.gekregen}/${p.tot}${S.metFoto.includes(p.id) ? '' : ', geen foto'}`)).join(''));
  druk('#deel', 'v', S.deel); druk('#spel', 'v', S.spel); $('opdr').checked = S.opdrachten;
  const opt = '<option value="">Niemand</option>' + S.spelers.map(p => `<option value="${esc(p.id)}">${esc(p.naam)}</option>`).join('');
  if ($('ik').dataset.o !== opt) { $('ik').innerHTML = opt; $('ik').dataset.o = opt; } $('ik').value = ik.pid || '';
  // actie
  const ander = S.deel === 'kind' ? 'volw' : 'kind', DN = { kind: 'Deel 1: kinderen', volw: 'Deel 2: volwassenen' };
  const f = S.fase, mij = speler(ik.pid), pot = S.pot.includes(ik.pid), gevers = S.gever?.split('+') || [], start = (f === 'klaar' && S.pot.length > 0 && (ik.leider || S.starter === ik.pid)) || (f === 'gever' && (ik.leider || gevers.includes(ik.pid)));
  const naam = i => speler(i)?.naam || '';
  let k = '', u = '';
  if (f === 'lobby') { k = mij ? `Dag ${mij.naam}!` : 'Iedereen klaar?'; u = ik.leider ? ''  : 'Je bent erbij. Kijk naar het grote scherm.'; }
  else if (f === 'klaar') { k = !S.pot.length ? 'Nog geen deelnemers' : S.starter ? (S.starter === ik.pid ? 'Jij mag starten' : naam(S.starter) + ' mag starten') : ik.leider ? 'Klaar om te starten' : 'Even wachten'; u = start ? (ik.leider && S.starter && S.starter !== ik.pid ? 'Geef de telefoon door, of start zelf.' : 'Hoe langer je drukt, hoe meer kracht.') : S.pot.length ? 'Kijk naar het grote scherm.' : ''; }
  else if (f === 'gever') { k = gevers.map(naam).join(', ').replace(/, ([^,]*)$/, ' en $1') + (gevers.length > 1 ? ' geven' : ' geeft') + ' een pakje'; u = start ? 'Draai nu voor wie het krijgt.' : 'Voor wie zou het zijn?'; }
  else if (f === 'aftellen') { k = 'Maak je klaar'; u = pot ? 'Straks zo snel mogelijk tikken.' : 'Supporteren mag.'; }
  else if (f === 'race') { k = pot ? 'Tik zo snel je kan!' : 'Wie wint de race?'; u = pot && mij ? mij.naam + ', iedereen krijgt straks een pakje.' : ''; }
  else if (f === 'bezig') { k = 'Wie wordt het?'; u = 'Kijk naar het grote scherm.'; }
  else if (f === 'winnaar') { const v = S.gift?.voor || [S.winnaar], ikke = v.includes(ik.pid); k = ikke ? (v.length > 1 ? 'Jullie krijgen een pakje!' : 'Jij krijgt een pakje!') : v.map(naam).join(' en ') + (v.length > 1 ? ' krijgen' : ' krijgt') + ' een pakje'; u = [S.gift?.van && 'Van ' + S.gift.van + '.', S.kaart].filter(Boolean).join(' '); if (ikke && teken.v !== n && !teken.gewonnen) { navigator.vibrate?.([100, 60, 100, 60, 300]); teken.gewonnen = 1; } }
  else { k = 'Alle pakjes uitgedeeld'; u = S.over[ander] ? '' : 'Vrolijk kerstfeest!'; }
  if (f !== 'winnaar') teken.gewonnen = 0;
  $('kop').textContent = k; $('uitleg').textContent = u;
  toon('pad', start); toon('schud', start && 'DeviceMotionEvent' in window && !schudt); toon('tikker', (f === 'race' || f === 'aftellen') && pot); $('tikker').disabled = f !== 'race';
  const naarAnder = f === 'finale' && S.over[ander] > 0; toon('verder', ik.leider && (f === 'lobby' || naarAnder)); $('verder').textContent = 'Start ' + DN[naarAnder ? ander : S.deel]; $('verder').dataset.v = naarAnder ? ander : S.deel;
  toon('spel', S.deel === 'kind');
  toon('volgende', ik.leider && f === 'winnaar'); toon('terug', ik.leider && f === 'winnaar');
}

/* kiezen */
$('wieLijst').onclick = e => { const b = e.target.closest('.p'); if (b) { zetIk({ pid: b.dataset.id }); stuur({ t: 'hallo' }); scrollTo(0, 0); } };
$('wordLeider').onclick = () => { zetIk({ leider: true }); scrollTo(0, 0); };
$('anders').onclick = () => zetIk({});
$('tabs').onclick = e => { if (e.target.dataset.t) { tab = e.target.dataset.t; teken(); } };
$('deel').onclick = e => e.target.dataset.v && stuur({ t: 'deel', v: e.target.dataset.v });
$('spel').onclick = e => e.target.dataset.v && stuur({ t: 'spel', v: e.target.dataset.v });
$('opdr').onchange = e => stuur({ t: 'opdrachten', v: e.target.checked });
$('ik').onchange = e => zetIk({ leider: true, pid: e.target.value || undefined });
$('lobby').onclick = () => stuur({ t: 'lobby' });
$('verder').onclick = e => stuur({ t: 'deel', v: e.currentTarget.dataset.v });
$('volgende').onclick = () => stuur({ t: 'volgende' }); $('terug').onclick = () => stuur({ t: 'terug' });
let zeker; $('opnieuw').onclick = () => { if (zeker) { clearTimeout(zeker); zeker = 0; $('opnieuw').textContent = 'Alles opnieuw'; stuur({ t: 'opnieuw' }); } else { $('opnieuw').textContent = 'Zeker? Tik nog eens'; zeker = setTimeout(() => { zeker = 0; $('opnieuw').textContent = 'Alles opnieuw'; }, 4000); } };

/* formulier */
const leeg = () => ({ id: null, groep: 'kind', pakjes: S?.metLijst ? 0 : 1, foto: null }); let F = leeg();
let extra = false; // formulier voor een nieuwe deelnemer, als er al een lijst is
function vorm() {
  const op = !S?.metLijst || !!F.id || extra; toon('vorm', op); toon('hint', !op); toon('nieuw', !op);
  druk('#groep', 'g', F.groep); $('aantal').textContent = F.pakjes; $('aantalT').textContent = S?.metLijst ? 'Extra pakjes, buiten de lijst:' : 'Aantal pakjes:'; $('vormT').textContent = F.id ? 'Deelnemer aanpassen' : 'Deelnemer toevoegen'; $('opslaan').textContent = F.id ? 'Bewaren' : 'Toevoegen';
  $('kiesFoto').textContent = F.foto || (F.id && S.metFoto.includes(F.id)) ? 'Andere foto kiezen' : 'Foto kiezen'; toon('bewerk', F.id || extra); toon('wis', F.id);
}
$('groep').onclick = e => { if (e.target.dataset.g) { F.groep = e.target.dataset.g; vorm(); } };
$('min').onclick = () => { F.pakjes = Math.max(0, F.pakjes - 1); vorm(); }; $('plus').onclick = () => { F.pakjes = Math.min(20, F.pakjes + 1); vorm(); };
$('nieuw').onclick = () => { extra = true; F = leeg(); vorm(); scrollTo({ top: 0, behavior: 'smooth' }); };
$('stop').onclick = () => { extra = false; F = leeg(); $('naam').value = ''; vorm(); };
$('wis').onclick = () => { stuur({ t: 'wis', id: F.id }); $('stop').onclick(); };
$('lijst').onclick = e => { const b = e.target.closest('.p'); if (!b) return; const p = speler(b.dataset.id); F = { id: p.id, groep: p.groep, pakjes: p.pakjes, foto: null }; $('naam').value = p.naam; vorm(); scrollTo({ top: 0, behavior: 'smooth' }); };
$('vorm').onsubmit = async e => {
  e.preventDefault(); const naam = $('naam').value.trim(); if (!naam) { $('naam').focus(); return; }
  const f = F, id = f.id || Math.random().toString(36).slice(2, 9); $('opslaan').disabled = true;
  if (f.foto) mini[id] = f.foto;
  const ok = await stuur({ t: 'speler', p: { id, naam, groep: f.groep, pakjes: f.pakjes } }) && (!f.foto || await stuur({ t: 'foto', id, data: f.foto }));
  $('opslaan').disabled = false;
  if (!ok) { F.id = id; $('opslaan').textContent = 'Niet verstuurd, probeer opnieuw'; return; }
  F = { ...leeg(), groep: f.groep, pakjes: f.pakjes }; $('naam').value = ''; extra = false; vorm();
};

/* foto uitsnijden */
const cv = document.querySelector('#uitsnede canvas'), c = cv.getContext('2d'); let img, px, py;
$('kiesFoto').onclick = () => $('bestand').click();
$('bestand').onchange = e => {
  const b = e.target.files[0]; e.target.value = ''; if (!b) return; img = new Image();
  img.onload = () => { bezigFoto = true; px = img.width / 2; py = img.height / 2; $('zoom').value = 1; teken(); snij(); scrollTo(0, 0); };
  img.onerror = () => $('kiesFoto').textContent = 'Deze foto lukt niet, kies een andere'; img.src = URL.createObjectURL(b);
};
const zijde = () => Math.min(img.width, img.height) / $('zoom').value;
function snij() { const z = zijde(); px = Math.max(z / 2, Math.min(img.width - z / 2, px)); py = Math.max(z / 2, Math.min(img.height - z / 2, py)); c.drawImage(img, px - z / 2, py - z / 2, z, z, 0, 0, 320, 320); }
$('zoom').oninput = snij; let sleep;
cv.onpointerdown = e => { sleep = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!sleep) return; const s = zijde() / cv.clientWidth; px -= (e.clientX - sleep[0]) * s; py -= (e.clientY - sleep[1]) * s; sleep = [e.clientX, e.clientY]; snij(); };
cv.onpointerup = cv.onpointercancel = () => sleep = null;
const klaar = () => { bezigFoto = false; URL.revokeObjectURL(img.src); teken(); vorm(); };
$('snijNee').onclick = klaar; $('snijJa').onclick = () => { F.foto = cv.toDataURL('image/jpeg', .82); klaar(); };

/* krachtknop, schudden en tikken */
let van = 0; const kracht = () => { const t = (performance.now() - van) / 1400 % 2; return t > 1 ? 2 - t : t; };
const vul = document.querySelector('#pad i');
const lus = () => { if (!van) { vul.style.height = 0; return; } vul.style.height = kracht() * 100 + '%'; requestAnimationFrame(lus); };
$('pad').onpointerdown = e => { $('pad').setPointerCapture(e.pointerId); van = performance.now(); lus(); };
$('pad').onpointerup = () => { if (!van) return; const k = kracht(); van = 0; navigator.vibrate?.(40); stuur({ t: 'start', kracht: k }); };
$('pad').onpointercancel = () => van = 0; $('pad').oncontextmenu = $('tikker').oncontextmenu = e => e.preventDefault();
$('pad').onclick = e => { if (!e.detail) stuur({ t: 'start', kracht: .5 }); };
let schudt = false, schudT = 0;
$('schud').onclick = async () => {
  try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') throw 0; } catch { $('schud').textContent = 'Schudden mag niet op deze telefoon'; return; }
  schudt = true; document.querySelector('#pad span').textContent = 'Schud, of houd ingedrukt'; teken();
  addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || $('pad').offsetParent === null) return; const g = Math.hypot(a.x, a.y, a.z); if (g > 24 && Date.now() - schudT > 2500) { schudT = Date.now(); stuur({ t: 'start', kracht: Math.min(1, (g - 18) / 25) }); } });
};
let tikken = 0;
$('tikker').onpointerdown = () => { if (S.fase !== 'race') return; tikken++; $('tikker').classList.add('a'); setTimeout(() => $('tikker').classList.remove('a'), 60); };
setInterval(() => { if (tikken && ik.pid) stuur({ t: 'tik', n: tikken }); tikken = 0; }, 500);

vorm(); code ? verbind() : teken();
