import sys, pypdf, pathlib
for p in sys.argv[1:]:
    r=pypdf.PdfReader(p)
    out=[]
    for i,pg in enumerate(r.pages):
        out.append(f"\n=== PAGE {i+1} ===\n"+(pg.extract_text() or ''))
    pathlib.Path(p).with_suffix('.txt').write_text('\n'.join(out)); print(p,len(r.pages),sum(map(len,out)))
