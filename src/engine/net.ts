/**
 * A small resistor-network solver. Node 0 is true earth (0 V).
 *
 * Nodes are eliminated one at a time by the star-mesh transform, fewest neighbours first.
 * Every step only adds, multiplies and divides positive conductances, so there is no
 * cancellation: a floating node held by a 10 GΩ leak is as accurate as a 1 mΩ joint.
 */
export const GROUND = 0;
/** Leak from every node to earth, so nothing is ever truly floating. */
export const LEAK = 1e-10;

export interface Branch {
  a: number;
  b: number;
  /** Siemens. */
  g: number;
  /** Source volts: a is pushed this far above b. */
  emf: number;
  /** Cable metres, used to find where along a loop a short sits. */
  metres: number;
}

export class Net {
  names: string[] = ['earth'];
  index = new Map<string, number>([['earth', GROUND]]);
  branches: Branch[] = [];

  node(name: string): number {
    let i = this.index.get(name);
    if (i === undefined) {
      i = this.names.length;
      this.names.push(name);
      this.index.set(name, i);
    }
    return i;
  }

  /** Returns the branch index. */
  join(a: string | number, b: string | number, ohms: number, emf = 0, metres = 0): number {
    const ia = typeof a === 'number' ? a : this.node(a);
    const ib = typeof b === 'number' ? b : this.node(b);
    return this.branches.push({ a: ia, b: ib, g: 1 / Math.max(ohms, 1e-4), emf, metres }) - 1;
  }

  /** Node voltages. `extra` injects amps: out of node `from`, into node `to`. */
  solve(extra: Array<{ from: number; to: number; amps: number }> = []): Float64Array {
    const n = this.names.length;
    const adj: Array<Map<number, number>> = Array.from({ length: n }, () => new Map());
    const rhs = new Float64Array(n);
    const link = (a: number, b: number, g: number) => {
      adj[a].set(b, (adj[a].get(b) ?? 0) + g);
      adj[b].set(a, (adj[b].get(a) ?? 0) + g);
    };
    for (let i = 1; i < n; i++) link(i, GROUND, LEAK);
    for (const br of this.branches) {
      if (br.a === br.b) continue;
      link(br.a, br.b, br.g);
      if (br.emf) {
        rhs[br.a] += br.emf * br.g;
        rhs[br.b] -= br.emf * br.g;
      }
    }
    for (const x of extra) {
      rhs[x.from] -= x.amps;
      rhs[x.to] += x.amps;
    }

    const left = new Set<number>();
    for (let i = 1; i < n; i++) left.add(i);
    const steps: Array<{ k: number; d: number; near: Array<[number, number]> }> = [];
    while (left.size) {
      let k = -1, best = Infinity;
      for (const i of left) {
        const size = adj[i].size;
        if (size < best) { best = size; k = i; if (size <= 2) break; }
      }
      left.delete(k);
      const near = [...adj[k]];
      let d = 0;
      for (const [, g] of near) d += g;
      for (let i = 0; i < near.length; i++) {
        const [p, gp] = near[i];
        adj[p].delete(k);
        rhs[p] += (rhs[k] * gp) / d;
        for (let j = i + 1; j < near.length; j++) link(p, near[j][0], (gp * near[j][1]) / d);
      }
      steps.push({ k, d, near });
    }

    const v = new Float64Array(n);
    for (let s = steps.length - 1; s >= 0; s--) {
      const { k, d, near } = steps[s];
      let sum = rhs[k];
      for (const [j, g] of near) sum += g * v[j];
      v[k] = sum / d;
    }
    return v;
  }

  /** Amps through a branch, positive from a to b. */
  amps(v: Float64Array, i: number): number {
    const br = this.branches[i];
    return (v[br.a] - v[br.b] - br.emf) * br.g;
  }

  /** Resistance between two nodes. Only meaningful on a network with no sources. */
  ohms(a: number, b: number): number {
    if (a === b) return 0;
    const v = this.solve([{ from: b, to: a, amps: 1 }]);
    return v[a] - v[b];
  }

  /** Labels nodes so that two share a label when low-resistance branches join them. */
  groups(maxOhms: number, skip?: (branch: number) => boolean): Int32Array {
    const parent = Int32Array.from(this.names, (_, i) => i);
    const find = (i: number): number => {
      while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
      return i;
    };
    this.branches.forEach((br, i) => {
      if (br.g * maxOhms < 1 || skip?.(i)) return;
      parent[find(br.a)] = find(br.b);
    });
    return parent.map((_, i) => find(i));
  }
}
