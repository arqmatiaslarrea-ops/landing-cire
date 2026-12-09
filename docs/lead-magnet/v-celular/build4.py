"""Guías CIRE en formato celular. Arma el HTML y genera un PDF de 3 páginas por guía,
cada página de 100 mm de ancho y con el alto exacto de su contenido."""
import re, urllib.parse, asyncio, io
from playwright.async_api import async_playwright
from pypdf import PdfWriter, PdfReader
B='/home/claude/guia/'
css=open(B+'base-m.css').read().replace("url('node_modules","url('../node_modules")
def svg(path, fill):
    s=open(B+path).read(); s=s[s.index('<svg'):]
    s=re.sub(r'\swidth="[^"]+"\s+height="[^"]+"','',s,count=1)
    return s.replace('<svg','<svg fill="%s" style="width:100%%;height:auto;display:block"'%fill,1)
llave=open('/home/claude/landing-cire/inmobiliaria/public/isotipo.svg').read()
llave=re.sub(r'fill="#FF551A"\s*','',llave); llave=re.sub(r'\swidth="[^"]+"\s+height="[^"]+"','',llave,count=1)
llave=llave.replace('<svg','<svg class="llave" fill="#FF551A"',1)
cierre=open(B+'src/cierre.html').read()
costo=open(B+'src/costo.html').read()
COSTO={
 'a':('Cuánto cuesta esperar','Estas propiedades suelen pasar meses publicadas. Esto es lo que sale tener un dos ambientes vacío en CABA.'),
 'b':('Cuánto cuesta esperar','Estas propiedades suelen pasar meses publicadas. Esto es lo que sale tener un dos ambientes vacío en CABA.'),
 'c':('Cuánto cuesta cada mes que pasa','Mientras dura la obra y mientras está publicada, los gastos siguen. Un dos ambientes vacío en CABA:'),
}
guias={
 'a':('Cómo vender una propiedad con problemas en CABA','¿Tu caso es uno de estos? Hablemos.','Hola Mati, leí la guía para vender una propiedad con problemas y quiero contarte mi caso.','lead_magnet_salida','CIRE-Guia-vender-propiedad-con-problemas'),
 'b':('Heredé una propiedad. ¿Y ahora?','¿Están con una herencia? Hablemos.','Hola Mati, leí la guía para herederos y quiero contarte nuestro caso.','nutricion_herencia','CIRE-Guia-herede-una-propiedad'),
 'c':('¿Arreglo antes de vender? Hacé la cuenta.','¿Hacemos la cuenta juntos?','Hola Mati, leí la guía sobre arreglar antes de vender y quiero que miremos mi caso.','nutricion_arreglar','CIRE-Guia-arreglo-antes-de-vender'),
}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':416,'height':800})
        for k,(titulo,ct,wa,camp,nombre) in guias.items():
            body=open(B+f'src/{k}.html').read()
            c=cierre.replace('{{CIERRE_TITULO}}',ct).replace('{{WA}}',urllib.parse.quote(wa)).replace('{{CAMPANA}}',camp)
            body=body.replace('{{COSTO}}',costo.replace('{{COSTO_TITULO}}',COSTO[k][0]).replace('{{COSTO_BAJADA}}',COSTO[k][1])).replace('{{CIERRE}}',c).replace('{{LLAVE}}',llave).replace('{{LOGO_BLANCO}}',svg('logo-white.svg','#EFEFEF'))
            html=f'<!DOCTYPE html><html lang="es-AR"><head><meta charset="utf-8"><title>{titulo} · Guía CIRE</title><style>{css}</style></head><body>{body}</body></html>'
            f=B+f'src/{nombre}.html'; open(f,'w').write(html)
            await pg.goto('file://'+f, wait_until='networkidle'); await pg.wait_for_timeout(300)
            n=await pg.evaluate("document.querySelectorAll('.pag').length")
            w=PdfWriter(); altos=[]
            for i in range(n):
                # mostrar solo la página i y medir su alto exacto
                h=await pg.evaluate(f"""(()=>{{const ps=[...document.querySelectorAll('.pag')];ps.forEach((p,j)=>p.style.display=j=={i}?'flex':'none');return Math.ceil(ps[{i}].getBoundingClientRect().height);}})()""")
                altos.append(round(h*25.4/96))
                pdf=await pg.pdf(width='110mm', height=f'{h+1}px', print_background=True)
                for pagina in PdfReader(io.BytesIO(pdf)).pages[:1]: w.add_page(pagina)
                await pg.screenshot(path=B+f'out/{nombre}-{i+1}.png', full_page=True)
            await pg.evaluate("document.querySelectorAll('.pag').forEach(p=>p.style.display='flex')")
            w.add_metadata({'/Title':titulo+' · Guía CIRE','/Author':'CIRE · Mati Larrea'})
            w.write(B+f'out/{nombre}.pdf')
            print(nombre, n, 'páginas, alto (mm):', altos)
        await b.close()
asyncio.run(main())
