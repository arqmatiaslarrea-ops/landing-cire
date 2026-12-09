import { useEffect, useState } from "react";
import { track } from "@/lib/tracking";
import { urlWhatsApp } from "@/data/formulario";

// Agenda propia: próximos 3 días hábiles, 3 horarios por día, cruzados con el calendario de Mati.
// Al confirmar, la llamada queda en el CRM; las invitaciones de calendario y los mails salen en segundo plano
// (la confirmación aparece en el momento). Recordatorios: un día, una hora y 15 minutos antes.
const API = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/crm-reservas`;
// Video de nutrición previo a la llamada (YouTube). Se configura en Vercel: VITE_VIDEO_PRELLAMADA.
const VIDEO = (import.meta.env.VITE_VIDEO_PRELLAMADA as string | undefined) || "";

type Dia = { dia: string; etiqueta: string; horarios: { hora: string; inicio: string }[] };
type Props = {
  leadId: string | null;
  origenLead: "inmo" | "inv";
  nombre: string;
  telefono: string;
  email?: string;
  unidad?: "inmobiliaria" | "desarrolladora";
  origen?: string;
  nota?: string;
  onVolver?: () => void;
  onAgendado?: (etiqueta: string) => void;
};

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const PREPARACION = [
  "Un lugar silencioso y 30 minutos sin apuro.",
  "Si los tenés, la dirección exacta y los papeles cerca. No hace falta tener todo.",
  "Si deciden varias personas, sumalas a la llamada.",
];

export default function AgendaLlamada({ leadId, origenLead, nombre, telefono, email, nota, onVolver, onAgendado }: Props) {
  const [dias, setDias] = useState<Dia[] | null>(null);
  const [diaSel, setDiaSel] = useState(0);
  const [horaSel, setHoraSel] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState<string | null>(null);
  const [previa, setPrevia] = useState(false); // ya tenía una llamada: se muestra esa en lugar de trabar la pantalla

  const cargar = () => {
    setError("");
    fetch(API).then((r) => r.json()).then((d) => setDias(d.dias || [])).catch(() => { setDias([]); setError("No pudimos cargar la agenda. Escribinos por WhatsApp."); });
  };
  useEffect(cargar, []);

  const dia = dias?.[diaSel];
  const horaElegida = dia?.horarios.find((h) => h.inicio === horaSel)?.hora;
  const diaElegido = capital((dia?.etiqueta || "").split(",")[0]);

  const confirmar = async () => {
    if (!horaSel) return;
    if (!leadId) { setError("Todavía estamos guardando tu ficha. Probá de nuevo en unos segundos."); return; }
    setEnviando(true); setError("");
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lead_id: leadId, origen_lead: origenLead, inicio: horaSel, nota }) });
      const d = await r.json();
      if (r.status === 409 && d.ya_agendada && d.etiqueta) {
        setPrevia(true);
        setListo(d.etiqueta);
        onAgendado?.(d.etiqueta);
        return;
      }
      if (!r.ok) {
        setError(d.error || "No pudimos agendar. Probá con otro horario.");
        if (d.dias) { setDias(d.dias); setHoraSel(null); }
        return;
      }
      setListo(d.etiqueta);
      onAgendado?.(d.etiqueta);
    } catch {
      setError("No pudimos agendar. Probá de nuevo o escribinos por WhatsApp.");
    } finally {
      setEnviando(false);
    }
  };

  // ---------- confirmada ----------
  if (listo) {
    const [diaTxt, horaTxt] = capital(listo).split(/,\s*(?=\d{2}:\d{2})/);
    return (
      <div aria-live="polite">
        <p className="text-sm font-bold text-primary">{previa ? "Ya tenías esta llamada agendada" : "Llamada agendada"}</p>
        <p className="mt-2 text-3xl md:text-[2.1rem] font-extrabold leading-tight text-foreground">{diaTxt}</p>
        {horaTxt && <p className="text-3xl md:text-[2.1rem] font-extrabold leading-tight text-primary">{horaTxt}</p>}
        <p className="mt-3 text-foreground/85">
          Te llama el Arq. Matías Larrea al {telefono}.{!previa && email ? " La invitación ya va camino a tu mail." : ""}
        </p>
        {previa && (
          <a
            href={urlWhatsApp(`Hola CIRE, soy ${nombre}. Tengo una llamada agendada el ${listo.replace(/ h$/, "")} y necesito otro horario.`)}
            target="_blank" rel="noopener noreferrer"
            onClick={() => track("whatsapp_click", { location: "agenda_reprogramar" })}
            className="mt-3 inline-block text-sm font-semibold text-foreground underline underline-offset-4 decoration-primary hover:text-primary"
          >
            ¿Necesitás otro horario? Pedilo por WhatsApp
          </a>
        )}

        {VIDEO && (
          <a
            href={VIDEO} target="_blank" rel="noopener noreferrer"
            onClick={() => track("video_prellamada_click", { location: "call_confirmed" })}
            className="group mt-6 grid grid-cols-[6.5rem_1fr] items-center gap-4 bg-[#1C1C1C] p-3 hover:bg-[#111] transition-colors"
          >
            <span className="relative flex aspect-video items-center justify-center bg-primary">
              <span aria-hidden="true" className="ml-1 h-0 w-0 border-y-[11px] border-y-transparent border-l-[18px] border-l-white" />
            </span>
            <span>
              <span className="block font-bold text-foreground group-hover:text-primary">Antes de la llamada, mirá este video</span>
              <span className="block text-sm text-muted-foreground">Cómo es la llamada y quiénes somos. 2 minutos.</span>
            </span>
          </a>
        )}

        <div className="mt-6 border-t border-border pt-5">
          <p className="font-bold text-foreground">Para aprovecharla</p>
          <ul className="mt-3 space-y-2.5">
            {PREPARACION.map((t) => (
              <li key={t} className="flex gap-3 text-foreground/85 leading-snug">
                <span aria-hidden="true" className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 bg-primary" />{t}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted-foreground">
            Te avisamos un día antes, una hora antes y 15 minutos antes.
          </p>
        </div>
      </div>
    );
  }

  // ---------- reservando ----------
  if (enviando) {
    return (
      <div aria-live="polite" className="py-6">
        <p className="text-sm font-bold text-primary">Reservando tu horario…</p>
        <p className="mt-2 text-3xl font-extrabold text-foreground">{diaElegido} · {horaElegida} h</p>
        <div className="mt-6 h-1 w-full overflow-hidden bg-secondary" aria-hidden="true">
          <div className="reservando h-full w-1/3 bg-primary" />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">Estamos chequeando la agenda de Mati para que nadie más tome ese horario. Tarda unos segundos.</p>
      </div>
    );
  }

  // ---------- elegir horario ----------
  return (
    <div className="text-left">
      {onVolver && (
        <button type="button" onClick={onVolver} className="mb-4 text-sm font-semibold text-muted-foreground hover:text-foreground">
          Volver
        </button>
      )}

      <div className="border-b border-border pb-5 mb-5">
        <p className="text-2xl font-extrabold text-foreground">Agendá la llamada, {nombre.trim().split(" ")[0]}</p>
        <p className="mt-2 text-muted-foreground">30 minutos por teléfono con el Arq. Matías Larrea. Te llamamos al {telefono}.</p>
      </div>

      {dias === null && <p className="text-muted-foreground py-6">Buscando horarios libres…</p>}
      {dias && dias.length === 0 && !error && <p className="text-muted-foreground py-6">No quedan horarios libres en los próximos días. Escribinos por WhatsApp y coordinamos.</p>}

      {dias && dias.length > 0 && (
        <>
          <p className="font-bold text-foreground mb-3">Día</p>
          <div className="grid grid-cols-3 gap-2 mb-5" role="radiogroup" aria-label="Día">
            {dias.map((d, i) => {
              const [dsem, ...resto] = d.etiqueta.split(" ");
              return (
                <button
                  key={d.dia} type="button" role="radio" aria-checked={i === diaSel}
                  onClick={() => { setDiaSel(i); setHoraSel(null); }}
                  className={`border px-2 py-3 text-center transition-colors ${i === diaSel ? "border-primary bg-primary text-white" : "border-[#4A4A4A] text-foreground hover:border-[#8A8A8A]"}`}
                >
                  <span className="block text-sm">{capital(dsem.replace(",", ""))}</span>
                  <span className="block font-extrabold text-lg">{resto.join(" ").replace(/ de /, " ")}</span>
                </button>
              );
            })}
          </div>

          <p className="font-bold text-foreground mb-3">Horario</p>
          <div className="grid grid-cols-3 gap-2 mb-6" role="radiogroup" aria-label="Horario">
            {dia?.horarios.map((h) => (
              <button
                key={h.inicio} type="button" role="radio" aria-checked={horaSel === h.inicio}
                onClick={() => setHoraSel(h.inicio)}
                className={`border py-3 font-extrabold text-lg transition-colors ${horaSel === h.inicio ? "border-primary bg-primary text-white" : "border-[#4A4A4A] text-foreground hover:border-[#8A8A8A]"}`}
              >
                {h.hora}
              </button>
            ))}
          </div>

          <button type="button" onClick={confirmar} disabled={!horaSel} className="boton boton-primario">
            {horaSel ? `Confirmar ${diaElegido.toLowerCase()} a las ${horaElegida}` : "Elegí un horario"}
          </button>
          <p className="text-xs text-muted-foreground mt-3">Horario de Buenos Aires.</p>
        </>
      )}

      {error && <p className="text-sm text-primary mt-4" role="alert">{error}</p>}
    </div>
  );
}
