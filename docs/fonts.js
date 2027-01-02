/**
 * @typedef {number | [number, number]} Weight
 * @typedef {[Weight, string][]} Weights
 * @typedef {{local: string[], weight: Weight, italic?: boolean, sizeAdjust?: number,
 *            variations?: Record<string, number>, ranges?: string[]}} Face
 * @typedef {{alias: string, faces: Face[], ranges?: string[], kai?: Face[]}} Family
 * @typedef {{key: string, short: string, label: string}} Option
 * @typedef {{label: string, options: (Option & Record<string, unknown>)[]}} Axis
 */

// 三套表情字体均排除 ASCII 数字、空格和标点。
const EMOJI = [
    "U+200D", "U+231A-231B", "U+23E9-23EC", "U+23F0", "U+23F3", "U+25FD-25FE",
    "U+2600-27BF", "U+2B1B-2B1C", "U+2B50", "U+2B55", "U+FE0F",
    "U+1F000-1FAFF", "U+E0020-E007F",
];
const CJK = [
    "U+2E80-9FFF", "U+F900-FAFF", "U+FE10-FE1F",
    "U+FE30-FE4F", "U+FF01-FF60", "U+FFE0-FFE6", "U+20000-323AF",
];
const WIDE = ["U+FF10-FF19", "U+FF21-FF3A", "U+FF41-FF5A"];
// Book 和 Book Italic 都支持的扩展拉丁字母和连字，供中日文混排与西文共用。
const LATIN_LETTERS = [
    "U+00AA", "U+00BA", "U+00C0-00D6", "U+00D8-00F6", "U+00F8-00FF",
    "U+0106-0107", "U+010C-010D", "U+0111", "U+011E-011F", "U+0130-0131",
    "U+0141-0142", "U+0152-0153", "U+015E-0161", "U+0178", "U+017D-017E",
    "U+0192", "U+FB00-FB04",
];
// 中日文与西文共用的比例宽度符号，保留各语言自己的引号和标点。
const LATIN_SYMBOLS = [
    "U+00B1", "U+00D7", "U+00F7", "U+2212", "U+2248", "U+2260", "U+2264-2265",  // ± × ÷ − ≈ ≠ ≤ ≥
    "U+00B2-00B3", "U+00B9", "U+00BC-00BE", "U+2044",  // ² ³ ¹ ¼ ½ ¾ ⁄
    "U+00A2-00A5", "U+20AC",  // ¢ £ ¤ ¥ €
    "U+00B0", "U+00B5", "U+2030", "U+2032-2033",  // ° µ ‰ ′ ″
    "U+00A9", "U+00AE", "U+2122",  // © ® ™
];
const LATIN = ["U+0021-007E", ...LATIN_LETTERS, ...LATIN_SYMBOLS];
const LATIN_LOWER = [
    "U+0061-007A", "U+00DF-00F6", "U+00F8-00FF", "U+0107", "U+010D",
    "U+0111", "U+011F", "U+0131", "U+0142", "U+0153", "U+015F", "U+0161",
    "U+017E", "U+0192", "U+FB00-FB04",
];
const WESTERN = [
    ...LATIN, "U+0020", "U+00A1", "U+00A6-00A8", "U+00AB", "U+00AD", "U+00AF",
    "U+00B4", "U+00B6-00B8", "U+00BB", "U+00BF", "U+02BC",
    "U+02C6-02C7", "U+02C9", "U+02D8-02DD",
    "U+2011-2015", "U+2018-201A", "U+201C-201E", "U+2020-2022", "U+2026",
    "U+2039-203A", "U+203E",
];

// 将直立的教材字面映射为斜体，仅匹配中日文字符。
const kai = [face(["FZJCGFKTK--GBK1-0", "FZJiaoCai GuiFanKai"], 400, {italic: true, ranges: CJK})];
/** @type {Weights} */
const kyokashoWeights = [[[1, 300], "Light"], [[301, 599], "Regular"], [[600, 1000], "Medium"]];
const kyokasho = kyokashoWeights.map(([weight, name]) => face(
    [`KyokaICAPro-${name}`, `A-OTF Kyoukasho ICA Pro ${name[0]}`], weight, {italic: true, ranges: CJK}
));

/** @param {string[]} local @param {Weight} weight @param {Partial<Face>} extras @returns {Face} */
function face(local, weight = 400, extras = {}) {
    return {local, weight, ...extras};
}

function hiragino(region, weights) {
    const faces = weights.map(i => {
        const weight = (i + 1) * 100;
        if (region === "JA") {
            const names = [`HiraKakuStdN-W${i}`, `HiraginoSans-W${i}`, `Hiragino Sans W${i}`];
            if (i === 3 || i === 6) names.unshift(`HiraginoSansPr6N-W${i}`);
            return face(names, weight);
        }
        const suffix = region === "SC" ? "GB Std" : "TC";
        return face([`HiraginoSans${suffix.replace(" ", "")}-W${i}`, `Hiragino Sans ${suffix} W${i}`], weight);
    });
    return {alias: `HG Sans ${region}`, faces, kai: region === "JA" ? kyokasho : kai};
}

const sansSC = hiragino("SC", [0, 1, 2, 3, 4, 5, 6]);
const sansTC = hiragino("TC", [3, 6]);
const sansJA = hiragino("JA", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

function song(region, role, family) {
    /** @type {Weights} */
    const weights = [[400, "MD"], [[500, 600], "DB"], [700, "BD"], [800, "EB"], [900, "HV"]];
    const ps = family.replaceAll(" ", "");
    const faces = weights.map(([weight, suffix]) => face([`${ps}-${suffix}`, `${family} ${suffix}`], weight));
    return {alias: `HG Serif ${region} ${role}`, faces, kai};
}

const songSC = song("SC", "Text", "AR SYSongG30 Text H32");
const songTC = song("TC", "Text", "AR SYSongU30 Text H32");
/** @type {Weights} */
const tsukuWeights = [[300, "L"], [400, "R"], [500, "M"], [600, "D"], [700, "B"], [800, "E"], [900, "H"]];
const tsuku = tsukuWeights.map(([weight, suffix]) =>
    face([`TsukuMinPr6N-${suffix}`], weight === 500 ? [500, 599] : weight)
);
/** @type {Weights} */
const honWeights = [
    [300, "Pro-Lt"], [400, "Pr5N-Book"], [[500, 600], "Pro-Md"],
    [700, "Std-Bd"], [800, "Std-XB"], [900, "Std-UB"],
];
const hon = honWeights.map(([weight, suffix]) => face([`RoHMincho${suffix}`], weight));

/** @param {Weights} weights */
function founder(ps, name, weights) {
    return weights.map(([weight, suffix]) =>
        face([`FZFW-${ps}-${suffix}--GB1-0`, `FZFW ${name} ${suffix}`], weight)
    );
}

const fzTsuku = founder("ZhuZiMinchoS", "ZhuZi MinchoS", tsukuWeights);
const fzOld = founder("ZhuZiAOldMin", "ZhuZi A Old Mincho", [
    [300, "L"], [400, "R"], [[500, 600], "M"], [700, "D"], [800, "B"], [900, "E"],
]);

// 仅切换衬线正文的 400 字面，保留其余档位的映射。
/** @param {Face[]} faces @param {boolean} medium */
function bodyFaces(faces, medium) {
    if (faces === tsuku || faces === fzTsuku) {
        // 两套筑紫的 500 仍用 D，800–900 共用 H。
        const [l, r, m, d, b, e, h] = faces;
        return [l, medium ? face(m.local) : r, face(d.local, 500), face(b.local, 600),
            face(e.local, 700), face(h.local, [800, 900])];
    }
    const heavier = faces.find(f => (Array.isArray(f.weight) ? f.weight[0] : f.weight) === 500);
    if (!heavier) throw new Error("衬线正文缺少字重 500");
    const result = faces.map(f => medium && f.weight === 400 ? face(heavier.local) : f);
    if (faces[0].weight === 400) result.unshift(face(faces[0].local, [100, 399]));
    return result;
}

/** @param {Face[]} faces @returns {Family} */
function code(region, faces) {
    return {
        alias: `HG Code ${region}`, ranges: CJK,
        faces: faces.map(f => ({...f, sizeAdjust: 110})),
    };
}

const times = ["TimesNewRomanPSMT", "Times New Roman"];
const timesItalic = ["TimesNewRomanPS-ItalicMT", "Times New Roman Italic"];
const cyrillic = ["U+0400-052F", "U+1C80-1C8A", "U+2DE0-2DFF", "U+A640-A69F", "U+1E030-1E08F"];
// 未标记的音标只匹配专用字符。普通拉丁字母、希腊字母和组合符号由所在文本决定。
const ipa = ["U+014A-014B", "U+0250-02AF", "U+02B0-02B8", "U+02C8", "U+02CC",
    "U+02D0-02D1", "U+02DE", "U+02E0-02E4", "U+02E5-02E9", "U+1D00-1DBF"];
const timesFaces = [
    face(times), face(timesItalic, 400, {italic: true}),
    face(["TimesNewRomanPS-BoldMT", "Times New Roman Bold"], 700),
    face(["TimesNewRomanPS-BoldItalicMT", "Times New Roman Bold Italic"], 700, {italic: true}),
];

const charis = ["Regular", "Medium", "SemiBold", "Bold"].flatMap((name, i) => {
    const full = name === "Regular" ? "Charis" : "Charis " + name;
    const weight = 400 + i * 100;
    return [
        face(["Charis-" + name, full], weight),
        face(["Charis-" + (i ? name : "") + "Italic", full + " Italic"], weight, {italic: true}),
    ];
});

// 400 可用 Medium 代替，低于 400 仍保留 Regular 和对应的斜体。
export function charisFaces(medium) {
    return charis.map(f => {
        if (!medium || (f.weight !== 400 && f.weight !== 500)) return f;
        return face(f.local, f.weight === 400 ? [1, 399] : [400, 500], {italic: f.italic});
    });
}

function scriptOptions(prefix, short, ranges) {
    return [
        {key: prefix + "charis", short: short + "ch", label: "Charis", faces: charis, ranges, useCharis: true},
        {key: prefix + "times", short: short + "tn", label: "Times New Roman", faces: timesFaces, ranges, useCharis: false},
    ];
}

/** @param {Family} family @param {boolean} medium */
export function bodyFamily(family, medium) {
    return {...family, faces: bodyFaces(family.faces, medium)};
}

export const lowercaseScale = {min: 90, max: 120, default: 107};

function garamondNames(name, italic) {
    return [`RoGaramond-${name}${italic ? "Italic" : ""}`, `RoGaramond ${name}${italic ? " Italic" : ""}`];
}

// 单独检查原字面，避免 Book 或 Times 的回退掩盖缺失的 Medium。
const garamondFaces = ["Book", "Medium"].flatMap(name =>
    [false, true].map(italic => face(garamondNames(name, italic), name === "Book" ? 400 : 500, {italic})));

/** @param {boolean} medium @param {number} [sizeAdjust] */
function garamond(medium, sizeAdjust) {
    const mediumStart = medium ? 400 : 401;
    return [false, true].flatMap(italic => {
        const book = garamondNames("Book", italic);
        // 小写缩放仅用于 RoGaramond。缺字时由后续未缩放的字面接管。
        if (sizeAdjust === undefined) book.push(...(italic ? timesItalic : times));
        const extras = {italic, sizeAdjust};
        // 600 起仍由 Book 合成粗体，避免在 Medium 上再次加粗。
        return [
            face(book, [1, mediumStart - 1], extras),
            face([...garamondNames("Medium", italic), ...book], [mediumStart, 500], extras),
            face(book, [501, 599], extras),
        ];
    });
}

const newYork = [
    face(["NewYork-Regular", "New York"], [400, 1000]),
    face(["NewYork-RegularItalic", "New York Italic"], [400, 1000], {italic: true}),
];

// New York 的两个可变字面各自覆盖整个字重轴。Medium 为 496，opsz 由浏览器按实际字号选择。
function newYorkFaces(medium, sizeAdjust) {
    return newYork.flatMap(({local, italic}) => {
        const extras = {italic, sizeAdjust};
        if (!medium) return [face(local, [400, 1000], extras)];
        return [
            face(local, [1, 399], extras),
            face(local, 400, {...extras, variations: {wght: 496}}),
            face(local, [401, 1000], extras),
        ];
    });
}

/** @param {number} scale @param {boolean} medium @param {typeof matrix.en.options[number]} en @returns {Family[]} */
export const commonFamilies = (scale, medium, en) => [
    {alias: "Hiragino User Twemoji", faces: [face(["Twemoji Mozilla", "TwemojiMozilla"])], ranges: EMOJI},
    {alias: "Hiragino User Apple Emoji", faces: [face(["Apple Color Emoji", "AppleColorEmoji"])], ranges: EMOJI},
    {alias: "Hiragino User Segoe Emoji", faces: [face(["Segoe UI Emoji", "SegoeUIEmoji"])], ranges: EMOJI},
    // SF Pro 的正体和斜体各有独立的可变字面，光学字号由浏览器按字号选择。
    {alias: "HG Sans SF Pro", faces: [
        face(["SFPro-Regular", "SF Pro"], [1, 1000]),
        face(["SFPro-RegularItalic", "SF Pro Italic"], [1, 1000], {italic: true}),
    ]},
    sansSC, sansTC, sansJA,
    {alias: "HG Serif Wide", faces: tsuku, ranges: WIDE},
    {alias: "HG Serif Lower", faces: en.render(medium, scale), ranges: LATIN_LOWER},
    {alias: "HG Serif Latin", faces: en.render(medium, undefined), ranges: LATIN},
    {alias: "HG Serif Western", faces: en.render(medium, undefined), ranges: WESTERN},
    {alias: "HG Cyrillic Georgia", ranges: cyrillic, faces: [
        face(["Georgia"]),
        face(["Georgia-Italic", "Georgia Italic"], 400, {italic: true}),
        face(["Georgia-Bold", "Georgia Bold"], 700),
        face(["Georgia-BoldItalic", "Georgia Bold Italic"], 700, {italic: true}),
    ]},
    // 西文回退不能越过中日文段落的字符范围，避免 Times 抢走中文引号和省略号。
    {alias: "HG Serif Times", ranges: [...ipa, ...cyrillic, ...(en.key === "newyork" ? LATIN : [])], faces: timesFaces},
    bodyFamily(songSC, medium),
    song("SC", "H16", "AR SYSongGB Display H16"),
    song("SC", "H32", "AR SYSongGB Display H32"),
    bodyFamily(songTC, medium),
    song("TC", "H16", "AR SYSongB5HK Display H16"),
    song("TC", "H32", "AR SYSongB5HK Display H32"),
];

function chinese(key, short, label, faces) {
    return {
        key, short, label,
        primary: faces && {alias: "HG Serif ZH", faces, kai},
        code: faces && code("ZH", faces),
    };
}

function mincho(key, short, label, faces, fallback, paired) {
    return {
        key, short, label, fallback,
        primary: {alias: "HG Serif JA", faces, kai: kyokasho},
        code: code("Mincho", faces),
        paired: paired && {alias: "HG Serif JA Founder", faces: paired},
        pairedCode: paired && code("JA Founder", paired),
    };
}

function staticMono(family) {
    return ["Regular", "Italic", "Bold", "Bold Italic"].map(suffix => {
        const local = [`${family}-${suffix}`.replaceAll(" ", ""), `${family} ${suffix}`];
        if (suffix === "Regular") local.push(family);
        return face(local, suffix.startsWith("Bold") ? 700 : 400, {italic: suffix.endsWith("Italic")});
    });
}

function mono(key, short, label, faces = staticMono(label)) {
    // 西文宽度 0.6em × 91.667% ≈ 0.55em，与两个字符对应的 1.1em 中日文对齐。
    const primary = {alias: "HG Code Latin", faces: faces.map(f => ({...f, sizeAdjust: 91.667}))};
    return {key, short, label, primary};
}

const berkeley = ["BerkeleyMonoVF-Regular", "Berkeley Mono VF Regular"];

/** @satisfies {Record<string, Axis>} */
export const matrix = {
    zh: {label: "中文衬线字体", options: [
        chinese("sysong", "sy", "文鼎书苑宋"),
        chinese("fzzhuzi", "fz", "方正筑紫明朝", fzTsuku),
        chinese("fzzhuziold", "fo", "方正筑紫 A 老明朝", fzOld),
    ]},
    ja: {label: "日文衬线字体", options: [
        mincho("tsukumin", "tm", "筑紫明朝", tsuku, "FOT-TsukuMin Pr6N", fzTsuku),
        mincho("honmincho", "hm", "本明朝", hon, "Ro Hon Mincho Pr5N"),
    ]},
    en: {label: "英文衬线字体", options: [
        {key: "rogaramond", short: "rg", label: "RoGaramond", faces: garamondFaces, render: garamond, scale: lowercaseScale.default},
        {key: "newyork", short: "ny", label: "New York", faces: newYork, render: newYorkFaces, scale: 100},
    ]},
    ipa: {label: "国际音标（IPA）", options: scriptOptions("ipa", "i", ipa)},
    cyrillic: {label: "西里尔字母", options: scriptOptions("cyr", "c", cyrillic)},
    mono: {label: "代码字体", options: [
        mono("sourcecodepro", "scp", "Source Code Pro"),
        mono("jbmono", "jb", "JetBrains Mono"),
        mono("berkeleymonovf", "bm", "Berkeley Mono VF", [
            face(berkeley, [100, 900]),
            face(berkeley, [100, 900], {italic: true, variations: {slnt: -16}}),
        ]),
    ]},
    prose: {label: "全局字体", options: [
        {key: "sans", short: "s", label: "按站点（sans）", text: "sans", tail: "cjk",
            sc: code("SC", sansSC.faces), tc: code("TC", sansTC.faces), ja: code("JA", sansJA.faces)},
        {key: "serif", short: "r", label: "全局衬线（serif）", text: "reading", tail: "code-serif",
            sc: code("SC", songSC.faces), tc: code("TC", songTC.faces)},
    ]},
    italic: {label: "中日文斜体", options: [
        {key: "kai", short: "k", label: "楷体替代", useKai: true},
        {key: "native", short: "n", label: "原字体斜体", useKai: false},
    ]},
};
