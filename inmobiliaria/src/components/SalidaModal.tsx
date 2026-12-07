import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useExitIntent } from "@/hooks/useExitIntent";
import { PERFILES } from "@/data/perfiles";
import { leerAngulo, urlWhatsApp } from "@/data/formulario";
import { track, getAttribution } from "@/lib/tracking";

// Aviso de salida (mismo detector que cireinversores.com): si la persona se va sin dejar la ficha,
// le pedimos lo mínimo (nombre y WhatsApp) para escribirle. Entra al CRM como cualquier lead y lo toma el pulso diario.
// No ofrece un recurso descargable porque hoy no hay uno para vendedores: cuando exista (kit "La casa de tus viejos"), se suma acá.

const YA_ENVIO = "cire_form_submitted";

const SalidaModal = () => {
  const [habilitado, setHabilitado] = useState(true);
  const { show, close } = useExitIntent(habilitado);
  const [nombre, setNombre] = useState("");
  const [tel, setTel] = useState("");
  const [caso, setCaso] = useState("");
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (localStorage.getItem(YA_ENVIO)) setHabilitado(false); }, []);
  useEffect(() => { if (show) track("exit_intent_open", { landing: "inmobiliaria" }); }, [show]);

  const valido = nombre.trim().length >= 2 && /^[\d\s\-+()]{8,20}$/.test(tel.trim());

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valido) { setError("Completá tu nombre y un celular válido."); return; }
    setEnviando(true); setError("");
    const perfil = PERFILES.find((p) => p.id === caso);
    try {
      const { data, error: err } = await supabase.functions.invoke("inmo-submit-lead", {
        body: {
          name: nombre.trim(), phone: tel.trim(), consentWhatsapp: "Sí",
          problemType: perfil?.arquetipo || "",
          additionalInfo: "Ficha corta del aviso de salida: pidió que le escribamos por WhatsApp.",
          angle: leerAngulo(), attribution: getAttribution(),
        },
      });
      if (err || (data as any)?.error) throw new Error();
      localStorage.setItem(YA_ENVIO, Date.now().toString());
      track("lead_form_submit", { form_name: "CIRE vendedores salida", form_id: "exit_intent", problem_type: caso || null });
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
            <DialogTitle className="text-2xl font-extrabold normal-case">Listo, {nombre.trim().split(" ")[0]}.</DialogTitle>
            <DialogDescription className="mt-3 text-base text-foreground/85">
              Te escribimos por WhatsApp (lunes a viernes, de 9 a 18) para ver si tu propiedad aplica. Si preferís, arrancá vos la conversación.
            </DialogDescription>
            <a
              href={urlWhatsApp(`Hola CIRE, soy ${nombre.trim()}. Dejé mis datos en la web.`)} target="_blank" rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { location: "exit_intent" })}
              className="boton boton-wa mt-6"
            >
              Escribir por WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={enviar} className="p-7">
            <div className="h-1 w-12 bg-primary" aria-hidden="true" />
            <DialogTitle className="mt-5 text-[1.7rem] font-extrabold leading-tight normal-case">¿Te vas sin tu oferta?</DialogTitle>
            <DialogDescription className="mt-3 text-base text-foreground/80 leading-relaxed">
              Dejanos tu nombre y tu WhatsApp. Te escribimos para ver si podemos comprar tu propiedad. Sin compromiso.
            </DialogDescription>

            <div className="mt-6 space-y-3">
              <input className="campo" placeholder="Nombre" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nombre" />
              <input className="campo" placeholder="Celular con WhatsApp" type="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} aria-label="Celular con WhatsApp" />
            </div>

            <p className="mt-5 text-sm font-bold">¿Cuál es tu caso? <span className="font-normal text-muted-foreground">(opcional)</span></p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PERFILES.map((p) => (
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
              {enviando ? "Enviando…" : "Quiero que me escriban"}
            </button>
            <button type="button" onClick={close} className="mt-2 w-full py-2 text-sm text-muted-foreground hover:text-foreground">
              Ahora no
            </button>
            <p className="mt-2 text-xs text-muted-foreground">
              Al enviar autorizás a CIRE a contactarte por WhatsApp por esta consulta. <a href="/politica-de-privacidad" className="underline">Política de privacidad</a>.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SalidaModal;
