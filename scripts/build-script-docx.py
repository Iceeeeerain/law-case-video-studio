# -*- coding: utf-8 -*-
"""把 Markdown 讲稿渲染成排版良好的 DOCX（A4 · 中文 · 封面 · 目录 · 表格 · 提示框 · 页码）。
用法：zcode-python scripts/build-script-docx.py docs/xxx.md out/xxx.docx [toc-map.json]
"""
import json
import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

NAVY = "1C2436"
GOLD = "B08A2E"
GOLD_LIGHT = "F7F1E1"
INK = "1F2430"
SUB = "5B6579"
LINE = "D9DEE7"

TAG_STYLE = {
    "法条": ("2F5D8A", "EEF3F8", "2F5D8A"),
    "易错": ("B4442E", "FBEFEC", "B4442E"),
    "暂停·讲解": ("8A6A1F", "F9F3E3", "B08A2E"),
    "提示": ("8A6A1F", "F9F3E3", "B08A2E"),
    "放映": ("4A5A72", "F2F4F7", "7C8799"),
    "展开": ("4A5A72", "F2F4F7", "7C8799"),
    "追问": ("4A5A72", "F2F4F7", "7C8799"),
}


def set_font(run, name, size=None, bold=None, color=None):
    run.font.name = name
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = RGBColor.from_string(color)


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def table_borders(table, color=LINE, sz=4):
    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(sz))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        borders.append(el)
    tblPr.append(borders)


def cell_margins(table, twips=110):
    tblPr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for side in ("top", "left", "bottom", "right"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:w"), str(twips))
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tblPr.append(mar)


def para_border_bottom(p, color=GOLD, sz=10):
    pPr = p._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(sz))
    bottom.set(qn("w:space"), "6")
    bottom.set(qn("w:color"), color)
    pBdr.append(bottom)
    pPr.append(pBdr)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader")
    el.set(qn("w:val"), "true")
    trPr.append(el)


def cant_split(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:cantSplit")
    el.set(qn("w:val"), "true")
    trPr.append(el)


def add_field(paragraph, instr, size=9):
    run = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    run._r.append(fld_begin)
    run2 = paragraph.add_run()
    instr_el = OxmlElement("w:instrText")
    instr_el.set(qn("xml:space"), "preserve")
    instr_el.text = f" {instr} "
    run2._r.append(instr_el)
    run3 = paragraph.add_run()
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    run3._r.append(fld_sep)
    run4 = paragraph.add_run("1")
    run5 = paragraph.add_run()
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run5._r.append(fld_end)
    for r in (run, run2, run3, run4, run5):
        set_font(r, "宋体", size, color=SUB)


def setup_styles(doc):
    st = doc.styles["Normal"]
    st.font.name = "Times New Roman"
    st.font.size = Pt(11)
    st.element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "宋体")
    st.font.color.rgb = RGBColor.from_string(INK)
    pf = st.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(5)
    pf.first_line_indent = Pt(22)
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    specs = {
        "Heading 1": ("黑体", 18, 22, 10),
        "Heading 2": ("黑体", 14.5, 16, 7),
        "Heading 3": ("黑体", 12, 11, 4),
    }
    for name, (font, size, before, after) in specs.items():
        s = doc.styles[name]
        s.font.name = font
        s.font.size = Pt(size)
        s.font.bold = True
        s.font.color.rgb = RGBColor.from_string(NAVY)
        s.element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), font)
        s.paragraph_format.space_before = Pt(before)
        s.paragraph_format.space_after = Pt(after)
        s.paragraph_format.first_line_indent = Pt(0)
        s.paragraph_format.keep_with_next = True
        s.paragraph_format.line_spacing = 1.25


def setup_section(sec):
    sec.page_width = Cm(21)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(2.2)
    sec.bottom_margin = Cm(2.1)
    sec.left_margin = Cm(2.5)
    sec.right_margin = Cm(2.5)
    sec.header_distance = Cm(1.1)
    sec.footer_distance = Cm(1.0)


def build_cover(doc):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(26)
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("刑法案例课堂 · 第 12 讲")
    set_font(r, "黑体", 12, True, GOLD)

    # 深色标题带
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    cell = table.cell(0, 0)
    shade(cell, NAVY)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    row = table.rows[0]
    trPr = row._tr.get_or_add_trPr()
    trHeight = OxmlElement("w:trHeight")
    trHeight.set(qn("w:val"), str(int(Cm(7.2).twips)))
    trHeight.set(qn("w:hRule"), "exact")
    trPr.append(trHeight)

    cp = cell.paragraphs[0]
    cp.paragraph_format.first_line_indent = Pt(0)
    cp.paragraph_format.space_before = Pt(0)
    cp.paragraph_format.space_after = Pt(10)
    cp.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    r = cp.add_run("非法获取计算机信息系统数据罪")
    set_font(r, "黑体", 27, True, "FFFFFF")

    cp2 = cell.add_paragraph()
    cp2.paragraph_format.first_line_indent = Pt(0)
    cp2.paragraph_format.space_before = Pt(0)
    cp2.paragraph_format.space_after = Pt(6)
    r = cp2.add_run("刑法第二百八十五条第二款 · 三案七步法课堂分析讲稿")
    set_font(r, "宋体", 13, False, "E8D9AE")

    cp3 = cell.add_paragraph()
    cp3.paragraph_format.first_line_indent = Pt(0)
    cp3.paragraph_format.space_before = Pt(4)
    r = cp3.add_run("检例第 36 号  ·  检例第 68 号  ·  沪静检 2025")
    set_font(r, "宋体", 11, False, "C9D2E2")

    # 副标题
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(30)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.first_line_indent = Pt(0)
    r = p.add_run("三案七步法 · 课堂分析讲稿")
    set_font(r, "黑体", 20, True, NAVY)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(24)
    p.paragraph_format.first_line_indent = Pt(0)
    r = p.add_run("从“侵入”的规范内涵，到工具正犯化，再到单位犯罪的授权边界")
    set_font(r, "宋体", 11.5, False, SUB)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(18)
    p.paragraph_format.first_line_indent = Pt(0)
    para_border_bottom(p, GOLD, 8)

    meta = [
        ("配套视频", "二十一幕 · 约 12 分钟 · 可自由暂停"),
        ("适用场景", "课堂 pre / 案例研讨 / 刑法分论复习"),
        ("使用方式", "主线讲稿 + 展开分析 + 二十问答辩库"),
    ]
    for k, v in meta:
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_after = Pt(7)
        p.paragraph_format.line_spacing = 1.3
        r = p.add_run(k + "　")
        set_font(r, "黑体", 10.5, True, NAVY)
        r = p.add_run(v)
        set_font(r, "宋体", 10.5, False, SUB)

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(80)
    p.paragraph_format.first_line_indent = Pt(0)
    r = p.add_run("课堂使用 · 案例均来自公开指导性案例与公开报道 · 不构成法律意见")
    set_font(r, "宋体", 9, False, "8B93A3")


def build_toc(doc, headings, toc_map):
    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(14)
    r = p.add_run("内容导航")
    set_font(r, "黑体", 20, True, NAVY)
    para_border_bottom(p, GOLD, 6)

    for level, text in headings:
        if level > 2:
            continue
        p = doc.add_paragraph()
        pf = p.paragraph_format
        pf.first_line_indent = Pt(0)
        pf.space_before = Pt(0)
        pf.space_after = Pt(2)
        pf.line_spacing = 1.25
        pf.left_indent = Cm(0) if level == 1 else Cm(0.8)
        tab_stops = pf.tab_stops
        tab_stops.add_tab_stop(Cm(15.8), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
        r = p.add_run(text)
        set_font(r, "黑体" if level == 1 else "宋体", 11 if level == 1 else 10, level == 1, NAVY if level == 1 else INK)
        page = ""
        if toc_map:
            page = str(toc_map.get(text, ""))
        r = p.add_run("\t" + page)
        set_font(r, "宋体", 10, False, SUB)

    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(14)
    r = p.add_run("说明：本页为静态页码导航，页码与正文页脚一致；如增删内容导致页码变化，以页脚页码为准。")
    set_font(r, "宋体", 8.5, False, "8B93A3")


def add_inline(p, text, base_font="宋体", size=11, color=INK):
    parts = re.split(r"(\*\*.*?\*\*)", text)
    for part in parts:
        if not part:
            continue
        if part.startswith("**") and part.endswith("**") and len(part) > 4:
            r = p.add_run(part[2:-2])
            set_font(r, base_font, size, True, color)
        else:
            r = p.add_run(part)
            set_font(r, base_font, size, False, color)


def add_callout(doc, lines):
    first = lines[0] if lines else ""
    m = re.match(r"【([^】]+)】", first)
    tag = m.group(1) if m else ""
    tag_color, fill, border = TAG_STYLE.get(tag, ("4A5A72", "F4F5F7", "7C8799"))

    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    cell = table.cell(0, 0)
    shade(cell, fill)
    cell_margins(table, 160)

    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side, sz, col in (("top", 2, "FFFFFF"), ("bottom", 2, "FFFFFF"), ("right", 2, "FFFFFF"), ("left", 18, border), ("insideH", 2, "FFFFFF"), ("insideV", 2, "FFFFFF")):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(sz))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), col)
        borders.append(el)
    tblPr.append(borders)

    for idx, line in enumerate(lines):
        text = line[2:] if line.startswith("> ") else line[1:]
        p = cell.paragraphs[0] if idx == 0 else cell.add_paragraph()
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.left_indent = Pt(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.4
        p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
        m2 = re.match(r"(【[^】]+】)(.*)", text)
        if m2:
            r = p.add_run(m2.group(1))
            set_font(r, "黑体", 10, True, tag_color)
            add_inline(p, m2.group(2), "楷体", 10.5, INK)
        else:
            add_inline(p, text, "楷体", 10.5, INK)
    # 表格后留白
    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.0
    r = p.add_run("")
    set_font(r, "宋体", 6)


def add_table(doc, rows):
    cols = max(len(r) for r in rows)
    rows = [r + [""] * (cols - len(r)) for r in rows]
    table = doc.add_table(rows=len(rows), cols=cols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    table_borders(table, LINE, 4)
    cell_margins(table, 90)

    for ri, row in enumerate(rows):
        tr = table.rows[ri]
        cant_split(tr)
        if ri == 0:
            repeat_header(tr)
        for ci, val in enumerate(row):
            cell = tr.cells[ci]
            p = cell.paragraphs[0]
            p.paragraph_format.first_line_indent = Pt(0)
            p.paragraph_format.left_indent = Pt(0)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.2
            if ri == 0:
                shade(cell, NAVY)
                r = p.add_run(val)
                set_font(r, "黑体", 9, True, "FFFFFF")
            else:
                if ri % 2 == 0:
                    shade(cell, "F8F9FB")
                add_inline(p, val, "宋体", 9, INK)

    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.0
    r = p.add_run("")
    set_font(r, "宋体", 5)


def render_blocks(doc, blocks):
    i = 0
    while i < len(blocks):
        kind, payload = blocks[i]
        if kind == "h1":
            p = doc.add_heading(level=1)
            p.paragraph_format.first_line_indent = Pt(0)
            r = p.add_run(payload)
            set_font(r, "黑体", 18, True, NAVY)
            para_border_bottom(p, GOLD, 6)
        elif kind == "h2":
            p = doc.add_heading(level=2)
            p.paragraph_format.first_line_indent = Pt(0)
            r = p.add_run(payload)
            set_font(r, "黑体", 14.5, True, NAVY)
        elif kind == "h3":
            p = doc.add_heading(level=3)
            p.paragraph_format.first_line_indent = Pt(0)
            r = p.add_run(payload)
            set_font(r, "黑体", 12, True, NAVY)
        elif kind == "p":
            p = doc.add_paragraph()
            add_inline(p, payload)
        elif kind == "bullet":
            p = doc.add_paragraph()
            pf = p.paragraph_format
            pf.first_line_indent = Pt(0)
            pf.left_indent = Cm(0.95)
            pf.first_line_indent = Cm(-0.45)
            pf.space_after = Pt(3)
            r = p.add_run("• ")
            set_font(r, "宋体", 11, False, GOLD)
            add_inline(p, payload)
        elif kind == "num":
            m = re.match(r"^(\d+\.)\s*(.*)$", payload)
            p = doc.add_paragraph()
            pf = p.paragraph_format
            pf.left_indent = Cm(1.0)
            pf.first_line_indent = Cm(-0.6)
            pf.space_after = Pt(3)
            r = p.add_run((m.group(1) if m else "") + " ")
            set_font(r, "黑体", 11, True, NAVY)
            add_inline(p, m.group(2) if m else payload)
        elif kind == "callout":
            add_callout(doc, payload)
        elif kind == "table":
            add_table(doc, payload)
        elif kind == "pagebreak":
            doc.add_page_break()
        i += 1


def parse(md):
    blocks = []
    headings = []
    lines = md.splitlines()
    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip():
            i += 1
            continue
        if line.startswith("# "):
            blocks.append(("h1", line[2:].strip()))
            headings.append((1, line[2:].strip()))
        elif line.startswith("## "):
            blocks.append(("h2", line[3:].strip()))
            headings.append((2, line[3:].strip()))
        elif line.startswith("### "):
            blocks.append(("h3", line[4:].strip()))
            headings.append((3, line[4:].strip()))
        elif line.startswith("> "):
            group = []
            while i < len(lines) and lines[i].rstrip().startswith(">"):
                group.append(lines[i].rstrip())
                i += 1
            blocks.append(("callout", group))
            continue
        elif line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].rstrip().startswith("|"):
                raw = lines[i].rstrip().strip("|")
                cells = [c.strip() for c in raw.split("|")]
                if not all(re.fullmatch(r":?-{2,}:?", c) for c in cells):
                    rows.append(cells)
                i += 1
            if rows:
                blocks.append(("table", rows))
            continue
        elif re.match(r"^-\s+", line):
            blocks.append(("bullet", re.sub(r"^-\s+", "", line)))
        elif re.match(r"^\d+\.\s+", line):
            blocks.append(("num", line))
        elif line.strip() == "[PAGEBREAK]":
            blocks.append(("pagebreak", None))
        else:
            blocks.append(("p", line.strip()))
        i += 1
    return blocks, headings


def add_header_footer(section):
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False

    hdr = section.header
    # 删掉默认空段落，用两列表格做左右对齐（避免 Header 样式自带制表位导致文字重叠）
    p0 = hdr.paragraphs[0]
    p0._element.getparent().remove(p0._element)

    tbl = hdr.add_table(rows=1, cols=2, width=Cm(16))
    tbl.autofit = False
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    widths = (Cm(12.6), Cm(3.4))
    for i, w in enumerate(widths):
        tbl.columns[i].width = w
        tbl.cell(0, i).width = w
    tblPr = tbl._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "nil")
        borders.append(el)
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "0")
    bottom.set(qn("w:color"), "E4E8EF")
    borders.append(bottom)
    tblPr.append(borders)
    cell_margins(tbl, 0)

    c0 = tbl.cell(0, 0).paragraphs[0]
    c0.paragraph_format.first_line_indent = Pt(0)
    c0.paragraph_format.space_after = Pt(2)
    r = c0.add_run("非法获取计算机信息系统数据罪 · 三案七步法课堂分析讲稿")
    set_font(r, "宋体", 8.5, False, "8B93A3")

    c1 = tbl.cell(0, 1).paragraphs[0]
    c1.paragraph_format.first_line_indent = Pt(0)
    c1.paragraph_format.space_after = Pt(2)
    c1.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = c1.add_run("刑法案例课堂")
    set_font(r, "宋体", 8.5, False, "8B93A3")

    fp = section.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.first_line_indent = Pt(0)
    r = fp.add_run("第 ")
    set_font(r, "宋体", 9, False, SUB)
    add_field(fp, "PAGE", 9)
    r = fp.add_run(" 页")
    set_font(r, "宋体", 9, False, SUB)


def main():
    md_path = Path(sys.argv[1])
    out_path = Path(sys.argv[2])
    toc_map = None
    if len(sys.argv) > 3 and Path(sys.argv[3]).exists():
        toc_map = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8"))

    md = md_path.read_text(encoding="utf-8")
    blocks, headings = parse(md)

    doc = Document()
    setup_styles(doc)
    setup_section(doc.sections[0])
    build_cover(doc)

    sec_toc = doc.add_section(WD_SECTION.NEW_PAGE)
    setup_section(sec_toc)
    sec_toc.header.is_linked_to_previous = False
    sec_toc.footer.is_linked_to_previous = False
    build_toc(doc, headings, toc_map)

    sec_body = doc.add_section(WD_SECTION.NEW_PAGE)
    setup_section(sec_body)
    add_header_footer(sec_body)
    pg = OxmlElement("w:pgNumType")
    pg.set(qn("w:start"), "1")
    sec_body._sectPr.append(pg)

    render_blocks(doc, blocks)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(out_path))
    print(f"saved {out_path}  blocks={len(blocks)}  headings={len(headings)}  toc={bool(toc_map)}")


if __name__ == "__main__":
    main()
