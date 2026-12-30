import { icon, t } from "./common.js";

const panel = document.getElementById("sourcePanel");
const list = document.getElementById("sourceList");
const count = document.getElementById("sourceCount");
const mobile = matchMedia("(max-width: 760px)");
// S1 and M1 restart with each turn. Never resolve a citation against another answer.
const byMessage = new WeakMap();
let selectedMessage = null;
let selectedId = "";
let returnTo = null;

function node(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text != null) el.textContent = text;
    return el;
}

function detail(source) {
    const box = node("div", "source-details");
    function field(key, text) {
        if (!text) return;
        box.append(node("strong", "", t(key)), node("p", "", text));
    }
    function items(key, values) {
        if (!values.length) return;
        const ul = node("ul", "");
        for (const value of values) ul.append(node("li", "", value));
        box.append(node("strong", "", t(key)), ul);
    }
    if (source.source_type === "modern") {
        field("authors", source.authors?.join("、"));
        field("journal", source.journal);
        field("year", source.publication_year);
        field("condition", source.source_condition);
        field("category", source.treatment_category);
        field("keywords", source.keywords?.join("、"));
        field("abstract", source.abstract_omitted ? t("omitted") : source.abstract);
        field("conclusion", source.conclusion_omitted ? t("omitted") : source.conclusion);
        items("evaluation", (source.evaluation_data || []).map(row => row.evidence || row.value).filter(Boolean));
    } else if (source.text) {
        box.append(node("blockquote", "", source.text));
    }
    field("entities", (source.entities || []).map(e => e.type ? e.text + " (" + e.type + ")" : e.text).join("、"));
    items("triples", (source.triplets || []).map(row => [row.head_text, row.relation, row.tail_text].join(" → ")));
    return box;
}

function highlight(id) {
    selectedId = id;
    selectedMessage?.querySelectorAll(".citation-chip").forEach(chip => {
        chip.setAttribute("aria-pressed", String(chip.dataset.sourceId === id));
    });
}

function renderSources() {
    const sources = byMessage.get(selectedMessage);
    if (!sources) return;
    list.replaceChildren();
    count.textContent = sources.size;
    for (const [id, source] of sources) {
        const isModern = source.source_type === "modern";
        const card = node("details", "card source-card");
        const summary = node("summary", "");
        const title = source.title || source.book_title || id;
        if (!isModern) {
            const landscape = node("div", "mw-scenery source-cover");
            landscape.setAttribute("aria-hidden", "true");
            const book = node("div", "mw-book");
            book.append(node("span", "", Array.from(source.book_title || title).slice(0, 5).join("")));
            landscape.append(book);
            summary.append(landscape);
        }
        const label = node("div", "source-meta");
        label.append(node("span", "ref-id" + (isModern ? " modern" : ""), id),
            t(isModern ? "modern" : "classical"), icon("chevron-down"));
        summary.append(label, node("strong", "source-title", title));
        if (source.relative_path) summary.append(node("div", "source-path", source.relative_path));
        card.append(summary);
        function expand() {
            if (card.children.length === 1) card.append(detail(source));
        }
        card.addEventListener("toggle", () => {
            // A queued toggle may belong to a previous message or language.
            if (!card.isConnected) return;
            if (!card.open) {
                if (selectedId === id) highlight("");
                return;
            }
            highlight(id);
            for (const other of list.children) {
                if (other !== card) other.open = false;
            }
            expand();
            if (card.offsetTop < list.scrollTop || card.offsetTop + card.offsetHeight > list.scrollTop + list.clientHeight) {
                list.scrollTop = card.offsetTop;
            }
        });
        list.append(card);
        if (id === selectedId) {
            expand();
            card.open = true;
        }
    }
    const active = list.querySelector("details[open]");
    list.scrollTop = active?.offsetTop || 0;
}

export function hideSources(restoreFocus = false) {
    highlight("");
    selectedMessage?.classList.remove("viewing-sources");
    panel.hidden = true;
    list.replaceChildren();
    selectedMessage = null;
    if (restoreFocus && returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    returnTo = null;
}

export function showSources(message, id, anchor) {
    const sources = byMessage.get(message);
    if (!sources?.size || (id && !sources.has(id))) return false;
    highlight("");
    selectedMessage?.classList.remove("viewing-sources");
    selectedMessage = message;
    message.classList.add("viewing-sources");
    highlight(id || sources.keys().next().value);
    returnTo = anchor;
    panel.hidden = false;
    renderSources();
    if (mobile.matches && anchor) document.getElementById("sourceClose").focus();
    return true;
}

export function attachSources(message, records, reveal = true) {
    const sources = new Map();
    for (const source of records || []) {
        if (source.id) sources.set(String(source.id).toUpperCase(), source);
    }
    if (!sources.size) return;
    byMessage.set(message, sources);
    const button = message.querySelector(".answer-sources");
    button.hidden = false;
    button.querySelector(".source-count").textContent = sources.size;
    if (reveal && !mobile.matches) showSources(message);
}
document.addEventListener("mw:language", renderSources);
mobile.addEventListener("change", () => { if (mobile.matches) hideSources(); });
