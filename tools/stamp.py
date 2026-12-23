# Adds ?v=<build> to every script and style link so a browser never mixes old and new files.
import re, sys, pathlib
site, v = pathlib.Path(sys.argv[1]), sys.argv[2]
for f in [site / 'index.html', *(site / 'js').glob('*.js')]:
    s = f.read_text()
    s = re.sub(r"""((?:from|import)\s*\(?\s*['"]\.{1,2}/[^'"?]+\.js)(['"])""", rf"\1?v={v}\2", s)
    if f.suffix == '.html':
        s = re.sub(r"""((?:src|href)=["'](?!https?:)[^"'?]+\.(?:js|css))(["'])""", rf"\1?v={v}\2", s)
    f.write_text(s)
