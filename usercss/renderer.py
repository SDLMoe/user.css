"""Typed font declarations and deterministic UserCSS serialization."""

from dataclasses import dataclass, replace
from math import isfinite
import re
from typing import Optional, Union

Weight = Union[int, tuple[int, int]]


@dataclass(frozen=True)
class FontFace:
    local: tuple[str, ...]
    weight: Weight = 400
    italic: bool = False
    size_adjust: Optional[float] = None
    variations: tuple[tuple[str, float], ...] = ()
    ranges: tuple[str, ...] = ()


@dataclass(frozen=True)
class FontFamily:
    alias: str
    faces: tuple[FontFace, ...]
    ranges: tuple[str, ...] = ()
    kai_faces: tuple[FontFace, ...] = ()


@dataclass(frozen=True)
class FontStack:
    family: FontFamily
    fallbacks: tuple[str, ...]


@dataclass(frozen=True)
class MinchoPair:
    for_zh: FontFamily
    for_ja: FontFamily


@dataclass(frozen=True)
class MinchoStack(FontStack):
    code: FontFamily
    paired: Optional[MinchoPair] = None
    paired_code: Optional[MinchoPair] = None


@dataclass(frozen=True)
class ChineseStack:
    primary: Optional[FontFamily] = None  # None uses the regional SYSong faces directly.
    code: Optional[FontFamily] = None


@dataclass(frozen=True)
class ProseStack:
    text: str
    code_fallback: str
    sc: FontFamily
    tc: FontFamily
    ja: Optional[FontFamily] = None  # Without a fixed face, follow the selected Mincho.


@dataclass(frozen=True)
class ItalicMode:
    use_kai: bool


@dataclass(frozen=True)
class FontProfile:
    key: str
    short: str
    label: str
    stack: Union[FontStack, ChineseStack, ProseStack, ItalicMode]


@dataclass(frozen=True)
class MatrixAxis:
    key: str
    label: str
    options: tuple[FontProfile, ...]


@dataclass(frozen=True)
class BuildConfig:
    common: tuple[FontFamily, ...]
    axes: tuple[MatrixAxis, ...]

    def __post_init__(self):
        validate_keys(tuple(axis.key for axis in self.axes), "矩阵维度")
        for axis in self.axes:
            validate_keys(tuple(item.key for item in axis.options), axis.label)
            validate_keys(tuple(item.short for item in axis.options), axis.label + "文件短码")
            for item in axis.options:
                if not item.label.strip() or not item.label.isprintable() or "*/" in item.label:
                    raise ValueError(f"{axis.label} 选项名称无效：{item.key}")

    def namespace(self, selected: dict[str, FontProfile]) -> str:
        return ".".join(selected[axis.key].key for axis in self.axes)


def validate_keys(keys: tuple[str, ...], label: str) -> None:
    if not keys or len(set(keys)) != len(keys):
        raise ValueError(f"{label} 缺少选项或存在重复键")
    for key in keys:
        if not re.fullmatch("[a-z][a-z0-9]*", key) or key in ("list", "help", "default"):
            raise ValueError(f"{label} 中的键无效：{key}")


def quote(name: str) -> str:
    if not name.strip() or not name.isprintable() or "*/" in name:
        raise ValueError(f"无效字体名称：{name!r}")
    return '"' + name.replace('\\', '\\\\').replace('"', '\\"') + '"'


def render_family(family: FontFamily) -> str:
    name = quote(family.alias)
    if not family.faces:
        raise ValueError(f"{name} 没有字面")
    for span in (*family.ranges, *(r for face in family.faces for r in face.ranges)):
        match = re.fullmatch(r"U\+([0-9A-F]{1,6})(?:-([0-9A-F]{1,6}))?", span)
        if not match or not int(match[1], 16) <= int(match[2] or match[1], 16) <= 0x10FFFF:
            raise ValueError(f"{name} 字符范围无效：{span}")

    intervals = {False: [], True: []}
    blocks = []
    for face in family.faces:
        lo, hi = (face.weight, face.weight) if isinstance(face.weight, int) else face.weight
        if not 1 <= lo <= hi <= 1000:
            raise ValueError(f"{name} 字重越界：{lo}–{hi}")
        used = intervals[face.italic]
        if any(lo <= end and hi >= start for start, end in used):
            raise ValueError(f"{name} 字重重叠：{lo}–{hi}")
        used.append((lo, hi))
        if not face.local:
            raise ValueError(f"{name} 缺少本地字体名称")

        fields = [f"font-family: {name}"]
        if face.italic:
            fields.append("font-style: italic")
        fields.append(f"font-weight: {lo}" if lo == hi else f"font-weight: {lo} {hi}")
        if face.size_adjust is not None:
            if not isfinite(face.size_adjust) or face.size_adjust <= 0:
                raise ValueError(f"{name} 缩放比例无效")
            fields.append(f"size-adjust: {face.size_adjust}%")
        if face.variations:
            settings = []
            for tag, value in face.variations:
                if not re.fullmatch("[a-zA-Z0-9]{4}", tag) or not isfinite(value):
                    raise ValueError(f"{name} 可变轴无效：{tag}")
                settings.append(f'{quote(tag)} {value}')
            fields.append("font-variation-settings: " + ", ".join(settings))
        fields.append("src: " + ", ".join(f"local({quote(x)})" for x in face.local))
        ranges = face.ranges or family.ranges
        if ranges:
            fields.append("unicode-range: " + ", ".join(ranges))
        blocks.append("@font-face {\n    " + ";\n    ".join(fields) + ";\n}")
    return "\n".join(blocks)


def profile_css(axis: str, profile: FontProfile, *, preview: bool = False,
                serif_code: bool = True) -> tuple[list[FontFamily], str]:
    """Build a single selection. Preview scopes each choice to its own radio button."""
    key = f"{axis}-{profile.key}"
    root = f":root:has(#{key}:checked)" if preview else ":root"
    families = []

    def register(family: FontFamily) -> str:
        if preview:
            family = replace(family, alias=f"{family.alias} {key}")
        families.append(family)
        return quote(family.alias)

    stack = profile.stack
    if isinstance(stack, ItalicMode):
        return [], ""
    if isinstance(stack, FontStack):
        names = ", ".join([register(stack.family), *map(quote, stack.fallbacks)])
        declarations = []
        if isinstance(stack, MinchoStack):
            # Keep the two directions independent: Chinese must not loop back to Founder.
            def mincho_chain(base: str, paired: Optional[MinchoPair], prefix: str) -> str:
                japanese = register(paired.for_zh) + ", " + base if paired else base
                fallback = japanese + "," if paired else ""
                declarations.append(f"--hg-{prefix}ja-base: {japanese};")
                declarations.append(f"--hg-{prefix}zh-fallback: {fallback};")
                return base + ", " + register(paired.for_ja) if paired else base

            names = mincho_chain(names, stack.paired, "")
            if serif_code:
                code = mincho_chain(register(stack.code), stack.paired_code, "code-")
                declarations.append(f"--hg-code-mincho: {code};")
        declarations.append(f"--hg-font-{axis}: {names};")
        return families, root + " { " + " ".join(declarations) + " }"

    if isinstance(stack, ChineseStack):
        # With no language, insert Japanese after the first Chinese family.
        # SYSong itself is first when no Founder family is selected.
        def chinese_chain(family: Optional[FontFamily], prefix: str, name: str) -> list[str]:
            primary = register(family) if family else ""
            japanese = f"var(--hg-{prefix}ja-base)"
            normal = f"{primary}, var(--hg-{prefix}zh-fallback)" if family else ""
            before = f"{primary}, {japanese}," if family else ""
            after = "" if family else f", {japanese}"
            return [f"--hg-{name}: {normal};", f"--hg-{prefix}auto-before: {before};",
                    f"--hg-{prefix}auto-after: {after};"]

        declarations = chinese_chain(stack.primary, "", f"font-{axis}")
        if serif_code:
            declarations.extend(chinese_chain(stack.code, "code-", f"code-{axis}"))
        return families, root + " { " + " ".join(declarations) + " }"

    # Re-evaluate inherited font variables at each language and heading boundary.
    sc, tc = register(stack.sc), register(stack.tc)
    auto = sc
    if stack.ja is None:
        auto = f"var(--hg-code-auto-before) {sc} var(--hg-code-auto-after)"
        sc, tc = "var(--hg-code-zh) " + sc, "var(--hg-code-zh) " + tc
    ja = register(stack.ja) if stack.ja else "var(--hg-code-mincho)"
    return families, f"""{root} {{
    --hg-code-sc: {sc};
    --hg-code-auto: {auto};
    --hg-code-tc: {tc};
    --hg-code-ja: {ja};
}}
{root}, {root} :where([lang], h1, h2, h3, h4, h5, h6) {{
    --hg-font-{axis}: var(--hg-{stack.text});
    --hg-font-italic-spacing: var(--hg-{stack.text}-italic-spacing);
    --hg-code-tail: var(--hg-{stack.code_fallback});
}}"""


def render(config: BuildConfig, selected: dict[str, FontProfile], style: str, *, timestamp: int) -> str:
    if type(timestamp) is not int or timestamp < 0:
        raise ValueError("生成时间必须是非负整数秒")
    if not style.strip() or selected.keys() != {axis.key for axis in config.axes}:
        raise ValueError("公共样式为空或矩阵选择不完整")
    used_axes = set(re.findall(r"var\(\s*--hg-font-([a-z0-9]+)\s*\)", style))
    font_axes = {key for key, p in selected.items() if not isinstance(p.stack, ItalicMode)}
    if font_axes != used_axes:
        raise ValueError(f"样式与矩阵维度不一致：{sorted(font_axes ^ used_axes)}")
    families = list(config.common)
    variables = []
    use_kai = False
    serif_code = any(isinstance(p.stack, ProseStack) and p.stack.ja is None for p in selected.values())
    for axis in config.axes:
        profile = selected[axis.key]
        if profile not in axis.options:
            raise ValueError(f"{axis.label} 选项无效")
        faces, rules = profile_css(axis.key, profile, serif_code=serif_code)
        families.extend(faces)
        if rules:
            variables.append(rules)
        if isinstance(profile.stack, ItalicMode) and profile.stack.use_kai:
            use_kai = True

    if use_kai:
        families = [replace(f, faces=f.faces + f.kai_faces) if f.kai_faces else f for f in families]

    aliases = {family.alias for family in families}
    if len(aliases) != len(families):
        raise ValueError("存在重复的字体别名")
    root = "\n".join(variables)
    # Check project-owned references only. The stylesheet is emitted verbatim.
    css = root + "\n\n" + style
    refs = set(re.findall(r'"((?:HG |Hiragino User )[^"]+)"', css))
    if refs != aliases:
        raise ValueError(f"字体声明与引用不一致：{sorted(refs ^ aliases)}")
    defined = set(re.findall(r"(--hg-[\w-]+)\s*:", css))
    missing = set(re.findall(r"var\(\s*(--hg-[\w-]+)", css)) - defined
    if missing:
        raise ValueError(f"缺少 CSS 变量：{sorted(missing)}")

    name = " · ".join(selected[axis.key].label for axis in config.axes)
    header = f"""/* ==UserStyle==
@name         {name}
@namespace    {config.namespace(selected)}
@version      {timestamp}
@preprocessor default
==/UserStyle== */"""
    return "\n\n".join([header, *map(render_family, families), css])
