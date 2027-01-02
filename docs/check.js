import {lowercaseScale, matrix} from "./fonts.js";
import {compose, localSource} from "./render.js";

const links = {
    charis: "https://software.sil.org/charis/download/",
    sourcecodepro: "https://github.com/adobe-fonts/source-code-pro",
    jbmono: "https://github.com/JetBrains/JetBrainsMono",
    sf: "https://developer.apple.com/fonts/",
    twemoji: "https://github.com/SDLMoe/user.css/raw/refs/heads/master/fonts/Twemoji-Mozilla/Twemoji%20Mozilla.ttf",
};

/** @typedef {Pick<ReturnType<typeof import("./render.js").render>, "families" | "selected">} FontConfig */

/** @param {FontConfig} result */
export function fontList({families, selected: {zh, ja, en, ipa, cyrillic, mono, prose, italic}}) {
    const byAlias = new Map(families.map(f => [f.alias, f]));
    const faces = alias => byAlias.get(alias).faces;
    // 全局衬线模式的代码保留完整字重，正文只注册当前档位使用的字面。
    const usedFaces = (body, code) => byAlias.get(code.alias)?.faces ?? faces(body.alias);
    const primary = [], optional = [];
    const seen = new Set();
    // 正文、代码和全宽字符可能共用字面。每组 local() 只算一次，主选优先。
    function group(list, groupName) {
        return (role, name, items, {original = "", link = "", axis = ""} = {}) => {
            const sources = [];
            for (const {local} of items) {
                const src = localSource(local);
                if (seen.has(src)) continue;
                seen.add(src);
                sources.push({src, local});
            }
            if (sources.length) list.push({group: groupName, role, name, original, sources, link, axis});
        };
    }

    // 主选按配置项排列。正文与无衬线都按简中、繁中、日文、英文排列。
    const reading = group(primary, "正文与标题");
    const cjkFallback = group(optional, "中日文补字");
    if (zh.primary) {
        const original = zh.key === "fzzhuzi" ? "方正 FW 筑紫明朝 简" : "方正 FW 筑紫 A 老明朝 简";
        reading("中文衬线", zh.label, usedFaces(zh.primary, zh.code), {axis: "zh", original});
    }
    const song = zh.primary ? cjkFallback : reading;
    for (const [region, lang, family] of [["SC", "简中", "文鼎书苑宋"], ["TC", "繁中", "文鼎書苑宋"]]) {
        for (const [key, role] of [["Text", "正文"], ["H16", "大标题"], ["H32", "小标题"]]) {
            const items = faces(`HG Serif ${region} ${key}`);
            const original = items[0].local[1].replace(/ \S+$/, "");
            const version = key === "Text" ? (region === "SC" ? "G30 H32" : "U30 H32") : key;
            song(lang + role, family + " " + version, items, {axis: "zh", original});
        }
    }
    const tsuku = ja.key === "tsukumin";
    const mincho = "FOT-TsukuMin Pr6N";
    reading("日文衬线", ja.label, tsuku ? faces("HG Serif Wide") : usedFaces(ja.primary, ja.code),
        {axis: "ja", original: tsuku ? mincho : "RoHMincho"});
    reading("英文衬线", en.label, en.faces, {axis: "en", link: en.key === "rogaramond" ? "" : links.sf});

    const special = group(primary, "专用字体");
    // 两种用途选中同一家族时只统计一次，两个下拉仍分别显示可用字面数。
    function addScript(role, option) {
        special(role, option.label, option.faces, {link: option.useCharis ? links.charis : ""});
    }
    if (ipa.faces === cyrillic.faces) addScript("国际音标与西里尔", ipa);
    else {
        addScript("国际音标", ipa);
        addScript("西里尔字母", cyrillic);
    }
    special("西文代码", mono.label, mono.primary.faces, {axis: "mono", link: links[mono.key]});

    if (italic.useKai) {
        const emphasis = group(primary, "中日文斜体");
        emphasis("中文斜体", "方正教材规范楷体 GBK", byAlias.get("HG Serif SC Text").kai,
            {axis: "italic", original: "FZJiaoCai GuiFanKai"});
        emphasis("日文斜体", "教科书 ICA Pro", ja.primary.kai,
            {axis: "italic", original: "A-OTF 教科書ICA Pro"});
    }
    if (prose.key === "sans") {
        const sans = group(primary, "无衬线字体");
        sans("简中无衬线", "冬青黑体简体中文 Std", faces("HG Sans SC"), {original: "Hiragino Sans GB Std"});
        sans("繁中无衬线", "冬青黑體繁體中文", faces("HG Sans TC"), {original: "Hiragino Sans TC"});
        sans("日文无衬线", "冬青黑体 StdN / Pr6N", faces("HG Sans JA"),
            {original: "Hiragino Kaku Gothic StdN / Hiragino Sans Pr6N"});
        sans("西文无衬线", "SF Pro", faces("HG Sans SF Pro"), {link: links.sf});
    }

    if (!tsuku) cjkFallback("全宽字母与数字", "筑紫明朝", faces("HG Serif Wide"), {original: mincho});
    if (ja.paired) cjkFallback("日文补字", "方正筑紫明朝",
        usedFaces(ja.paired, ja.pairedCode), {original: "方正 FW 筑紫明朝 简"});
    const westernFallback = group(optional, "西文备用");
    westernFallback("西文、IPA、西里尔", "Times New Roman", faces("HG Serif Times"));
    westernFallback("西里尔字母", "Georgia", faces("HG Cyrillic Georgia"));
    const emoji = group(optional, "表情字体");
    emoji("首选表情", "Twemoji Mozilla", faces("Hiragino User Twemoji"), {link: links.twemoji});
    emoji("系统表情", "Apple Color Emoji", faces("Hiragino User Apple Emoji"));
    emoji("系统表情", "Segoe UI Emoji", faces("Hiragino User Segoe Emoji"));
    return {primary, optional};
}

// 只替换正在比较的选项，沿用生成器的字重映射。全局模式比较整套主选字体。
/** @param {FontConfig} result @param {string} bodyWeight */
export function optionSources({selected, families}, bodyWeight) {
    const options = new Map();
    const current = fontList({selected, families});
    for (const [axis, {options: choices}] of Object.entries(matrix)) {
        for (const option of choices) {
            if ("useCharis" in option) {
                options.set(option.key, option.faces.map(f => localSource(f.local)));
                continue;
            }
            const variant = {...selected, [axis]: option};
            const {primary} = selected[axis] === option ? current : fontList({
                selected: variant,
                families: compose(variant, lowercaseScale.default, bodyWeight === "M").families,
            });
            const rows = axis === "prose" ? primary : primary.filter(row => row.axis === axis);
            options.set(option.key, rows.flatMap(row => row.sources.map(s => s.src)));
        }
    }
    // 正文档位只比较会随 R/M 切换的字面。
    for (const weight of ["M", "R"]) {
        const medium = weight === "M";
        const fonts = weight === bodyWeight ? families : compose(selected, lowercaseScale.default, medium).families;
        const zh = selected.zh.primary ? ["HG Serif ZH"] : ["HG Serif SC Text", "HG Serif TC Text"];
        const body = fonts.filter(f => [...zh, "HG Serif JA"].includes(f.alias));
        const faces = body.flatMap(f => f.faces.filter(face => face.weight === 400));
        faces.push(...selected.en.faces.filter(face => Array.isArray(face.weight) || face.weight === (medium ? 500 : 400)));
        const charis = [selected.ipa, selected.cyrillic].find(option => option.useCharis);
        if (charis) faces.push(...charis.faces.filter(f => f.weight === (medium ? 500 : 400)));
        options.set(weight, faces.map(face => localSource(face.local)));
    }
    return options;
}

function faceLabel([ps, full]) {
    if (ps.startsWith("NewYork-") || ps.startsWith("SFPro-")) return ps.endsWith("Italic") ? "可变斜体" : "可变正体";
    if (ps.startsWith("FZFW-")) return ps.split("-")[2];
    if (ps.startsWith("RoHMincho")) return ps.slice("RoHMincho".length);
    if (ps.startsWith("Charis-")) return full.slice("Charis ".length) || "Regular";
    if (ps.startsWith("RoGaramond")) return full.slice("RoGaramond ".length);
    if (ps === "FZJCGFKTK--GBK1-0") return "常规";
    return ps.split("-")[1]?.replace("BoldItalic", "Bold Italic") ?? "常规";
}

function element(tag, text, className = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
}

async function probe(src) {
    try {
        await new FontFace("LocalFontCheck", src).load();
        return true;
    } catch {
        return false;
    }
}

/** @param {HTMLFormElement} form @param {HTMLSelectElement} bodyWeight */
export function setupCheck(form, bodyWeight) {
    const summary = document.getElementById("availability");
    const list = document.getElementById("font-list");
    const extras = document.getElementById("optional-list");
    const retry = /** @type {HTMLButtonElement} */ (document.getElementById("recheck"));
    // 保留原生菜单与键盘操作。收起时单独对齐名称和可用数量。
    const compact = {sans: "按站点", serif: "全局衬线", M: "Medium", R: "Regular / Book"};
    const options = [];
    for (const select of form.querySelectorAll("select")) {
        const picker = element("span", "", "picker");
        const name = element("span", "", "chosen");
        const badge = element("span", "", "badge");
        name.setAttribute("aria-hidden", "true");
        badge.setAttribute("aria-hidden", "true");
        select.before(picker);
        picker.append(name, badge, select);
        for (const option of select.options) {
            const label = option.text;
            function display(text = "", state = "") {
                if (!option.selected) return;
                name.textContent = compact[option.value] ?? label;
                badge.textContent = text;
                badge.dataset.state = state;
            }
            display();
            options.push({option, label, display});
        }
    }
    const cache = new Map();
    function available(src) {
        if (!cache.has(src)) cache.set(src, probe(src));
        return cache.get(src);
    }
    let current;
    retry.addEventListener("click", () => {
        if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
            retry.querySelector("svg").animate({transform: ["rotate(0deg)", "rotate(360deg)"]},
                {duration: 420, easing: "ease-out"});
        }
        cache.clear();
        check(current);
    });

    async function check(result) {
        current = result;
        retry.disabled = true;
        list.replaceChildren();
        extras.replaceChildren();
        summary.textContent = "正在检测…";
        const supported = typeof FontFace === "function";
        const {primary, optional} = fontList(result);
        const pending = [];
        let total = 0, loaded = 0;
        function show(rows, target) {
            let previousGroup;
            for (const {group, role, name, original, sources, link} of rows) {
                if (group !== previousGroup) {
                    const header = element("div", "", "font-columns");
                    header.append(element("h3", group));
                    for (const text of ["字体", "可用", "字重与样式"]) header.append(element("span", text));
                    target.append(header);
                    previousGroup = group;
                }
                const row = element("div", "", "font-row");
                const title = element(link ? "a" : "span", name, "font-name");
                if (link) title.setAttribute("href", link);
                if (original) {
                    title.tabIndex = 0;
                    title.append(element("span", original, "font-original"));
                }
                const labels = element("div", "", "weights");
                const count = element("small", "—", "count");
                row.append(element("span", role, "font-role"), title, count, labels);
                target.append(row);
                let found = 0;
                for (const {src, local} of sources) {
                    const label = element("span", faceLabel(local));
                    label.title = local.join(" / ");
                    labels.append(label);
                    if (!supported) continue;
                    if (rows === primary) total++;
                    pending.push(available(src).then(ok => {
                        if (ok) found++;
                        if (ok && rows === primary) loaded++;
                        count.textContent = `${found}/${sources.length}`;
                        label.className = ok ? "available" : "missing";
                        label.append(element("span", ok ? " 可用" : " 不可用", "sr-only"));
                    }));
                }
            }
        }
        show(primary, list);
        show(optional, extras);
        for (const {display} of options) display();
        if (supported) {
            const choices = optionSources(result, bodyWeight.value);
            for (const {option, label, display} of options) {
                const sources = choices.get(option.value);
                pending.push(Promise.all(sources.map(available)).then(states => {
                    if (current !== result) return;
                    const n = states.filter(Boolean).length;
                    const text = states.length ? `${n}/${states.length}` : option.value === "native" ? "无需另装" : "未检测";
                    display(text, !states.length ? "" : n === states.length ? "full" : n ? "partial" : "none");
                    option.textContent = `${label} · ${text}`;
                }));
            }
        }
        await Promise.all(pending);
        if (current !== result) return;
        summary.textContent = supported ? `主选字面 ${loaded}/${total} 可用` : "此浏览器不支持检测";
        retry.disabled = !supported;
    }
    return check;
}
