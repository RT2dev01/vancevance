import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as create } from "../_libs/zustand.mjs";
import { t as argon2idAsync } from "../_libs/noble__hashes.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-BqqiUw8z.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var BOOKS = {
	foyer: {
		label: "Foyer",
		blurb: "Comptes du foyer. Visibles seulement dans cet onglet.",
		in: [
			"Salaire",
			"Activité",
			"Aides",
			"Autres entrées"
		],
		out: [
			"Logement",
			"Alimentation",
			"Transport",
			"Santé",
			"Abonnements",
			"Loisirs",
			"Impôts",
			"Épargne",
			"Autres sorties"
		]
	},
	atelier: {
		label: "Entreprise",
		blurb: "Comptes de la petite entreprise. Visibles seulement dans cet onglet.",
		in: [
			"Prestations",
			"Ventes",
			"Aides",
			"Autres entrées"
		],
		out: [
			"Loyer",
			"Salaires",
			"Matières",
			"Outils",
			"Marketing",
			"Assurances",
			"Charges sociales",
			"Impôts",
			"Autres sorties"
		]
	}
};
var DISCRETIONARY = {
	foyer: [
		"Alimentation",
		"Transport",
		"Abonnements",
		"Loisirs",
		"Autres sorties"
	],
	atelier: [
		"Matières",
		"Outils",
		"Marketing",
		"Autres sorties"
	]
};
var EXPECTED_CATEGORIES = /* @__PURE__ */ new Set([
	"Logement",
	"Loyer",
	"Salaires",
	"Assurances",
	"Charges sociales"
]);
var WITH_ARTICLE = {
	Alimentation: "l'alimentation",
	Transport: "le transport",
	Abonnements: "les abonnements",
	Loisirs: "les loisirs",
	"Autres sorties": "les autres sorties",
	"Autres entrées": "les autres entrées",
	Matières: "les matières",
	Outils: "les outils",
	Marketing: "le marketing",
	Épargne: "l'épargne",
	Réserve: "la réserve",
	Logement: "le logement",
	Loyer: "le loyer",
	Salaires: "les salaires",
	Santé: "la santé",
	Impôts: "les impôts",
	Assurances: "les assurances",
	"Charges sociales": "les charges sociales",
	Salaire: "le salaire",
	Activité: "l'activité",
	Prestations: "les prestations",
	Ventes: "les ventes"
};
function withArticle(category) {
	return WITH_ARTICLE[category] ?? category.toLowerCase();
}
function categoriesFor(book, kind) {
	return BOOKS[book][kind];
}
var MONTHS = [
	"janvier",
	"février",
	"mars",
	"avril",
	"mai",
	"juin",
	"juillet",
	"août",
	"septembre",
	"octobre",
	"novembre",
	"décembre"
];
function shiftMonth(month, delta) {
	const [year, monthIndex] = month.split("-").map(Number);
	const date = new Date(Date.UTC(year, monthIndex - 1 + delta, 1));
	const nextMonth = String(date.getUTCMonth() + 1).padStart(2, "0");
	return `${date.getUTCFullYear()}-${nextMonth}`;
}
function capitalize(value) {
	return value.charAt(0).toUpperCase() + value.slice(1);
}
function monthLabel(month) {
	const [year, monthIndex] = month.split("-").map(Number);
	return `${MONTHS[monthIndex - 1] ?? month} ${year}`;
}
/** Month name for a sentence: "novembre", or "novembre 2025" if the year differs. */
function inMonth(month, relativeTo) {
	const name = MONTHS[Number(month.slice(5, 7)) - 1] ?? month;
	if (month.slice(0, 4) === relativeTo.slice(0, 4)) return name;
	return `${name} ${month.slice(0, 4)}`;
}
function formatDay(iso) {
	const [, month, day] = iso.split("-").map(Number);
	return `${day} ${MONTHS[month - 1] ?? iso}`;
}
function defaultDate(month) {
	const today = /* @__PURE__ */ new Date();
	const todayIso = [
		today.getFullYear(),
		String(today.getMonth() + 1).padStart(2, "0"),
		String(today.getDate()).padStart(2, "0")
	].join("-");
	if (todayIso.startsWith(month)) return todayIso;
	const [year, monthIndex] = month.split("-").map(Number);
	const last = new Date(year, monthIndex, 0).getDate();
	return `${month}-${String(last).padStart(2, "0")}`;
}
function isIsoDate(value) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const [year, month, day] = value.split("-").map(Number);
	const date = new Date(year, month - 1, day);
	return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
function groupThousands(whole) {
	return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
}
function formatCents(cents, opts) {
	const abs = Math.abs(cents);
	const whole = Math.floor(abs / 100);
	const frac = String(abs % 100).padStart(2, "0");
	const body = `${groupThousands(whole)},${frac}`;
	if (opts?.sign) {
		if (cents > 0) return `+ ${body} CHF`;
		if (cents < 0) return `− ${body} CHF`;
		return `${body} CHF`;
	}
	return `${cents < 0 ? "− " : ""}${body} CHF`;
}
function formatPercent(ratio) {
	return `${Math.round(ratio * 100)} %`;
}
/** Floor to a step in cents. Default step is 10 CHF. */
function floorToStep(cents, step = 1e3) {
	if (cents <= 0) return 0;
	return Math.floor(cents / step) * step;
}
function centsToInput(cents) {
	return (cents / 100).toFixed(2).replace(".", ",");
}
function parseCents(raw) {
	const cleaned = raw.trim().replace(/[\s\u00a0\u202f]/g, "").replace(/['’]/g, "");
	if (!cleaned) return null;
	let normalized = cleaned;
	const hasComma = cleaned.includes(",");
	const hasDot = cleaned.includes(".");
	if (hasComma && hasDot) {
		const decAt = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."));
		const intPart = cleaned.slice(0, decAt).replace(/[.,]/g, "");
		const frac = cleaned.slice(decAt + 1);
		if (!/^\d+$/.test(intPart) || !/^\d{1,2}$/.test(frac)) return null;
		normalized = `${intPart}.${frac}`;
	} else if (hasComma || hasDot) {
		const sep = hasComma ? "," : ".";
		const parts = cleaned.split(sep);
		if (parts.some((part) => !/^\d+$/.test(part))) return null;
		if (parts.length === 2 && parts[1].length <= 2) normalized = `${parts[0]}.${parts[1]}`;
		else if (parts.every((part, index) => index === 0 || part.length === 3)) normalized = parts.join("");
		else return null;
	} else if (!/^\d+$/.test(cleaned)) return null;
	const value = Number(normalized);
	if (!Number.isFinite(value) || value <= 0 || value > 1e6) return null;
	const cents = Math.round(value * 100);
	return cents > 0 ? cents : null;
}
var STORAGE_KEY = "tenue-session";
var AAD = new TextEncoder().encode("tenue-v1");
var WRAP_AAD = new TextEncoder().encode("tenue-wrap");
var RECOVERY_PERSON = "secours";
var KDF = {
	t: 2,
	m: 19456,
	p: 1,
	dkLen: 32
};
var CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
var dataKey = null;
var legacyKey = null;
var legacySalt = null;
var passwordWrap = null;
var recoveryWrap = null;
var writeGen = 0;
function scrubPlaintext() {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.removeItem("tenue-livre");
	} catch {}
	try {
		const raw = window.sessionStorage.getItem(STORAGE_KEY);
		if (raw && !isEnvelope(raw)) window.sessionStorage.removeItem(STORAGE_KEY);
	} catch {}
}
function vaultExists() {
	return readEnvelope() !== null;
}
function vaultHasRecovery() {
	return readEnvelope()?.v === 2;
}
function isUnlocked() {
	return dataKey !== null || legacyKey !== null;
}
function lockVault() {
	dataKey = null;
	legacyKey = null;
	legacySalt = null;
	passwordWrap = null;
	recoveryWrap = null;
	writeGen += 1;
}
function eraseVault() {
	lockVault();
	if (typeof window === "undefined") return;
	try {
		window.sessionStorage.removeItem(STORAGE_KEY);
	} catch {}
}
async function createVault(username, password, snapshot) {
	const raw = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32));
	const recoveryCode = formatCode(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)));
	try {
		dataKey = await importAes(raw);
		legacyKey = null;
		legacySalt = null;
		passwordWrap = await wrapSecret(raw, password, username);
		recoveryWrap = await wrapSecret(raw, normalizeCode(recoveryCode), RECOVERY_PERSON);
		await writeSnapshot(snapshot);
		return recoveryCode;
	} finally {
		raw.fill(0);
	}
}
async function openVault(username, password) {
	const envelope = readEnvelope();
	if (!envelope) throw new Error("absent");
	if (envelope.v === 1) return openLegacy(envelope, username, password);
	const raw = await unwrapSecret(envelope.password, password, username, envelope);
	try {
		dataKey = await importAes(raw);
		legacyKey = null;
		legacySalt = null;
		passwordWrap = envelope.password;
		recoveryWrap = envelope.recovery;
		return parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, dataKey));
	} finally {
		raw.fill(0);
	}
}
async function recoverVault(code, username, password) {
	const envelope = readEnvelope();
	if (!envelope || envelope.v !== 2) throw new Error("absent");
	const raw = await unwrapSecret(envelope.recovery, normalizeCode(code), RECOVERY_PERSON, envelope);
	try {
		dataKey = await importAes(raw);
		legacyKey = null;
		legacySalt = null;
		passwordWrap = await wrapSecret(raw, password, username);
		recoveryWrap = envelope.recovery;
		const snapshot = parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, dataKey));
		await writeSnapshot(snapshot);
		return snapshot;
	} finally {
		raw.fill(0);
	}
}
async function changePassword(username, current, next) {
	const envelope = readEnvelope();
	if (!envelope || !isUnlocked()) throw new Error("locked");
	if (envelope.v === 1) {
		if (!legacyKey || !legacySalt) throw new Error("locked");
		const check = await derive(current, username, fromB64(envelope.salt), envelope);
		await decryptBytes(envelope.iv, envelope.ct, check);
		const nextSalt = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16));
		legacyKey = await derive(next, username, nextSalt, KDF);
		legacySalt = nextSalt;
		await writeSnapshot(parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, check)));
		return;
	}
	if (!dataKey) throw new Error("locked");
	const raw = await unwrapSecret(envelope.password, current, username, envelope);
	try {
		passwordWrap = await wrapSecret(raw, next, username);
		recoveryWrap = envelope.recovery;
		await writeSnapshot(parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, dataKey)));
	} finally {
		raw.fill(0);
	}
}
async function writeSnapshot(snapshot) {
	if (dataKey && passwordWrap && recoveryWrap) {
		const gen = ++writeGen;
		const iv = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
		const encoded = new TextEncoder().encode(JSON.stringify(snapshot));
		const cipher = new Uint8Array(await crypto.subtle.encrypt({
			name: "AES-GCM",
			iv,
			additionalData: AAD
		}, dataKey, encoded));
		if (gen !== writeGen || !dataKey || !passwordWrap || !recoveryWrap) return;
		const envelope = {
			v: 2,
			kdf: "argon2id",
			m: KDF.m,
			t: KDF.t,
			p: KDF.p,
			iv: toB64(iv),
			ct: toB64(cipher),
			password: passwordWrap,
			recovery: recoveryWrap
		};
		window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
		return;
	}
	if (!legacyKey || !legacySalt) return;
	const gen = ++writeGen;
	const iv = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
	const encoded = new TextEncoder().encode(JSON.stringify(snapshot));
	const cipher = new Uint8Array(await crypto.subtle.encrypt({
		name: "AES-GCM",
		iv,
		additionalData: AAD
	}, legacyKey, encoded));
	if (gen !== writeGen || !legacyKey || !legacySalt) return;
	const envelope = {
		v: 1,
		kdf: "argon2id",
		m: KDF.m,
		t: KDF.t,
		p: KDF.p,
		salt: toB64(legacySalt),
		iv: toB64(iv),
		ct: toB64(cipher)
	};
	window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
}
async function openLegacy(envelope, username, password) {
	if (envelope.m > 65536 || envelope.t > 5 || envelope.p !== 1) throw new Error("params");
	const nextSalt = fromB64(envelope.salt);
	const nextKey = await derive(password, username, nextSalt, envelope);
	const snapshot = parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, nextKey));
	dataKey = null;
	passwordWrap = null;
	recoveryWrap = null;
	legacyKey = nextKey;
	legacySalt = nextSalt;
	return snapshot;
}
async function wrapSecret(rawKey, secret, personalization) {
	const salt = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16));
	const kek = await derive(secret, personalization, salt, KDF);
	const iv = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
	const payload = new Uint8Array(rawKey.byteLength);
	payload.set(rawKey);
	const cipher = new Uint8Array(await crypto.subtle.encrypt({
		name: "AES-GCM",
		iv,
		additionalData: WRAP_AAD
	}, kek, payload));
	payload.fill(0);
	return {
		salt: toB64(salt),
		iv: toB64(iv),
		ct: toB64(cipher)
	};
}
async function unwrapSecret(wrap, secret, personalization, cost) {
	if (cost.m > 65536 || cost.t > 5 || cost.p !== 1) throw new Error("params");
	const kek = await derive(secret, personalization, fromB64(wrap.salt), cost);
	const plain = await crypto.subtle.decrypt({
		name: "AES-GCM",
		iv: fromB64(wrap.iv),
		additionalData: WRAP_AAD
	}, kek, fromB64(wrap.ct));
	const raw = new Uint8Array(plain);
	if (raw.length !== 32) throw new Error("key");
	return raw;
}
async function derive(password, personalization, nextSalt, cost) {
	const raw = await argon2idAsync(password, nextSalt, {
		t: cost.t,
		m: cost.m,
		p: cost.p,
		dkLen: 32,
		asyncTick: 50,
		personalization
	});
	try {
		return await importAes(raw);
	} finally {
		raw.fill(0);
	}
}
function importAes(raw) {
	const copy = new Uint8Array(raw);
	return crypto.subtle.importKey("raw", copy, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function decryptBytes(iv, ct, nextKey) {
	const plain = await crypto.subtle.decrypt({
		name: "AES-GCM",
		iv: fromB64(iv),
		additionalData: AAD
	}, nextKey, fromB64(ct));
	return new TextDecoder().decode(plain);
}
function parseSnapshot(json) {
	const value = JSON.parse(json);
	if (!value || !Array.isArray(value.entries) || !Array.isArray(value.decisions)) throw new Error("shape");
	return value;
}
function readEnvelope() {
	const raw = readRaw();
	if (!raw || !isEnvelope(raw)) return null;
	return JSON.parse(raw);
}
function readRaw() {
	if (typeof window === "undefined") return null;
	return window.sessionStorage.getItem(STORAGE_KEY);
}
function isEnvelope(raw) {
	try {
		const value = JSON.parse(raw);
		return (value.v === 1 || value.v === 2) && value.kdf === "argon2id" && typeof value.ct === "string";
	} catch {
		return false;
	}
}
function formatCode(bytes) {
	let bits = 0;
	let value = 0;
	let out = "";
	for (const byte of bytes) {
		value = value << 8 | byte;
		bits += 8;
		while (bits >= 5) {
			bits -= 5;
			out += CODE_ALPHABET[value >> bits & 31];
		}
	}
	if (bits) out += CODE_ALPHABET[value << 5 - bits & 31];
	return out.replace(/(.{4})(?=.)/g, "$1-");
}
function normalizeCode(input) {
	const compact = input.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
	let out = "";
	for (const char of compact) {
		if (!CODE_ALPHABET.includes(char)) throw new Error("code");
		out += char;
	}
	if (!out) throw new Error("code");
	return out;
}
function toB64(bytes) {
	let binary = "";
	for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
	return btoa(binary);
}
function fromB64(value) {
	const binary = atob(value);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
	return bytes;
}
var initialBook = {
	book: "atelier",
	month: "2026-12",
	entries: [],
	decisions: []
};
function snapshotOf(state) {
	return {
		book: state.book,
		month: state.month,
		entries: state.entries,
		decisions: state.decisions
	};
}
var useBook = create()((set, get) => ({
	...initialBook,
	notice: "",
	setBook: (book) => set({
		book,
		notice: ""
	}),
	setMonth: (month) => set({ month }),
	addEntry: (draft) => {
		const book = get().book;
		const entry = {
			...draft,
			id: crypto.randomUUID(),
			book
		};
		set((state) => ({
			entries: [entry, ...state.entries],
			month: draft.date.slice(0, 7),
			notice: `Ligne ajoutée: ${draft.label}.`
		}));
		return entry.id;
	},
	updateEntry: (id, draft) => {
		set((state) => ({
			entries: state.entries.map((entry) => entry.id === id ? {
				...entry,
				...draft
			} : entry),
			month: draft.date.slice(0, 7),
			notice: `Ligne mise à jour: ${draft.label}.`
		}));
	},
	removeEntry: (id) => {
		const current = get().entries.find((entry) => entry.id === id);
		set((state) => ({
			entries: state.entries.filter((entry) => entry.id !== id),
			notice: current ? `Ligne supprimée: ${current.label}.` : "Ligne supprimée."
		}));
	},
	retain: ({ category, direction, targetCents }) => {
		const book = get().book;
		const month = get().month;
		const decision = {
			id: `${book}:${month}:${direction}:${category}`,
			book,
			month,
			category,
			direction,
			targetCents
		};
		set((state) => ({
			decisions: [...state.decisions.filter((item) => !(item.book === book && item.month === month && item.category === category && item.direction === direction)), decision],
			notice: `Cible retenue pour ${category}.`
		}));
	},
	forget: (category, direction) => {
		const book = get().book;
		const month = get().month;
		set((state) => ({
			decisions: state.decisions.filter((item) => !(item.book === book && item.month === month && item.category === category && item.direction === direction)),
			notice: `Cible retirée pour ${category}.`
		}));
	},
	clearBook: () => {
		const book = get().book;
		set((state) => ({
			entries: state.entries.filter((entry) => entry.book !== book),
			decisions: state.decisions.filter((decision) => decision.book !== book),
			notice: "Livre vidé sur cet onglet."
		}));
	},
	clearNotice: () => set({ notice: "" }),
	replaceBook: (snapshot) => set({
		...snapshot,
		notice: ""
	})
}));
useBook.subscribe((state) => {
	if (!isUnlocked()) return;
	writeSnapshot(snapshotOf(state));
});
var primaryBtn = "inline-flex min-h-11 items-center justify-center bg-ink px-4 text-base text-sheet transition-opacity duration-150 ease-out hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";
var quietBtn = "inline-flex min-h-11 items-center justify-center px-1 text-base text-ink underline decoration-line underline-offset-4";
var fieldClass = "min-h-11 w-full min-w-0 border border-line bg-sheet px-3 text-base text-ink outline-none placeholder:text-faint";
function Field({ id, label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			htmlFor: id,
			className: "mb-1 block text-sm text-muted",
			children: label
		}), children]
	});
}
function norm$1(label) {
	return label.trim().toLowerCase().replace(/\s+/g, " ");
}
function totals(rows) {
	let inn = 0;
	let out = 0;
	for (const row of rows) if (row.kind === "in") inn += row.cents;
	else out += row.cents;
	return {
		inn,
		out,
		net: inn - out
	};
}
function Ledger() {
	const book = useBook((state) => state.book);
	const month = useBook((state) => state.month);
	const entries = useBook((state) => state.entries);
	const addEntry = useBook((state) => state.addEntry);
	const updateEntry = useBook((state) => state.updateEntry);
	const removeEntry = useBook((state) => state.removeEntry);
	const notice = useBook((state) => state.notice);
	const [kindFilter, setKindFilter] = (0, import_react.useState)("all");
	const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("all");
	const [query, setQuery] = (0, import_react.useState)("");
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [justAdded, setJustAdded] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setEditingId(null);
	}, [month]);
	const monthEntries = entries.filter((entry) => entry.book === book && entry.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date) || a.label.localeCompare(b.label, "fr"));
	const prevLabels = new Set(entries.filter((entry) => entry.book === book && entry.date.startsWith(shiftMonth(month, -1))).map((entry) => norm$1(entry.label)));
	const needle = query.trim().toLowerCase();
	const visible = monthEntries.filter((entry) => {
		if (kindFilter !== "all" && entry.kind !== kindFilter) return false;
		if (categoryFilter !== "all" && entry.category !== categoryFilter) return false;
		if (needle && !entry.label.toLowerCase().includes(needle)) return false;
		return true;
	});
	const monthTotals = totals(monthEntries);
	const visibleTotals = totals(visible);
	const filtering = kindFilter !== "all" || categoryFilter !== "all" || needle.length > 0;
	const known = /* @__PURE__ */ new Set([...BOOKS[book].in, ...BOOKS[book].out]);
	for (const entry of monthEntries) known.add(entry.category);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mt-12",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-2xl font-medium tracking-tight",
				children: "Mouvements"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				role: "status",
				"aria-live": "polite",
				className: "mt-3 min-h-6 text-sm text-muted",
				children: notice
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EntryForm, { onAdd: (draft) => {
				const id = addEntry(draft);
				setJustAdded(id);
			} }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						id: "sens-filtre",
						className: "mb-1 text-sm text-muted",
						children: "Sens"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-x-4",
						role: "group",
						"aria-labelledby": "sens-filtre",
						children: [
							["all", "Tout"],
							["in", "Entrées"],
							["out", "Sorties"]
						].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": kindFilter === value,
							className: kindFilter === value ? "min-h-11 border-b-2 border-ink text-ink" : "min-h-11 border-b-2 border-transparent text-muted",
							onClick: () => setKindFilter(value),
							children: label
						}, value))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 sm:w-56",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "poste-filtre",
							className: "mb-1 block text-sm text-muted",
							children: "Poste"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							id: "poste-filtre",
							className: fieldClass,
							value: categoryFilter,
							onChange: (event) => setCategoryFilter(event.target.value),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "Tous les postes"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
									label: "Entrées",
									children: BOOKS[book].in.map((category) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: category,
										children: category
									}, category))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("optgroup", {
									label: "Sorties",
									children: BOOKS[book].out.map((category) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: category,
										children: category
									}, category))
								}),
								[...known].filter((category) => !BOOKS[book].in.includes(category) && !BOOKS[book].out.includes(category)).map((category) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: category,
									children: category
								}, category))
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 sm:flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "libelle-filtre",
							className: "mb-1 block text-sm text-muted",
							children: "Libellé contient"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "libelle-filtre",
							value: query,
							onChange: (event) => setQuery(event.target.value),
							className: fieldClass
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-6 max-w-prose text-sm text-muted",
				children: monthEntries.length === 0 ? "Aucune ligne ce mois-ci." : filtering ? `${visible.length} ligne${visible.length > 1 ? "s" : ""} visible${visible.length > 1 ? "s" : ""}. Entrées ${formatCents(visibleTotals.inn)}, sorties ${formatCents(visibleTotals.out)}, solde ${formatCents(visibleTotals.net, { sign: true })}. Le mois entier reste ${formatCents(monthTotals.net, { sign: true })}.` : `${visible.length} ligne${visible.length > 1 ? "s" : ""}. Leur solde est le solde du mois: ${formatCents(visibleTotals.net, { sign: true })}.`
			}),
			monthEntries.length > 0 && visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-6",
				children: "Aucune ligne ne correspond à ce filtre."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2",
				children: visible.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: entry.id === justAdded ? "row-in border-b border-line py-4" : "border-b border-line py-4",
					children: editingId === entry.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditRow, {
						entry,
						onCancel: () => setEditingId(null),
						onSave: (draft) => {
							updateEntry(entry.id, draft);
							setEditingId(null);
						},
						onDelete: () => {
							removeEntry(entry.id);
							setEditingId(null);
						}
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: formatDay(entry.date)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "break-words font-medium",
									children: entry.label
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: entry.category
								}),
								prevLabels.has(norm$1(entry.label)) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: "Déjà présente le mois précédent."
								}) : null
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-4 sm:flex-col sm:items-end",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: entry.kind === "in" ? "font-mono text-base tabular-nums text-in" : "font-mono text-base tabular-nums text-out",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "sr-only",
									children: entry.kind === "in" ? "Entrée" : "Sortie"
								}), formatCents(entry.kind === "in" ? entry.cents : -entry.cents, { sign: true })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: quietBtn,
								onClick: () => setEditingId(entry.id),
								children: "Modifier"
							})]
						})]
					})
				}, entry.id))
			})
		]
	});
}
function EntryForm({ onAdd }) {
	const book = useBook((state) => state.book);
	const month = useBook((state) => state.month);
	const base = (0, import_react.useId)();
	const [kind, setKind] = (0, import_react.useState)("out");
	const [date, setDate] = (0, import_react.useState)(() => defaultDate(month));
	const [label, setLabel] = (0, import_react.useState)("");
	const [category, setCategory] = (0, import_react.useState)(() => categoriesFor(book, "out")[0]);
	const [amount, setAmount] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setDate((current) => current.startsWith(month) ? current : defaultDate(month));
	}, [month]);
	function chooseKind(next) {
		setKind(next);
		const options = categoriesFor(book, next);
		if (!options.includes(category)) setCategory(options[0]);
	}
	function onSubmit(event) {
		event.preventDefault();
		if (!label.trim()) {
			setError("Indiquez un libellé.");
			return;
		}
		if (!isIsoDate(date)) {
			setError("Indiquez une date valide.");
			return;
		}
		const cents = parseCents(amount);
		if (cents === null) {
			setError("Indiquez un montant supérieur à zéro.");
			return;
		}
		onAdd({
			date,
			label: label.trim(),
			category,
			kind,
			cents
		});
		setLabel("");
		setAmount("");
		setError("");
	}
	const options = categoriesFor(book, kind);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit,
		className: "mt-4",
		autoComplete: "off",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
				className: "mb-1 text-sm text-muted",
				children: "Sens"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-2",
				children: [["out", "Sortie"], ["in", "Entrée"]].map(([value, text]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": kind === value,
					className: kind === value ? "min-h-11 min-w-28 bg-ink px-4 text-sheet" : "min-h-11 min-w-28 border border-line bg-sheet px-4 text-ink",
					onClick: () => chooseKind(value),
					children: text
				}, value))
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid gap-4 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-date`,
						label: "Date",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: `${base}-date`,
							type: "date",
							required: true,
							value: date,
							onChange: (event) => setDate(event.target.value),
							className: fieldClass
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-amount`,
						label: "Montant",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: `${base}-amount`,
							inputMode: "decimal",
							value: amount,
							onChange: (event) => setAmount(event.target.value),
							className: fieldClass,
							placeholder: "0,00"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-label`,
						label: "Libellé",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: `${base}-label`,
							value: label,
							onChange: (event) => setLabel(event.target.value),
							className: fieldClass
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-category`,
						label: "Poste",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							id: `${base}-category`,
							value: category,
							onChange: (event) => setCategory(event.target.value),
							className: fieldClass,
							children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: option,
								children: option
							}, option))
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap items-center gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					className: primaryBtn,
					children: "Ajouter la ligne"
				}), error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					role: "alert",
					className: "text-out",
					children: error
				}) : null]
			})
		]
	});
}
function EditRow({ entry, onSave, onCancel, onDelete }) {
	const book = useBook((state) => state.book);
	const base = (0, import_react.useId)();
	const [kind, setKind] = (0, import_react.useState)(entry.kind);
	const [date, setDate] = (0, import_react.useState)(entry.date);
	const [label, setLabel] = (0, import_react.useState)(entry.label);
	const [category, setCategory] = (0, import_react.useState)(entry.category);
	const [amount, setAmount] = (0, import_react.useState)(centsToInput(entry.cents));
	const [error, setError] = (0, import_react.useState)("");
	const [confirmDelete, setConfirmDelete] = (0, import_react.useState)(false);
	function chooseKind(next) {
		setKind(next);
		const options = categoriesFor(book, next);
		if (!options.includes(category)) setCategory(options[0]);
	}
	function onSubmit(event) {
		event.preventDefault();
		if (!label.trim()) {
			setError("Indiquez un libellé.");
			return;
		}
		if (!isIsoDate(date)) {
			setError("Indiquez une date valide.");
			return;
		}
		const cents = parseCents(amount);
		if (cents === null) {
			setError("Indiquez un montant supérieur à zéro.");
			return;
		}
		onSave({
			date,
			label: label.trim(),
			category,
			kind,
			cents
		});
	}
	const options = categoriesFor(book, kind);
	const categoryOptions = options.includes(category) ? options : [category, ...options];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit,
		autoComplete: "off",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 sm:grid-cols-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
						className: "sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
							className: "mb-1 text-sm text-muted",
							children: "Sens"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: [["out", "Sortie"], ["in", "Entrée"]].map(([value, text]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": kind === value,
								className: kind === value ? "min-h-11 min-w-28 bg-ink px-4 text-sheet" : "min-h-11 min-w-28 border border-line bg-sheet px-4 text-ink",
								onClick: () => chooseKind(value),
								children: text
							}, value))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-date`,
						label: "Date",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: `${base}-date`,
							type: "date",
							required: true,
							value: date,
							onChange: (event) => setDate(event.target.value),
							className: fieldClass
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-amount`,
						label: "Montant",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: `${base}-amount`,
							inputMode: "decimal",
							value: amount,
							onChange: (event) => setAmount(event.target.value),
							className: fieldClass
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-label`,
						label: "Libellé",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: `${base}-label`,
							value: label,
							onChange: (event) => setLabel(event.target.value),
							className: fieldClass
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: `${base}-category`,
						label: "Poste",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							id: `${base}-category`,
							value: category,
							onChange: (event) => setCategory(event.target.value),
							className: fieldClass,
							children: categoryOptions.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: option,
								children: option
							}, option))
						})
					})
				]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				role: "alert",
				className: "mt-3 text-out",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap gap-x-6 gap-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: primaryBtn,
						children: "Enregistrer"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: quietBtn,
						onClick: onCancel,
						children: "Annuler"
					}),
					confirmDelete ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: quietBtn,
						onClick: onDelete,
						children: "Supprimer définitivement"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: quietBtn,
						onClick: () => setConfirmDelete(true),
						children: "Supprimer"
					})
				]
			})
		]
	});
}
var MIN_DELTA = 8e3;
var MIN_GROWTH = .18;
var SMALL_LINE = 8e3;
function monthOf(date) {
	return date.slice(0, 7);
}
function norm(label) {
	return label.trim().toLowerCase().replace(/\s+/g, " ");
}
function sum(entries, kind) {
	return entries.reduce((total, entry) => {
		if (kind && entry.kind !== kind) return total;
		return total + entry.cents;
	}, 0);
}
function byCategory(entries, kind) {
	const map = /* @__PURE__ */ new Map();
	for (const entry of entries) {
		if (entry.kind !== kind) continue;
		map.set(entry.category, (map.get(entry.category) ?? 0) + entry.cents);
	}
	return map;
}
function evidenceOf(entries) {
	return entries.slice().sort((a, b) => b.date.localeCompare(a.date) || a.label.localeCompare(b.label, "fr")).map((entry) => ({
		id: entry.id,
		date: entry.date,
		label: entry.label,
		cents: entry.cents,
		kind: entry.kind
	}));
}
function findDecision(decisions, book, month, category, direction) {
	return decisions.find((decision) => decision.book === book && decision.month === month && decision.category === category && decision.direction === direction);
}
function agrees(category) {
	return withArticle(category).startsWith("les ") ? "font" : "fait";
}
function retentionSentence(decision, actualCents, virtual = false) {
	if (!decision) return "";
	const target = formatCents(decision.targetCents);
	if (virtual) return `Cible retenue: ${target}. Aucune ligne n'a été créée pour ça.`;
	const gap = actualCents - decision.targetCents;
	if (decision.direction === "down") {
		if (gap > 0) return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}, soit ${formatCents(gap)} au-dessus.`;
		return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}: la cible est tenue.`;
	}
	if (gap < 0) return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}, il manque ${formatCents(-gap)}.`;
	return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}: la cible est tenue.`;
}
function analyze(input) {
	const { book, month, decisions } = input;
	const prevMonth = shiftPrev(month);
	const mine = input.entries.filter((entry) => entry.book === book);
	const current = mine.filter((entry) => monthOf(entry.date) === month);
	const previous = mine.filter((entry) => monthOf(entry.date) === prevMonth);
	const inCents = sum(current, "in");
	const outCents = sum(current, "out");
	const balanceCents = inCents - outCents;
	const prevIn = sum(previous, "in");
	const prevBalance = prevIn - sum(previous, "out");
	const outNow = byCategory(current, "out");
	const outPrev = byCategory(previous, "out");
	const inNow = byCategory(current, "in");
	const inPrev = byCategory(previous, "in");
	const postes = [];
	for (const [category, cents] of outNow) postes.push({
		category,
		kind: "out",
		cents,
		prevCents: outPrev.get(category) ?? 0,
		share: outCents > 0 ? cents / outCents : 0
	});
	for (const [category, cents] of inNow) postes.push({
		category,
		kind: "in",
		cents,
		prevCents: inPrev.get(category) ?? 0,
		share: inCents > 0 ? cents / inCents : 0
	});
	postes.sort((a, b) => b.cents - a.cents || a.category.localeCompare(b.category, "fr"));
	const narrative = narrate({
		count: current.length,
		month,
		prevMonth,
		inCents,
		outCents,
		balanceCents,
		prevIn,
		prevBalance,
		previousCount: previous.length
	});
	const proposals = current.length === 0 ? [] : buildProposals({
		book,
		month,
		prevMonth,
		current,
		previous,
		decisions,
		inCents,
		outCents,
		balanceCents,
		prevIn,
		outNow,
		outPrev
	});
	return {
		month,
		prevMonth,
		count: current.length,
		inCents,
		outCents,
		balanceCents,
		...narrative,
		postes,
		proposals
	};
}
function shiftPrev(month) {
	const [year, monthIndex] = month.split("-").map(Number);
	const date = new Date(Date.UTC(year, monthIndex - 2, 1));
	return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
function narrate(input) {
	if (input.count === 0) return {
		headline: "Mois vide",
		support: "Ajoutez une entrée ou une sortie pour obtenir une lecture.",
		comparison: ""
	};
	const prevName = inMonth(input.prevMonth, input.month);
	let comparison = "";
	if (input.previousCount === 0) comparison = `Pas de lignes en ${prevName}: la comparaison commencera avec ce mois-là.`;
	else if (input.inCents > 0 && input.prevIn > 0 && input.balanceCents >= 0 && input.prevBalance >= 0) {
		const nowRate = input.balanceCents / input.inCents;
		const prevRate = input.prevBalance / input.prevIn;
		comparison = Math.abs(nowRate - prevRate) >= .03 ? `Soit ${formatPercent(nowRate)} des entrées. En ${prevName}, il restait ${formatPercent(prevRate)}.` : `Soit ${formatPercent(nowRate)} des entrées, proche de ${prevName} (${formatPercent(prevRate)}).`;
	} else if (input.previousCount > 0) comparison = `En ${prevName}, le solde était ${formatCents(input.prevBalance)}.`;
	if (input.balanceCents < 0) return {
		headline: "Il manque",
		support: `Sorties ${formatCents(input.outCents)}. Entrées ${formatCents(input.inCents)}.`,
		comparison
	};
	if (input.balanceCents === 0) return {
		headline: "Les deux colonnes s'annulent",
		support: `Entrées ${formatCents(input.inCents)}. Sorties ${formatCents(input.outCents)}.`,
		comparison
	};
	return {
		headline: "Il reste",
		support: `Entrées ${formatCents(input.inCents)}. Sorties ${formatCents(input.outCents)}.`,
		comparison
	};
}
function buildProposals(input) {
	const decreases = decreaseProposals(input);
	const increase = increaseProposal(input);
	const improve = improveProposal(input);
	const proposals = [...decreases];
	if (increase) proposals.push(increase);
	if (improve) proposals.push(improve);
	for (const decision of input.decisions) {
		if (decision.book !== input.book || decision.month !== input.month) continue;
		if (proposals.some((proposal) => proposal.category === decision.category && proposal.direction === decision.direction)) continue;
		proposals.push(orphanDecision(decision, input));
	}
	return proposals;
}
function decreaseProposals(input) {
	const candidates = [];
	const prevName = inMonth(input.prevMonth, input.month);
	for (const category of DISCRETIONARY[input.book]) {
		const currentCents = input.outNow.get(category) ?? 0;
		const prevCents = input.outPrev.get(category) ?? 0;
		if (currentCents < MIN_DELTA) continue;
		const growth = prevCents > 0 ? (currentCents - prevCents) / prevCents : null;
		const share = input.outCents > 0 ? currentCents / input.outCents : 0;
		if (!(growth !== null && growth >= MIN_GROWTH && currentCents - prevCents >= MIN_DELTA || share >= .25 && growth !== null && growth >= .08 && currentCents - prevCents >= MIN_DELTA || prevCents === 0 && currentCents >= 3e4 && share >= .12)) continue;
		const target = prevCents > 0 && prevCents < currentCents ? prevCents : floorToStep(currentCents * .85);
		const gap = currentCents - target;
		if (gap < 4e3) continue;
		const lines = input.current.filter((entry) => entry.kind === "out" && entry.category === category);
		const decision = findDecision(input.decisions, input.book, input.month, category, "down");
		const kept = retentionSentence(decision, currentCents);
		const against = prevCents > 0 ? `contre ${formatCents(prevCents)} en ${prevName}` : `rien n'était saisi en ${prevName}`;
		const method = prevCents > 0 && prevCents < currentCents ? "Cible = montant du même poste le mois précédent." : "Cible = 85 % du mois en cours, arrondie à 10 CHF vers le bas.";
		candidates.push({
			gap,
			proposal: {
				id: `${input.book}:${input.month}:down:${category}`,
				heading: `Baisser ${withArticle(category)}`,
				detail: [
					kept,
					`En ${inMonth(input.month, input.month)}, ${withArticle(category)} ${agrees(category)} ${formatCents(currentCents)}, ${against}.`,
					`C'est ${formatPercent(share)} des sorties.`,
					`La cible proposée est ${formatCents(target)}.`
				].filter(Boolean).join(" "),
				method,
				category,
				direction: "down",
				targetCents: target,
				retained: Boolean(decision),
				evidence: evidenceOf(lines)
			}
		});
	}
	return candidates.sort((a, b) => b.gap - a.gap).slice(0, 2).map((candidate) => candidate.proposal);
}
function increaseProposal(input) {
	if (input.book === "foyer") return savingsIncrease(input);
	return reserveIncrease(input);
}
function savingsIncrease(input) {
	if (input.inCents <= 0 || input.balanceCents < 1e4) return null;
	const saved = input.current.filter((entry) => entry.kind === "out" && entry.category === "Épargne").reduce((total, entry) => total + entry.cents, 0);
	const repere = Math.round(input.inCents * .1);
	const gap = repere - saved;
	if (gap < 5e3) return null;
	const rise = floorToStep(Math.min(gap, input.balanceCents));
	if (rise < 5e3) return null;
	const target = saved + rise;
	const decision = findDecision(input.decisions, input.book, input.month, "Épargne", "up");
	const kept = retentionSentence(decision, saved);
	const lines = input.current.filter((entry) => entry.category === "Épargne");
	return {
		id: `${input.book}:${input.month}:up:Épargne`,
		heading: "Augmenter l'épargne",
		detail: [
			kept,
			`L'épargne du mois est ${formatCents(saved)}, soit ${formatPercent(saved / input.inCents)} des entrées.`,
			`Le repère de l'outil est 10 %, donc ${formatCents(repere)}.`,
			`Le solde couvre la hausse. La cible, arrondie à 10 CHF vers le bas, est ${formatCents(target)}.`
		].filter(Boolean).join(" "),
		method: "Hausse = min(10 % des entrées − épargne actuelle, solde), arrondie à 10 CHF vers le bas.",
		category: "Épargne",
		direction: "up",
		targetCents: target,
		retained: Boolean(decision),
		evidence: evidenceOf(lines)
	};
}
function reserveIncrease(input) {
	if (input.inCents <= 0 || input.balanceCents < 4e4) return null;
	if (input.balanceCents / input.inCents < .12) return null;
	const target = floorToStep(input.balanceCents * .3);
	if (target < 1e4 || target > input.balanceCents) return null;
	const decision = findDecision(input.decisions, input.book, input.month, "Réserve", "up");
	const kept = retentionSentence(decision, 0, true);
	return {
		id: `${input.book}:${input.month}:up:Réserve`,
		heading: "Mettre une réserve de côté",
		detail: [
			kept,
			`Le mois laisse ${formatCents(input.balanceCents)}, soit ${formatPercent(input.balanceCents / input.inCents)} des entrées.`,
			`Le repère de l'outil est 30 % de ce solde: ${formatCents(target)}.`,
			`Ce n'est pas une ligne du livre, seulement une somme à ne pas redépenser.`,
			`Un mois de sorties coûte ${formatCents(input.outCents)}: la réserve n'en couvre qu'une part.`
		].filter(Boolean).join(" "),
		method: "Montant = 30 % du solde, arrondi à 10 CHF vers le bas, sans dépasser le solde.",
		category: "Réserve",
		direction: "up",
		targetCents: target,
		virtual: true,
		retained: Boolean(decision),
		evidence: []
	};
}
function improveProposal(input) {
	return missingLine(input) ?? concentration(input) ?? drawer(input) ?? smallRepeats(input);
}
function missingLine(input) {
	const seen = new Set(input.current.filter((entry) => EXPECTED_CATEGORIES.has(entry.category)).map((entry) => norm(entry.label)));
	const missing = input.previous.filter((entry) => EXPECTED_CATEGORIES.has(entry.category) && !seen.has(norm(entry.label)));
	if (missing.length === 0) return null;
	const line = missing.slice().sort((a, b) => b.cents - a.cents)[0];
	const prevName = inMonth(input.prevMonth, input.month);
	return {
		id: `${input.month}:missing:${line.id}`,
		heading: "Vérifier une ligne absente",
		detail: `En ${prevName}, « ${line.label} » (${formatCents(line.cents)}, ${line.category}) est dans le livre. Elle n'y est pas en ${inMonth(input.month, input.month)}. Ce peut être un oubli de saisie.`,
		method: "Repère = libellé d'un poste fixe (loyer, salaires, assurances, charges sociales) présent le mois précédent et absent celui-ci.",
		retained: false,
		evidence: evidenceOf([line])
	};
}
function concentration(input) {
	if (input.inCents <= 0) return null;
	const incomes = input.current.filter((entry) => entry.kind === "in");
	if (incomes.length < 2) return null;
	const grouped = /* @__PURE__ */ new Map();
	for (const entry of incomes) {
		if (entry.category === "Salaire" || entry.category === "Aides") continue;
		const key = norm(entry.label);
		const list = grouped.get(key) ?? [];
		list.push(entry);
		grouped.set(key, list);
	}
	let best = null;
	for (const entries of grouped.values()) {
		const cents = entries.reduce((total, entry) => total + entry.cents, 0);
		if (!best || cents > best.cents) best = {
			entries,
			cents
		};
	}
	if (!best || best.cents / input.inCents < .4 || best.cents < 1e5) return null;
	const label = best.entries[0].label;
	return {
		id: `${input.book}:${input.month}:mix:${norm(label)}`,
		heading: "Une ligne pèse une grande part des entrées",
		detail: `« ${label} » représente ${formatCents(best.cents)}, soit ${formatPercent(best.cents / input.inCents)} des entrées de ${inMonth(input.month, input.month)}. Une seule écriture tient une large part du mois. Aucune baisse n'est proposée: c'est un risque de calendrier, pas un poste à couper.`,
		method: "Repère = une entrée, hors salaire et aides, qui atteint au moins 40 % des entrées du mois.",
		retained: false,
		evidence: evidenceOf(best.entries)
	};
}
function drawer(input) {
	const cents = input.outNow.get("Autres sorties") ?? 0;
	if (input.outCents <= 0 || cents / input.outCents < .08) return null;
	const lines = input.current.filter((entry) => entry.kind === "out" && entry.category === "Autres sorties");
	return {
		id: `${input.month}:drawer`,
		heading: "Ranger les autres sorties",
		detail: `Autres sorties regroupe ${formatCents(cents)}, soit ${formatPercent(cents / input.outCents)} des sorties. Tant que ce poste reste un tiroir, les baisses proposées sont moins sûres.`,
		method: "Repère = part du poste Autres sorties d'au moins 8 % des sorties du mois.",
		category: "Autres sorties",
		retained: false,
		evidence: evidenceOf(lines)
	};
}
function smallRepeats(input) {
	const categories = input.book === "foyer" ? ["Abonnements"] : ["Outils", "Abonnements"];
	const lines = input.current.filter((entry) => entry.kind === "out" && categories.includes(entry.category) && entry.cents <= SMALL_LINE);
	if (lines.length < 2) return null;
	const total = lines.reduce((sumCents, entry) => sumCents + entry.cents, 0);
	if (lines.length < 3 && total < 6e3) return null;
	const names = lines.map((entry) => entry.label).join(", ");
	return {
		id: `${input.book}:${input.month}:small`,
		heading: "Revoir les petits prélèvements",
		detail: `${lines.length} lignes font 80.00 CHF ou moins chacune: ${names}. Le total est ${formatCents(total)}. Aucune n'est grosse. Le total mérite une revue seulement si certaines ne servent plus.`,
		method: "Somme des sorties d'abonnements ou d'outils inférieures ou égales à 80 CHF.",
		retained: false,
		evidence: evidenceOf(lines)
	};
}
function orphanDecision(decision, input) {
	const lines = input.current.filter((entry) => entry.category === decision.category);
	const actual = lines.reduce((total, entry) => total + entry.cents, 0);
	const virtual = decision.category === "Réserve";
	return {
		id: `${decision.book}:${decision.month}:kept:${decision.category}:${decision.direction}`,
		heading: `Cible retenue, ${withArticle(decision.category)}`,
		detail: retentionSentence(decision, actual, virtual),
		method: "Cette cible ne ressort plus des règles du mois. Elle reste affichée parce que vous l'avez retenue.",
		category: decision.category,
		direction: decision.direction,
		targetCents: decision.targetCents,
		virtual,
		retained: true,
		evidence: evidenceOf(lines)
	};
}
function Reading() {
	const book = useBook((state) => state.book);
	const month = useBook((state) => state.month);
	const entries = useBook((state) => state.entries);
	const decisions = useBook((state) => state.decisions);
	const retain = useBook((state) => state.retain);
	const forget = useBook((state) => state.forget);
	const [openId, setOpenId] = (0, import_react.useState)(null);
	const analysis = analyze({
		entries,
		book,
		month,
		decisions
	});
	const monthDecisions = decisions.filter((decision) => decision.book === book && decision.month === month);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "mt-16",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-2xl font-medium tracking-tight",
				children: "Lecture"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 max-w-prose text-muted",
				children: "Les propositions comparent ce mois au précédent, sur toutes les lignes du livre actif. Un filtre dans la liste ne change pas ces totaux."
			}),
			analysis.count === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-6 max-w-prose",
				children: "Rien à comparer tant que le mois est vide."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Postes, {
					title: "Entrées",
					totalLabel: "Total des entrées",
					kind: "in",
					analysis,
					monthDecisions
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Postes, {
					title: "Sorties",
					totalLabel: "Total des sorties",
					kind: "out",
					analysis,
					monthDecisions
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 flex items-baseline justify-between gap-4 font-medium",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Solde" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono tabular-nums",
						children: formatCents(analysis.balanceCents, { sign: true })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted",
					children: "Total des entrées moins total des sorties."
				}),
				analysis.proposals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-12 max-w-prose",
					children: "Aucune hausse ni baisse ne ressort des règles de ce mois. Les totaux ci-dessus restent la lecture."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
					className: "mt-12 space-y-12",
					children: analysis.proposals.map((proposal) => {
						const open = openId === proposal.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-2xl font-medium tracking-tight leading-snug",
								children: proposal.heading
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 max-w-prose leading-relaxed",
								children: proposal.detail
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 max-w-prose text-sm leading-relaxed text-muted",
								children: proposal.method
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4 flex flex-wrap gap-x-6 gap-y-2",
								children: [proposal.evidence.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: quietBtn,
									"aria-expanded": open,
									onClick: () => setOpenId(open ? null : proposal.id),
									children: open ? "Masquer les lignes" : `Montrer les lignes (${proposal.evidence.length})`
								}) : null, proposal.targetCents != null && proposal.category && proposal.direction ? proposal.retained ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: quietBtn,
									onClick: () => forget(proposal.category, proposal.direction),
									children: "Retirer la cible"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: primaryBtn,
									onClick: () => retain({
										category: proposal.category,
										direction: proposal.direction,
										targetCents: proposal.targetCents
									}),
									children: "Retenir la cible"
								}) : null]
							}),
							open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "mt-4 max-w-prose",
								children: proposal.evidence.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex items-baseline justify-between gap-4 border-b border-line py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block text-sm text-muted",
											children: formatDay(line.date)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "break-words",
											children: line.label
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: line.kind === "in" ? "shrink-0 font-mono text-sm tabular-nums text-in" : "shrink-0 font-mono text-sm tabular-nums text-out",
										children: formatCents(line.kind === "in" ? line.cents : -line.cents, { sign: true })
									})]
								}, line.id))
							}) : null
						] }, proposal.id);
					})
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-16 max-w-prose text-sm leading-relaxed text-muted",
				children: "Les totaux du mois additionnent toutes les lignes de ce livre, même si un filtre en cache une partie. Une baisse est proposée pour un poste compressible qui a pris au moins 80 CHF et 18 % depuis le mois précédent. Le loyer, les salaires, les assurances et les charges sociales ne sont pas des cibles. Une hausse n'est proposée que si le solde peut l'absorber. Les repères, 10 % d'épargne, 30 % du solde en réserve, sont ceux de l'outil, pas une obligation."
			})
		]
	});
}
function Postes({ title, totalLabel, kind, analysis, monthDecisions }) {
	const rows = analysis.postes.filter((poste) => poste.kind === kind);
	const total = kind === "in" ? analysis.inCents : analysis.outCents;
	const prevName = inMonth(analysis.prevMonth, analysis.month);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
			className: "text-lg font-medium",
			children: title
		}), rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "mt-2 text-muted",
			children: [
				"Aucune ",
				kind === "in" ? "entrée" : "sortie",
				"."
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
			className: "mt-2",
			children: [rows.map((poste) => {
				const notes = monthDecisions.filter((decision) => decision.category === poste.category);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-line py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium",
							children: poste.category
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-right font-mono tabular-nums",
							children: formatCents(poste.cents)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							children: [poste.prevCents > 0 ? `${formatCents(poste.prevCents)} en ${prevName}` : `Rien en ${prevName}`, notes.map((note) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								" ",
								"Cible retenue: ",
								formatCents(note.targetCents),
								"."
							] }, note.direction))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-right font-mono text-sm tabular-nums text-muted",
							children: formatPercent(poste.share)
						})
					]
				}, poste.category);
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-3 font-medium",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: totalLabel }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-right font-mono tabular-nums",
					children: formatCents(total)
				})]
			})]
		})]
	});
}
function TenueApp() {
	const [phase, setPhase] = (0, import_react.useState)("boot");
	(0, import_react.useEffect)(() => {
		scrubPlaintext();
		setPhase(vaultExists() ? "unlock" : "create");
	}, []);
	function closeBook() {
		lockVault();
		useBook.setState({
			...initialBook,
			notice: ""
		});
		setPhase(vaultExists() ? "unlock" : "create");
	}
	function abandonBook() {
		eraseVault();
		useBook.setState({
			...initialBook,
			notice: ""
		});
		setPhase("create");
	}
	if (phase !== "open") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gate, {
		phase,
		onOpen: () => setPhase("open"),
		onAbandon: abandonBook
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Book, { onLock: closeBook });
}
function Gate({ phase, onOpen, onAbandon }) {
	const nameId = (0, import_react.useId)();
	const passwordId = (0, import_react.useId)();
	const confirmId = (0, import_react.useId)();
	const codeId = (0, import_react.useId)();
	const [username, setUsername] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [confirm, setConfirm] = (0, import_react.useState)("");
	const [code, setCode] = (0, import_react.useState)("");
	const [recoveryCode, setRecoveryCode] = (0, import_react.useState)("");
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [recovering, setRecovering] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const creating = phase !== "unlock";
	function resetFields() {
		setUsername("");
		setPassword("");
		setConfirm("");
		setCode("");
		setError("");
	}
	async function submit(event) {
		event.preventDefault();
		if (busy) return;
		const name = username.trim();
		const secret = password.trim();
		if (!name) {
			setError("Indiquez un nom d'utilisateur.");
			return;
		}
		if (secret.length < 8) {
			setError("Huit caractères au minimum pour le mot de passe.");
			return;
		}
		if ((creating || recovering) && secret !== confirm.trim()) {
			setError("Les deux mots de passe diffèrent.");
			return;
		}
		setBusy(true);
		setError("");
		await new Promise((resolve) => setTimeout(resolve, 0));
		try {
			if (creating) {
				const nextCode = await createVault(name, secret, initialBook);
				useBook.setState({
					...initialBook,
					notice: ""
				});
				resetFields();
				setRecoveryCode(nextCode);
			} else if (recovering) {
				const snapshot = await recoverVault(code, name, secret);
				useBook.getState().replaceBook(snapshot);
				resetFields();
				setRecovering(false);
				onOpen();
			} else {
				const snapshot = await openVault(name, secret);
				useBook.getState().replaceBook(snapshot);
				resetFields();
				onOpen();
			}
			setBusy(false);
		} catch {
			setError(creating ? "Le livre n'a pas pu être chiffré." : recovering ? "Ce code de secours n'ouvre pas le livre." : "Ce nom ou ce mot de passe n'ouvre pas le livre.");
			setBusy(false);
		}
	}
	async function copyCode() {
		try {
			await navigator.clipboard.writeText(recoveryCode);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	}
	if (recoveryCode) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "min-h-dvh bg-paper px-4 py-8 text-ink sm:px-8 sm:py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-lg font-medium",
					children: "Tenue des comptes"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 max-w-prose",
					children: "Notez ce code de secours. Il ne sera plus affiché. Il rouvre le livre si le mot de passe est perdu. Il n'est pas enregistré en clair."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-8 flex flex-wrap gap-x-3 gap-y-2 font-mono text-lg",
					children: recoveryCode.split("-").map((group, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: group }, `${group}-${index}`))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap gap-x-6 gap-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: quietBtn,
						onClick: () => void copyCode(),
						children: copied ? "Copié" : "Copier"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: primaryBtn,
						onClick: () => {
							setRecoveryCode("");
							setCopied(false);
							onOpen();
						},
						children: "C'est noté"
					})]
				})
			]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "min-h-dvh bg-paper px-4 py-8 text-ink sm:px-8 sm:py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-lg font-medium",
					children: "Tenue des comptes"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 max-w-prose",
					children: phase === "boot" ? "Ouverture…" : recovering ? vaultHasRecovery() ? "Le code de secours rouvre les lignes de cet onglet. Posez ensuite un nouveau mot de passe. Le même code reste valable." : "Ce livre n'a pas de code de secours. Sans le mot de passe, ses lignes sont perdues." : creating ? "Choisissez un nom d'utilisateur et un mot de passe. Un code de secours s'affiche ensuite, une seule fois. Ils ne sont pas enregistrés." : "Ce livre est chiffré dans cet onglet. Le nom et le mot de passe ne sont pas enregistrés ici."
				}),
				phase === "boot" || recovering && !vaultHasRecovery() ? recovering ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-8 flex flex-wrap gap-x-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: primaryBtn,
						onClick: onAbandon,
						children: "Effacer et recommencer"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: quietBtn,
						onClick: () => setRecovering(false),
						children: "Retour"
					})]
				}) : null : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-8 flex max-w-sm flex-col gap-4",
					onSubmit: submit,
					children: [
						recovering ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							id: codeId,
							label: "Code de secours",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: codeId,
								className: fieldClass,
								type: "text",
								autoComplete: "off",
								autoCapitalize: "none",
								spellCheck: false,
								value: code,
								disabled: busy,
								onChange: (event) => setCode(event.target.value)
							})
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							id: nameId,
							label: "Nom d'utilisateur",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: nameId,
								className: fieldClass,
								type: "text",
								autoComplete: "username",
								autoCapitalize: "none",
								value: username,
								disabled: busy,
								onChange: (event) => setUsername(event.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							id: passwordId,
							label: recovering ? "Nouveau mot de passe" : "Mot de passe",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: passwordId,
								className: fieldClass,
								type: "password",
								autoComplete: creating || recovering ? "new-password" : "current-password",
								value: password,
								disabled: busy,
								onChange: (event) => setPassword(event.target.value)
							})
						}),
						creating || recovering ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							id: confirmId,
							label: "Même mot de passe",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: confirmId,
								className: fieldClass,
								type: "password",
								autoComplete: "new-password",
								value: confirm,
								disabled: busy,
								onChange: (event) => setConfirm(event.target.value)
							})
						}) : null,
						error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: error }) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: primaryBtn,
							disabled: busy,
							children: busy ? "Chiffrement…" : creating ? "Chiffrer le livre" : recovering ? "Reprendre le livre" : "Ouvrir"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: creating ? "Une autre personne qui ouvre le lien ne voit pas ce livre. Mot de passe et code perdus: les lignes de cet onglet sont perdues." : recovering ? "Sans le code, le livre de cet onglet ne se rouvre pas." : "Fermer l'onglet efface le livre chiffré."
						}),
						creating ? null : recovering ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-x-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: quietBtn,
								onClick: () => {
									setRecovering(false);
									setError("");
								},
								children: "Retour"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: quietBtn,
								onClick: onAbandon,
								children: "Effacer ce livre"
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: quietBtn,
							onClick: () => {
								setRecovering(true);
								setError("");
							},
							children: "Mot de passe perdu"
						})
					]
				})
			]
		})
	});
}
function Book({ onLock }) {
	const book = useBook((state) => state.book);
	const month = useBook((state) => state.month);
	const entries = useBook((state) => state.entries);
	const decisions = useBook((state) => state.decisions);
	const setBook = useBook((state) => state.setBook);
	const setMonth = useBook((state) => state.setMonth);
	const clearBook = useBook((state) => state.clearBook);
	const [confirmClear, setConfirmClear] = (0, import_react.useState)(false);
	const [changing, setChanging] = (0, import_react.useState)(false);
	const nameId = (0, import_react.useId)();
	const currentId = (0, import_react.useId)();
	const nextId = (0, import_react.useId)();
	const confirmId = (0, import_react.useId)();
	const [username, setUsername] = (0, import_react.useState)("");
	const [current, setCurrent] = (0, import_react.useState)("");
	const [next, setNext] = (0, import_react.useState)("");
	const [confirmNext, setConfirmNext] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const analysis = analyze({
		entries,
		book,
		month,
		decisions
	});
	const hasLines = entries.some((entry) => entry.book === book);
	function chooseBook(nextBook) {
		setConfirmClear(false);
		setChanging(false);
		setBook(nextBook);
	}
	async function submitPassword(event) {
		event.preventDefault();
		if (busy) return;
		const name = username.trim();
		const secret = next.trim();
		if (!name) {
			setError("Indiquez le nom d'utilisateur.");
			return;
		}
		if (secret.length < 8) {
			setError("Huit caractères au minimum pour le nouveau mot de passe.");
			return;
		}
		if (secret !== confirmNext.trim()) {
			setError("Les deux mots de passe diffèrent.");
			return;
		}
		setBusy(true);
		setError("");
		await new Promise((resolve) => setTimeout(resolve, 0));
		try {
			await changePassword(name, current.trim(), secret);
			setUsername("");
			setCurrent("");
			setNext("");
			setConfirmNext("");
			setChanging(false);
			setBusy(false);
		} catch {
			setError("Ce nom ou ce mot de passe n'est pas celui du livre.");
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "min-h-dvh bg-paper px-4 py-8 text-ink sm:px-8 sm:py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-4xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-lg font-medium",
						children: "Tenue des comptes"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-muted",
						children: BOOKS[book].blurb
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 flex flex-wrap gap-x-6",
						role: "group",
						"aria-label": "Livre",
						children: Object.keys(BOOKS).map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": book === id,
							className: book === id ? "min-h-11 border-b-2 border-ink text-ink" : "min-h-11 border-b-2 border-transparent text-muted",
							onClick: () => chooseBook(id),
							children: BOOKS[id].label
						}, id))
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-10 flex items-baseline justify-between gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "min-h-11 shrink-0 text-muted",
							onClick: () => setMonth(shiftMonth(month, -1)),
							children: capitalize(monthLabel(shiftMonth(month, -1)).split(" ")[0])
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "min-w-0 text-center text-lg font-medium",
							children: capitalize(monthLabel(month))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "min-h-11 shrink-0 text-muted",
							onClick: () => setMonth(shiftMonth(month, 1)),
							children: capitalize(monthLabel(shiftMonth(month, 1)).split(" ")[0])
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-8",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-lg",
							children: analysis.headline
						}),
						analysis.count > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 font-medium text-hero tabular-nums",
							children: formatCents(Math.abs(analysis.balanceCents))
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 max-w-prose",
							children: analysis.support
						}),
						analysis.comparison ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 max-w-prose text-muted",
							children: analysis.comparison
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ledger, {}, `ledger-${book}`),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reading, {}, `reading-${book}`),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
					className: "mt-16 max-w-prose border-t border-line pt-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: hasLines ? "Ces lignes sont chiffrées dans cet onglet. Fermer l'onglet les efface. Une autre personne qui ouvre le lien part d'un livre vide." : "Ce livre est vide et chiffré dans cet onglet. Il disparaît quand vous le fermez. Rien n'est envoyé."
					}), changing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-4 flex max-w-sm flex-col gap-4",
						onSubmit: submitPassword,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: nameId,
								label: "Nom d'utilisateur",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: nameId,
									className: fieldClass,
									type: "text",
									autoComplete: "username",
									autoCapitalize: "none",
									value: username,
									disabled: busy,
									onChange: (event) => setUsername(event.target.value)
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: currentId,
								label: "Mot de passe actuel",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: currentId,
									className: fieldClass,
									type: "password",
									autoComplete: "current-password",
									value: current,
									disabled: busy,
									onChange: (event) => setCurrent(event.target.value)
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: nextId,
								label: "Nouveau mot de passe",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: nextId,
									className: fieldClass,
									type: "password",
									autoComplete: "new-password",
									value: next,
									disabled: busy,
									onChange: (event) => setNext(event.target.value)
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: confirmId,
								label: "Même mot de passe",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: confirmId,
									className: fieldClass,
									type: "password",
									autoComplete: "new-password",
									value: confirmNext,
									disabled: busy,
									onChange: (event) => setConfirmNext(event.target.value)
								})
							}),
							error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: error }) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: vaultHasRecovery() ? "Le code de secours noté à la création reste valable." : "Ce livre n'a pas de code de secours."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-x-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									className: primaryBtn,
									disabled: busy,
									children: busy ? "Chiffrement…" : "Enregistrer"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: quietBtn,
									onClick: () => {
										setChanging(false);
										setError("");
									},
									children: "Annuler"
								})]
							})
						]
					}) : confirmClear ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-wrap items-center gap-x-6 gap-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Effacer les lignes de ce livre dans cet onglet ?" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: primaryBtn,
								onClick: () => {
									clearBook();
									setConfirmClear(false);
								},
								children: "Effacer"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: quietBtn,
								onClick: () => setConfirmClear(false),
								children: "Annuler"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex flex-wrap gap-x-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: quietBtn,
								onClick: () => setConfirmClear(true),
								children: "Vider ce livre"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: quietBtn,
								onClick: () => setChanging(true),
								children: "Changer le mot de passe"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: quietBtn,
								onClick: onLock,
								children: "Fermer le livre"
							})
						]
					})]
				})
			]
		})
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TenueApp, {});
}
export { Home as component };
