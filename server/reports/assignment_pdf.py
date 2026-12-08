"""Render Canvas-style assignment HTML as a standalone PDF.

This module does not decide whether instructions come from Canvas or an upload.
It only renders the supplied title and HTML; final packet assembly is separate.
"""

from html.parser import HTMLParser
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer


class _AssignmentHTMLParser(HTMLParser):
    """Extract readable blocks, allowing only safe, basic PDF inline markup."""

    BLOCK_TAGS = {'p', 'div', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'}
    INLINE_TAGS = {'b': 'b', 'strong': 'b', 'i': 'i', 'em': 'i', 'u': 'u'}
    IGNORED_TAGS = {'script', 'style', 'iframe', 'object', 'svg'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks = []
        self.parts = []
        self.kind = 'body'
        self.inline_stack = []
        self.list_stack = []
        self.ignored = 0

    def _flush(self):
        if self.parts:
            markup = ''.join(self.parts).strip()
            if markup:
                markup += ''.join(f'</{tag}>' for tag in reversed(self.inline_stack))
                self.blocks.append((self.kind, markup))
        self.parts = [f'<{tag}>' for tag in self.inline_stack]
        self.kind = 'body'

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        if tag in self.IGNORED_TAGS:
            self.ignored += 1
            return
        if self.ignored:
            return
        if tag in {'ul', 'ol'}:
            self._flush()
            self.list_stack.append([tag, 0])
        elif tag in self.BLOCK_TAGS:
            self._flush()
            self.kind = 'heading' if tag.startswith('h') else 'body'
            if tag == 'li':
                if self.list_stack:
                    self.list_stack[-1][1] += 1
                    marker = (f'{self.list_stack[-1][1]}. ' if self.list_stack[-1][0] == 'ol' else '- ')
                else:
                    marker = '- '
                self.parts.append(escape(marker))
        elif tag == 'br':
            self.parts.append('<br/>')
        elif tag in self.INLINE_TAGS:
            safe_tag = self.INLINE_TAGS[tag]
            self.parts.append(f'<{safe_tag}>')
            self.inline_stack.append(safe_tag)

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in self.IGNORED_TAGS:
            self.ignored = max(0, self.ignored - 1)
            return
        if self.ignored:
            return
        if tag in self.BLOCK_TAGS:
            self._flush()
        elif tag in {'ul', 'ol'}:
            self._flush()
            if self.list_stack:
                self.list_stack.pop()
        elif tag in self.INLINE_TAGS:
            safe_tag = self.INLINE_TAGS[tag]
            if safe_tag in self.inline_stack:
                # Close through the matching tag to keep ReportLab markup balanced.
                while self.inline_stack:
                    ending = self.inline_stack.pop()
                    self.parts.append(f'</{ending}>')
                    if ending == safe_tag:
                        break

    def handle_data(self, data):
        if not self.ignored:
            self.parts.append(escape(data))

    def finish(self):
        self._flush()
        return self.blocks


def generate_assignment_pdf(title, description_html):
    """Return PDF bytes containing a title and safe, readable instructions.

    ``description_html`` is text from an assignment record, not a file path.
    Uploaded PDF or PowerPoint handling is intentionally out of scope.
    """
    if not isinstance(title, str) or not title.strip():
        raise ValueError('An assignment title is required.')
    if description_html is not None and not isinstance(description_html, str):
        raise ValueError('Assignment description must be HTML text or None.')

    parser = _AssignmentHTMLParser()
    parser.feed(description_html or '')
    blocks = parser.finish()

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=letter, leftMargin=36, rightMargin=36,
        topMargin=36, bottomMargin=36, title='Assignment Description',
    )
    styles = getSampleStyleSheet()
    story = [
        Paragraph('Assignment Description', styles['Title']),
        Paragraph(escape(title.strip()), styles['Heading2']),
        Spacer(1, 12),
    ]
    if blocks:
        for kind, markup in blocks:
            story.append(Paragraph(markup, styles['Heading3' if kind == 'heading' else 'BodyText']))
            story.append(Spacer(1, 6))
    else:
        story.append(Paragraph('No assignment description provided.', styles['BodyText']))

    doc.build(story)
    return buffer.getvalue()
