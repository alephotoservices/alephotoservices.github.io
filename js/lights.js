const root = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');

export function initLights(button) {
	const sync = () => {
		const off = root.dataset.lights === 'off';
		button.setAttribute('aria-pressed', off);
		themeColor.content = off ? '#0c0c0c' : '#ffffff';
	};

	button.addEventListener('click', () => {
		root.dataset.lights = root.dataset.lights === 'off' ? 'on' : 'off';
		sync();
		localStorage.setItem('lights', root.dataset.lights);
	});

	sync();
}
