import { calm, EASE } from './motion.js';

const REST = 3200;
const SHAPE_LIMIT = 1.51; // prints much wider or taller than the pile would crop badly

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const ratioOf = (element) => Number(element.style.getPropertyValue('--ar'));
const at = (stack, depth) => stack.querySelector(`[data-depth="${depth}"]`);

const fits = (stack) => (img) => {
	const stretch = ratioOf(img) / ratioOf(stack);
	return Math.max(stretch, 1 / stretch) < SHAPE_LIMIT;
};

const busy = (stack) =>
	document.hidden || calm.matches || document.querySelector('dialog[open]') || stack.matches(':hover, :focus-visible');

/** Slide the cover away so the next print shows, and slip a new one underneath. */
async function turn(stack) {
	const hidden = [...stack.querySelectorAll('img:not([data-depth])')].filter(fits(stack));
	const next = pick(hidden);
	if (!next) return;

	next.loading = 'eager';
	await Promise.all([next.decode(), at(stack, 1).decode()]);
	if (busy(stack)) return;

	const [cover, second, third] = [0, 1, 2].map((depth) => at(stack, depth));
	cover.dataset.depth = 'leaving';
	second.dataset.depth = 0;
	third.dataset.depth = 1;
	next.dataset.depth = 2;

	next.animate({ opacity: [0, 1] }, { duration: 900 });
	const side = Math.random() < .5 ? -1 : 1;
	await cover.animate(
		[{}, { transform: `translateX(${side * 22}%) rotate(${side * 7}deg)`, opacity: 0 }],
		{ duration: 900, easing: EASE },
	).finished;
	delete cover.dataset.depth;
}

/** Every few seconds, change the cover of one pile at random. */
export function shuffle(stacks) {
	let last;
	const step = async () => {
		const stack = pick([...stacks].filter((stack) => stack !== last));
		if (!busy(stack)) {
			last = stack;
			await turn(stack).catch(() => {}); // a photo that fails to load just sits out
		}
		setTimeout(step, REST);
	};
	setTimeout(step, REST);
}
