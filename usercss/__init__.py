"""共享的源码目录和输出操作。"""

from pathlib import Path
from tempfile import TemporaryDirectory

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent


def write_output(target: Path, content: str) -> None:
    if target.is_symlink() or (target.exists() and not target.is_file()):
        raise ValueError(f"输出路径不是普通文件：{target}")
    # Use the destination filesystem, and close before replacing on Windows.
    with TemporaryDirectory(dir=target.parent) as directory:
        temp = Path(directory) / target.name
        temp.write_bytes(content.encode("utf-8"))
        temp.chmod(0o644)
        temp.replace(target)
