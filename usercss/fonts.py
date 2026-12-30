"""Local fonts and the ordered build matrix."""

from dataclasses import replace

from .renderer import BuildConfig, FontFace, FontFamily, FontProfile, FontStack, MatrixAxis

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
LATIN = ("U+0021-007E",)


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
    return FontFamily(f"HG Sans {region}", tuple(faces))


SANS = {
    "SC": hiragino("SC", tuple(range(7))),
    "TC": hiragino("TC", (3, 6)),
    "JA": hiragino("JA", tuple(range(10))),
}

# Western monospace width: 0.6em × 91.667% ≈ 0.55em. CJK width: 1.1em.
CODE_SCALE = 91.667


def song(region: str, role: str, family: str) -> FontFamily:
    weights = ((400, "MD"), ((500, 600), "DB"), (700, "BD"), (800, "EB"), (900, "HV"))
    ps = family.replace(" ", "")
    return FontFamily(f"HG Serif {region} {role}", tuple(
        FontFace((f"{ps}-{suffix}", f"{family} {suffix}"), weight)
        for weight, suffix in weights
    ))


TSUKU = tuple(
    FontFace((f"TsukuMinPr6N-{suffix}",), weight)
    for weight, suffix in ((300, "L"), (400, "R"), ((500, 600), "M"), (700, "D"))
)
HON = tuple(
    FontFace((f"RoHMincho{suffix}",), weight)
    for weight, suffix in (
        (300, "Pro-Lt"), (400, "Pr5N-Book"), ((500, 600), "Pro-Md"),
        (700, "Std-Bd"), (800, "Std-XB"), (900, "Std-UB"),
    )
)

COMMON = (
    FontFamily("Hiragino User Twemoji", (FontFace(("Twemoji Mozilla", "TwemojiMozilla")),), EMOJI),
    FontFamily("Hiragino User Apple Emoji", (FontFace(("Apple Color Emoji", "AppleColorEmoji")),), EMOJI),
    FontFamily("Hiragino User Segoe Emoji", (FontFace(("Segoe UI Emoji", "SegoeUIEmoji")),), EMOJI),
    *SANS.values(),
    *(FontFamily(f"HG Code {region}", tuple(replace(f, size_adjust=110) for f in family.faces), CJK)
      for region, family in SANS.items()),
    FontFamily("HG Serif Wide", TSUKU, WIDE),
    FontFamily("HG Serif Latin", (
        # 仅声明常规字重，让浏览器分别从正体和斜体合成粗体。
        FontFace(("RoGaramond-Book", "RoGaramond Book", "Georgia"), 400),
        FontFace(("RoGaramond-BookItalic", "RoGaramond Book Italic", "Georgia-Italic", "Georgia Italic"),
                 400, italic=True),
    ), LATIN),
    song("SC", "Text", "AR SYSongG30 Text H32"),
    song("SC", "H16", "AR SYSongGB Display H16"),
    song("SC", "H32", "AR SYSongGB Display H32"),
    song("TC", "Text", "AR SYSongU30 Text H32"),
    song("TC", "H16", "AR SYSongB5HK Display H16"),
    song("TC", "H32", "AR SYSongB5HK Display H32"),
)


def mono(key: str, family: str, faces: tuple[FontFace, ...]) -> FontProfile:
    scaled = tuple(replace(face, size_adjust=CODE_SCALE) for face in faces)
    return FontProfile(key, family, FontStack(FontFamily("HG Code Latin", scaled), (family, "Consolas")))


def static_mono(key: str, family: str) -> FontProfile:
    faces = []
    for suffix, weight, italic in (
        ("Regular", 400, False), ("Italic", 400, True),
        ("Bold", 700, False), ("Bold Italic", 700, True),
    ):
        names = ((family + "-" + suffix).replace(" ", ""), f"{family} {suffix}")
        if suffix == "Regular":
            names += (family,)
        faces.append(FontFace(names, weight, italic))
    return mono(key, family, tuple(faces))


BERKELEY = ("BerkeleyMonoVF-Regular", "Berkeley Mono VF Regular")
MATRIX = (
    MatrixAxis("ja", "日文衬线字体", (
        FontProfile("tsukumin", "筑紫明朝", FontStack(FontFamily("HG Serif JA", TSUKU), ("FOT-TsukuMin Pr6N",))),
        FontProfile("honmincho", "本明朝", FontStack(FontFamily("HG Serif JA", HON), ("Ro Hon Mincho Pr5N",))),
    )),
    MatrixAxis("mono", "代码字体", (
        static_mono("sourcecodepro", "Source Code Pro"),
        static_mono("jbmono", "JetBrains Mono"),
        mono("berkeleymonovf", "Berkeley Mono VF", (
            FontFace(BERKELEY, (100, 900)),
            FontFace(BERKELEY, (100, 900), italic=True, variations=(("slnt", -16),)),
        )),
    )),
)

CONFIG = BuildConfig(version="2.0.2", common=COMMON, axes=MATRIX)
