"""从字体矩阵中选择一种组合，生成一份 UserCSS。"""

import argparse
import sys
import time

from usercss import ROOT, SOURCE, write_output
from usercss.fonts import CONFIG
from usercss.renderer import FontProfile, MatrixAxis, render


def choose(axes: tuple[MatrixAxis, ...]) -> dict[str, FontProfile]:
    menus = {}
    for axis in axes:
        options = {str(i): option for i, option in enumerate(axis.options, 1)}
        menus[axis.key] = options
        print(axis.label)
        for key, option in options.items():
            print(f"  [{key}] {option.label}")

    while True:
        answers = input(f"按顺序输入 {len(axes)} 个编号（可用空格分隔）> ").split()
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


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--list", action="store_true", help="列出字体选项，不生成文件")
    for axis in CONFIG.axes:
        parser.add_argument(f"--{axis.key}", choices=[p.key for p in axis.options], help=axis.label)
    args = vars(parser.parse_args())
    listing = args.pop("list")
    if listing:
        if any(args.values()):
            parser.error("--list 不能与字体选项同时使用")
        for axis in CONFIG.axes:
            print(f"--{axis.key}  {axis.label}")
            for option in axis.options:
                print(f"  {option.key:<20} {option.label}")
        return 0

    if any(args.values()):
        missing = [f"--{key}" for key, value in args.items() if value is None]
        if missing:
            parser.error("缺少参数：" + " ".join(missing))
        selected = {
            axis.key: next(p for p in axis.options if p.key == args[axis.key])
            for axis in CONFIG.axes
        }
    else:
        selected = choose(CONFIG.axes)

    target = ROOT / f"{CONFIG.namespace(selected)}.generated.user.css"
    style = (SOURCE / "style.css").read_text(encoding="utf-8")
    timestamp = time.time_ns() // 1_000_000_000
    write_output(target, render(CONFIG, selected, style, timestamp=timestamp))
    print(f"已生成 {target}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (EOFError, KeyboardInterrupt):
        sys.exit("已取消。")
    except (OSError, ValueError) as exc:
        sys.exit(f"生成失败：{exc}")
