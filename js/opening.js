import { calm, EASE } from './motion.js';

const BEAT = 150;
const PATIENCE = 1200; // on a slow connection, skip straight to the wall

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Drop one print from every series onto the first pile, ending on its own cover. */
export async function playOpening([first, ...others]) {
	if (calm.matches) return;

	const pile = first.querySelector('.pile');
	const own = [...pile.children];
	const montage = document.createElement('span');
	const prints = others.reverse().map((stack) => {
		const print = stack.querySelector('img').cloneNode();
		print.loading = 'eager';
		print.alt = '';
		return print;
	});

	const ready = Promise.all([own[0], ...prints].map((print) => print.decode())).then(() => true, () => false);
	pile.style.visibility = 'hidden';
	const play = await Promise.race([ready, wait(PATIENCE)]);
	pile.style.visibility = '';
	if (!play || document.querySelector('dialog[open]')) return;

	const drop = (print, i, angle) =>
		print.animate(
			[
				{ opacity: 0, transform: `rotate(${angle * 3}deg) scale(1.18)` },
				{ opacity: 1, offset: .35 },
				{ opacity: 1, transform: `rotate(${angle}deg)` },
			],
			{ duration: 420, delay: i * BEAT, easing: EASE, fill: 'both' },
		);

	montage.append(...prints);
	pile.append(montage);
	own.slice(1).forEach((print) => print.animate([{ opacity: 0 }, { opacity: 0 }], prints.length * BEAT + 300));
	prints.forEach((print, i) => drop(print, i, i % 2 ? 2.5 : -2));

	own[0].style.zIndex = 4;
	const landing = drop(own[0], prints.length, 0);
	await landing.finished;
	landing.cancel();
	await montage.animate({ opacity: 0 }, { duration: 300, fill: 'forwards' }).finished;
	montage.remove();
	own[0].style.zIndex = '';
}
