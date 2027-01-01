"""Local fonts and the ordered build matrix."""

from dataclasses import replace
from typing import Optional

from .renderer import (
    BuildConfig, ChineseStack, FontFace, FontFamily, FontProfile, FontStack, ItalicMode, MatrixAxis, MinchoPair, MinchoStack, ProseStack, Weight,
)

# Exclude ASCII digits, spaces and punctuation from all three emoji faces.
EMOJI = (
    "U+200D", "U+231A-231B", "U+23E9-23EC", "U+23F0", "U+23F3", "U+25FD-25FE",
    "U+2600-27BF", "U+2B1B-2B1C", "U+2B50", "U+2B55", "U+FE0F",
    "U+1F000-1FAFF", "U+E0020-E007F",
)
CJK = (
    "U+2E80-9FFF", "U+F900-FAFF", "U+FE10-FE1F",
    "U+FE30-FE4F", "U+FF01-FF60", "U+FFE0-FFE6", "U+20000-323AF",
)
WIDE = ("U+FF10-FF19", "U+FF21-FF3A", "U+FF41-FF5A")
# Book 和 Book Italic 都支持的扩展拉丁字母和连字，供中日文混排与西文共用。
LATIN_LETTERS = (
    "U+00AA", "U+00BA", "U+00C0-00D6", "U+00D8-00F6", "U+00F8-00FF",
    "U+0106-0107", "U+010C-010D", "U+0111", "U+011E-011F", "U+0130-0131",
    "U+0141-0142", "U+0152-0153", "U+015E-0161", "U+0178", "U+017D-017E",
    "U+0192", "U+FB00-FB04",
)
# 中日文与西文共用的比例宽度符号，保留各语言自己的引号和标点。
LATIN_SYMBOLS = (
    "U+00B1", "U+00D7", "U+00F7", "U+2212", "U+2248", "U+2260", "U+2264-2265",  # ± × ÷ − ≈ ≠ ≤ ≥
    "U+00B2-00B3", "U+00B9", "U+00BC-00BE", "U+2044",  # ² ³ ¹ ¼ ½ ¾ ⁄
    "U+00A2-00A5", "U+20AC",  # ¢ £ ¤ ¥ €
    "U+00B0", "U+00B5", "U+2030", "U+2032-2033",  # ° µ ‰ ′ ″
    "U+00A9", "U+00AE", "U+2122",  # © ® ™
)
LATIN = ("U+0021-007E", *LATIN_LETTERS, *LATIN_SYMBOLS)
LATIN_LOWER = (
    "U+0061-007A", "U+00DF-00F6", "U+00F8-00FF", "U+0107", "U+010D",
    "U+0111", "U+011F", "U+0131", "U+0142", "U+0153", "U+015F", "U+0161",
    "U+017E", "U+0192", "U+FB00-FB04",
)
WESTERN = (
    *LATIN, "U+0020", "U+00A1", "U+00A6-00A8", "U+00AB", "U+00AD", "U+00AF",
    "U+00B4", "U+00B6-00B8", "U+00BB", "U+00BF", "U+02BC",
    "U+02C6-02C7", "U+02C9", "U+02D8-02DD",
    "U+2011-2015", "U+2018-201A", "U+201C-201E", "U+2020-2022", "U+2026",
    "U+2039-203A", "U+203E",
)


# 将直立的教材字面映射为斜体，仅匹配中日文字符。
KAI = (FontFace(("FZJCGFKTK--GBK1-0", "FZJiaoCai GuiFanKai"), italic=True, ranges=CJK),)
KYOKASHO = tuple(
    FontFace((f"KyokaICAPro-{name}", f"A-OTF Kyoukasho ICA Pro {name[0]}"),
             weight, italic=True, ranges=CJK)
    for name, weight in (("Light", (1, 300)), ("Regular", (301, 599)), ("Medium", (600, 1000)))
)


def hiragino(region: str, weights: tuple[int, ...]) -> FontFamily:
    faces = []
    for index in weights:
        if region == "JA":
            names = (f"HiraKakuStdN-W{index}", f"HiraginoSans-W{index}", f"Hiragino Sans W{index}")
            if index in (3, 6):
                names = (f"HiraginoSansPr6N-W{index}", *names)
        else:
            suffix = {"SC": "GB Std", "TC": "TC"}[region]
            names = (f"HiraginoSans{suffix.replace(' ', '')}-W{index}", f"Hiragino Sans {suffix} W{index}")
        faces.append(FontFace(names, (index + 1) * 100))
    return FontFamily(f"HG Sans {region}", tuple(faces), kai_faces=KYOKASHO if region == "JA" else KAI)


SANS = {
    "SC": hiragino("SC", tuple(range(7))),
    "TC": hiragino("TC", (3, 6)),
    "JA": hiragino("JA", tuple(range(10))),
}

# Western monospace width: 0.6em × 91.667% ≈ 0.55em. CJK width: 1.1em.
CODE_SCALE = 91.667

# 衬线正文的 CSS 400 使用哪一档字面。500 同时启用 RoGaramond Book Medium。
BODY_WEIGHT = 500


def body_family(family: FontFamily) -> FontFamily:
    """仅替换正文常规字面，代码始终从原始字体构建。"""
    if BODY_WEIGHT not in range(300, 901, 100):
        raise ValueError("BODY_WEIGHT 应为 300 到 900 之间的整百字重")
    if BODY_WEIGHT == 400:
        return family

    # 字面按字重递增排列。缺档时沿用上一档，两端取最近的可用字面。
    target = family.faces[0]
    for face in family.faces:
        start = face.weight if isinstance(face.weight, int) else face.weight[0]
        if start > BODY_WEIGHT:
            break
        target = face
    faces = tuple(replace(target, weight=400) if f.weight == 400 else f for f in family.faces)
    # 书苑宋从 400 起步，保留原来的细字重回退。
    if family.faces[0].weight == 400 and target != family.faces[0]:
        faces = (replace(family.faces[0], weight=(100, 399)), *faces)
    return replace(family, faces=faces)


def song(region: str, role: str, family: str) -> FontFamily:
    weights = ((400, "MD"), ((500, 600), "DB"), (700, "BD"), (800, "EB"), (900, "HV"))
    ps = family.replace(" ", "")
    return FontFamily(f"HG Serif {region} {role}", tuple(
        FontFace((f"{ps}-{suffix}", f"{family} {suffix}"), weight)
        for weight, suffix in weights
    ), kai_faces=KAI)


def tsuku_faces(medium_end: int, demi: int) -> tuple[FontFace, ...]:
    return tuple(
        FontFace((f"TsukuMinPr6N-{suffix}",), weight)
        for weight, suffix in ((300, "L"), (400, "R"), ((500, medium_end), "M"), (demi, "D"))
    )


TSUKU = tsuku_faces(600, 700)
# 中文缺字时 600 用原生 D。重字面未安装时也用 D，避免浏览器合成过粗。
TSUKU_FOR_ZH = FontFamily("HG Serif ZH Tsuku", tsuku_faces(599, 600) + tuple(
    FontFace((f"TsukuMinZH-{suffix}", f"TsukuMin ZH {suffix}", "TsukuMinPr6N-D"), weight)
    for weight, suffix in ((700, "B"), (800, "E"), (900, "H"))
), kai_faces=KYOKASHO)
HON = tuple(
    FontFace((f"RoHMincho{suffix}",), weight)
    for weight, suffix in (
        (300, "Pro-Lt"), (400, "Pr5N-Book"), ((500, 600), "Pro-Md"),
        (700, "Std-Bd"), (800, "Std-XB"), (900, "Std-UB"),
    )
)

def code_family(region: str, family: FontFamily) -> FontFamily:
    faces = tuple(replace(face, size_adjust=110) for face in family.faces)
    return FontFamily(f"HG Code {region}", faces, CJK)


SONG_SC = song("SC", "Text", "AR SYSongG30 Text H32")
SONG_TC = song("TC", "Text", "AR SYSongU30 Text H32")

TIMES = ("TimesNewRomanPSMT", "Times New Roman")
TIMES_ITALIC = ("TimesNewRomanPS-ItalicMT", "Times New Roman Italic")
CYRILLIC = ("U+0400-04FF",)
# Ŋ ŋ、IPA 扩展区、主次重音和长短音标记。
IPA = ("U+014A-014B", "U+0250-02AF", "U+02C8", "U+02CC", "U+02D0-02D1")

# RoGaramond 小写字大小缩放
GARAMOND_LOWER_SCALE = 107

BOOK = ("RoGaramond-Book", "RoGaramond Book")
BOOK_ITALIC = ("RoGaramond-BookItalic", "RoGaramond Book Italic")
BOOK_MEDIUM = ("RoGaramond-BookMedium", "RoGaramond Book Medium")
BOOK_MEDIUM_ITALIC = ("RoGaramond-BookMediumItalic", "RoGaramond Book Medium Italic")


def garamond_faces(*, lower: bool = False) -> tuple[FontFace, ...]:
    faces = []
    for italic, book, medium, fallback in (
        (False, BOOK, BOOK_MEDIUM, TIMES),
        (True, BOOK_ITALIC, BOOK_MEDIUM_ITALIC, TIMES_ITALIC),
    ):
        # 小写缩放仅用于 RoGaramond。缺字时由后续未缩放的字面接管。
        regular = FontFace(book if lower else book + fallback, italic=italic,
                           size_adjust=GARAMOND_LOWER_SCALE if lower else None)
        if BODY_WEIGHT == 500:
            # 600 起仍由 Book 合成粗体，避免在 Medium 上再次加粗。
            faces.extend((
                replace(regular, weight=(1, 399)),
                replace(regular, weight=(400, 500), local=medium + regular.local),
                replace(regular, weight=(501, 599)),
            ))
        else:
            faces.append(regular)
    return tuple(faces)


GARAMOND = garamond_faces()

COMMON = (
    FontFamily("Hiragino User Twemoji", (FontFace(("Twemoji Mozilla", "TwemojiMozilla")),), EMOJI),
    FontFamily("Hiragino User Apple Emoji", (FontFace(("Apple Color Emoji", "AppleColorEmoji")),), EMOJI),
    FontFamily("Hiragino User Segoe Emoji", (FontFace(("Segoe UI Emoji", "SegoeUIEmoji")),), EMOJI),
    *SANS.values(),
    FontFamily("HG Serif Wide", TSUKU, WIDE),
    FontFamily("HG Serif Lower", garamond_faces(lower=True), LATIN_LOWER),
    FontFamily("HG Serif Latin", GARAMOND, LATIN),
    FontFamily("HG Serif Western", GARAMOND, WESTERN),
    FontFamily("HG Cyrillic Georgia", (
        FontFace(("Georgia",)),
        FontFace(("Georgia-Italic", "Georgia Italic"), italic=True),
        FontFace(("Georgia-Bold", "Georgia Bold"), 700),
        FontFace(("Georgia-BoldItalic", "Georgia Bold Italic"), 700, italic=True),
    ), CYRILLIC),
    FontFamily("HG Serif Times", (
        FontFace(TIMES),
        FontFace(TIMES_ITALIC, italic=True),
        FontFace(("TimesNewRomanPS-BoldMT", "Times New Roman Bold"), 700),
        FontFace(("TimesNewRomanPS-BoldItalicMT", "Times New Roman Bold Italic"), 700, italic=True),
    ), (*IPA, *CYRILLIC)),
    body_family(SONG_SC),
    song("SC", "H16", "AR SYSongGB Display H16"),
    song("SC", "H32", "AR SYSongGB Display H32"),
    body_family(SONG_TC),
    song("TC", "H16", "AR SYSongB5HK Display H16"),
    song("TC", "H32", "AR SYSongB5HK Display H32"),
)


def mono(key: str, short: str, family: str, faces: tuple[FontFace, ...]) -> FontProfile:
    scaled = tuple(replace(face, size_adjust=CODE_SCALE) for face in faces)
    return FontProfile(key, short, family, FontStack(FontFamily("HG Code Latin", scaled), (family, "Consolas")))


def static_mono(key: str, short: str, family: str) -> FontProfile:
    faces = []
    for suffix, weight, italic in (
        ("Regular", 400, False), ("Italic", 400, True),
        ("Bold", 700, False), ("Bold Italic", 700, True),
    ):
        names = ((family + "-" + suffix).replace(" ", ""), f"{family} {suffix}")
        if suffix == "Regular":
            names += (family,)
        faces.append(FontFace(names, weight, italic))
    return mono(key, short, family, tuple(faces))


def mincho(key: str, short: str, label: str, faces: tuple[FontFace, ...], fallback: str,
           *, paired: Optional[MinchoPair] = None) -> FontProfile:
    family = FontFamily("HG Serif JA", faces, kai_faces=KYOKASHO)
    paired_code = MinchoPair(
        code_family("ZH Tsuku", paired.for_zh), code_family("JA Founder", paired.for_ja)
    ) if paired else None
    paired_body = MinchoPair(body_family(paired.for_zh), body_family(paired.for_ja)) if paired else None
    stack = MinchoStack(body_family(family), (fallback,), code_family("Mincho", family),
                        paired_body, paired_code)
    return FontProfile(key, short, label, stack)


def founder(ps: str, family: str, weights: tuple[tuple[Weight, str], ...]) -> FontFamily:
    faces = tuple(
        FontFace((f"FZFW-{ps}-{suffix}--GB1-0", f"FZFW {family} {suffix}"), weight)
        for weight, suffix in weights
    )
    return FontFamily("HG Serif ZH", faces, kai_faces=KAI)


def chinese(primary: FontFamily) -> ChineseStack:
    return ChineseStack(body_family(primary), code_family("ZH", primary))


FZ_TSUKU = founder("ZhuZiMinchoS", "ZhuZi MinchoS", (
    (300, "L"), (400, "R"), (500, "M"), (600, "D"), (700, "B"), (800, "E"), (900, "H"),
))
FZ_OLD = founder("ZhuZiAOldMin", "ZhuZi A Old Mincho", (
    (300, "L"), (400, "R"), ((500, 600), "M"), (700, "D"), (800, "B"), (900, "E"),
))
BERKELEY = ("BerkeleyMonoVF-Regular", "Berkeley Mono VF Regular")
MATRIX = (
    MatrixAxis("zh", "中文衬线字体", (
        FontProfile("sysong", "sy", "文鼎书苑宋", ChineseStack()),
        FontProfile("fzzhuzi", "fz", "方正筑紫明朝", chinese(FZ_TSUKU)),
        FontProfile("fzzhuziold", "fo", "方正筑紫 A 老明朝", chinese(FZ_OLD)),
    )),
    MatrixAxis("ja", "日文衬线字体", (
        mincho("tsukumin", "tm", "筑紫明朝", TSUKU, "FOT-TsukuMin Pr6N", paired=MinchoPair(
            TSUKU_FOR_ZH, replace(FZ_TSUKU, alias="HG Serif JA Founder", kai_faces=()),
        )),
        mincho("honmincho", "hm", "本明朝", HON, "Ro Hon Mincho Pr5N"),
    )),
    MatrixAxis("mono", "代码字体", (
        static_mono("sourcecodepro", "scp", "Source Code Pro"),
        static_mono("jbmono", "jb", "JetBrains Mono"),
        mono("berkeleymonovf", "bm", "Berkeley Mono VF", (
            FontFace(BERKELEY, (100, 900)),
            FontFace(BERKELEY, (100, 900), italic=True, variations=(("slnt", -16),)),
        )),
    )),
    MatrixAxis("prose", "全局字体", (
        FontProfile("sans", "s", "按站点（sans）", ProseStack(
            "sans", "cjk", code_family("SC", SANS["SC"]), code_family("TC", SANS["TC"]),
            code_family("JA", SANS["JA"]),
        )),
        FontProfile("serif", "r", "全局衬线（serif）", ProseStack(
            "reading", "code-serif", code_family("SC", SONG_SC), code_family("TC", SONG_TC),
        )),
    )),
    MatrixAxis("italic", "中日文斜体", (
        FontProfile("kai", "k", "楷体替代", ItalicMode(True)),
        FontProfile("native", "n", "原字体斜体", ItalicMode(False)),
    )),
)

CONFIG = BuildConfig(common=COMMON, axes=MATRIX)
