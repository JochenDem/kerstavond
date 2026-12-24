// Verbinding tussen telefoon en groot scherm. Alles loopt via Supabase Realtime
// (broadcast): er wordt niets in de database bewaard, ook de foto's niet.
const SB_URL = 'https://ahbcfvdjaeddpkiualkh.supabase.co';
const SB_KEY = 'sb_publishable_VghWcg1l3AZblAKQq2Hjdw_nnMdUeb7';

class Lijn {
  // rol: 'tv' of 'tel'. onMsg(bericht), onStatus(true/false)
  constructor(code, rol, onMsg, onStatus = () => {}) {
    const op = `kerst-${code}-op`, neer = `kerst-${code}-neer`;
    this.uit = rol === 'tv' ? neer : op;
    this.gezien = new Set();
    const binnen = m => {
      if (!m || this.gezien.has(m._id)) return;
      this.gezien.add(m._id);
      if (this.gezien.size > 500) this.gezien = new Set([...this.gezien].slice(-200));
      onMsg(m);
    };
    // Tweede weg voor vensters in dezelfde browser: werkt ook zonder internet.
    try {
      this.bcIn = new BroadcastChannel(rol === 'tv' ? op : neer);
      this.bcUit = new BroadcastChannel(this.uit);
      this.bcIn.onmessage = e => binnen(e.data);
    } catch {}
    try {
      this.sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      this.sb.channel(rol === 'tv' ? op : neer)
        .on('broadcast', { event: 'm' }, e => binnen(e.payload))
        .subscribe(s => onStatus(s === 'SUBSCRIBED'));
    } catch { onStatus(false); }
  }
  async stuur(m) {
    m = { ...m, _id: Math.random().toString(36).slice(2) + Date.now().toString(36) };
    try { this.bcUit?.postMessage(m); } catch {}
    for (let i = 0; i < 2; i++) {
      try {
        const r = await fetch(SB_URL + '/realtime/v1/api/broadcast', {
          method: 'POST',
          headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [{ topic: this.uit, event: 'm', payload: m, private: false }] })
        });
        if (r.ok) return true;
      } catch {}
      if (m.t === 'tik') return false;
      await new Promise(r => setTimeout(r, 500));
    }
    return false;
  }
}
const SPELLEN = { boom: 'Kerstboom', slee: 'Sleerace', rad: 'Rad' };
const DELEN = { kind: 'Kinderen', volw: 'Volwassenen' };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
