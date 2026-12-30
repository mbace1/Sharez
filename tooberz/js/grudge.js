// GRUDGES (v43): who put you in the river, how often, and whether you have had them back. Alone against the
// computers only. It keeps count of what happened and changes nothing about how anybody rides.
export class Grudge {
  constructor() { this.by = new Map(); this.mine = new Map(); this.owed = new Set(); this.paid = 0; }
  /** somebody went in: { by, id }, and which one is you. 'them': they got you · 'again': twice or more · 'payback': you got one back · '' */
  dunk(e, me) {
    if (e.by < 0 || e.by === e.id) return '';
    if (e.id === me) { const n = (this.by.get(e.by) || 0) + 1; this.by.set(e.by, n); this.owed.add(e.by); return n > 1 ? 'again' : 'them'; }
    if (e.by !== me) return '';
    this.mine.set(e.id, (this.mine.get(e.id) || 0) + 1); if (!this.owed.delete(e.id)) return ''; this.paid++; return 'payback';
  }
  /** over their head at the end: nothing, unless there is something between you */
  says(id) { const a = this.by.get(id) || 0, b = this.mine.get(id) || 0; return !a ? '' : b >= a ? `<b>Even</b> ${b}–${a}` : `<b>Got you</b> ${a === 1 ? 'once' : a === 2 ? 'twice' : a + ' times'}`; }
}
