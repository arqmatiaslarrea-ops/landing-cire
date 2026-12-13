import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { utmActual } from "@/lib/utm";
import {
  PERFILES, CAPITAL, DISPONIBILIDAD, PLAZO, ESTIRA, CONTRATO, DECISION,
  DECISION_POR_PERFIL, EXPERIENCIA_POR_PERFIL, semaforo, urlWhatsApp, type Perfil,
} from "@/data/inversores";

// Ficha del inversor: segmenta por perfil (avatar I1 a I4) y hace las preguntas del semáforo.
// Guarda con inv-submit-lead igual que el formulario anterior: el CRM asigna avatar y semáforo con estos valores.
type Datos = {
  perfil: Perfil["id"] | ""; capital: string; disponibilidad: string; plazo: string; estira: string;
  contrato: string; decision: string; nombre: string; telefono: string; email: string; ciudad: string;
};
const VACIO: Datos = {
  perfil: "", capital: "", disponibilidad: "", plazo: "", estira: "", contrato: "", decision: "",
  nombre: "", telefono: "", email: "", ciudad: "",
};

const track = (event: string, params: Record<string, string | number> = {}) => {
  const w = window as any;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...params });
};

const Opcion = ({ activa, onClick, children }: { activa: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} aria-pressed={activa} className={`opcion ${activa ? "opcion-activa" : ""}`}>
    <span className="marca" aria-hidden="true" />
    <span>{children}</span>
  </button>
);

const Pregunta = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <fieldset>
    <legend className="mb-3 font-bold text-foreground">{titulo}</legend>
    <div className="grid gap-2">{children}</div>
  </fieldset>
);

const FichaInversor = ({ perfilInicial = "" }: { perfilInicial?: string }) => {
  const [d, setD] = useState<Datos>(VACIO);
  const [paso, setPaso] = useState(0);
  const [consentimiento, setConsentimiento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);

  // "Es mi caso" en los perfiles precarga el perfil y salta a la primera pregunta
  useEffect(() => {
    if (perfilInicial && PERFILES.some((p) => p.id === perfilInicial)) {
      setD((x) => ({ ...x, perfil: perfilInicial as Perfil["id"] }));
      setPaso(1);
      setListo(false);
    }
  }, [perfilInicial]);

  const colega = d.perfil === "I4";
  const pideDecision = d.perfil === "I1" || d.perfil === "I2";
  // El colega no pasa por las preguntas del semáforo: se trata como referidor.
  const pasos = colega ? ["perfil", "capital", "contacto"] : ["perfil", "capital", "plazos", "contacto"];
  const actual = pasos[paso];
  const set = (k: keyof Datos, v: string) => setD((x) => ({ ...x, [k]: v }));

  const completo = useMemo(() => {
    if (actual === "perfil") return !!d.perfil;
    if (actual === "capital") return !!d.capital && !!d.disponibilidad;
    if (actual === "plazos") return !!d.plazo && !!d.estira && !!d.contrato && (!pideDecision || !!d.decision);
    return (
      d.nombre.trim().length >= 2 &&
      /^[\d\s\-+()]{7,20}$/.test(d.telefono.trim()) &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) &&
      consentimiento
    );
  }, [actual, d, consentimiento, pideDecision]);

  const luz = colega ? "amarillo" : semaforo({ capital: d.capital, disponibilidad: d.disponibilidad, plazo: d.plazo, estira: d.estira, contrato: d.contrato });

  const enviar = async () => {
    setEnviando(true);
    setError("");
    const decision = DECISION_POR_PERFIL[d.perfil as Perfil["id"]] || d.decision;
    const experiencia = EXPERIENCIA_POR_PERFIL[d.perfil as Perfil["id"]] || "";
    const perfil = PERFILES.find((p) => p.id === d.perfil);
    try {
      const { data, error: err } = await supabase.functions.invoke("inv-submit-lead", {
        body: {
          tipo_lead: "calificado",
          nombre: d.nombre.trim(),
          email: d.email.trim(),
          telefono: d.telefono.trim(),
          ciudad: d.ciudad.trim(),
          capital: d.capital,
          perfil: d.contrato || undefined,
          experiencia: experiencia || undefined,
          decision,
          plazo: colega ? `Fondos: ${d.disponibilidad}` : `${d.plazo} · Fondos: ${d.disponibilidad}`,
          notas: perfil ? `Eligió en la web: ${perfil.arquetipo}` : undefined,
          fuente: "ficha_inversor_v2",
          datos: {
            capital: d.capital,
            disponibilidad: d.disponibilidad,
            plazo_inmoviliza: d.plazo,
            si_se_estira: d.estira,
            contrato_a_su_nombre: d.contrato,
            decision,
            experiencia,
            consentimiento_whatsapp: "Sí",
            ...utmActual(),
          },
        },
      });
      if (err || (data as any)?.success === false) throw err || new Error((data as any)?.error);
      track("form_submit", { event_label: "ficha_inversor_v2", perfil: d.perfil, semaforo: luz });
      setListo(true);
    } catch (e) {
      console.error(e);
      setError("No se pudo enviar. Tus respuestas siguen acá: probá de nuevo o escribinos por WhatsApp.");
    } finally {
      setEnviando(false);
    }
  };

  const avanzar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completo) return;
    if (paso === 0) track("form_start", { event_label: "ficha_inversor_v2", perfil: d.perfil });
    if (paso < pasos.length - 1) setPaso(paso + 1);
    else enviar();
  };

  if (listo) {
    const nombre = d.nombre.trim().split(" ")[0];
    const textoWa = `Hola Mati, soy ${d.nombre.trim()}. Completé la ficha de inversor en la web de CIRE.`;
    const mensajes = {
      verde: {
        titulo: `${nombre}, ya estás en la lista.`,
        texto: "Te escribo por WhatsApp para coordinar una llamada de 15 minutos. Cuando tenga la próxima operación, te mando el análisis completo y decidís con los números a la vista.",
      },
      amarillo: colega
        ? { titulo: `Gracias, ${nombre}.`, texto: "Te escribo por WhatsApp para contarte cómo trabajamos con colegas y cómo se reconoce tu gestión." }
        : { titulo: `Gracias, ${nombre}.`, texto: "Te escribo por WhatsApp para conocerte y ver qué operación encaja con tus plazos. No hay apuro: lo importante es que te sirva a vos." },
      rojo: {
        titulo: `Gracias por la sinceridad, ${nombre}.`,
        texto: "Con lo que me contaste, hoy una operación de Fix & Flip te podría poner en riesgo: una obra no devuelve el capital antes de tiempo. Te dejo en contacto y te aviso si armamos algo que te sirva.",
      },
    }[luz];
    return (
      <div className="py-2" role="status" aria-live="polite">
        <span className="dato text-primary">Ficha recibida</span>
        <p className="mt-3 text-2xl font-extrabold leading-tight text-foreground">{mensajes.titulo}</p>
        <p className="mt-4 text-foreground/85 leading-relaxed">{mensajes.texto}</p>
        <a
          href={urlWhatsApp(textoWa)} target="_blank" rel="noopener noreferrer"
          onClick={() => track("whatsapp_click", { location: "ficha_enviada" })}
          className="boton boton-wa mt-7"
        >
          Escribirle a Mati por WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={avanzar} noValidate>
      <div className="mb-6 flex items-center gap-3" aria-hidden="true">
        {pasos.map((p, i) => (
          <span key={p} className={`h-1 flex-1 ${i <= paso ? "bg-primary" : "bg-[#3A3A3A]"}`} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">Paso {paso + 1} de {pasos.length}</p>

      {actual === "perfil" && (
        <Pregunta titulo="¿Cuál es tu caso?">
          {PERFILES.map((p) => (
            <Opcion key={p.id} activa={d.perfil === p.id} onClick={() => set("perfil", p.id)}>{p.arquetipo}</Opcion>
          ))}
        </Pregunta>
      )}

      {actual === "capital" && (
        <div className="space-y-7">
          <Pregunta titulo={colega ? "¿Cuánto capital suman tus clientes, más o menos?" : "¿Cuánto capital pensás invertir?"}>
            {CAPITAL.map((o) => <Opcion key={o.value} activa={d.capital === o.value} onClick={() => set("capital", o.value)}>{o.label}</Opcion>)}
          </Pregunta>
          <Pregunta titulo={colega ? "¿Cuándo lo tendrían disponible?" : "¿Cuándo lo tenés disponible?"}>
            <div className="grid grid-cols-2 gap-2">
              {DISPONIBILIDAD.map((o) => <Opcion key={o.value} activa={d.disponibilidad === o.value} onClick={() => set("disponibilidad", o.value)}>{o.label}</Opcion>)}
            </div>
          </Pregunta>
        </div>
      )}

      {actual === "plazos" && (
        <div className="space-y-7">
          <Pregunta titulo="¿Por cuánto tiempo podés dejar el capital invertido?">
            {PLAZO.map((o) => <Opcion key={o.value} activa={d.plazo === o.value} onClick={() => set("plazo", o.value)}>{o.label}</Opcion>)}
          </Pregunta>
          <Pregunta titulo="Si la operación se estira 3 meses, ¿qué pasa?">
            {ESTIRA.map((o) => <Opcion key={o.value} activa={d.estira === o.value} onClick={() => set("estira", o.value)}>{o.label}</Opcion>)}
          </Pregunta>
          <Pregunta titulo="¿El capital puede ir a un contrato y un mutuo a tu nombre?">
            <div className="grid grid-cols-2 gap-2">
              {CONTRATO.map((o) => <Opcion key={o.value} activa={d.contrato === o.value} onClick={() => set("contrato", o.value)}>{o.label}</Opcion>)}
            </div>
          </Pregunta>
          {pideDecision && (
            <Pregunta titulo="¿Con quién decidís?">
              <div className="grid grid-cols-3 gap-2">
                {DECISION.map((o) => <Opcion key={o.value} activa={d.decision === o.value} onClick={() => set("decision", o.value)}>{o.label}</Opcion>)}
              </div>
            </Pregunta>
          )}
        </div>
      )}

      {actual === "contacto" && (
        <div className="space-y-4">
          <p className="font-bold text-foreground">¿Cómo te contacto?</p>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted-foreground">Nombre y apellido</span>
            <input className="campo" autoComplete="name" value={d.nombre} onChange={(e) => set("nombre", e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted-foreground">WhatsApp</span>
            <input className="campo" type="tel" inputMode="tel" autoComplete="tel" placeholder="11 1234 5678" value={d.telefono} onChange={(e) => set("telefono", e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted-foreground">Email</span>
            <input className="campo" type="email" autoComplete="email" value={d.email} onChange={(e) => set("email", e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted-foreground">Ciudad donde vivís (opcional)</span>
            <input className="campo" autoComplete="address-level2" value={d.ciudad} onChange={(e) => set("ciudad", e.target.value)} />
          </label>
          <label className="flex items-start gap-3 pt-1 text-sm text-foreground/85 leading-snug cursor-pointer">
            <input type="checkbox" className="check mt-0.5" checked={consentimiento} onChange={(e) => setConsentimiento(e.target.checked)} />
            <span>Acepto que CIRE me escriba por WhatsApp y por email sobre operaciones de inversión. Puedo pedir la baja cuando quiera.</span>
          </label>
        </div>
      )}

      {error && <p className="aviso aviso-corte mt-5" role="alert">{error}</p>}

      <div className="mt-7 flex gap-3">
        {paso > 0 && (
          <button type="button" onClick={() => setPaso(paso - 1)} className="boton boton-secundario !w-auto px-5">
            Volver
          </button>
        )}
        <button type="submit" disabled={!completo || enviando} className="boton boton-primario">
          {enviando ? "Enviando…" : paso < pasos.length - 1 ? "Siguiente" : "Enviar mi ficha"}
        </button>
      </div>
      {paso === 0 && <p className="mt-4 text-sm text-muted-foreground">4 preguntas, 2 minutos. Sin compromiso.</p>}
    </form>
  );
};

export default FichaInversor;
