import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        await pg.goto('file:///home/claude/guia/guia_final.html', wait_until='networkidle'); await pg.wait_for_timeout(500)
        await pg.pdf(path='/home/claude/guia/CIRE-Guia-vender-propiedad-con-problemas.pdf', format='A4', print_background=True, prefer_css_page_size=True)
        await b.close()
asyncio.run(main())
