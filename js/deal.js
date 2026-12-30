import { boxOf, calm } from './motion.js';

/** Deal the piles in view from the middle of the screen onto the wall. */
export function deal(stacks) {
	if (calm.matches) return;

	[...stacks]
		.map((stack) => ({ stack, box: boxOf(stack.querySelector('.pile')) }))
		.filter(({ box }) => box.y - box.height / 2 < innerHeight)
		.forEach(({ stack, box }, i) => {
			const x = innerWidth / 2 - box.x;
			const y = innerHeight / 2 - box.y;
			const timing = { duration: 1100, delay: 250 + i * 90, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' };
			stack.querySelector('.pile').animate(
				[{ transform: `translate(${x}px, ${y}px) rotate(${i % 2 ? 11 : -8}deg) scale(.8)` }, { transform: 'none' }],
				timing,
			);
			stack.querySelector('.title').animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], timing);
		});
}
