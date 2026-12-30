import { icon, lang, storage, t } from "./common.js";
import { simpleMarkdownToHtml } from "./markdown.js";
import { attachSources, hideSources, showSources } from "./citations.js";

const $ = selector => document.querySelector(selector);
const messages = $("#chatMessages");
const thread = $(".mw-thread");
const empty = $("#chatStaticWelcome");
const input = $("#userInput");
const send = $("#sendButton");
const sidebar = $("#conversationSidebar");
const backdrop = $("#sidebarBackdrop");
const promptDialog = $("#quickQuestions");
const deleteDialog = $("#deleteDialog");
const panel = $("#sourcePanel");
const smallPanel = matchMedia("(max-width: 760px)");
const modeButtons = document.querySelectorAll(".mode-btn");
let mode = storage.get("opentcm_answer_mode") === "deep" ? "deep" : "fast";
let current = storage.get("opentcm_conversation_id") || "";
let conversations = [];
let stream = null;
let revision = 0;
let listRevision = 0;
let loading = false;

function element(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text != null) el.textContent = text;
    return el;
}

function notice(text = "") {
    $("#chatNotice").textContent = text;
    $("#chatNotice").hidden = !text;
}

function syncControls() {
    const busy = Boolean(stream);
    input.disabled = loading || busy;
    send.disabled = loading;
    send.dataset.label = busy ? "stop" : "send";
    send.title = t(send.dataset.label);
    send.setAttribute("aria-label", send.title);
    send.classList.toggle("receiving", busy);
    $("#quickQuestionsToggle").disabled = loading || busy;
    for (const button of modeButtons) {
        button.disabled = busy;
        button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    }
    document.querySelectorAll(".followup-btn,.quick-question-btn").forEach(btn => btn.disabled = loading || busy);
}

function langValue(btn, prefix) {
    return btn.dataset[prefix + (lang === "en" ? "En" : lang === "zh-Hant" ? "Hant" : "Zh")];
}

function updateLanguage() {
    input.placeholder = t("question");
    document.querySelectorAll(".quick-question-btn").forEach(btn => {
        btn.textContent = langValue(btn, btn.classList.contains("template-btn") ? "label" : "q");
    });
    renderList();
    syncControls();
}

function updateBackdrop() {
    backdrop.hidden = !sidebar.classList.contains("open") && (panel.hidden || !smallPanel.matches);
}

function closePanels(restore = false) {
    if (restore && sidebar.classList.contains("open")) $("#sidebarToggle").focus();
    sidebar.classList.remove("open");
    hideSources(restore);
    updateBackdrop();
}

function groupFor(timestamp) {
    const date = new Date(timestamp);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    if (date >= start) return "today";
    start.setDate(start.getDate() - 1);
    if (date >= start) return "yesterday";
    start.setDate(start.getDate() - 6);
    return date >= start ? "week" : "earlier";
}

function renderList() {
    const list = $("#conversationList");
    list.replaceChildren();
    if (!conversations.length) list.append(element("p", "history-group", t("empty")));
    let group;
    for (const item of conversations) {
        const next = groupFor(item.updated_at);
        if (next !== group) list.append(element("div", "history-group", t(next)));
        group = next;
        const row = element("div", "history-row");
        const open = element("button", "history-open");
        const title = item.title || t("newChat");
        open.append(icon("message-circle"), element("span", "text-truncate", title));
        open.title = [title, item.updated_at && new Date(item.updated_at).toLocaleString(lang)].filter(Boolean).join(" · ");
        if (item.id === current) {
            open.setAttribute("aria-current", "true");
            row.classList.add("active");
        }
        open.addEventListener("click", () => switchChat(item.id));
        const remove = element("button", "history-delete");
        remove.setAttribute("aria-label", t("delete") + " " + title);
        remove.append(icon("trash"));
        remove.addEventListener("click", () => {
            deleteDialog.dataset.id = item.id;
            $("#deleteTitle").textContent = title;
            deleteDialog.showModal();
        });
        row.append(open, remove);
        list.append(row);
    }
}

async function json(url, options) {
    const response = await fetch(url, { credentials: "same-origin", ...options });
    if (response.redirected) {
        location.assign(response.url);
        throw new Error("Session expired");
    }
    if (!response.ok) throw Object.assign(new Error("HTTP " + response.status), { status: response.status });
    return response.json();
}

async function refreshList() {
    const request = ++listRevision;
    try {
        const data = await json("/api/conversations");
        if (request !== listRevision) return;
        conversations = data.conversations || [];
        renderList();
    } catch {
        if (request === listRevision) notice(t("networkError"));
    }
}

function setCurrent(id) {
    current = id;
    storage.set("opentcm_conversation_id", id);
    renderList();
}

function clearMessages() {
    closePanels();
    messages.replaceChildren();
    empty.hidden = false;
    notice();
}

function appendUser(text) {
    empty.hidden = true;
    messages.append(element("div", "chat-bubble chat-bubble-me", text));
}

function assistant() {
    empty.hidden = true;
    const article = element("article", "assistant-message");
    const header = element("header", "answer-header");
    const mark = $(".mw-brand img").cloneNode();
    const name = element("strong", "", t("assistant"));
    name.dataset.i18n = "assistant";
    const refs = element("button", "mw-action answer-sources");
    refs.hidden = true;
    const label = element("span", "", t("sources"));
    label.dataset.i18n = "sources";
    refs.append(icon("book"), label, element("span", "source-count"));
    header.append(mark, name, refs);
    article.append(header);
    messages.append(article);
    return article;
}

function followups(article, questions) {
    if (!questions?.length) return;
    const follow = element("div", "mw-follow");
    for (const q of questions.slice(0, 5)) {
        const button = element("button", "followup-btn", q);
        button.append(icon("arrow-up-right"));
        button.addEventListener("click", () => submit(q));
        follow.append(button);
    }
    article.append(follow);
}

function restoreMessages(rows) {
    clearMessages();
    let latest;
    for (const message of rows) {
        if (message.role === "user") {
            appendUser(message.content);
            continue;
        }
        const article = assistant();
        const content = element("div", "answer-body");
        content.innerHTML = simpleMarkdownToHtml(message.content);
        article.append(content);
        if (message.sources?.length) {
            attachSources(article, message.sources, false);
            latest = article;
        }
        followups(article, message.metadata?.followups);
    }
    if (latest && !smallPanel.matches) showSources(latest);
    thread.scrollTop = thread.scrollHeight;
}

// Only the latest navigation may change the visible thread.
async function switchChat(id) {
    const request = ++revision;
    stopStream();
    loading = true;
    syncControls();
    notice();
    try {
        const result = id
            ? await json("/api/conversations/" + encodeURIComponent(id))
            : await json("/api/conversations?lang=" + encodeURIComponent(lang), {
                method: "POST", headers: { "Content-Type": "application/json" }, body: "{}"
            });
        if (request !== revision) return;
        setCurrent(result.conversation.id);
        restoreMessages(result.messages || []);
        if (!id) refreshList();
    } catch (error) {
        if (request !== revision) return;
        if (error.status === 404 && id === current) {
            setCurrent("");
            clearMessages();
        } else notice(t("networkError"));
    } finally {
        if (request === revision) {
            loading = false;
            syncControls();
            if (!id) input.focus();
        }
    }
}

async function removeChat() {
    const id = deleteDialog.dataset.id;
    const button = $("#confirmDelete");
    button.disabled = true;
    try {
        await json("/api/conversations/" + encodeURIComponent(id), { method: "DELETE" });
        if (id === current) {
            ++revision;
            stopStream();
            loading = false;
            setCurrent("");
            clearMessages();
            syncControls();
        }
        await refreshList();
    } catch {
        notice(t("networkError"));
    } finally {
        button.disabled = false;
        deleteDialog.close();
    }
}

function stopStream() {
    if (stream) stream.stop();
}

function submit(query) {
    const text = query.trim();
    if (!text || loading || stream) return;
    notice();
    closePanels();
    input.value = "";
    input.style.height = "";
    appendUser(text);
    const article = assistant();
    const pending = element("div", "mw-pending");
    const status = element("span", "", t("pending"));
    pending.append(element("span", "spinner-border spinner-border-sm"), status);
    article.append(pending);
    const params = new URLSearchParams({ query: text, lang, mode });
    if (current) params.set("conversation_id", current);

    const connection = new EventSource("/api/chat?" + params);
    stream = connection;
    syncControls();
    thread.scrollTop = thread.scrollHeight;
    let thinking, step, answer;
    let stepText = "", answerText = "";

    function finish(message, stopped = false) {
        if (stream !== connection) return;
        connection.close();
        stream = null;
        pending.remove();
        answer?.classList.remove("streaming");
        if (message) article.append(element("p", stopped ? "mw-muted" : "text-danger", message));
        syncControls();
        refreshList();
        if (backdrop.hidden && !document.querySelector("dialog[open]")) input.focus({ preventScroll: true });
    }
    connection.stop = () => finish(t("stopped"), true);
    connection.onerror = () => finish(t("networkError"));
    connection.onmessage = event => {
        if (stream !== connection) return;
        const pinned = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 65;
        try {
            const data = JSON.parse(event.data);
            switch (data.type) {
                case "conversation":
                    setCurrent(data.conversation_id);
                    refreshList();
                    break;
                case "standard_status":
                    status.textContent = data.content || t("pending");
                    break;
                case "thinking_start":
                    pending.remove();
                    thinking = element("details", "thinking");
                    thinking.open = true;
                    thinking.append(element("summary", "", data.title || t("deepMode")));
                    article.append(thinking);
                    break;
                case "thinking_step":
                    thinking.append(element("h3", "", data.step + ". " + data.title));
                    step = element("div", "");
                    thinking.append(step);
                    stepText = "";
                    break;
                case "thinking_content":
                    stepText += data.content;
                    if (step) step.innerHTML = simpleMarkdownToHtml(stepText);
                    break;
                case "sources":
                    attachSources(article, data.sources);
                    break;
                case "thinking_end":
                    thinking?.classList.add("complete");
                    break;
                case "final_answer_start":
                    pending.remove();
                    answer = element("div", "answer-body streaming");
                    if (data.title) answer.setAttribute("aria-label", data.title);
                    article.append(answer);
                    break;
                case "final_answer_content":
                    answerText += data.content;
                    if (answer) answer.innerHTML = simpleMarkdownToHtml(answerText);
                    break;
                case "followups":
                    followups(article, data.questions);
                    break;
                case "final_end":
                    finish();
                    break;
                case "error":
                    finish(t("error") + " · " + data.content);
                    break;
            }
        } catch (error) {
            console.error("Unable to render chat event", error);
            finish(t("networkError"));
        }
        if (pinned) thread.scrollTop = thread.scrollHeight;
    };
}

function fillInput(text) {
    input.value = text;
    input.dispatchEvent(new Event("input"));
    input.focus();
    const slot = text.match(/【.*?】|\[.*?\]/);
    if (slot) input.setSelectionRange(slot.index, slot.index + slot[0].length);
}

messages.addEventListener("click", event => {
    const anchor = event.target.closest(".citation-chip,.answer-sources");
    if (!anchor) return;
    const matched = showSources(anchor.closest("article"), anchor.dataset.sourceId, anchor);
    notice(matched ? "" : t("missing"));
    updateBackdrop();
});
$("#sidebarToggle").addEventListener("click", () => {
    sidebar.classList.add("open");
    updateBackdrop();
    sidebar.querySelector("[data-close]").focus();
});
function closeSidebar() {
    sidebar.classList.remove("open");
    updateBackdrop();
    $("#sidebarToggle").focus();
}
function dismissPanel() {
    if (sidebar.classList.contains("open")) closeSidebar();
    else closePanels(true);
}
backdrop.addEventListener("click", dismissPanel);
$("[data-close]").addEventListener("click", closeSidebar);
$("#sourceClose").addEventListener("click", () => closePanels(true));
smallPanel.addEventListener("change", updateBackdrop);
matchMedia("(max-width: 1000px)").addEventListener("change", () => {
    sidebar.classList.remove("open");
    updateBackdrop();
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !document.querySelector("dialog[open],.dropdown-menu.show")) dismissPanel();
});
document.querySelectorAll("[data-new]").forEach(btn => btn.addEventListener("click", () => switchChat("")));
document.querySelectorAll("[data-dismiss]").forEach(btn => btn.addEventListener("click", () => btn.closest("dialog").close()));
$("#confirmDelete").addEventListener("click", removeChat);
$("#quickQuestionsToggle").addEventListener("click", () => promptDialog.showModal());
for (const button of document.querySelectorAll(".quick-question-btn")) {
    button.addEventListener("click", () => {
        promptDialog.close();
        const text = langValue(button, "q");
        if (button.classList.contains("template-btn")) fillInput(text);
        else submit(text);
    });
}
for (const button of modeButtons) {
    button.addEventListener("click", () => {
        mode = button.dataset.mode;
        storage.set("opentcm_answer_mode", mode);
        syncControls();
    });
}
send.addEventListener("click", () => stream ? stopStream() : submit(input.value));
input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        submit(input.value);
    }
});
input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
});
document.addEventListener("mw:language", updateLanguage);
updateLanguage();
refreshList();

const url = new URL(location.href);
const topic = url.searchParams.get("topic");
if (["herb", "symptom", "wellbeing"].includes(topic)) {
    setCurrent("");
    const templates = promptDialog.querySelectorAll(".template-btn");
    fillInput(topic === "wellbeing" ? t("seasonal") : langValue(templates[topic === "herb" ? 1 : 0], "q"));
    url.searchParams.delete("topic");
    history.replaceState(null, "", url);
} else if (current) {
    switchChat(current);
} else if (matchMedia("(pointer: fine)").matches) {
    input.focus();
}
