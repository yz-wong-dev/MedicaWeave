// Values are ordered by simplified Chinese, traditional Chinese and English.
const languages = ["zh-Hans", "zh-Hant", "en"];
const strings = {
    brand: ["医典经纬", "醫典經緯", "MedicaWeave"],
    home: ["首页", "首頁", "Home"],
    chat: ["智能问答", "智能問答", "Ask AI"],
    language: ["切换语言", "切換語言", "Language"],
    theme: ["切换深浅色", "切換深淺色", "Toggle theme"],
    logout: ["退出", "登出", "Sign out"],
    login: ["登录医典经纬", "登入醫典經緯", "Sign in to MedicaWeave"],
    loginHint: ["请输入专家测试密码后继续。", "請輸入專家測試密碼後繼續。", "Enter the expert testing password to continue."],
    password: ["密码", "密碼", "Password"],
    submit: ["进入平台", "進入平台", "Continue"],
    loginError: ["密码不正确，请重试。", "密碼不正確，請重試。", "Incorrect password. Please try again."],
    subtitle: ["从一句原文出发，读懂中医典籍，查阅现代研究。", "從一句原文出發，讀懂中醫典籍，查閱現代研究。", "Begin with a passage. Explore Chinese medical classics alongside modern research."],
    start: ["进入智能问答", "進入智能問答", "Open chat"],
    herb: ["中药知识", "中藥知識", "Herbal knowledge"],
    herbHint: ["查阅药物的出处与配伍", "查閱藥物的出處與配伍", "Explore classical references and herb combinations"],
    symptom: ["病症分析", "病症分析", "Symptom analysis"],
    symptomHint: ["梳理证候与相关文献", "梳理證候與相關文獻", "Explore patterns in the literature"],
    wellbeing: ["养生保健", "養生保健", "Wellbeing"],
    wellbeingHint: ["从古籍了解四时与起居", "從古籍了解四時與起居", "Read about seasons and daily routines"],
    seasonal: ["古籍如何描述四季与起居的关系？", "古籍如何描述四季與起居的關係？", "How do classical texts relate the seasons to daily routines?"],
    guide: ["操作指南", "操作指南", "User guide"],
    legal: ["免责声明", "免責聲明", "Disclaimer"],
    tip: ["仅供医学知识研究参考，不能替代专业医疗建议。如有健康问题，请及时咨询专业医生。", "僅供醫學知識研究參考，不能替代專業醫療建議。如有健康問題，請及時諮詢專業醫師。", "For research and education only. This is not medical advice. Consult a qualified clinician about health concerns."],
    disclaimer: ["AI 回答仅供研究参考，不能替代专业医疗建议。", "AI 回答僅供研究參考，不能替代專業醫療建議。", "For research only. AI responses cannot replace professional medical advice."],
    history: ["历史对话", "歷史對話", "History"],
    newChat: ["新建对话", "新增對話", "New chat"],
    empty: ["暂无历史对话", "暫無歷史對話", "No conversations yet"],
    close: ["关闭", "關閉", "Close"],
    cancel: ["取消", "取消", "Cancel"],
    delete: ["删除", "刪除", "Delete"],
    confirmDelete: ["确定删除这段对话？", "確定刪除這段對話？", "Delete this conversation?"],
    today: ["今天", "今天", "Today"],
    yesterday: ["昨天", "昨天", "Yesterday"],
    week: ["过去 7 天", "過去 7 天", "Previous 7 days"],
    earlier: ["更早", "更早", "Earlier"],
    ask: ["想研究什么问题？", "想研究什麼問題？", "What would you like to explore?"],
    welcomeBody: ["对照古籍原文与现代文献，追溯回答中的引用。", "對照古籍原文與現代文獻，追溯回答中的引用。", "Explore classical texts and modern studies with linked sources."],
    question: ["输入你的问题，或选择问题模板…", "輸入你的問題，或選擇問題範本…", "Ask a question or choose a template…"],
    fastMode: ["标准回答", "標準回答", "Standard"],
    deepMode: ["深度思考", "深度思考", "Deep reasoning"],
    assistant: ["医典智研", "醫典智研", "MedicaWeave"],
    send: ["发送", "發送", "Send"],
    stop: ["停止接收回答", "停止接收回答", "Stop receiving the answer"],
    stopped: ["已停止接收回答。", "已停止接收回答。", "Response stream stopped."],
    templates: ["问题模板", "問題範本", "Templates"],
    examples: ["示例问题", "範例問題", "Sample questions"],
    pending: ["正在查阅资料…", "正在查閱資料…", "Looking up references…"],
    error: ["处理时发生错误", "處理時發生錯誤", "Unable to process the request"],
    networkError: ["连接中断或服务异常，请稍后重试。", "連線中斷或服務異常，請稍後重試。", "Connection interrupted or server error. Please try again."],
    sources: ["引用来源", "引用來源", "Sources"],
    classical: ["古籍原文", "古籍原文", "Classical text"],
    modern: ["现代文献", "現代文獻", "Modern literature"],
    authors: ["作者", "作者", "Authors"],
    journal: ["期刊", "期刊", "Journal"],
    year: ["发表时间", "發表時間", "Publication year"],
    condition: ["病种", "病種", "Condition"],
    category: ["类别", "類別", "Category"],
    keywords: ["关键词", "關鍵詞", "Keywords"],
    abstract: ["摘要", "摘要", "Abstract"],
    conclusion: ["结论", "結論", "Conclusion"],
    evaluation: ["评估数据", "評估資料", "Evaluation data"],
    omitted: ["原始 PDF/OCR 文本质量较差，暂不展示该段原文。", "原始 PDF/OCR 文字品質較差，暫不展示該段原文。", "This passage is unavailable due to poor PDF or OCR quality."],
    entities: ["实体", "實體", "Entities"],
    triples: ["三元组", "三元組", "Triples"],
    missing: ["这条回答未提供对应的引文。", "這條回答未提供對應的引文。", "This answer has no matching source."],
};
export const storage = {
    get(key) {
        try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
        try {
            if (value) localStorage.setItem(key, value);
            else localStorage.removeItem(key);
        } catch { /* Browsing without storage still supports the current page. */ }
    }
};

const preferred = new URLSearchParams(location.search).get("lang") || storage.get("opentcm_lang");
export let lang = languages.includes(preferred) ? preferred : document.body.dataset.initialLang;
export const t = key => strings[key][languages.indexOf(lang)];

export function icon(name) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    element.setAttribute("class", "icon");
    element.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(element.namespaceURI, "use");
    use.setAttribute("href", new URL("../vendor/tabler/icons.svg#" + name, import.meta.url));
    element.append(use);
    return element;
}

function translate(root) {
    root.querySelectorAll("[data-i18n]").forEach(node => node.textContent = t(node.dataset.i18n));
    root.querySelectorAll("[data-label]").forEach(node => {
        node.title = t(node.dataset.label);
        node.setAttribute("aria-label", node.title);
    });
}

function setLanguage(code) {
    lang = code;
    storage.set("opentcm_lang", lang);
    document.documentElement.lang = lang === "zh-Hans" ? "zh-CN" : lang;
    const title = { login: "login", welcome: "home", chat: "chat" }[document.body.dataset.page];
    document.title = t(title) + (title === "login" ? "" : " · MedicaWeave");
    translate(document);
    for (const node of document.querySelectorAll(".lang-btn")) {
        const active = node.dataset.lang === lang;
        node.classList.toggle("active", active);
        if (active) document.querySelector("#langName").textContent = node.textContent;
    }
    const input = document.getElementById("langInput");
    if (input) input.value = lang;
    for (const link of document.querySelectorAll("a[data-local]")) {
        const url = new URL(link.href);
        url.searchParams.set("lang", lang);
        link.href = url;
    }
    document.dispatchEvent(new Event("mw:language"));
}

document.querySelectorAll(".lang-btn").forEach(button => button.addEventListener("click", () => {
    setLanguage(button.dataset.lang);
    const url = new URL(location.href);
    url.searchParams.set("lang", lang);
    history.replaceState(null, "", url);
}));
document.getElementById("themeToggle").addEventListener("click", () => {
    const el = document.documentElement;
    el.dataset.bsTheme = el.dataset.bsTheme === "dark" ? "light" : "dark";
    storage.set("medicaweave_theme", el.dataset.bsTheme);
});
setLanguage(lang);
