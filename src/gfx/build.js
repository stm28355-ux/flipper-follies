// 式 → 網目 → 骨の重み。Worker とその場の両方で使う。
import { mesh, blend } from './sdf.js';
import { beastSpec } from './beasts.js';
export const SPEC = { beast: beastSpec };
export function build({ kind, name, q = 1 }) {
  const y = SPEC[kind](name);
  const m = mesh(blend(y.parts), { min: y.b[0], max: y.b[1], n: Math.max(14, Math.round(y.n * q)), aoLen: (y.b[1][0] - y.b[0][0]) * 0.13, ao: 0.36, slack: 1.7 });
  const N = m.position.length / 3;
  const r = { position: m.position, normal: m.normal, color: m.color, index: m.index };
  if (y.bones) {
    const nb = y.bones.length, si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), W = new Float64Array(nb);
    for (let i = 0; i < N; i++) {
      const a = m.position[i * 3], b = m.position[i * 3 + 1], c = m.position[i * 3 + 2]; W.fill(0);
      for (const p of y.parts) if (!p.cut) W[p.bone] = Math.max(W[p.bone], Math.exp(-Math.max(0, p.d(a, b, c)) / 0.02));
      const top = [...W.keys()].sort((u, v) => W[v] - W[u]).slice(0, 4), s = top.reduce((u, v) => u + W[v], 0) || 1;
      top.forEach((b2, j) => { si[i * 4 + j] = b2; sw[i * 4 + j] = W[b2] / s; });
    }
    r.skinIndex = si; r.skinWeight = sw;
  }
  return { ...r, bones: y.bones ?? null, info: y.info ?? null };
}
