// Panneau organe : nom, volume, coupe scanner correspondante.
import { SYSTEMS } from './anatomy.js';
const nf = (v) => v >= 1000 ? `${(v / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} L` : `${v.toLocaleString('fr-FR', { maximumFractionDigits: v < 10 ? 1 : 0 })} mL`;
const cm = (v) => (v * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
export class Panel {
  constructor(el, { onClose, onSlice }) {
    this.el = el; this.onSlice = onSlice; this.$ = (q) => el.querySelector(q);
    this.$('#panel-close').onclick = onClose; this.range = this.$('#slice-range');
    this.range.oninput = () => this.show(+this.range.value);
  }
  setSlices(s) { this.slices = s; if (s) this.$('#slice-view').replaceChildren(s.canvas); }
  open(group) {
    this.group = group; this.el.classList.toggle('open', !!group); this.el.inert = !group;
    if (!group) { this.index = null; return; }
    const css = '#' + group.color.toString(16).padStart(6, '0'); this.el.style.setProperty('--accent', css);
    this.$('h2').textContent = group.name; this.$('#panel-system').textContent = SYSTEMS[group.system].label; this.$('#panel-text').textContent = group.text;
    const vol = group.parts.reduce((a, p) => a + (p.ml ?? 0), 0), s = group.box.max.clone().sub(group.box.min);
    this.$('#panel-volume').textContent = vol ? nf(vol) : 'Non mesuré';
    this.$('#panel-size').textContent = `${cm(s.y)} × ${cm(s.x)} × ${cm(s.z)} cm`;
    const warn = group.parts.find((p) => p.note)?.note; this.$('#panel-note').textContent = warn ?? (vol ? '' : 'Organe factice : ni volume ni coupe.');
    const r = vol && this.slices ? this.slices.range(group.parts) : null; this.$('#slice').hidden = !r; if (!r) { this.index = null; return; }
    [this.range.min, this.range.max] = r; const mid = Math.round((r[0] + r[1]) / 2); this.range.value = mid; this.range.disabled = r[0] === r[1]; this.first(group, mid, r);
  }
  // coupe de départ : la plus proche du milieu qui contient vraiment l'organe
  async first(group, mid, [a, b]) {
    for (let d = 0; d <= b - a && this.group === group; d++) for (const i of d ? [mid + d, mid - d] : [mid]) {
      if (i < a || i > b) continue; this.range.value = i; if ((await this.show(i)) !== 0) return;
    }
  }
  async show(i) {
    this.index = i; const g = this.group;
    this.$('#slice-pos').textContent = `Coupe axiale à ${cm(this.slices.yOf(i))} cm des talons`;
    this.range.setAttribute('aria-valuetext', this.$('#slice-pos').textContent);
    try { const r = await this.slices.draw(i, g.id, g.color); if (r) this.onSlice(i); return r?.count; }
    catch { this.$('#slice-pos').textContent = 'Coupe non chargée. Vérifiez la connexion, puis sélectionnez à nouveau l\'organe.'; }
  }
}
