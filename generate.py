"""生成指定组合的 UserCSS，或重新生成已有样式。"""

import argparse
import sys
import time
from itertools import product
from typing import Optional

from usercss import ROOT, SOURCE, write_output
from usercss.fonts import CONFIG
from usercss.renderer import FontProfile, MatrixAxis, render


Selection = dict[str, FontProfile]


def choose(axes: tuple[MatrixAxis, ...]) -> Optional[Selection]:
    """返回所选组合，None 表示重新生成已有样式。"""
    menus = {}
    for axis in axes:
        options = {str(i): option for i, option in enumerate(axis.options, 1)}
        menus[axis.key] = options
        print(axis.label)
        for key, option in options.items():
            print(f"  [{key}] {option.label}")

    while True:
        answers = input(f"按顺序输入 {len(axes)} 个编号（可用空格分隔），或输入 r 重新生成已有样式 > ").split()
        if answers == ["r"]:
            return None
        if len(answers) == 1 and len(axes) > 1:
            answers = list(answers[0])
        if len(answers) != len(axes):
            print(f"需要 {len(axes)} 个编号，请重新输入整行。", file=sys.stderr)
            continue
        selected = {}
        for axis, answer in zip(axes, answers):
            options = menus[axis.key]
            if answer not in options:
                print(f"{axis.label}的编号应为 1–{len(options)}，请重新输入整行。", file=sys.stderr)
                break
            selected[axis.key] = options[answer]
        else:
            return selected


def filename(selected: Selection) -> str:
    stem = ".".join(selected[axis.key].short for axis in CONFIG.axes)
    return f"{stem}.gen.user.css"


def existing_selections() -> list[Selection]:
    # 直接比较目录中的实际名称，在大小写不敏感的文件系统上也要求完全一致。
    names = {p.name for p in ROOT.iterdir() if not p.is_symlink() and p.is_file()}
    keys = [axis.key for axis in CONFIG.axes]
    matches = []
    for options in product(*(axis.options for axis in CONFIG.axes)):
        selected = dict(zip(keys, options))
        if filename(selected) in names:
            matches.append(selected)
    return matches


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--list", action="store_true", help="列出字体选项，不生成文件")
    modes.add_argument("--refresh", action="store_true", help="只重新生成项目根目录中匹配当前矩阵的已有样式")
    for axis in CONFIG.axes:
        parser.add_argument(f"--{axis.key}", choices=[p.key for p in axis.options], help=axis.label)
    args = vars(parser.parse_args())
    listing = args.pop("list")
    refresh = args.pop("refresh")
    if (listing or refresh) and any(args.values()):
        parser.error("--list 或 --refresh 不能与字体选项同时使用")
    if listing:
        for axis in CONFIG.axes:
            print(f"--{axis.key}  {axis.label}")
            for option in axis.options:
                print(f"  {option.key:<20} {option.label}")
        return 0

    if refresh:
        selected = None
    elif any(args.values()):
        missing = [f"--{key}" for key, value in args.items() if value is None]
        if missing:
            parser.error("缺少参数：" + " ".join(missing))
        selected = {
            axis.key: next(p for p in axis.options if p.key == args[axis.key])
            for axis in CONFIG.axes
        }
    else:
        selected = choose(CONFIG.axes)

    selections = existing_selections() if selected is None else [selected]
    if not selections:
        print("项目根目录中没有匹配当前矩阵的已有样式。")
        return 0
    style = (SOURCE / "style.css").read_text(encoding="utf-8")
    timestamp = time.time_ns() // 1_000_000_000
    for selection in selections:
        target = ROOT / filename(selection)
        write_output(target, render(CONFIG, selection, style, timestamp=timestamp))
        print(f"已生成 {target}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (EOFError, KeyboardInterrupt):
        sys.exit("已取消。")
    except (OSError, ValueError) as exc:
        sys.exit(f"生成失败：{exc}")
