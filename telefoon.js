const $ = i => document.getElementById(i), toon = (i, v) => $(i).hidden = !v;
let code = location.hash.slice(1).toUpperCase(), S = null, n = 0, laatst = 0, lijn, instel = false, bezigFoto = false;
const mini = {};
// Elke gsm is een afstandsbediening. f = de fase die deze gsm zag, zodat twee
// toestellen die tegelijk drukken nooit per ongeluk een stap overslaan.
const stuur = m => lijn.stuur({ ...m, f: S?.fase });

function verbind() {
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
  toon('v-code', !lijn); toon('v-uitsnede', bezigFoto);
  toon('v-leider', lijn && S && instel && !bezigFoto); toon('v-actie', lijn && !instel && !bezigFoto); toon('inst', lijn && S && !bezigFoto);
  // Reset gedaan op eender welk scherm: ook deze gsm gaat terug naar het begin.
  if (S) { const r = S.resets || 0; if (teken.r !== undefined && teken.r !== r) { instel = false; bezigFoto = false; teken.r = r; zekerUit(); scrollTo(0, 0); return teken(); } teken.r = r; }
  toon('reset', lijn && S && !bezigFoto);
  $('inst').textContent = instel ? 'Terug naar het spel' : 'Instellingen';
  if (!lijn) return;
  if (!S) { $('kop').textContent = 'Verbinden met het grote scherm…'; $('uitleg').textContent = ''; return; }
  if (S.metLijst !== teken.ml) { teken.ml = S.metLijst; if (!F.id && !$('naam').value) F.pakjes = S.metLijst ? 0 : 1; vorm(); }
  vulHtml('lijst', S.spelers.map(p => rij(p, `${p.groep === 'kind' ? 'Kind' : 'Volw.'}, ${p.gekregen}/${p.tot}${S.metFoto.includes(p.id) ? '' : ', geen foto'}`)).join(''));
  druk('#deel', 'v', S.deel); $('opdr').checked = S.opdrachten;
  const f = S.fase, naam = i => speler(i)?.naam || '', ander = S.deel === 'kind' ? 'volw' : 'kind', DN = { kind: 'Deel 1: kinderen', volw: 'Deel 2: volwassenen' };
  const draai = (f === 'klaar' && S.pot.length > 0) || f === 'gever', naarAnder = f === 'finale' && S.over[ander] > 0;
  let k = '', u = '';
  if (f === 'lobby') { k = 'Kerstavond'; u = 'Kies een deel om te beginnen.'; }
  else if (f === 'klaar') { k = S.pot.length ? 'Wie geeft?' : 'Nog geen pakjes'; u = S.starter ? naam(S.starter) + ' mag draaien.' : 'Eerste draai.'; }
  else if (f === 'gever') { k = 'Voor wie?'; u = `${S.geverNaam} ${S.gever.includes('+') ? 'zijn' : 'is'} de Kerstman! Tweede draai.`; }
  else if (f === 'winnaar') { const v = S.gift?.voor || [S.winnaar]; k = v.map(naam).join(' en ') + '!'; u = [S.gift?.van && `${v.length > 1 ? 'Samen een' : 'Een'} pakje van ${S.gift.van}.`, S.kaart].filter(Boolean).join(' '); if (teken.w !== S.winnaar) navigator.vibrate?.([100, 60, 100, 60, 300]); }
  else if (f === 'finale') { k = naarAnder ? (S.deel === 'kind' ? 'De kinderen zijn klaar' : 'De volwassenen zijn klaar') : 'Alle pakjes uitgedeeld'; u = naarAnder ? (S.deel === 'kind' ? 'Nu zijn de volwassenen aan de beurt.' : 'Nu zijn de kinderen aan de beurt.') : 'Vrolijk kerstfeest!'; }
  else { k = 'Het rad draait'; u = 'Kijk naar het grote scherm.'; }
  teken.w = f === 'winnaar' ? S.winnaar : null;
  $('kop').textContent = k; $('uitleg').textContent = u;
  toon('pad', draai); toon('schud', draai && 'DeviceMotionEvent' in window && !schudt);
  const delen = ['kind', 'volw'].filter(d => S.over[d] > 0), kies = f === 'lobby' || naarAnder;
  toon('keuze', kies); if (kies) vulHtml('keuze', delen.map(d => `<button class="${d}" data-v="${d}">${DN[d]}<small>${S.over[d]} pakjes</small></button>`).join(''));
  toon('volgende', f === 'winnaar'); $('volgende').textContent = S.over[S.deel] ? 'Terug naar het rad' : 'Dat was het laatste pakje!'; toon('terug', f === 'winnaar');
}

/* bediening */
$('inst').onclick = () => { instel = !instel; teken(); scrollTo(0, 0); };
$('deel').onclick = e => { if (e.target.dataset.v) { stuur({ t: 'deel', v: e.target.dataset.v }); instel = false; teken(); scrollTo(0, 0); } };
$('opdr').onchange = e => stuur({ t: 'opdrachten', v: e.target.checked });
$('lobby').onclick = () => stuur({ t: 'lobby' });
$('keuze').onclick = e => { const b = e.target.closest('[data-v]'); if (b) stuur({ t: 'deel', v: b.dataset.v }); };
$('volgende').onclick = () => stuur({ t: 'volgende' }); $('terug').onclick = () => stuur({ t: 'terug' });
let zeker; const zekerUit = () => { clearTimeout(zeker); zeker = 0; $('reset').textContent = 'Reset'; $('reset').classList.remove('g'); };
$('reset').onclick = () => { if (zeker) { zekerUit(); stuur({ t: 'reset' }); return; } $('reset').textContent = 'Zeker? Alles begint opnieuw'; $('reset').classList.add('g'); zeker = setTimeout(zekerUit, 4000); };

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

/* krachtknop en schudden */
let van = 0; const kracht = () => { const t = (performance.now() - van) / 1400 % 2; return t > 1 ? 2 - t : t; };
const vul = document.querySelector('#pad i');
const lus = () => { if (!van) { vul.style.height = 0; return; } vul.style.height = kracht() * 100 + '%'; requestAnimationFrame(lus); };
$('pad').onpointerdown = e => { $('pad').setPointerCapture(e.pointerId); van = performance.now(); lus(); };
$('pad').onpointerup = () => { if (!van) return; const k = kracht(); van = 0; navigator.vibrate?.(40); stuur({ t: 'start', kracht: k }); };
$('pad').onpointercancel = () => van = 0; $('pad').oncontextmenu = e => e.preventDefault();
$('pad').onclick = e => { if (!e.detail) stuur({ t: 'start', kracht: .5 }); };
let schudt = false, schudT = 0;
$('schud').onclick = async () => {
  try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') throw 0; } catch { $('schud').textContent = 'Schudden mag niet op deze telefoon'; return; }
  schudt = true; document.querySelector('#pad span').textContent = 'Schud, of houd ingedrukt'; teken();
  addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || $('pad').offsetParent === null) return; const g = Math.hypot(a.x, a.y, a.z); if (g > 24 && Date.now() - schudT > 2500) { schudT = Date.now(); stuur({ t: 'start', kracht: Math.min(1, (g - 18) / 25) }); } });
};

vorm(); code ? verbind() : teken();
