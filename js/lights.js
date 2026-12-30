import { calm } from './motion.js';

const root = document.documentElement;

/** Spread the new mode out from the switch, like a lamp coming on. */
async function reveal(button, change) {
	if (calm.matches || !document.startViewTransition) return change();

	const { left, top, width, height } = button.getBoundingClientRect();
	const x = left + width / 2;
	const y = top + height / 2;
	const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

	await document.startViewTransition(change).ready;
	root.animate(
		{ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
		{ duration: 800, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
	);
}

export function initLights(button) {
	const isOff = () => root.dataset.lights === 'off';
	const sync = () => button.setAttribute('aria-pressed', isOff());

	button.addEventListener('click', () => {
		const lights = isOff() ? 'on' : 'off';
		reveal(button, () => {
			root.dataset.lights = lights;
			sync();
		}).catch(() => {}); // a second click skips the first reveal
		try {
			localStorage.setItem('lights', lights);
		} catch {} // storage is blocked: the choice lasts until the page closes
	});

	sync();
}
