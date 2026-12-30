"""生成可离线切换字体组合的单页预览。"""

from dataclasses import replace
from html import escape
import sys

from usercss import ROOT, SOURCE, write_output
from usercss.fonts import CONFIG
from usercss.renderer import BuildConfig, quote, render_family


def preview(config: BuildConfig, style: str, template: str) -> str:
    css = [render_family(family) for family in config.common]
    controls = []
    for axis in config.axes:
        controls.append(f"<fieldset><legend>{escape(axis.label)}</legend>")
        for index, option in enumerate(axis.options):
            key = f"{axis.key}-{option.key}"
            checked = " checked" if index == 0 else ""
            controls.append(
                f'<label><input type="radio" id="{key}" name="{axis.key}" '
                f'value="{option.key}"{checked}><span>{escape(option.label)}</span></label>'
            )
            # 多个组合共存时，必须隔离同名的 @font-face。
            stack = option.stack
            family = replace(stack.family, alias=f"{stack.family.alias} {key}")
            css.append(render_family(family))
            names = ", ".join(map(quote, (family.alias, *stack.fallbacks)))
            css.append(f":root:has(#{key}:checked) {{ --hg-font-{axis.key}: {names}; }}")
        controls.append("</fieldset>")

    css.append(style)
    if any("</style" in rule.lower() for rule in css):
        raise ValueError("样式包含 HTML 结束标签")
    for marker, lines in (("<!-- controls -->", controls), ("/* fonts */", css)):
        if template.count(marker) != 1:
            raise ValueError(f"预览模板需要一个 {marker}")
        template = template.replace(marker, "\n".join(lines))
    return template


def main() -> None:
    template = (SOURCE / "preview.template.html").read_text(encoding="utf-8")
    style = (SOURCE / "style.css").read_text(encoding="utf-8")
    target = ROOT / "preview.html"
    write_output(target, preview(CONFIG, style, template))
    print(f"已生成 {target}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as exc:
        sys.exit(f"生成失败：{exc}")
