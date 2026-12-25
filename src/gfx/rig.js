// 動物1匹。骨を動かして、待つ・芸をする・つかれる・ねむる・投げる を作る。
import { T, got } from './assets.js';
import { beastMat, inkMat, tex } from './toon.js';
import { FACE, faceSheet } from './faces.js';
const sheets = new Map(), INK = inkMat(0.016), S = Math.sin, PI = Math.PI;
const sheet = (id) => { if (!sheets.has(id)) { const c = faceSheet(id); sheets.set(id, c ? tex(c, { premultiplyAlpha: true }) : null); } return sheets.get(id); };
export class Beast {
  constructor(id) {
    this.id = id; const geo = got('beast', id), defs = geo.userData.bones; this.mat = beastMat(sheet(id), FACE[id]); this.g = new T.Group(); this.in = new T.Group(); this.g.add(this.in);
    if (defs) {
      const b = this.b = defs.map(() => new T.Bone()); defs.forEach(([x, y, z, p], i) => { const q = p < 0 ? [0, 0, 0] : defs[p]; b[i].position.set(x - q[0], y - q[1], z - q[2]); b[i].userData.p0 = b[i].position.clone(); if (p >= 0) b[p].add(b[i]); });
      this.mesh = new T.SkinnedMesh(geo, this.mat); const ink = new T.SkinnedMesh(geo, INK); this.mesh.add(b[0]); this.mesh.updateMatrixWorld(true); const sk = new T.Skeleton(b); this.mesh.bind(sk); ink.bind(sk, this.mesh.bindMatrix); this.mesh.frustumCulled = ink.frustumCulled = false; this.in.add(this.mesh, ink);
    } else { this.mesh = new T.Mesh(geo, this.mat); this.in.add(this.mesh, new T.Mesh(geo, INK)); }
    this.mesh.castShadow = true; this.t = (id.charCodeAt(0) * 7.3 + id.charCodeAt(1)) % 9; this.actT = 9; this.w = { tired: 0, mute: 0, hold: 0, joy: 0 }; this.s = { tired: false, mute: false, hold: false, joy: false }; this.ex = 0; this.exT = 0; this.blink = 1 + this.t % 3; this.spin = 0; this.lean = -0.3; this.power = 1; this.kick = [0, 0];
  }
  act(power = 1, kx = 0, kz = 0) { this.actT = 0; this.power = power; this.kick = [kx, kz]; this.face(power > 1.4 ? 7 : 4, 0.6); this.spin += 1; }
  face(e, sec) { this.ex = e; this.exT = sec; }
  dispose() { this.mat.dispose(); }
  update(dt, beat = 0) {
    this.t += dt; this.actT += dt; const t = this.t, w = this.w, b = this.b, u = this.mat.userData.u; for (const k in w) w[k] += ((this.s[k] ? 1 : 0) - w[k]) * Math.min(1, dt * 11);
    this.exT -= dt; this.blink -= dt; let e = this.exT > 0 ? this.ex : this.s.mute ? 6 : this.s.tired ? 5 : this.s.joy ? 2 : 0; if (this.blink < 0) this.blink = 1.8 + Math.abs(S(t * 77)) * 3; if (this.blink < 0.1 && e === 0) e = 1; u.uEx.value = e; u.uTired.value = Math.max(w.tired * 0.62, w.mute * 0.72);
    const a = this.actT, k = a < 0.5 ? S(Math.min(1, a / 0.5) * PI) : 0, sq = a < 0.12 ? 1 - a / 0.12 : 0, P = Math.min(1.8, this.power); u.uGlow.value = Math.max(0, 0.55 - a * 1.6) * Math.min(1.3, P);
    const bob = Math.max(0, S(beat * PI)) * (1 - w.tired) * (1 - w.mute); const G = this.in;
    G.position.set(this.kick[0] * k * 0.12, k * 0.26 * P + bob * 0.045 + w.joy * Math.abs(S(t * 9)) * 0.25, this.kick[1] * k * 0.12); G.scale.set(1 + sq * 0.28 * P + bob * 0.02, 1 - sq * 0.3 * P - w.tired * 0.12 + (k > 0 && sq === 0 ? k * 0.08 : 0) - bob * 0.02, 1 + sq * 0.28 * P); G.rotation.x = this.lean * (1 - w.tired * 0.2);
    if (!b) return; for (const q of b) { q.rotation.set(0, 0, 0); q.position.copy(q.userData.p0); }
    b[1].rotation.z = S(beat * PI) * 0.05 * (1 - w.tired) + w.mute * 0.25; b[1].rotation.x = -0.16 + w.tired * 0.42 + w.mute * 0.35 - w.hold * 0.25 + S(t * 1.3) * 0.02; b[1].rotation.y = S(t * 0.6) * 0.1;
    b[2].rotation.z = -k * 1.5 - w.joy * 2.1 + S(t * 2) * 0.05 + w.tired * 0.3; b[3].rotation.z = k * 1.5 + w.joy * 2.1 - S(t * 2) * 0.05 - w.tired * 0.3; b[4].rotation.x = k * 0.5; b[5].rotation.x = -k * 0.5; b[7].rotation.z = S(t * 2.1) * 0.07 + k * 0.4; b[8].rotation.z = -S(t * 2.1) * 0.07 - k * 0.4;
    const six = b[6]; switch (this.id) {
      case 'zou': six.rotation.x = -w.hold * 0.5 - k * 0.9 + S(t * 1.5) * 0.12; b[7].rotation.y = S(t * 1.8) * 0.25 + k * 0.6; b[8].rotation.y = -b[7].rotation.y; break;
      case 'lion': case 'fuku': this.rz = (this.rz ?? 0) + dt * (0.8 + (a < 0.6 ? 9 : 0)); six.rotation.z = -this.rz; six.scale.setScalar(1 + k * 0.18); break;
      case 'hamu': this.rz = (this.rz ?? 0) + dt * (0.6 + Math.max(0, 1.4 - a) * 14) * (1 - w.tired); six.rotation.z = -this.rz; b[4].rotation.x = S(t * 9) * 0.3; b[5].rotation.x = -S(t * 9) * 0.3; break;
      case 'kuma': b[2].rotation.x = -k * 1.1 - Math.max(0, S(beat * PI)) * 0.25; b[3].rotation.x = -k * 1.1 - Math.max(0, -S(beat * PI)) * 0.25; b[2].rotation.z = b[3].rotation.z = 0; break;
      case 'kan': b[2].rotation.x = -k * 1.7; b[3].rotation.x = -(a < 0.25 ? 1.9 : k); b[2].rotation.z = b[3].rotation.z = 0; break;
      case 'kuja': six.scale.set(1 + k * 0.25 + S(t * 2) * 0.02 - w.tired * 0.5, 1 + k * 0.18 - w.tired * 0.4, 1); break;
      case 'saru': b[2].rotation.z = b[3].rotation.z = 0; G.rotation.z = S(t * 2.2) * 0.14 * (1 - w.tired) + k * 0.3; break;
      case 'neko': six.rotation.x = -k * 0.3; six.position.z -= (a < 0.2 ? 0.2 - a : 0) * 1.2; break;
      case 'pen': G.rotation.y = S(t * 1.7) * 0.4; break;
      case 'ashika': b[1].rotation.x = -0.35 - w.hold * 0.35 + w.tired * 0.6; b[2].rotation.x = b[3].rotation.x = S(t * 8) * 0.3 * w.hold; break;
      case 'nama': if (this.awake > 0) { this.awake -= dt; } else b[1].rotation.z = 0.3 + S(t * 1.1) * 0.06; break;
      case 'kirin': six.rotation.y = S(t * 1.4) * 0.03; b[1].rotation.x = -k * 0.4; b[2].rotation.z = b[3].rotation.z = 0; break;
      case 'crow': b[2].rotation.z = -S(t * 6) * 0.35 - k; b[3].rotation.z = S(t * 6) * 0.35 + k; G.position.y += 0.5 + S(t * 3) * 0.12; break;
      case 'king': b[1].rotation.x = -0.1 - (this.yawn ?? 0) * 0.5; break;
      default: six.rotation.z = S(t * 1.7) * 0.14 + k * 0.4;
    }
  }
}
