// HUD de la partida en el DOM: retrato, vida, estamina y estados de cada jugador; ronda, tiempo,
// enemigos y carteles animados con GSAP. Solo cambia el DOM cuando cambia lo que muestra.
import { gsap } from 'gsap';
import type { Simulation } from '../sim/simulation';
import { ASSET_BASE } from '../render/assets';

interface PlayerPanel {
  root: HTMLDivElement;
  hp: HTMLElement;
  hpLag: HTMLElement;
  hpText: HTMLElement;
  pips: HTMLElement[];
  state: HTMLElement;
  lastHp: number;
}

export class Hud {
  readonly root: HTMLDivElement;
  private panels: PlayerPanel[] = [];
  private round: HTMLElement;
  private clock: HTMLElement;
  private enemies: HTMLElement;
  private banner: HTMLDivElement;
  private bannerTitle: HTMLElement;
  private bannerSub: HTMLElement;
  private backBtn: HTMLButtonElement;
  private fps: HTMLElement;
  private cache = new Map<HTMLElement, string>();
  private lastBanner = '';
  private fpsAvg = 60;

  constructor(host: HTMLElement, private sim: Simulation, private touch: boolean, onBack: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    const players = document.createElement('div');
    players.className = 'hud-players';
    for (const p of sim.players) {
      const c = sim.cfg.characters[p.char];
      const root = document.createElement('div');
      root.className = 'hud-p';
      root.style.setProperty('--c', `#${c.color.toString(16).padStart(6, '0')}`);
      const pips = Array.from({ length: 8 }, () => '<i></i>').join('');
      root.innerHTML = `
        <img class="hud-face" src="${ASSET_BASE}ui/cara-${p.char}.jpg" alt="">
        <div class="hud-info">
          <div class="hud-name">${sim.players.length > 1 ? `<b>P${p.id + 1}</b> ` : ''}${c.name}</div>
          <div class="hud-hp"><i class="lag"></i><i class="fill"></i><span></span></div>
          <div class="hud-pips">${pips}</div>
          <div class="hud-state"></div>
        </div>`;
      players.appendChild(root);
      this.panels.push({
        root,
        hp: root.querySelector('.hud-hp .fill')!,
        hpLag: root.querySelector('.hud-hp .lag')!,
        hpText: root.querySelector('.hud-hp span')!,
        pips: [...root.querySelectorAll<HTMLElement>('.hud-pips i')],
        state: root.querySelector('.hud-state')!,
        lastHp: p.hp,
      });
    }
    const top = document.createElement('div');
    top.className = 'hud-round';
    top.innerHTML = '<div class="r"></div><div class="t"></div><div class="e"></div>';
    this.round = top.querySelector('.r')!;
    this.clock = top.querySelector('.t')!;
    this.enemies = top.querySelector('.e')!;
    this.banner = document.createElement('div');
    this.banner.className = 'hud-banner';
    this.banner.innerHTML = '<div class="b-title"></div><div class="b-sub"></div><button class="b-back">VOLVER</button>';
    this.bannerTitle = this.banner.querySelector('.b-title')!;
    this.bannerSub = this.banner.querySelector('.b-sub')!;
    this.backBtn = this.banner.querySelector('.b-back')!;
    this.backBtn.addEventListener('click', onBack);
    this.fps = document.createElement('div');
    this.fps.className = 'hud-fps';
    this.root.append(players, top, this.banner, this.fps);
    host.appendChild(this.root);
    gsap.fromTo(players.children, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: 'power3.out' });
    gsap.fromTo(top, { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
  }

  private set(e: HTMLElement, s: string): void {
    if (this.cache.get(e) === s) return;
    this.cache.set(e, s);
    e.innerHTML = s;
  }

  update(dt: number, debug: boolean, debugInfo: string): void {
    const sim = this.sim;
    const cfg = sim.cfg;
    sim.players.forEach((p, i) => {
      const P = this.panels[i];
      const c = cfg.characters[p.char];
      const f = Math.max(0, p.hp) / p.maxHp;
      P.hp.style.width = `${(f * 100).toFixed(1)}%`;
      // La barra "fantasma" baja despacio tras recibir daño.
      if (p.hp < P.lastHp - 0.01) gsap.to(P.hpLag, { width: `${(f * 100).toFixed(1)}%`, duration: 0.6, delay: 0.25, ease: 'power2.out', overwrite: true });
      else if (p.hp > P.lastHp) P.hpLag.style.width = `${(f * 100).toFixed(1)}%`;
      if (p.hp < P.lastHp - 0.5) gsap.fromTo(P.root, { x: -4 }, { x: 0, duration: 0.25, ease: 'elastic.out(1, 0.3)' });
      P.lastHp = p.hp;
      this.set(P.hpText, `${Math.ceil(Math.max(0, p.hp))}`);
      for (let k = 0; k < P.pips.length; k++) {
        const pip = P.pips[k];
        if (k >= c.staminaMax) { pip.style.display = 'none'; continue; }
        pip.style.display = '';
        const fill = Math.max(0, Math.min(1, p.stamina.value - k));
        pip.style.setProperty('--f', fill.toFixed(2));
        pip.classList.toggle('full', fill >= 1);
      }
      let st = '';
      if (p.state === 'downed') st = sim.solo && p.autoRevives > 0 ? '<em class="down">CAÍDO</em>' : `<em class="down">CAÍDO ${Math.ceil(p.bleedout)}s</em>`;
      else if (p.state === 'dead') st = '<em class="down">FUERA</em>';
      else {
        if (p.status.bleed > 0) st += `<em class="bleed">SANGRADO ${Math.ceil(p.status.bleed)}</em>`;
        if (p.status.poison > 0) st += `<em class="poison">VENENO ${Math.ceil(p.status.poison)}</em>`;
      }
      this.set(P.state, st);
      P.root.classList.toggle('out', p.state !== 'alive');
    });

    const secs = Math.max(0, Math.ceil(sim.timeLeft));
    const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const final = sim.round >= cfg.rounds.count;
    this.set(this.round, `RONDA <b>${sim.round}</b>/${cfg.rounds.count}${final ? ' · FINAL' : ''}`);
    this.set(this.clock, sim.phase === 'combat' ? clock : '');
    this.set(this.enemies, `Enemigos ${sim.activeEnemies}`);

    // Carteles
    let title = '';
    let sub = '';
    const restart = this.touch ? 'Toca VOLVER para elegir de nuevo' : 'Pulsa Enter o A para volver';
    if (sim.phase === 'intro') {
      title = 'RONDA 1';
      sub = `¡Defended el centro!${this.bonusLine()}<br>Empieza en ${Math.ceil(sim.timeLeft)}`;
    } else if (sim.phase === 'intermission') {
      title = `RONDA ${sim.round} SUPERADA`;
      const next = sim.round + 1 >= cfg.rounds.count ? 'OLEADA FINAL' : `Ronda ${sim.round + 1}`;
      sub = `${next} en ${Math.ceil(sim.timeLeft)}<br><small>(la tienda llegará en la fase 2c)</small>`;
    } else if (sim.phase === 'won') {
      title = '¡VICTORIA!';
      sub = `Sobrevivisteis a las ${cfg.rounds.count} rondas · ${sim.kills} enemigos<br>${restart}`;
    } else if (sim.phase === 'lost') {
      title = 'DERROTA';
      sub = `Caísteis en la ronda ${sim.round} · ${sim.kills} enemigos<br>${restart}`;
    }
    if (title !== this.lastBanner) {
      const was = this.lastBanner;
      this.lastBanner = title;
      this.set(this.bannerTitle, title);
      this.banner.classList.toggle('end', sim.phase === 'won' || sim.phase === 'lost');
      this.banner.classList.toggle('won', sim.phase === 'won');
      if (title) {
        gsap.killTweensOf(this.banner);
        gsap.fromTo(this.banner, { opacity: 0, scale: 1.5, letterSpacing: '0.6em' },
          { opacity: 1, scale: 1, letterSpacing: '0.08em', duration: 0.55, ease: 'power3.out', display: 'flex' });
      } else if (was) {
        gsap.to(this.banner, { opacity: 0, scale: 0.92, duration: 0.3, ease: 'power2.in', display: 'none' });
      }
    }
    this.set(this.bannerSub, sub);

    this.fpsAvg += (1 / Math.max(dt, 1e-3) - this.fpsAvg) * 0.05;
    this.fps.style.display = debug ? '' : 'none';
    if (debug) this.set(this.fps, `FPS ${Math.round(this.fpsAvg)} · ${debugInfo}`);
  }

  private bonusLine(): string {
    const b = this.sim.bonuses;
    const parts: string[] = [];
    if (b.bonusHp) parts.push(`+${b.bonusHp} vida`);
    if (b.goldMult > 1) parts.push(`+${Math.round((b.goldMult - 1) * 100)}% oro`);
    if (b.energyMult > 1) parts.push(`+${Math.round((b.energyMult - 1) * 100)}% energía`);
    if (b.extraRoundHeal) parts.push(`+${Math.round(b.extraRoundHeal * 100)}% cura entre rondas`);
    return parts.length ? `<br><small>Bonos de grupo: ${parts.join(' · ')}</small>` : '';
  }

  dispose(): void {
    gsap.killTweensOf(this.root.querySelectorAll('*'));
    gsap.killTweensOf(this.banner);
    this.root.remove();
  }
}
