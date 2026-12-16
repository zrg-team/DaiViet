import { riverScene, wordmark } from "./art.js";

const root = document.documentElement;
const labels = [...document.querySelectorAll("[data-en]")];
const controls = document.querySelectorAll('a[href^="play/"]');
const queryLang = new URLSearchParams(location.search).get("lang");
const saveKey = "daiviet.demo.save";

function read(key) {
	try { return localStorage.getItem("daiviet." + key); } catch { return null; }
}

function hasSave() {
	try {
		const s = JSON.parse(localStorage.getItem(saveKey));
		return s?.v === 1 && s.district === "DamDuoc" && Number.isFinite(s.x + s.y);
	} catch { return false; }
}

for (const label of labels) label.dataset.vi = label.textContent;
function render(lang) {
	root.lang = lang === "en" ? "en" : "vi";
	root.classList.toggle("saved", hasSave());
	for (const label of labels) label.textContent = label.dataset[root.lang];
	document.title = "Đại Việt · " + (root.lang === "en" ? "Siltlock" : "Cống Phù Sa");
	for (const link of controls) {
		const url = new URL(link.href);
		url.searchParams.set("lang", root.lang);
		link.href = url.href;
	}
}
render(["en", "vi"].includes(queryLang) ? queryLang : read("lang"));
document.querySelector("#language").addEventListener("click", () => {
	render(root.lang === "vi" ? "en" : "vi");
	try { localStorage.setItem("daiviet.lang", root.lang); } catch { /* Link carries the language. */ }
	if (queryLang) {
		const url = new URL(location.href);
		url.searchParams.set("lang", root.lang);
		history.replaceState(null, "", url);
	}
});
window.addEventListener("pageshow", e => { if (e.persisted) render(read("lang") || root.lang); });
window.addEventListener("storage", e => {
	if (e.key === "daiviet.lang" || e.key === saveKey || e.key === null) render(read("lang") || root.lang);
});

// The title screen paints the same low-resolution scene. Only the moving water
// and birds change, and neither needs a timer when the player scrolls past.
if (typeof OffscreenCanvas !== "undefined") {
	const logo = document.querySelector("#logo");
	logo.getContext("2d").drawImage(wordmark(), 0, -12);
	root.classList.add("painted");
	const canvas = document.querySelector("#river");
	const ctx = canvas.getContext("2d");
	const scene = riverScene();
	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	let timer, visible = true;
	function paint() {
		if (!scene.update(performance.now() / 1000)) return;
		ctx.drawImage(scene.still, 0, 0);
		ctx.drawImage(scene.detail, scene.left, scene.top);
	}
	function animate() {
		clearInterval(timer);
		if (!visible || document.hidden) return;
		paint();
		if (!motion.matches) timer = setInterval(paint, 1000 / 12);
	}
	new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; animate(); }).observe(canvas);
	motion.addEventListener("change", animate);
	document.addEventListener("visibilitychange", animate);
	animate();
}
