import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useExitIntent } from "@/hooks/useExitIntent";
import { PERFILES } from "@/data/perfiles";
import { leerAngulo, urlWhatsApp } from "@/data/formulario";
import { track, getAttribution } from "@/lib/tracking";

// Aviso de salida (mismo detector que cireinversores.com): si la persona se va sin dejar la ficha,
// le pedimos lo mínimo (nombre y WhatsApp) para escribirle. Entra al CRM como cualquier lead y lo toma el pulso diario.
// A cambio de nombre y WhatsApp le damos la guía para vendedores; la descarga se habilita al instante.

const YA_ENVIO = "cire_form_submitted";
// Lead magnet: guía "Cómo vender una propiedad con problemas en CABA" (PDF de 8 páginas en public/guia).
const GUIA = "/guia/CIRE-Guia-vender-propiedad-con-problemas.pdf";

const SalidaModal = () => {
  const [habilitado, setHabilitado] = useState(true);
  const { show, close } = useExitIntent(habilitado);
  const [nombre, setNombre] = useState("");
  const [tel, setTel] = useState("");
  const [caso, setCaso] = useState("");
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
    const perfil = PERFILES.find((p) => p.id === caso);
    try {
      const { data, error: err } = await supabase.functions.invoke("inmo-submit-lead", {
        body: {
          name: nombre.trim(), phone: tel.trim(), consentWhatsapp: "Sí",
          problemType: perfil?.arquetipo || "",
          email: email.trim(),
          additionalInfo: "Descargó la guía para vendedores desde el aviso de salida.",
          angle: leerAngulo(), attribution: getAttribution(),
        },
      });
      if (err || (data as any)?.error) throw new Error();
      localStorage.setItem(YA_ENVIO, Date.now().toString());
      track("lead_form_submit", { form_name: "CIRE vendedores salida", form_id: "exit_intent", lead_magnet: "guia_vender_con_problemas", problem_type: caso || null });
      setOk(true);
    } catch {
      setError("No pudimos guardar tus datos. Probá de nuevo o escribinos por WhatsApp.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={show} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-md rounded-none border-0 bg-[#262626] p-0 text-foreground">
        {ok ? (
          <div className="p-7">
            <DialogTitle className="text-2xl font-extrabold normal-case">Listo, {nombre.trim().split(" ")[0]}. Tu guía:</DialogTitle>
            <a
              href={GUIA} download target="_blank" rel="noopener"
              onClick={() => track("lead_magnet_download", { lead_magnet: "guia_vender_con_problemas", location: "exit_intent" })}
              className="mt-5 grid grid-cols-[4.5rem_1fr] items-center gap-4 bg-[#1C1C1C] p-3 hover:bg-[#111] transition-colors group"
            >
              <img src="/guia/tapa.jpg" alt="" width={72} height={102} className="w-[4.5rem] h-auto" />
              <span>
                <span className="block font-bold text-foreground group-hover:text-primary">Descargar la guía (PDF)</span>
                <span className="block text-sm text-muted-foreground">Cómo vender una propiedad con problemas en CABA · 8 páginas</span>
              </span>
            </a>
            <DialogDescription className="mt-5 text-base text-foreground/85">
              Si después de leerla querés contarnos tu caso, escribinos. Respondemos de lunes a viernes, de 9 a 18.
            </DialogDescription>
            <a
              href={urlWhatsApp(`Hola CIRE, soy ${nombre.trim()}. Descargué la guía y quiero contarles mi caso.`)} target="_blank" rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "exit_intent" })}
              className="boton boton-wa mt-5"
            >
              Escribir por WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={enviar} className="p-7">
            <div className="grid grid-cols-[1fr_5.5rem] gap-5 items-start">
              <div>
                <div className="h-1 w-12 bg-primary" aria-hidden="true" />
                <DialogTitle className="mt-4 text-[1.6rem] font-extrabold leading-tight normal-case">Antes de irte, llevate la guía</DialogTitle>
              </div>
              <img src="/guia/tapa.jpg" alt="Tapa de la guía Cómo vender una propiedad con problemas en CABA" width={88} height={125} className="w-[5.5rem] h-auto -rotate-3 shadow-[0_8px_24px_rgba(0,0,0,.45)]" />
            </div>
            <DialogDescription className="mt-3 text-base text-foreground/80 leading-relaxed">
              <strong className="text-foreground">Cómo vender una propiedad con problemas en CABA:</strong> los papeles que vas a necesitar, los casos que traban una venta y cómo se calcula una oferta. Gratis, en PDF.
            </DialogDescription>

            <div className="mt-6 space-y-3">
              <input className="campo" placeholder="Nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nombre" />
              <input className="campo" placeholder="Celular con WhatsApp" type="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} aria-label="Celular con WhatsApp" />
              <input className="campo" placeholder="Email (opcional)" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email (opcional)" />
            </div>

            <p className="mt-5 text-sm font-bold">¿Cuál es tu caso? <span className="font-normal text-muted-foreground">(opcional)</span></p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PERFILES.filter((p) => !p.documentos).map((p) => (
                <button
                  key={p.id} type="button" onClick={() => setCaso(caso === p.id ? "" : p.id)} aria-pressed={caso === p.id}
                  className={`border px-3 py-1.5 text-sm transition-colors ${caso === p.id ? "border-primary bg-primary text-white font-semibold" : "border-[#4A4A4A] hover:border-[#8A8A8A]"}`}
                >
                  {p.arquetipo}
                </button>
              ))}
            </div>

            {error && <p className="mt-4 text-sm text-primary" role="alert">{error}</p>}
            <button type="submit" disabled={enviando} className="boton boton-primario mt-6">
              {enviando ? "Preparando tu guía…" : "Descargar la guía gratis"}
            </button>
            <button type="button" onClick={close} className="mt-2 w-full py-2 text-sm text-muted-foreground hover:text-foreground">
              Ahora no
            </button>
            <p className="mt-2 text-xs text-muted-foreground">
              Al enviar autorizás a CIRE a contactarte por WhatsApp o email por esta consulta. <a href="/politica-de-privacidad" className="underline">Política de privacidad</a>.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SalidaModal;
