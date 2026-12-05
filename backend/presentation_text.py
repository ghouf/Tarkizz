"""Read the text of uploaded PowerPoint slides without extracting the archive."""

import re
from io import BytesIO
from xml.etree import ElementTree
from zipfile import BadZipFile, ZipFile


SLIDE_PATH = re.compile(r"ppt/slides/slide([1-9][0-9]*)\.xml")
DRAWING = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
MAX_SLIDE_XML_BYTES = 4 * 1024 * 1024
MAX_SLIDE_TEXT = 120_000


def extract_presentation_text(data):
    try:
        with ZipFile(BytesIO(data)) as deck:
            slides = []
            for member in deck.infolist():
                match = SLIDE_PATH.fullmatch(member.filename)
                if match:
                    slides.append((int(match[1]), member))
            if not slides:
                raise ValueError("the presentation does not contain any PPTX slides")
            if sum(member.file_size for _, member in slides) > MAX_SLIDE_XML_BYTES:
                raise ValueError("the presentation has too much slide data for quiz generation")

            sections = []
            for number, member in sorted(slides, key=lambda slide: slide[0]):
                raw = deck.read(member)
                xml = raw.decode("utf-16" if raw.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig")
                if "<!DOCTYPE" in xml or "<!ENTITY" in xml:
                    raise ValueError("the presentation uses unsupported XML declarations")
                root = ElementTree.fromstring(xml)
                lines = [
                    "".join(node.text or "" for node in paragraph.iter(DRAWING + "t")).strip()
                    for paragraph in root.iter(DRAWING + "p")
                ]
                text = "\n".join(line for line in lines if line)
                if text:
                    sections.append(f"Slide {number}\n{text}")
    except (BadZipFile, ElementTree.ParseError, NotImplementedError, OSError, RuntimeError, UnicodeError) as exc:
        raise ValueError("could not read the uploaded PPTX presentation") from exc

    text = "\n\n".join(sections)
    if not text:
        raise ValueError("the presentation has no readable slide text")
    if len(text) > MAX_SLIDE_TEXT:
        raise ValueError("the presentation has too much text for quiz generation")
    return text
