import {lowercaseScale, matrix} from "./fonts.js";
import {render} from "./render.js";
import {setupCheck} from "./check.js";

const form = document.querySelector("form");
const bodyWeight = /** @type {HTMLSelectElement} */ (document.getElementById("body-weight"));
const codeLigatures = /** @type {HTMLInputElement} */ (document.getElementById("code-ligatures"));
const scale = /** @type {HTMLInputElement} */ (document.getElementById("lowercase"));
const scaleValue = document.querySelector("output");
scale.min = String(lowercaseScale.min);
scale.max = String(lowercaseScale.max);
scale.defaultValue = String(lowercaseScale.default);
const frame = document.querySelector("iframe");
const status = document.querySelector('[role="status"]');
const save = /** @type {HTMLButtonElement} */ (document.getElementById("save"));
const saveLabel = save.querySelector("span");
const savePrompt = saveLabel.textContent;
const reset = /** @type {HTMLButtonElement} */ (document.getElementById("reset"));
const resetLabel = reset.querySelector("span");
const resetPrompt = resetLabel.textContent;
const copy = /** @type {HTMLButtonElement} */ (document.getElementById("copy"));
const download = /** @type {HTMLButtonElement} */ (document.getElementById("download"));
const source = document.querySelector("textarea");
const storageKey = "user.css:config";

const families = document.getElementById("families");
const fields = {prose: "全局字体", zh: "中文衬线", ja: "日文衬线", en: "英文衬线",
    ipa: "国际音标", cyrillic: "西里尔", mono: "代码字体", italic: "中日斜体"};
for (const [key, text] of Object.entries(fields)) {
    const axis = matrix[key];
    const label = document.createElement("label");
    label.className = "field";
    label.textContent = text;
    const select = document.createElement("select");
    select.name = key;
    select.setAttribute("aria-label", axis.label);
    for (const option of axis.options) select.add(new Option(option.label, option.key));
    label.append(select);
    if (key === "italic") bodyWeight.parentElement.after(label);
    else families.append(label);
}

const english = /** @type {HTMLSelectElement} */ (form.querySelector('select[name="en"]'));
const defaultScales = Object.fromEntries(matrix.en.options.map(o => [o.key, o.scale]));
const scales = {...defaultScales};
english.addEventListener("change", () => { scale.valueAsNumber = scales[english.value]; });
scale.addEventListener("input", () => { scales[english.value] = scale.valueAsNumber; });

let checked;

function readConfig() {
    const selection = /** @type {import("./render.js").Selection} */ (Object.fromEntries(new FormData(form)));
    return {selection, scales, bodyWeight: bodyWeight.value, codeLigatures: codeLigatures.checked};
}

function parseConfig(text) {
    let saved;
    try {
        saved = JSON.parse(text);
    } catch {
        return;
    }
    if (!saved?.selection || !saved.scales || typeof saved.codeLigatures !== "boolean") return;
    if (Object.keys(saved.selection).length !== Object.keys(matrix).length ||
        Object.keys(saved.scales).length !== Object.keys(scales).length) return;
    for (const select of form.querySelectorAll("select")) {
        const value = select === bodyWeight ? saved.bodyWeight : saved.selection[select.name];
        if (!Array.from(select.options).some(option => option.value === value)) return;
    }
    for (const key of Object.keys(scales)) {
        const value = saved.scales[key];
        if (!Number.isInteger(value) || value < lowercaseScale.min || value > lowercaseScale.max) return;
    }
    return saved;
}

function restoreConfig() {
    let saved;
    try {
        const text = localStorage.getItem(storageKey);
        if (text === null) return;
        saved = parseConfig(text);
        if (!saved) return localStorage.removeItem(storageKey);
    } catch {
        // 浏览器禁用本地存储时使用默认配置。
        return;
    }
    for (const select of form.querySelectorAll("select")) {
        select.value = select === bodyWeight ? saved.bodyWeight : saved.selection[select.name];
    }
    codeLigatures.checked = saved.codeLigatures;
    Object.assign(scales, saved.scales);
    scale.valueAsNumber = scales[english.value];
}

restoreConfig();
const check = setupCheck(form, bodyWeight);

let style;
let preview;
/** @type {ReturnType<typeof render> | null} */
let current = null;

function feedback(message, error = false) {
    status.classList.toggle("error", error);
    status.textContent = message;
    source.hidden = true;
    source.value = "";
}

function fail(message) {
    current = null;
    save.disabled = copy.disabled = download.disabled = true;
    frame.hidden = true;
    if (preview) preview.textContent = "";
    feedback(message, true);
}

function update() {
    if (saveLabel.textContent !== savePrompt) saveLabel.textContent = savePrompt;
    if (resetLabel.textContent !== resetPrompt) resetLabel.textContent = resetPrompt;
    scaleValue.value = scale.value + "%";
    scale.setAttribute("aria-valuetext", scaleValue.value);
    if (!style || !preview) return;
    try {
        const config = readConfig();
        current = render(config.selection, style, Math.floor(Date.now() / 1000),
            config.scales[config.selection.en], config.bodyWeight, config.codeLigatures);
        preview.textContent = current.previewCss;
        frame.hidden = false;
        feedback("");
        save.disabled = copy.disabled = download.disabled = false;
        const key = JSON.stringify([config.selection, config.bodyWeight]);
        if (checked !== key) {
            checked = key;
            check(current);
        }
    } catch (error) {
        fail(error.message + "。请重新选择或刷新页面。");
    }
}

save.addEventListener("click", () => {
    resetLabel.textContent = resetPrompt;
    try {
        localStorage.setItem(storageKey, JSON.stringify(readConfig()));
        feedback("");
        saveLabel.textContent = "已保存";
    } catch {
        saveLabel.textContent = savePrompt;
        feedback("保存失败，请检查浏览器的站点存储权限或可用空间。", true);
    }
});

reset.addEventListener("click", () => {
    form.reset();
    Object.assign(scales, defaultScales);
    update();
    try {
        localStorage.removeItem(storageKey);
        resetLabel.textContent = "已恢复默认";
    } catch {
        feedback("已恢复默认配置，但无法清除浏览器中保存的配置。", true);
    }
});

copy.addEventListener("click", async () => {
    const result = current;
    if (!result) return;
    try {
        await navigator.clipboard.writeText(result.css);
        if (current === result) feedback("已复制完整的 UserCSS 源码。");
    } catch {
        // 等待剪贴板授权期间，用户可能已经切换了组合。
        if (current !== result) return;
        feedback("无法写入剪贴板，请手动复制下方源码，或下载样式。", true);
        source.value = result.css;
        source.hidden = false;
        source.focus();
        source.select();
    }
});

download.addEventListener("click", () => {
    if (!current) return;
    try {
        const link = document.createElement("a");
        const blob = new Blob([current.css], {type: "text/css;charset=utf-8"});
        link.download = current.filename;
        link.href = URL.createObjectURL(blob);
        // 给浏览器留出接手下载的时间。
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        link.click();
        feedback("已请求下载 " + current.filename);
    } catch {
        feedback("无法生成下载文件，请复制源码。", true);
    }
});

// 让样文参与整页滚动。切换组合只改样式，保留 iframe 文档和阅读位置。
const resize = new ResizeObserver(([entry]) => {
    frame.style.height = Math.ceil(entry.borderBoxSize[0].blockSize) + 2 + "px";
});

frame.addEventListener("load", () => {
    resize.disconnect();
    preview = frame.contentDocument?.getElementById("usercss");
    const samples = frame.contentDocument?.querySelector("main");
    if (!preview || !samples) {
        preview = null;
        fail("无法载入预览样文，请刷新页面。");
        return;
    }
    // 外层负责滚动，避免调整 iframe 高度前短暂出现内层滚动条。
    samples.ownerDocument.documentElement.style.overflow = "hidden";
    // 字重控件沿用样文页的事件和状态，移到外层才能随整页滚动吸顶。
    const controls = samples.querySelector("header");
    document.querySelector(".sample-weight").replaceChildren(...controls.children);
    controls.remove();
    const panel = document.querySelector(".samples");
    const buttons = panel.querySelectorAll("[data-sample]");
    const typeface = panel.querySelector(".sample-type");
    function updateTypeface() {
        samples.dataset.typeface = typeface.querySelector(":checked").value;
    }
    typeface.onchange = updateTypeface;
    updateTypeface();
    const sections = samples.querySelectorAll("section");
    function selectSample(button) {
        const id = button.dataset.sample;
        typeface.disabled = id === "code";
        for (const section of sections) section.hidden = id !== "all" && section.id !== id;
        for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
        if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({block: "start"});
    }
    for (const button of buttons) button.onclick = () => selectSample(button);
    selectSample(panel.querySelector('[aria-pressed="true"]'));
    resize.observe(samples);
    update();
});
frame.src = "./preview.html";
form.addEventListener("change", event => { if (event.target !== scale) update(); });
scale.addEventListener("input", update);
window.addEventListener("pageshow", update);

try {
    const response = await fetch("./style.css");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    style = await response.text();
    if (!style.trim()) throw new Error("文件为空");
    update();
} catch (error) {
    fail(`无法载入公共样式（${error.message}），请刷新页面。`);
}
