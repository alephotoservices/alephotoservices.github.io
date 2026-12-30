const EASE = 'cubic-bezier(.2, .8, .2, 1)';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Where an element sits on screen, before rotation. */
export function boxOf(element) {
	const { left, top, width, height } = element.getBoundingClientRect();
	return {
		x: left + width / 2,
		y: top + height / 2,
		width: element.offsetWidth,
		height: element.offsetHeight,
		angle: parseFloat(getComputedStyle(element).rotate) || 0,
	};
}

/** Transform and crop that make an element at `from` cover the box `to`. */
function cover(from, to) {
	const scale = Math.max(to.width / from.width, to.height / from.height);
	const cropX = Math.max(0, (from.width - to.width / scale) / 2);
	const cropY = Math.max(0, (from.height - to.height / scale) / 2);
	return {
		transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) rotate(${to.angle}deg) scale(${scale})`,
		clipPath: `inset(${cropY}px ${cropX}px)`,
	};
}

/** Fly an element between its resting place and another box. */
export function fly(element, box, { away = false, delay = 0, duration = 600 } = {}) {
	if (calm.matches) return Promise.resolve();
	element.getAnimations().forEach((animation) => animation.cancel());
	const there = cover(boxOf(element), box);
	const here = { transform: 'translate(0, 0) rotate(0deg) scale(1)', clipPath: 'inset(0px 0px)' };
	return element
		.animate(away ? [here, there] : [there, here], { duration, delay, easing: EASE, fill: away ? 'both' : 'backwards' })
		.finished.catch(() => {});
}
