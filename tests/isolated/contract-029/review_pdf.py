"""Local AX-DOC-029 only. Lay out the same DOCX paragraphs with Pango and Cairo."""
from ctypes import CDLL, c_char_p as Str, c_double as Num, c_int as Int, c_void_p as Ptr
from pathlib import Path

# Public C APIs, with borrowed Pango lines used only while the layout is intact.
lib = CDLL("libpangocairo-1.0.so.0")


def bind(name, result, *params):
    fn = getattr(lib, name)
    fn.argtypes = params
    fn.restype = result
    return fn


surface_new = bind("cairo_pdf_surface_create", Ptr, Str, Num, Num)
surface_finish = bind("cairo_surface_finish", None, Ptr)
surface_free = bind("cairo_surface_destroy", None, Ptr)
surface_status = bind("cairo_surface_status", Int, Ptr)
create = bind("cairo_create", Ptr, Ptr)
destroy = bind("cairo_destroy", None, Ptr)
status = bind("cairo_status", Int, Ptr)
page = bind("cairo_show_page", None, Ptr)
color = bind("cairo_set_source_rgb", None, Ptr, Num, Num, Num)
move = bind("cairo_move_to", None, Ptr, Num, Num)
layout_new = bind("pango_cairo_create_layout", Ptr, Ptr)
unref = bind("g_object_unref", None, Ptr)
context = bind("pango_layout_get_context", Ptr, Ptr)
direction = bind("pango_context_set_base_dir", None, Ptr, Int)
auto_dir = bind("pango_layout_set_auto_dir", None, Ptr, Int)
set_width = bind("pango_layout_set_width", None, Ptr, Int)
wrap = bind("pango_layout_set_wrap", None, Ptr, Int)
font_new = bind("pango_font_description_from_string", Ptr, Str)
font_free = bind("pango_font_description_free", None, Ptr)
set_font = bind("pango_layout_set_font_description", None, Ptr, Ptr)
set_text = bind("pango_layout_set_text", None, Ptr, Str, Int)
missing = bind("pango_layout_get_unknown_glyphs_count", Int, Ptr)
count = bind("pango_layout_get_line_count", Int, Ptr)
get_line = bind("pango_layout_get_line_readonly", Ptr, Ptr, Int)
extents = bind("pango_layout_line_get_extents", None, Ptr, Ptr, Int * 4)
draw = bind("pango_cairo_show_layout_line", None, Ptr, Ptr)

WIDTH, HEIGHT, MARGIN = 595.28, 841.89, 56.7
SCALE = 1024


class ReviewPDF:
    def convert(self, folder: Path, rows):
        surface = surface_new(bytes(folder / "review.pdf"), WIDTH, HEIGHT)
        cr = create(surface)
        layout = layout_new(cr)
        try:
            auto_dir(layout, 0)
            wrap(layout, 2)  # WORD_CHAR for long unbroken identifiers
            set_width(layout, int((WIDTH - 2 * MARGIN) * SCALE))

            def lines(paragraph, rtl=True):
                size = paragraph.size
                direction(context(layout), int(rtl))
                font = font_new(f"Liberation Sans,Noto Sans Arabic {'Bold' if paragraph.bold else ''} {size}px".encode())
                set_font(layout, font)
                font_free(font)
                set_text(layout, paragraph.text.encode("utf-8"), -1)
                if missing(layout):
                    raise ValueError("Unrepresentable text in review")
                color(cr, *(value / 255 for value in bytes.fromhex(paragraph.color)))
                return count(layout), size

            def paint(index, y, right=True):
                line = get_line(layout, index)
                rect = (Int * 4)()
                extents(line, None, rect)
                x = WIDTH - MARGIN - rect[2] / SCALE if right else MARGIN
                move(cr, x, y)
                draw(cr, line)

            header, footer = rows[:2]

            def begin():
                if lines(header)[0] != 1:
                    raise ValueError("Review warning overflow")
                paint(0, 39)
                if lines(footer, False)[0] != 1:
                    raise ValueError("Review label overflow")
                paint(0, HEIGHT - 34, False)
                return 62

            top = begin()
            for para in rows[2:]:
                n, size = lines(para)
                step = size * 1.23
                # Do not strand a heading at the foot of a page.
                if para.bold and top + n * step + 25 > HEIGHT - 58:
                    page(cr)
                    top = begin()
                    lines(para)
                for i in range(n):
                    if top + step > HEIGHT - 58:
                        page(cr)
                        top = begin()
                        lines(para)
                    paint(i, top + size)
                    top += step
                top += 6
            page(cr)
            surface_finish(surface)
            if status(cr) or surface_status(surface):
                raise RuntimeError("PDF rendering failed")
        finally:
            unref(layout)
            destroy(cr)
            surface_free(surface)

    def close(self):
        pass
