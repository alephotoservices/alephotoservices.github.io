/**
 * Split photos into full-width rows whose heights land closest to `target`.
 * plans[n][r] is the best way to lay the first n photos out in r rows.
 */
export function justify(ratios, { width, target, max, gap }) {
	const plans = [[{ cost: 0, rows: [] }]];

	for (let end = 1; end <= ratios.length; end++) {
		plans[end] = [];
		for (let start = 0; start < end; start++) {
			const items = [...ratios.keys()].slice(start, end);
			const height = (width - gap * (items.length - 1)) / items.reduce((sum, i) => sum + ratios[i], 0);
			if (height <= 0) continue; // too many photos for the gaps to fit

			const row = { items, height: Math.min(height, max) };
			plans[start].forEach((plan, count) => {
				const cost = plan.cost + Math.log(height / target) ** 2;
				if (cost < (plans[end][count + 1]?.cost ?? Infinity)) plans[end][count + 1] = { cost, rows: [...plan.rows, row] };
			});
		}
	}

	const average = ({ cost, rows }) => cost / rows.length;
	return plans.at(-1).reduce((best, plan) => (average(plan) < average(best) ? plan : best)).rows;
}
