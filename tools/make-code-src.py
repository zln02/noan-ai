"""make/code/star.* 를 make/code/code-src.js 로 담는다. 별 받기 코드를 고친 뒤 실행한다."""
import json
from pathlib import Path

CODE = Path(__file__).resolve().parent.parent / "make" / "code"
source = {name: (CODE / name).read_text(encoding="utf-8") for name in ("star.js", "star.py", "star.cpp")}
(CODE / "code-src.js").write_text(
    "/* make/code 의 파일을 글로 담은 것. tools/make-code-src.py 로 만든다. */\nwindow.STAR_SRC = "
    + json.dumps(source, ensure_ascii=False) + ";\n",
    encoding="utf-8",
)
