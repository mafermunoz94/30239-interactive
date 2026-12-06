// i18n.js — language choice and every UI string, in English and Spanish.
// Loaded first, as a plain script: it fills the static page text right away and exposes
// window.I18N = { lang, t, dataDir } for main.js. Data text (rubros, categories, hooks...)
// comes translated from data/json_input/data_en or data_sp.
//
// Language: ?lang=en|es in the URL, else the last choice (localStorage), else the
// browser's language (Spanish if it is Spanish, English otherwise). The EN | ES toggle
// reloads the page in the other language, since the map is built once from the data.

(() => {
    const LANGS = ["en", "es"];
    const STORE = "tesis-map-lang";

    const STRINGS = {
        en: {
            "page.title": "Tesis · SCJN",
            "header.title": "What does Mexico's Supreme Court talk about?",
            "header.subtitle": "A map of the tesis emitted between 2011 and 2026",
            "header.about": "About",
            "header.lang": "Language",

            "welcome.eyebrow": "Before you start",
            "welcome.s1.title": "What is a tesis?",
            "welcome.s1.p1": "Among the most important sources of Mexican law are the <em>tesis</em> issued by the Supreme Court. A tesis is a short excerpt from a ruling that captures a key decision and the legal reasoning behind it. Lower courts must follow it as binding precedent (<em>jurisprudencia</em>) or may use it as a guiding criterion (<em>tesis aislada</em>).",
            "welcome.s1.p2": "Taken together, these tesis reveal what the Supreme Court has ruled on over the years. This map arranges them by semantic similarity: tesis with similar content sit close together, and the farther apart two tesis are, the less their topics overlap.",
            "welcome.next": "Next →",
            "welcome.s2.title": "How to read this map",
            "welcome.s2.li1": "Each point is a Supreme Court precedent (known as tesis).",
            "welcome.s2.li2": "Tesis that are closer together have similar topics.",
            "welcome.s2.li3": "Tesis are color-coded by categories.",
            "welcome.s2.start": "Don't know where to start? You can try these:",
            "welcome.back": "← Back",
            "welcome.explore": "I want to explore the map →",
            "welcome.footnote": "Tesis were extracted from the Supreme Court's API:",

            "lookup.label": "Find a tesis",
            "lookup.placeholder": "Tesis id, e.g. 2011536",
            "lookup.go": "Go",
            "lookup.empty": "Enter a Registro number",
            "lookup.notFound": v => `No tesis found with Registro ${v}`,

            "map.reset": "Reset",
            "topics.title": "Topics",
            "topics.total": n => `${n} tesis`,
            "topics.more": (n, rest) => `Show ${n} more (${rest} remaining)`,
            "topics.suggested": "Suggested tesis to explore",

            "tooltip.start": "Starting point",

            "detail.empty": "Click on a tesis in the map to see its details.",
            "detail.registro": "Registro",
            "detail.seeSimilar": "See similar tesis",
            "detail.hideSimilar": "Hide similar tesis",
            "detail.similarity": s => `similarity ${s}`,
            "detail.epoca": "Epoch",
            "detail.year": "Year",
            "detail.organo": "Court body",
            "detail.type": "Type",
            "detail.ponente": "Justice rapporteur",
            "detail.loading": "Loading text...",
            "detail.source": "Open source",
        },
        es: {
            "page.title": "Tesis · SCJN",
            "header.title": "¿De qué habla la Suprema Corte de Justicia de la Nación (SCJN)?",
            "header.subtitle": "Mapeo de las tesis emitidas entre 2011 y 2026",
            "header.about": "Acerca de",
            "header.lang": "Idioma",

            "welcome.eyebrow": "Antes de empezar",
            "welcome.s1.title": "¿Qué es una tesis?",
            "welcome.s1.p1": "Entre las fuentes más importantes del derecho mexicano están las <em>tesis</em> que emite la Suprema Corte. Una tesis es un extracto breve de una sentencia que recoge una decisión clave y el razonamiento jurídico que la sustenta. Los tribunales inferiores deben seguirla como precedente obligatorio (<em>jurisprudencia</em>) o pueden usarla como criterio orientador (<em>tesis aislada</em>).",
            "welcome.s1.p2": "En conjunto, estas tesis muestran lo que la Suprema Corte ha resuelto a lo largo de los años. Este mapa las ordena por similitud semántica: las tesis con contenido parecido quedan cerca, y entre más lejos estén dos tesis, menos se parecen sus temas.",
            "welcome.next": "Siguiente →",
            "welcome.s2.title": "Cómo leer este mapa",
            "welcome.s2.li1": "Cada punto es una tesis de la Suprema Corte.",
            "welcome.s2.li2": "Las tesis más cercanas tratan temas parecidos.",
            "welcome.s2.li3": "El color de cada tesis indica su categoría.",
            "welcome.s2.start": "¿No sabes por dónde empezar? Prueba con estas:",
            "welcome.back": "← Atrás",
            "welcome.explore": "Quiero explorar el mapa →",
            "welcome.footnote": "Las tesis se obtuvieron de la API de la Suprema Corte:",

            "lookup.label": "Buscar una tesis",
            "lookup.placeholder": "Número de registro, p. ej. 2011536",
            "lookup.go": "Ir",
            "lookup.empty": "Escribe un número de registro",
            "lookup.notFound": v => `No hay ninguna tesis con el registro ${v}`,

            "map.reset": "Restablecer",
            "topics.title": "Temas",
            "topics.total": n => `${n} tesis`,
            "topics.more": (n, rest) => `Ver ${n} más (quedan ${rest})`,
            "topics.suggested": "Tesis sugeridas para explorar",

            "tooltip.start": "Punto de partida",

            "detail.empty": "Haz clic en una tesis del mapa para ver sus detalles.",
            "detail.registro": "Registro",
            "detail.seeSimilar": "Ver tesis similares",
            "detail.hideSimilar": "Ocultar tesis similares",
            "detail.similarity": s => `similitud ${s}`,
            "detail.epoca": "Época",
            "detail.year": "Año",
            "detail.organo": "Órgano jurisdiccional",
            "detail.type": "Tipo",
            "detail.ponente": "Ponente",
            "detail.loading": "Cargando texto...",
            "detail.source": "Ver fuente",
        },
    };

    const pick = v => (LANGS.includes(v) ? v : null);
    const stored = (() => { try { return localStorage.getItem(STORE); } catch { return null; } })();
    const lang = pick(new URLSearchParams(location.search).get("lang"))
        ?? pick(stored)
        ?? ((navigator.language || "").toLowerCase().startsWith("es") ? "es" : "en");
    try { localStorage.setItem(STORE, lang); } catch { /* private mode: just don't remember */ }

    // t("key") → string; t("key", a, b) → calls the entry when it is a function.
    // A missing key falls back to English, then to the key itself, so it shows up visibly
    function t(key, ...args) {
        const v = STRINGS[lang][key] ?? STRINGS.en[key];
        if (v == null) {
            console.warn(`i18n: missing string "${key}"`);
            return key;
        }
        return typeof v === "function" ? v(...args) : v;
    }

    // static page text: data-i18n (text), data-i18n-html (text with <em>),
    // data-i18n-placeholder, data-i18n-aria (aria-label), data-i18n-empty (#detail hint)
    document.documentElement.lang = lang;
    document.title = t("page.title");
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    document.querySelectorAll("[data-i18n-empty]").forEach(el => { el.dataset.empty = t(el.dataset.i18nEmpty); });

    // EN | ES toggle: mark the current one, reload in the other
    document.querySelectorAll("[data-lang]").forEach(btn => {
        btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
        btn.addEventListener("click", () => {
            if (btn.dataset.lang === lang) return;
            const url = new URL(location.href);
            url.searchParams.set("lang", btn.dataset.lang);
            location.href = url.href;
        });
    });

    window.I18N = { lang, t, dataDir: `data/json_input/data_${lang === "es" ? "sp" : "en"}` };
})();
