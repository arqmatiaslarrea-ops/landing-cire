import re
h=open('guia.html').read()
h=h.replace("Un equipo inversor que ya aportó más de USD 1 millón en capital para comprar propiedades. Por eso ofertamos en dólares.","Más de USD 1 millón levantados en capital de fondeo para comprar propiedades. Por eso ofertamos en dólares.")
def svg(path, fill):
    s=open(path).read(); s=s[s.index('<svg'):]
    s=re.sub(r'\swidth="[^"]+"\s+height="[^"]+"','',s,count=1)
    return s.replace('<svg','<svg fill="%s" style="width:100%%;height:auto;display:block"'%fill,1)
iso=open('/home/claude/landing-cire/inmobiliaria/public/isotipo.svg').read()
iso=re.sub(r'fill="#FF551A"\s*','',iso); iso=re.sub(r'\swidth="[^"]+"\s+height="[^"]+"','',iso,count=1)
iso=iso.replace('<svg','<svg class="isotipo" fill="#EFEFEF"',1)
h=h.replace('{{ISOTIPO_GRIS}}',iso).replace('{{LOGO_BLANCO}}',svg('logo-white.svg','#EFEFEF')).replace('{{LOGO_NEGRO}}',svg('logo-black.svg','#1C1C1C'))
open('guia_final.html','w').write(h)
