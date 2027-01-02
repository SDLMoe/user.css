import {bodyFamily, charisFaces, commonFamilies, lowercaseScale, matrix} from "./fonts.js";

/** @typedef {import("./fonts.js").Family} Family
 *  @typedef {Record<keyof typeof matrix, string>} Selection
 *  @typedef {{[K in keyof typeof matrix]: (typeof matrix)[K]["options"][number]}} Profiles
 */

function checkName(name) {
    if (!name.trim() || /[\p{C}\p{Z}]/u.test(name.replaceAll(" ", "")) || name.includes("*/")) {
        throw new Error(`名称无效：${name}`);
    }
}

function quote(name) {
    checkName(name);
    return JSON.stringify(name);
}

/** @param {string[]} names */
export function localSource(names) {
    return names.map(name => `local(${quote(name)})`).join(", ");
}

function checkKeys(keys, label) {
    if (!keys.length || new Set(keys).size !== keys.length) {
        throw new Error(`${label} 缺少选项或存在重复键`);
    }
    for (const key of keys) {
        if (!/^[a-z][a-z0-9]*$/.test(key) || ["list", "help", "default"].includes(key)) {
            throw new Error(`${label} 中的键无效：${key}`);
        }
    }
}

const axes = Object.keys(matrix);
checkKeys(axes, "矩阵维度");
for (const {label, options} of Object.values(matrix)) {
    checkKeys(options.map(o => o.key), label);
    checkKeys(options.map(o => o.short), label + "文件短码");
    for (const option of options) checkName(option.label);
}

function checkRange(name, range) {
    const match = /^U\+([0-9A-F]{1,6})(?:-([0-9A-F]{1,6}))?$/.exec(range);
    const start = match && parseInt(match[1], 16);
    const end = match && parseInt(match[2] ?? match[1], 16);
    if (!match || start > end || end > 0x10FFFF) throw new Error(`${name} 字符范围无效：${range}`);
}

/** @param {Family} family @param {boolean} useKai */
function renderFamily(family, useKai) {
    const name = quote(family.alias);
    const faces = useKai && family.kai ? [...family.faces, ...family.kai] : family.faces;
    if (!faces.length) throw new Error(`${name} 没有字面`);
    for (const range of family.ranges ?? []) checkRange(name, range);

    const upright = [], italic = [];
    return faces.map(face => {
        const [lo, hi] = Array.isArray(face.weight) ? face.weight : [face.weight, face.weight];
        if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < 1 || lo > hi || hi > 1000) {
            throw new Error(`${name} 字重越界：${lo}–${hi}`);
        }
        const used = face.italic ? italic : upright;
        if (used.some(([start, end]) => lo <= end && hi >= start)) {
            throw new Error(`${name} 字重重叠：${lo}–${hi}`);
        }
        used.push([lo, hi]);
        if (!face.local.length) throw new Error(`${name} 缺少本地字体名称`);

        const fields = [`font-family: ${name}`];
        if (face.italic) fields.push("font-style: italic");
        fields.push(`font-weight: ${lo === hi ? lo : lo + " " + hi}`);
        if (face.sizeAdjust !== undefined) {
            if (!Number.isFinite(face.sizeAdjust) || face.sizeAdjust <= 0) throw new Error(`${name} 缩放比例无效`);
            fields.push(`size-adjust: ${face.sizeAdjust}%`);
        }
        if (face.variations) {
            const settings = Object.entries(face.variations).map(([tag, value]) => {
                if (!/^[a-zA-Z0-9]{4}$/.test(tag) || !Number.isFinite(value)) {
                    throw new Error(`${name} 可变轴无效：${tag}`);
                }
                return `${quote(tag)} ${value}`;
            });
            fields.push("font-variation-settings: " + settings.join(", "));
        }
        fields.push("src: " + localSource(face.local));
        for (const range of face.ranges ?? []) checkRange(name, range);
        const ranges = face.ranges ?? family.ranges;
        if (ranges?.length) fields.push("unicode-range: " + ranges.join(", "));
        return "@font-face {\n    " + fields.join(";\n    ") + ";\n}";
    }).join("\n");
}

// 未标明语言时把日文放在第一款中文字体之后。未选方正时，第一款就是书苑宋。
function chinese(primary, prefix, name) {
    const japanese = `var(--hg-${prefix}ja-base)`;
    const normal = primary ? `${primary}, var(--hg-${prefix}zh-fallback)` : "";
    const before = primary ? `${primary}, ${japanese},` : "";
    const after = primary ? "" : `, ${japanese}`;
    return [
        `--hg-${name}: ${normal};`, `--hg-${prefix}auto-before: ${before};`, `--hg-${prefix}auto-after: ${after};`,
    ];
}

// 中文回退只引用日文主字体，避免经配对字面再次回到方正。
function mincho(base, paired, prefix) {
    return [
        `--hg-${prefix}ja-base: ${base};`,
        `--hg-${prefix}zh-fallback: ${paired ? base + "," : ""};`,
    ];
}

/** @param {Profiles} profiles @param {number} scale @param {boolean} medium */
export function compose({zh, ja, en, ipa, cyrillic, mono, prose}, scale, medium) {
    const families = commonFamilies(scale, medium, en);
    function register(family) {
        if (!family) return "";
        families.push(family);
        return quote(family.alias);
    }

    function registerBody(family) {
        return family ? register(bodyFamily(family, medium)) : "";
    }

    const charis = charisFaces(medium);
    function scriptFont(option, alias) {
        return option.useCharis ? register({alias, faces: charis, ranges: option.ranges}) + "," : "";
    }
    // 整段音标也包含普通字母、组合符和标点，因此需要不限制字符范围的字面。
    const phonetic = ipa.useCharis ? register({alias: "HG IPA", faces: charis}) + ", " : "";
    const serifCode = !prose.ja;
    const zhVars = chinese(registerBody(zh.primary), "", "font-zh");
    if (serifCode) zhVars.push(...chinese(register(zh.code), "code-", "code-zh"));

    const base = `${registerBody(ja.primary)}, ${quote(ja.fallback)}`;
    const paired = registerBody(ja.paired);
    const jaVars = mincho(base, paired, "");
    if (serifCode) {
        const code = register(ja.code);
        const pair = register(ja.pairedCode);
        jaVars.push(...mincho(code, pair, "code-"));
        jaVars.push(`--hg-code-mincho: ${pair ? code + ", " + pair : code};`);
    }
    jaVars.push(`--hg-font-ja: ${paired ? base + ", " + paired : base};`);
    const latin = register(mono.primary);
    const sc = register(prose.sc), tc = register(prose.tc);
    const codeJA = register(prose.ja) || "var(--hg-code-mincho)";
    const prefix = serifCode ? "var(--hg-code-zh) " : "";
    const auto = serifCode ? `var(--hg-code-auto-before) ${sc} var(--hg-code-auto-after)` : sc;

    // 在语言和标题边界重新求值，避免继承上层已经展开的字体栈。
    const variables = `:root { ${zhVars.join(" ")} }
:root { ${jaVars.join(" ")} }
:root {
    --hg-font-ipa: ${scriptFont(ipa, "HG Serif IPA")};
    --hg-font-cyrillic: ${scriptFont(cyrillic, "HG Serif Cyrillic")};
    --hg-phonetic: ${phonetic}"Times New Roman", serif;
}
:root { --hg-font-mono: ${latin}, ${quote(mono.label)}, "Consolas"; }
:root {
    --hg-code-sc: ${prefix}${sc};
    --hg-code-auto: ${auto};
    --hg-code-tc: ${prefix}${tc};
    --hg-code-ja: ${codeJA};
}
:root, :root :where([lang], h1, h2, h3, h4, h5, h6) {
    --hg-font-prose: var(--hg-${prose.text});
    --hg-font-italic-spacing: var(--hg-${prose.text}-italic-spacing);
    --hg-code-tail: var(--hg-${prose.tail});
}`;
    return {families, variables};
}

function matches(text, pattern) {
    return new Set(Array.from(text.matchAll(pattern), match => match[1]));
}

function checkReferences(families, css) {
    const aliases = new Set(families.map(f => f.alias));
    if (aliases.size !== families.length) throw new Error("存在重复的字体别名");
    const refs = matches(css, /"((?:HG |Hiragino User )[^"]+)"/g);
    if (refs.size !== aliases.size || [...refs].some(ref => !aliases.has(ref))) {
        throw new Error("字体声明与引用不一致");
    }
    const defined = matches(css, /(--hg-[\w-]+)\s*:/g);
    for (const ref of matches(css, /var\(\s*(--hg-[\w-]+)/g)) {
        if (!defined.has(ref)) throw new Error(`缺少 CSS 变量：${ref}`);
    }
}

/**
 * @param {Selection} selection 各组选择的完整键值
 * @param {string} style 公共样式原文
 * @param {number} timestamp Unix 整数秒
 * @param {number} [scale] 英文小写缩放百分比
 * @param {string} [bodyWeight] 正文 400 对应的字面 R 或 M
 * @param {boolean} [codeLigatures] 代码连字与上下文替换
 * @returns {{filename: string, css: string, previewCss: string, families: Family[], selected: Profiles}}
 */
export function render(selection, style, timestamp, scale, bodyWeight = "M", codeLigatures = true) {
    if (typeof codeLigatures !== "boolean") throw new Error("代码字体连写选项无效");
    if (bodyWeight !== "R" && bodyWeight !== "M") throw new Error("正文 400 字重无效");
    if (!Number.isSafeInteger(timestamp) || timestamp < 0) throw new Error("生成时间必须是非负整数秒");
    if (!style.trim()) throw new Error("公共样式为空");
    if (!selection || Object.keys(selection).length !== axes.length || !axes.every(key => Object.hasOwn(selection, key))) {
        throw new Error("矩阵选择不完整");
    }
    const used = matches(style, /var\(\s*--hg-font-([a-z0-9]+)\s*\)/g);
    const fontAxes = axes.filter(key => key !== "italic" && key !== "en");
    if (used.size !== fontAxes.length || fontAxes.some(key => !used.has(key))) {
        throw new Error("样式与矩阵维度不一致");
    }

    const selected = /** @type {Profiles} */ (Object.fromEntries(axes.map(key => {
        const axis = matrix[key];
        const option = axis.options.find(item => item.key === selection[key]);
        if (!option) throw new Error(`${axis.label} 选项无效`);
        return [key, option];
    })));
    if (scale === undefined) scale = selected.en.scale;
    if (!Number.isInteger(scale) || scale < lowercaseScale.min || scale > lowercaseScale.max) {
        throw new Error("英文小写缩放比例无效");
    }
    // 使用原有字面时保留旧文件名与 Stylus 命名空间。
    const options = Object.values(selected).filter(o => !["rogaramond", "ipatimes", "cyrtimes"].includes(o.key));
    const filename = options.map(o => o.short).join(".") + ".gen.user.css";
    const header = `/* ==UserStyle==
@name         ${options.map(o => o === selected.ipa ? "IPA " + o.label : o === selected.cyrillic ? "西里尔 " + o.label : o.label).join(" · ")}
@namespace    ${options.map(o => o.key).join(".")}
@version      ${timestamp}
@preprocessor default
==/UserStyle== */`;
    const {families, variables} = compose(selected, scale, bodyWeight === "M");
    const ligatures = codeLigatures ? "common-ligatures contextual" : "none";
    const rules = `${variables}\n:root { --hg-code-ligatures: ${ligatures}; }\n\n${style}`;
    checkReferences(families, rules);
    const blocks = families.map(f => renderFamily(f, selected.italic.useKai));
    // 配置页和预览框只使用当前选择。导出时仅包裹公共规则，站点规则保持顶层。
    const firstSite = rules.search(/^@-moz-document\b/m);
    const split = firstSite < 0 ? rules.length : firstSite;
    const previewCss = [...blocks, rules.slice(0, split).trimEnd()].join("\n\n");
    const appliesTo = "^(?!https?://sdlmoe[.]github[.]io/user[.]css(?:/|[?#]|$)).*$";
    const globalCss = `@-moz-document regexp("${appliesTo}") {\n${previewCss}\n}`;
    const css = [header, globalCss, rules.slice(split)].join("\n\n");
    return {filename, css, previewCss, families, selected};
}
