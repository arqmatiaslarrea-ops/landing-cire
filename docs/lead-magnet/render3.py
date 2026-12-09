import asyncio, glob
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        for f in sorted(glob.glob('/home/claude/guia/src/CIRE-*.html')):
            await pg.goto('file://'+f, wait_until='networkidle'); await pg.wait_for_timeout(400)
            out=f.replace('/src/','/out/').replace('.html','.pdf')
            await pg.pdf(path=out, format='A4', print_background=True, prefer_css_page_size=True)
            # detectar desbordes: contenido más alto que la página
            over=await pg.evaluate("[...document.querySelectorAll('.pag')].map(p=>p.scrollHeight>p.clientHeight+2)")
            print(out.split('/')[-1], over)
        await b.close()
asyncio.run(main())
