import { justify } from './justify.js';
import { boxOf, calm, fly } from './motion.js';

/**
 * The URL is the state: `#weddings` is an open pile, `#weddings/2` its second
 * photo. Back, swipe-back and shared links work because everything goes through it.
 */
function route() {
	const [id, number] = location.hash.slice(1).split('/');
	const stack = id && document.getElementById(`stack-${id}`);
	return stack ? { id, stack, photo: number ? number - 1 : null } : {};
}

export function initTable(table) {
	const title = table.querySelector('h2');
	const spread = table.querySelector('.spread');
	const strip = table.querySelector('.strip');
	const ratioOf = (element) => Number(element.style.getPropertyValue('--ar'));

	let open = null; // the stack on the table
	let current = null; // the photo being viewed
	let prints = [];
	let slides = [];

	/* Navigation */

	const go = (hash) => {
		history.pushState({ inside: true }, '', hash);
		render();
	};

	const leave = () => {
		if (history.state?.inside) return history.back();
		const { id, photo } = route();
		history.replaceState(null, '', photo === null ? location.pathname : `#${id}`);
		render();
	};

	function render() {
		const { stack, photo } = route();
		if (stack !== open) {
			if (open) close(Boolean(location.hash));
			if (stack) lift(stack);
		}
		if (!stack) return;
		if (slides[photo]) view(photo);
		else if (current !== null) unview();
	}

	/* Pile <-> table */

	const button = (img, sizes) => {
		const element = document.createElement('button');
		const copy = img.cloneNode();
		copy.loading = 'lazy';
		copy.sizes = sizes;
		if (img.currentSrc && img.complete) copy.style.backgroundImage = `url("${img.currentSrc}")`;
		element.type = 'button';
		element.style.setProperty('--ar', ratioOf(img));
		element.append(copy);
		return element;
	};

	/** Where each print rests in the closed pile; hidden ones sit under the cover. */
	const pileBoxes = () => {
		const images = [...open.querySelectorAll('.pile > img')];
		return images.map((img) => boxOf(img.offsetWidth ? img : images[0]));
	};

	function layout() {
		const edge = parseFloat(getComputedStyle(table.querySelector('.bar')).paddingLeft);
		const gap = Math.max(12, innerWidth * .025);
		const rows = justify(prints.map(ratioOf), {
			width: table.clientWidth - edge * 2,
			target: Math.min(innerHeight * .46, innerWidth * .72),
			max: innerHeight * .78,
			gap,
		});

		spread.style.setProperty('--gap', `${gap}px`);
		spread.replaceChildren(
			...rows.map(({ items, height }) => {
				const row = document.createElement('div');
				row.className = 'row';
				row.append(
					...items.map((i) => {
						const width = ratioOf(prints[i]) * height;
						Object.assign(prints[i].style, { width: `${width}px`, height: `${height}px`, zIndex: prints.length - i });
						prints[i].firstChild.sizes = `${Math.ceil(width)}px`;
						return prints[i];
					}),
				);
				return row;
			}),
		);
	}

	function lift(stack) {
		finishClosing();
		open = stack;
		title.textContent = stack.querySelector('.title').textContent;

		const boxes = pileBoxes();
		const images = [...stack.querySelectorAll('.pile > img')];
		prints = images.map((img) => button(img, '50vw'));
		slides = images.map((img) => button(img, `min(88vw, calc(${ratioOf(img)} * 100vh))`));
		prints.forEach((print, i) => print.addEventListener('click', () => go(`${stack.hash}/${i + 1}`)));
		slides.forEach((slide, i) => slide.addEventListener('click', () => (i === current ? leave() : slideTo(i))));

		table.showModal();
		table.scrollTop = 0;
		layout();
		strip.replaceChildren(...slides);
		stack.classList.add('lifted');
		prints.forEach((print, i) => fly(print, boxes[i], { delay: i * 25 }));
	}

	async function close(goingElsewhere) {
		if (current !== null) unview();
		const stack = open;
		const boxes = pileBoxes();
		open = null;
		table.classList.add('closing');

		await Promise.all(
			prints.map((print, i) =>
				goingElsewhere
					? print.animate({ opacity: 0 }, { duration: 200, fill: 'forwards' }).finished
					: fly(print, boxes[i], { away: true, duration: 450 }),
			),
		);
		if (stack.classList.contains('lifted') && !open) finishClosing();
	}

	function finishClosing() {
		document.querySelector('.lifted')?.classList.remove('lifted');
		table.classList.remove('closing');
		if (table.open) table.close();
	}

	/* Table <-> single photo */

	const slideTo = (i, behavior = calm.matches ? 'instant' : 'smooth') => {
		const slide = slides[i];
		if (slide) strip.scrollTo({ left: slide.offsetLeft + slide.offsetWidth / 2 - strip.clientWidth / 2, behavior });
	};

	function mark(i) {
		slides[current]?.removeAttribute('aria-current');
		current = i;
		slides[i]?.setAttribute('aria-current', 'true');
	}

	function view(i) {
		if (i === current) return;
		if (current !== null) return slideTo(i);

		const from = boxOf(prints[i]);
		const loaded = prints[i].firstChild.currentSrc;
		if (loaded) slides[i].firstChild.style.backgroundImage = `url("${loaded}")`;
		strip.hidden = false;
		table.classList.add('viewing');
		mark(i);
		slideTo(i, 'instant');
		slides[i].focus({ preventScroll: true });
		fly(slides[i], from, { duration: 500 });
	}

	function unview() {
		const i = current;
		const from = boxOf(slides[i]);
		mark(null);
		strip.hidden = true;
		table.classList.remove('viewing');
		prints[i].scrollIntoView({ block: 'nearest', behavior: 'instant' });
		prints[i].focus({ preventScroll: true });
		fly(prints[i], from, { duration: 500 });
	}

	/** The slide nearest the middle of the strip, by layout so flights don't count. */
	const centered = () => {
		const middle = strip.scrollLeft + strip.clientWidth / 2;
		const distance = (slide) => Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle);
		return slides.reduce((best, slide, i) => (distance(slide) < distance(slides[best]) ? i : best), 0);
	};

	const follow = () => {
		if (current === null) return;
		const i = centered();
		if (i === current) return;
		mark(i);
		slides[i].focus({ preventScroll: true });
		history.replaceState(history.state, '', `${open.hash}/${i + 1}`);
	};

	/* Events */

	document.querySelector('.rooms').addEventListener('click', (event) => {
		const stack = event.target.closest('.stack');
		if (!stack || event.metaKey || event.ctrlKey || event.shiftKey) return;
		event.preventDefault();
		go(stack.hash);
	});

	table.querySelector('#close').addEventListener('click', leave);
	strip.addEventListener('scroll', follow, { passive: true });
	strip.addEventListener('click', (event) => event.target === strip && leave());
	table.addEventListener('cancel', (event) => {
		event.preventDefault();
		leave();
	});
	table.addEventListener('keydown', ({ key }) => {
		const step = { ArrowLeft: -1, ArrowRight: 1 }[key];
		if (step && current !== null) slideTo(current + step);
	});
	addEventListener('popstate', render);
	let width = innerWidth;
	addEventListener('resize', () => {
		if (width === innerWidth) return; // mobile toolbars only change the height
		width = innerWidth;
		if (open) layout();
	});

	render();
}
