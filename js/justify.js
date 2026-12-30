/**
 * Split photos into full-width rows whose heights land closest to `target`.
 * A pile is small enough to try every split.
 */
export function justify(ratios, { width, target, max, gap }) {
	let best = { cost: Infinity };

	for (let splits = 0; splits < 2 ** (ratios.length - 1); splits++) {
		const rows = [[0]];
		for (let i = 1; i < ratios.length; i++) {
			if (splits & (1 << (i - 1))) rows.push([i]);
			else rows.at(-1).push(i);
		}

		const heights = rows.map((row) => (width - gap * (row.length - 1)) / row.reduce((sum, i) => sum + ratios[i], 0));
		const cost = heights.reduce((sum, height) => sum + Math.log(height / target) ** 2, 0) / rows.length;
		if (cost < best.cost) best = { cost, rows, heights };
	}

	return best.rows.map((items, i) => ({ items, height: Math.min(best.heights[i], max) }));
}
