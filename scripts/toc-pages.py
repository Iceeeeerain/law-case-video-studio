# -*- coding: utf-8 -*-
"""从 PDF 文本中定位 Markdown 标题的正文页码，生成目录页码表。
用法：zcode-python scripts/toc-pages.py docs/x.md out/doc.txt out/toc-map.json
"""
import json
import re
import sys
from pathlib import Path


def norm(s):
    return re.sub(r"[\s\u3000·．.…]+", "", s)


def main():
    md = Path(sys.argv[1]).read_text(encoding="utf-8")
    txt = Path(sys.argv[2]).read_text(encoding="utf-8", errors="replace")
    out = Path(sys.argv[3])

    headings = []
    for line in md.splitlines():
        if line.startswith("## "):
            headings.append((2, line[3:].strip()))
        elif line.startswith("# "):
            headings.append((1, line[2:].strip()))

    pages = [norm(p) for p in txt.split("\f")]
    # 正文起始页：第一段正文的独有句子（导航页只有标题，不含正文段落）
    body_start = None
    for i, p in enumerate(pages):
        if "这是一份配合课堂视频使用的" in p:
            body_start = i
            break
    if body_start is None:
        raise SystemExit("未找到正文起始页")

    toc = {}
    missing = []
    for level, h in headings:
        key = norm(h)
        probe = key[:12]
        found = None
        for i in range(body_start, len(pages)):
            if probe and probe in pages[i]:
                found = i
                break
        if found is None:
            missing.append(h)
        else:
            toc[h] = found - body_start + 1

    out.write_text(json.dumps(toc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"body_start_pdf_page={body_start+1}  headings={len(headings)}  mapped={len(toc)}  missing={len(missing)}")
    for m in missing:
        print("  missing:", m)


if __name__ == "__main__":
    main()
