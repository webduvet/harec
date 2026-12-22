/**
 * Electric field of a short oscillating antenna (a "Hertzian dipole"), seen side-on.
 *
 * Distances are in wavelengths: x is the horizontal distance from the wire, z the height above its middle.
 * Phase is in degrees through the AC cycle, with the same convention the AC module uses for a sine wave:
 *   voltage between the ends ∝ sin(phase): zero at 0°, greatest at 90° (top end +), zero at 180°, greatest at 270° (top end −)
 *   current along the wire   ∝ cos(phase): greatest when the voltage passes through zero.
 *
 * The field lines are the contour lines of the stream function
 *   ψ = sin²θ · [ cos(kr − ωt) / (kr) + sin(kr − ωt) ],  with ωt = phase − 90°,
 * which is the textbook dipole field written so that E_r = (1/(r² sinθ)) ∂ψ/∂θ and E_θ = −(1/(r sinθ)) ∂ψ/∂r.
 * Close to the wire it becomes the static pattern sin²θ / r (lines from the + end to the − end); far away it is
 * a wave sin²θ · sin(kr − ωt) moving outwards.
 */

const TAU = 2 * Math.PI;
const K = TAU; // wavenumber when distances are in wavelengths
const DEG = Math.PI / 180;

export const voltageAt = (phaseDeg: number) => Math.sin(phaseDeg * DEG);
export const currentAt = (phaseDeg: number) => Math.cos(phaseDeg * DEG);

/** ωt in radians for a given phase (the dipole moment is ∝ cos ωt = sin phase). */
const omegaT = (phaseDeg: number) => (phaseDeg - 90) * DEG;

/** Stream function: E field lines are lines of constant ψ. */
export function psi(x: number, z: number, phaseDeg: number): number {
	const r = Math.hypot(x, z);
	if (r === 0) return NaN;
	const kr = K * r;
	const s2 = (x * x) / (r * r);
	const ph = kr - omegaT(phaseDeg);
	return s2 * (Math.cos(ph) / kr + Math.sin(ph));
}

/** Electric field (x and z components, arbitrary units) at a point. */
export function efield(x: number, z: number, phaseDeg: number): { ex: number; ez: number } {
	const r = Math.hypot(x, z);
	const kr = K * r;
	const sin = Math.abs(x) / r;
	const cos = z / r;
	const ph = kr - omegaT(phaseDeg);
	const g = Math.cos(ph) / kr + Math.sin(ph);
	const dg = K * (-Math.sin(ph) / kr - Math.cos(ph) / (kr * kr) + Math.cos(ph));
	const er = (2 * cos * g) / (r * r);
	const et = (-sin * dg) / r;
	// r̂ = (sinθ, cosθ) and θ̂ = (cosθ, −sinθ) in the right half; mirror x for the left half
	const sx = x < 0 ? -1 : 1;
	return { ex: sx * (er * sin + et * cos), ez: er * cos - et * sin };
}

/** Which way the field circulates round a loop centred at (x, z): clockwise or anticlockwise as drawn (z up). */
export function circulation(x: number, z: number, phaseDeg: number, d = 0.03): 'cw' | 'ccw' {
	// to the right of a clockwise loop the field points down
	return efield(x + d, z, phaseDeg).ez < 0 ? 'cw' : 'ccw';
}

export interface Grid {
	nx: number;
	nz: number;
	x0: number;
	x1: number;
	z0: number;
	z1: number;
	/** row-major, nz rows of nx values; NaN = masked */
	v: Float64Array;
}

/** Sample f on an nx × nz grid of points covering [x0, x1] × [z0, z1]. */
export function sampleGrid(f: (x: number, z: number) => number, x0: number, x1: number, nx: number, z0: number, z1: number, nz: number): Grid {
	const v = new Float64Array(nx * nz);
	for (let j = 0; j < nz; j++) {
		const z = z0 + ((z1 - z0) * j) / (nz - 1);
		for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + ((x1 - x0) * i) / (nx - 1), z);
	}
	return { nx, nz, x0, x1, z0, z1, v };
}

/**
 * Marching squares: line segments where the grid crosses `level`, as a flat list x1, z1, x2, z2, … in grid
 * coordinates (same units as x0…x1). Cells touching a masked (NaN) value are skipped.
 */
export function contour(g: Grid, level: number): number[] {
	const out: number[] = [];
	const { nx, nz, v } = g;
	const dx = (g.x1 - g.x0) / (nx - 1);
	const dz = (g.z1 - g.z0) / (nz - 1);
	for (let j = 0; j < nz - 1; j++) {
		for (let i = 0; i < nx - 1; i++) {
			const a = v[j * nx + i]; // bottom-left (lower z)
			const b = v[j * nx + i + 1]; // bottom-right
			const c = v[(j + 1) * nx + i + 1]; // top-right
			const d = v[(j + 1) * nx + i]; // top-left
			if (Number.isNaN(a + b + c + d)) continue;
			const code = (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (d > level ? 8 : 0);
			if (code === 0 || code === 15) continue;
			const X = g.x0 + i * dx;
			const Z = g.z0 + j * dz;
			const t = (p: number, q: number) => (level - p) / (q - p);
			// edge crossing points: bottom (a→b), right (b→c), top (d→c), left (a→d)
			const bottom = () => [X + t(a, b) * dx, Z];
			const right = () => [X + dx, Z + t(b, c) * dz];
			const top = () => [X + t(d, c) * dx, Z + dz];
			const left = () => [X, Z + t(a, d) * dz];
			const seg = (p: number[], q: number[]) => out.push(p[0], p[1], q[0], q[1]);
			switch (code) {
				case 1:
				case 14:
					seg(left(), bottom());
					break;
				case 2:
				case 13:
					seg(bottom(), right());
					break;
				case 3:
				case 12:
					seg(left(), right());
					break;
				case 4:
				case 11:
					seg(right(), top());
					break;
				case 6:
				case 9:
					seg(bottom(), top());
					break;
				case 7:
				case 8:
					seg(left(), top());
					break;
				case 5:
				case 10: {
					// saddle: decide by the average of the four corners
					const centreHigh = (a + b + c + d) / 4 > level;
					if ((code === 5) === centreHigh) {
						seg(left(), top());
						seg(bottom(), right());
					} else {
						seg(left(), bottom());
						seg(right(), top());
					}
					break;
				}
			}
		}
	}
	return out;
}

/** Local maxima and minima of the grid (detached loops have one at their centre), strongest first. */
export function extrema(g: Grid, minAbs: number, radius = 3): { x: number; z: number; v: number }[] {
	const found: { x: number; z: number; v: number }[] = [];
	const { nx, nz, v } = g;
	for (let j = radius; j < nz - radius; j++) {
		for (let i = radius; i < nx - radius; i++) {
			const c = v[j * nx + i];
			if (!(Math.abs(c) >= minAbs)) continue;
			let best = true;
			for (let dj = -radius; dj <= radius && best; dj++) {
				for (let di = -radius; di <= radius; di++) {
					if (!di && !dj) continue;
					const n = v[(j + dj) * nx + i + di];
					if (Number.isNaN(n) || (c > 0 ? n > c : n < c)) {
						best = false;
						break;
					}
				}
			}
			if (best) found.push({ x: g.x0 + ((g.x1 - g.x0) * i) / (nx - 1), z: g.z0 + ((g.z1 - g.z0) * j) / (nz - 1), v: c });
		}
	}
	// a flat top can give two neighbouring points with the same value: keep the first of each cluster
	const near = Math.max((g.x1 - g.x0) / (nx - 1), (g.z1 - g.z0) / (nz - 1)) * radius;
	const kept: typeof found = [];
	for (const p of found.sort((p, q) => Math.abs(q.v) - Math.abs(p.v))) {
		if (!kept.some((k) => Math.hypot(k.x - p.x, k.z - p.z) <= near)) kept.push(p);
	}
	return kept;
}
