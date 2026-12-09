import re, urllib.parse
B='/home/claude/guia/'
css=open(B+'base.css').read().replace("url('node_modules","url('../node_modules")
def svg(path, fill):
    s=open(B+path).read(); s=s[s.index('<svg'):]
    s=re.sub(r'\swidth="[^"]+"\s+height="[^"]+"','',s,count=1)
    return s.replace('<svg','<svg fill="%s" style="width:100%%;height:auto;display:block"'%fill,1)
iso=open('/home/claude/landing-cire/inmobiliaria/public/isotipo.svg').read()
iso=re.sub(r'fill="#FF551A"\s*','',iso); iso=re.sub(r'\swidth="[^"]+"\s+height="[^"]+"','',iso,count=1)
iso=iso.replace('<svg','<svg class="isotipo" fill="#EFEFEF"',1)
cierre=open(B+'src/cierre.html').read()
guias={
 'a':('Cómo vender una propiedad con problemas en CABA','¿Tu caso es uno de estos? Hablemos.','Hola Mati, leí la guía para vender una propiedad con problemas y quiero contarte mi caso.','lead_magnet_salida','CIRE-Guia-vender-propiedad-con-problemas'),
 'b':('Heredé una propiedad. ¿Y ahora?','¿Están con una herencia? Te ayudo a ordenarla.','Hola Mati, leí la guía para herederos y quiero contarte nuestro caso.','nutricion_herencia','CIRE-Guia-herede-una-propiedad'),
 'c':('¿Arreglo antes de vender? Hacé la cuenta.','¿Querés que hagamos la cuenta juntos?','Hola Mati, leí la guía sobre arreglar antes de vender y quiero que miremos mi caso.','nutricion_arreglar','CIRE-Guia-arreglo-antes-de-vender'),
}
for k,(titulo,ct,wa,camp,nombre) in guias.items():
    body=open(B+f'src/{k}.html').read()
    c=cierre.replace('{{CIERRE_TITULO}}',ct).replace('{{WA}}',urllib.parse.quote(wa)).replace('{{CAMPANA}}',camp)
    body=body.replace('{{CIERRE}}',c).replace('{{ISOTIPO}}',iso).replace('{{LOGO_BLANCO}}',svg('logo-white.svg','#EFEFEF'))
    html=f'<!DOCTYPE html><html lang="es-AR"><head><meta charset="utf-8"><title>{titulo} · Guía CIRE</title><style>{css}</style></head><body>{body}</body></html>'
    open(B+f'src/{nombre}.html','w').write(html)
print('ok')
