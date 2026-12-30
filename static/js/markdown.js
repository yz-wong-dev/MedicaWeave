function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function renderInlineMarkdown(text) {
    let html = escapeHtml(text);
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");
    html = html.replace(/[\[［]([sSmM])(\d+)[\]］]/g, (match, prefix, id) => {
        const sourceId = `${prefix.toUpperCase()}${id}`;
        return `<button type="button" class="citation-chip" data-source-id="${sourceId}">[${sourceId}]</button>`;
    });
    return html;
}

export function simpleMarkdownToHtml(text) {
    const sectionNames = /^(核心结论|核心結論|古籍知识图谱证据|古籍知識圖譜證據|现代文献证据|現代文獻證據|英文研究证据|英文研究證據|中医辨证与方药分析|中醫辨證與方藥分析|现代检查\/药理与中西医对照|現代檢查\/藥理與中西醫對照|临床安全提醒|臨床安全提醒|严重风险提醒|嚴重風險提醒|可继续追问的问题|可繼續追問的問題|Core Conclusions?|Classical KG Evidence|Modern Literature Evidence|English Research Evidence|TCM Pattern and Formula Analysis|Modern Tests\/Pharmacology and TCM-Western Comparison|Clinical Safety Note|Serious-risk Reminder|Follow-up Questions?)[:：]?$/i;
    const lines = String(text ?? "").split(/\r?\n/);
    const rendered = [];
    let listOpen = false;

    const closeList = () => {
        if (listOpen) {
            rendered.push("</ul>");
            listOpen = false;
        }
    };

    lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) {
            closeList();
            rendered.push('<div class="answer-spacer"></div>');
            return;
        }
        const markdownHeading = trimmed.match(/^#{1,4}\s+(.+)$/);
        if (markdownHeading || sectionNames.test(trimmed.replace(/\*\*/g, ""))) {
            closeList();
            const heading = markdownHeading ? markdownHeading[1] : trimmed.replace(/\*\*/g, "").replace(/[:：]$/, "");
            rendered.push(`<div class="answer-section-heading">${renderInlineMarkdown(heading)}</div>`);
            return;
        }
        const bullet = trimmed.match(/^[-*]\s+(.+)$/);
        const numbered = trimmed.match(/^(\d+)[.、]\s+(.+)$/);
        if (bullet || numbered) {
            if (!listOpen) {
                rendered.push('<ul class="answer-list">');
                listOpen = true;
            }
            const content = bullet ? bullet[1] : numbered[2];
            rendered.push(`<li>${renderInlineMarkdown(content)}</li>`);
            return;
        }
        closeList();
        rendered.push(`<p class="answer-paragraph">${renderInlineMarkdown(line)}</p>`);
    });
    closeList();
    return rendered.join("");
}
