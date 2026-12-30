"""Typed font declarations and deterministic UserCSS serialization."""

from dataclasses import dataclass
from math import isfinite
import re
from typing import Optional, Union


@dataclass(frozen=True)
class FontFace:
    local: tuple[str, ...]
    weight: Union[int, tuple[int, int]] = 400
    italic: bool = False
    size_adjust: Optional[float] = None
    variations: tuple[tuple[str, float], ...] = ()


@dataclass(frozen=True)
class FontFamily:
    alias: str
    faces: tuple[FontFace, ...]
    ranges: tuple[str, ...] = ()


@dataclass(frozen=True)
class FontStack:
    family: FontFamily
    fallbacks: tuple[str, ...]


@dataclass(frozen=True)
class FontProfile:
    key: str
    label: str
    stack: FontStack


@dataclass(frozen=True)
class MatrixAxis:
    key: str
    label: str
    options: tuple[FontProfile, ...]


@dataclass(frozen=True)
class BuildConfig:
    version: str
    common: tuple[FontFamily, ...]
    axes: tuple[MatrixAxis, ...]

    def __post_init__(self):
        if not re.fullmatch(r"[0-9]+(?:\.[0-9]+)*", self.version):
            raise ValueError("版本号格式错误")
        validate_keys(tuple(axis.key for axis in self.axes), "矩阵维度")
        for axis in self.axes:
            validate_keys(tuple(item.key for item in axis.options), axis.label)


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
    for span in family.ranges:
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
        if family.ranges:
            fields.append("unicode-range: " + ", ".join(family.ranges))
        blocks.append("@font-face {\n    " + ";\n    ".join(fields) + ";\n}")
    return "\n".join(blocks)


def render(config: BuildConfig, selected: dict[str, FontProfile], style: str) -> str:
    if not style.strip() or selected.keys() != {axis.key for axis in config.axes}:
        raise ValueError("公共样式为空或矩阵选择不完整")
    used_axes = set(re.findall(r"var\(\s*--hg-font-([a-z0-9]+)\s*\)", style))
    if selected.keys() != used_axes:
        raise ValueError(f"样式与矩阵维度不一致：{sorted(selected.keys() ^ used_axes)}")
    families = list(config.common)
    variables = []
    for axis in config.axes:
        profile = selected[axis.key]
        if profile not in axis.options:
            raise ValueError(f"{axis.label} 选项无效")
        stack = profile.stack
        families.append(stack.family)
        names = (stack.family.alias, *stack.fallbacks)
        variables.append(f"    --hg-font-{axis.key}: {', '.join(map(quote, names))};")

    aliases = {family.alias for family in families}
    if len(aliases) != len(families):
        raise ValueError("存在重复的字体别名")
    root = ":root {\n" + "\n".join(variables) + "\n}"
    # Check project-owned references only. The stylesheet is emitted verbatim.
    css = root + "\n\n" + style
    refs = set(re.findall(r'"((?:HG |Hiragino User )[^"]+)"', css))
    if refs != aliases:
        raise ValueError(f"字体声明与引用不一致：{sorted(refs ^ aliases)}")
    defined = set(re.findall(r"(--hg-[\w-]+)\s*:", css))
    missing = set(re.findall(r"var\(\s*(--hg-[\w-]+)", css)) - defined
    if missing:
        raise ValueError(f"缺少 CSS 变量：{sorted(missing)}")

    header = f"""/* ==UserStyle==
@name         hiragino
@namespace    hiragino
@version      {config.version}
@preprocessor default
==/UserStyle== */"""
    return "\n\n".join([header, *map(render_family, families), css])
