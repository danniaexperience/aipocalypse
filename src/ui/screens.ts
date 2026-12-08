// Pantallas de portada y selección de personaje (DOM + GSAP), sobre el escenario 3D de fondo.
// El jugador 1 usa teclado o táctil; los demás se unen pulsando A en un mando. No se repite personaje.
import { gsap } from 'gsap';
import { app } from '../app';
import { sfx } from '../audio/sfx';
import { CHARACTER_ORDER, type CharacterId } from '../config/characters';
import type { Slot } from '../input';
import { PAD } from '../input/gamepad';
import { ASSET_BASE } from '../render/assets';

const UI = `${ASSET_BASE}ui/`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}

export interface Screen {
  readonly root: HTMLElement;
  update(dt: number): void;
}

// ─────────────────────────────── Portada ───────────────────────────────

export class TitleScreen implements Screen {
  readonly root: HTMLDivElement;
  private done = false;

  constructor(host: HTMLElement, private onStart: () => void) {
    this.root = el('div', 'screen title');
    this.root.innerHTML = `
      <div class="title-bg" style="background-image:url(${UI}portada.jpg)"></div>
      <img class="title-cover" src="${UI}portada.jpg" alt="Aipocalypse" draggable="false">
      <div class="title-prompt">${app.input.touch.enabled ? 'Toca para empezar' : 'Pulsa cualquier tecla'}</div>
      <div class="title-foot">Experimento nº 2 · cooperativo de 1 a 4 · Three.js</div>`;
    host.appendChild(this.root);
    const go = (): void => this.start();
    this.root.addEventListener('pointerdown', go);
    gsap.fromTo(this.root.querySelector('.title-cover'), { opacity: 0, scale: 1.08, filter: 'blur(10px)' },
      { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.4, ease: 'power3.out' });
    gsap.fromTo(this.root.querySelector('.title-prompt'), { opacity: 0.25 }, { opacity: 1, duration: 0.8, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 1 });
    gsap.fromTo(this.root.querySelector('.title-bg'), { scale: 1.15 }, { scale: 1.3, duration: 30, ease: 'none', repeat: -1, yoyo: true });
  }

  private start(): void {
    if (this.done) return;
    this.done = true;
    sfx.unlock();
    sfx.play('start');
    gsap.to(this.root.querySelector('.title-cover'), { scale: 1.04, opacity: 0, duration: 0.45, ease: 'power2.in' });
    gsap.to(this.root, { opacity: 0, duration: 0.5, delay: 0.1, onComplete: () => this.onStart() });
  }

  update(): void {
    const input = app.input;
    const k = input.keyboard;
    const anyKey = k.wasPressed('Enter', 'Space', 'KeyJ', 'KeyK', 'KeyL', 'KeyE', 'NumpadEnter', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown');
    const pad = input.pads.connected().some((i) => input.pads.wasPressed(i, PAD.A) || input.pads.wasPressed(i, PAD.START));
    if (anyKey || pad) this.start();
  }

  dispose(): void {
    gsap.killTweensOf(this.root.querySelectorAll('*'));
    this.root.remove();
  }
}

// ─────────────────────────────── Selección ───────────────────────────────

interface Seat {
  slot: Slot;
  cursor: number;
  confirmed: boolean;
  /** Para mover el cursor con el stick: solo al cruzar el umbral. */
  lastAxis: number;
}

export class SelectScreen implements Screen {
  readonly root: HTMLDivElement;
  private seats: Seat[] = [{ slot: { type: 'kbtouch' }, cursor: 0, confirmed: false, lastAxis: 0 }];
  private cards: HTMLDivElement[] = [];
  private tagBoxes: HTMLDivElement[] = [];
  private help: HTMLDivElement;
  private startBtn: HTMLButtonElement;
  private lastSig = '';
  private leaving = false;

  constructor(host: HTMLElement, private onStart: (chars: CharacterId[], slots: Slot[]) => void) {
    this.root = el('div', 'screen select');
    const title = el('h1', 'select-title', 'ELIGE PERSONAJE');
    const row = el('div', 'cards');
    CHARACTER_ORDER.forEach((id, i) => {
      const c = app.config.characters[id];
      const card = el('div', 'card');
      card.style.setProperty('--c', `#${c.color.toString(16).padStart(6, '0')}`);
      card.innerHTML = `<img src="${UI}ficha-${id}.jpg" alt="${c.name}" draggable="false"><div class="card-glow"></div>`;
      const tags = el('div', 'card-tags');
      const hits = el('div', 'card-hits', `Golpes seguidos <b>${c.staminaMax}</b>`);
      card.append(tags, hits);
      card.addEventListener('pointerdown', () => {
        const s = this.seats[0];
        if (s.confirmed && s.cursor === i) { s.confirmed = false; sfx.play('select'); return; }
        s.cursor = i;
        s.confirmed = false;
        this.confirm(s);
      });
      row.appendChild(card);
      this.cards.push(card);
      this.tagBoxes.push(tags);
    });
    this.help = el('div', 'select-help');
    this.startBtn = el('button', 'select-start', 'EMPEZAR');
    this.startBtn.addEventListener('click', () => this.start());
    const foot = el('div', 'select-foot');
    foot.append(this.help, this.startBtn);
    this.root.append(title, row, foot);
    host.appendChild(this.root);
    gsap.fromTo(title, { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.6)' });
    gsap.fromTo(this.cards, { y: 60, opacity: 0, rotateX: 25 }, { y: 0, opacity: 1, rotateX: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' });
  }

  private takenBy(index: number, except: Seat): Seat | undefined {
    return this.seats.find((s) => s !== except && s.confirmed && s.cursor === index);
  }

  private move(s: Seat, dir: number): void {
    if (s.confirmed || dir === 0) return;
    s.cursor = (s.cursor + dir + 4) % 4;
    sfx.play('select');
  }

  private confirm(s: Seat): void {
    if (s.confirmed || this.takenBy(s.cursor, s)) return;
    s.confirmed = true;
    sfx.play('confirm');
    const card = this.cards[s.cursor];
    gsap.fromTo(card, { scale: 1.08 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
  }

  private allReady(): boolean {
    return this.seats.every((s) => s.confirmed);
  }

  private start(): void {
    if (!this.allReady() || this.leaving) return;
    this.leaving = true;
    sfx.play('roundStart');
    const chars = this.seats.map((s) => CHARACTER_ORDER[s.cursor]);
    const slots = this.seats.map((s) => s.slot);
    gsap.to(this.cards, { y: -40, opacity: 0, duration: 0.35, stagger: 0.05, ease: 'power2.in' });
    gsap.to(this.root, { opacity: 0, duration: 0.4, delay: 0.25, onComplete: () => this.onStart(chars, slots) });
  }

  update(): void {
    const input = app.input;
    const k = input.keyboard;
    if (!this.leaving) {
      const p1 = this.seats[0];
      if (k.wasPressed('KeyA', 'ArrowLeft')) this.move(p1, -1);
      if (k.wasPressed('KeyD', 'ArrowRight')) this.move(p1, 1);
      if (k.wasPressed('KeyK', 'Escape', 'Backspace')) p1.confirmed = false;
      if (input.p1Confirm()) {
        if (p1.confirmed && this.allReady()) this.start();
        else this.confirm(p1);
      }
      // Mandos: A para unirse y confirmar, B para cancelar o salir, Start para empezar.
      for (const idx of input.pads.connected()) {
        const seat = this.seats.find((s) => s.slot.type === 'pad' && s.slot.index === idx);
        if (!seat) {
          if (input.pads.wasPressed(idx, PAD.A) && this.seats.length < 4) {
            const free = [0, 1, 2, 3].find((i) => !this.seats.some((s) => s.cursor === i)) ?? 0;
            this.seats.push({ slot: { type: 'pad', index: idx }, cursor: free, confirmed: false, lastAxis: 0 });
            sfx.play('confirm');
          }
          continue;
        }
        const ax = input.pads.axis(idx).x;
        const dir = ax > 0.5 ? 1 : ax < -0.5 ? -1 : 0;
        if (dir !== seat.lastAxis) this.move(seat, dir);
        seat.lastAxis = dir;
        if (input.pads.wasPressed(idx, PAD.A)) this.confirm(seat);
        if (input.pads.wasPressed(idx, PAD.B)) {
          if (seat.confirmed) seat.confirmed = false;
          else this.seats = this.seats.filter((s) => s !== seat);
        }
        if (input.pads.wasPressed(idx, PAD.START) && this.allReady()) this.start();
      }
    }
    this.draw();
  }

  private draw(): void {
    // Solo cambia con la selección.
    const sig = JSON.stringify(this.seats.map((s) => [s.cursor, s.confirmed]));
    if (sig === this.lastSig) return;
    this.lastSig = sig;
    CHARACTER_ORDER.forEach((_, i) => {
      const taken = this.seats.some((s) => s.confirmed && s.cursor === i);
      const hovered = this.seats.some((s) => !s.confirmed && s.cursor === i);
      this.cards[i].classList.toggle('taken', taken);
      this.cards[i].classList.toggle('hover', hovered);
      this.tagBoxes[i].innerHTML = this.seats
        .map((s, n) => (s.cursor === i ? `<span class="${s.confirmed ? 'ok' : ''}">P${n + 1}${s.confirmed ? ' ✓' : ''}</span>` : ''))
        .join('');
    });
    const ready = this.allReady();
    const touch = app.input.touch.enabled;
    const lines = [
      touch ? 'Toca una ficha para elegir' : 'P1: A/D o flechas · J o Enter para elegir · K para cambiar',
      'Mando: A para unirte · B para cancelar o salir',
      ready ? (touch ? '' : 'Todo listo: Enter o Start para empezar') : `Faltan por elegir: ${this.seats.filter((s) => !s.confirmed).length}`,
    ];
    this.help.innerHTML = lines.filter(Boolean).join('<br>');
    const wasHidden = this.startBtn.classList.contains('hidden');
    this.startBtn.classList.toggle('hidden', !ready);
    if (ready && wasHidden) gsap.fromTo(this.startBtn, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
  }

  dispose(): void {
    gsap.killTweensOf([this.root, ...this.cards, this.startBtn]);
    this.root.remove();
  }
}
