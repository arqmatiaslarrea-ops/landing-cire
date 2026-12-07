import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useExitIntent } from "@/hooks/useExitIntent";
import { LLAVE_D } from "@/data/llave";
import { leerAngulo, urlWhatsApp } from "@/data/formulario";
import { track, getAttribution } from "@/lib/tracking";

// Aviso de salida (mismo detector que cireinversores.com): si la persona se va sin dejar la ficha,
// le pedimos lo mínimo (nombre y WhatsApp) para escribirle. Entra al CRM como cualquier lead y lo toma el pulso diario.
// A cambio de nombre y WhatsApp le damos la guía para vendedores; la descarga se habilita al instante.

const YA_ENVIO = "cire_form_submitted";
// Lead magnet: guía "Cómo vender una propiedad con problemas en CABA" (PDF de 3 páginas en formato celular, en public/guia).
const GUIA = "/guia/CIRE-Guia-vender-propiedad-con-problemas.pdf";

const SalidaModal = () => {
  const [habilitado, setHabilitado] = useState(true);
  const { show, close } = useExitIntent(habilitado);
  const [nombre, setNombre] = useState("");
  const [tel, setTel] = useState("");
  const [email, setEmail] = useState("");
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (localStorage.getItem(YA_ENVIO)) setHabilitado(false); }, []);
  useEffect(() => { if (show) track("exit_intent_open", { landing: "inmobiliaria" }); }, [show]);

  const valido = nombre.trim().length >= 2 && /^[\d\s\-+()]{8,20}$/.test(tel.trim()) && (!email.trim() || /^\S+@\S+\.\S+$/.test(email.trim()));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valido) { setError("Completá tu nombre, un celular válido y, si lo dejás, un email válido."); return; }
    setEnviando(true); setError("");
    try {
      const { data, error: err } = await supabase.functions.invoke("inmo-submit-lead", {
        body: {
          name: nombre.trim(), phone: tel.trim(), consentWhatsapp: "Sí",
          problemType: "",
          email: email.trim(),
          additionalInfo: "Descargó la guía para vendedores desde el aviso de salida.",
          angle: leerAngulo(), attribution: getAttribution(),
        },
      });
      if (err || (data as any)?.error) throw new Error();
      localStorage.setItem(YA_ENVIO, Date.now().toString());
      track("lead_form_submit", { form_name: "CIRE vendedores salida", form_id: "exit_intent", lead_magnet: "guia_vender_con_problemas" });
      setOk(true);
    } catch {
      setError("No pudimos guardar tus datos. Probá de nuevo o escribinos por WhatsApp.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={show} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-[26rem] max-h-[calc(100svh-2rem)] overflow-y-auto rounded-none border-0 bg-[#262626] p-0 text-foreground">
        {/* tapa de la guía dibujada con CSS: no depende de ninguna imagen. La llave va entera, en su columna, debajo de la X. */}
        <div className="flex items-end gap-5 bg-[#1C1C1C] px-6 pt-12 pb-6">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-primary">Guía gratis · PDF · 3 páginas</p>
            <p className="mt-2 text-[1.4rem] font-extrabold uppercase leading-[0.95] tracking-tight">Cómo vender una propiedad <span className="text-primary">con problemas</span> en CABA</p>
          </div>
          <svg aria-hidden="true" viewBox="0 0 501.829 1349.156" className="h-[5.6rem] w-auto shrink-0" fill="#FF551A"><path d={LLAVE_D} fillRule="evenodd" /></svg>
        </div>
        {ok ? (
          <div className="p-6">
            <DialogTitle className="text-xl font-extrabold normal-case">Listo, {nombre.trim().split(" ")[0]}. Acá tenés tu guía.</DialogTitle>
            <a
              href={GUIA} download target="_blank" rel="noopener"
              onClick={() => track("lead_magnet_download", { lead_magnet: "guia_vender_con_problemas", location: "exit_intent" })}
              className="boton boton-primario mt-5"
            >
              Descargar la guía (PDF)
            </a>
            <DialogDescription className="mt-5 text-sm text-foreground/80 leading-relaxed">
              Si después de leerla querés contarme tu caso, escribime. Respondo de lunes a viernes, de 9 a 18. Mati
            </DialogDescription>
            <a
              href={urlWhatsApp(`Hola Mati, soy ${nombre.trim()}. Descargué la guía y quiero contarte mi caso.`)} target="_blank" rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "exit_intent" })}
              className="boton boton-wa mt-3"
            >
              Escribir por WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={enviar} className="p-6">
            <DialogTitle className="text-xl font-extrabold leading-tight normal-case">Antes de irte, llevate la guía</DialogTitle>
            <DialogDescription className="mt-2 text-sm text-foreground/80 leading-relaxed">
              Los papeles que vas a necesitar, los casos que traban una venta y cuándo conviene cada camino.
            </DialogDescription>
            <div className="mt-5 space-y-2.5">
              <input className="campo" placeholder="Nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nombre" />
              <input className="campo" placeholder="Celular con WhatsApp" type="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} aria-label="Celular con WhatsApp" />
              <input className="campo" placeholder="Email (opcional)" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email (opcional)" />
            </div>
            {error && <p className="mt-3 text-sm text-primary" role="alert">{error}</p>}
            <button type="submit" disabled={enviando} className="boton boton-primario mt-5">
              {enviando ? "Preparando tu guía…" : "Descargar la guía gratis"}
            </button>
            <button type="button" onClick={close} className="mt-1 w-full py-2 text-sm text-muted-foreground hover:text-foreground">
              Ahora no
            </button>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Al enviar autorizás a CIRE a contactarte por WhatsApp o email por esta consulta. <a href="/politica-de-privacidad" className="underline">Política de privacidad</a>.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SalidaModal;
