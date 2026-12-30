/** Mark the series whose room fills the middle of the screen. */
export function initIndex(nav, rooms) {
	const linkTo = (room) => nav.querySelector(`[href="#${room.id}"]`);
	const observer = new IntersectionObserver(
		(entries) => entries.forEach(({ target, isIntersecting }) => linkTo(target).setAttribute('aria-current', isIntersecting)),
		{ rootMargin: '-50% 0px' },
	);
	rooms.forEach((room) => observer.observe(room));
}
