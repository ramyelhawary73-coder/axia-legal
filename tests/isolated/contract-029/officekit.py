"""Stable public LibreOfficeKit.h API prefix, loaded only in a disposable converter process."""
from ctypes import (Structure, POINTER, CFUNCTYPE, CDLL, c_char_p, c_int, c_size_t,
                    sizeof, RTLD_GLOBAL)
from pathlib import Path


class Document(Structure):
    pass


class Office(Structure):
    pass


class DocumentABI(Structure):
    _fields_ = [("size", c_size_t), ("destroy", CFUNCTYPE(None, POINTER(Document))),
                ("saveAs", CFUNCTYPE(c_int, POINTER(Document), c_char_p, c_char_p, c_char_p))]


class OfficeABI(Structure):
    _fields_ = [("size", c_size_t), ("destroy", CFUNCTYPE(None, POINTER(Office))),
                ("documentLoad", CFUNCTYPE(POINTER(Document), POINTER(Office), c_char_p))]


Document._fields_ = [("api", POINTER(DocumentABI))]
Office._fields_ = [("api", POINTER(OfficeABI))]


class Renderer:
    def __init__(self, program, profile):
        program = Path(program).resolve()
        name = next(n for n in ["libmergedlo.so", "libsofficeapp.so"] if (program / n).exists())
        self.lib = CDLL(str(program / name), mode=RTLD_GLOBAL)
        init = self.lib.libreofficekit_hook_2
        init.argtypes = [c_char_p, c_char_p]
        init.restype = POINTER(Office)
        self.handle = init(bytes(program), profile.as_uri().encode())
        if not self.handle or self.handle.contents.api.contents.size < sizeof(OfficeABI):
            raise RuntimeError("Unsupported LibreOfficeKit")
        self.api = self.handle.contents.api.contents

    def convert(self, folder):
        doc = self.api.documentLoad(self.handle, (folder / "review.docx").as_uri().encode())
        if not doc or doc.contents.api.contents.size < sizeof(DocumentABI):
            raise RuntimeError("Cannot open review copy")
        api = doc.contents.api.contents
        try:
            if not api.saveAs(doc, (folder / "review.pdf").as_uri().encode(), b"pdf", None):
                raise RuntimeError("PDF conversion failed")
        finally:
            api.destroy(doc)

    def close(self):
        self.api.destroy(self.handle)
