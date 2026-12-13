import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AgendaLlamada from "@/components/AgendaLlamada";
import { track, getAttribution } from "@/lib/tracking";
import {
  AFECTACIONES, AMBIENTES, AUTORIZACIONES, BARRIOS, DATOS_VACIOS, FUERA_DE_CABA, PLAZOS, PRECIOS, QUIEN_CARGA, RELACIONES, SITUACIONES, TIPOS,
  calificar, leerAngulo, urlWhatsApp, mensajeFicha, URGENCIAS, type Datos,
} from "@/data/formulario";

// Formulario v2 (06/12/2026): con fricción a propósito. Filtra y califica antes de que hable una persona.
// Lo que se pregunta acá el bot no lo vuelve a preguntar: viaja al perfil del vendedor en el CRM.
// 13/12: en "Quién vende" se pregunta primero quién carga la ficha. Si es una inmobiliaria o corredor que trae
// la propiedad de un cliente, se piden su nombre y la autorización del dueño, y los textos dejan de hablarle como dueño.

const DUPLICATE_KEY = "cire_form_submitted";
const ACTION_TIMEOUT_MS = 5 * 60 * 1000;

const PASOS = ["La propiedad", "Quién vende", "Su situación", "Tiempos y precio", "Tus datos"];

// ---------- piezas de interfaz ----------
const Opcion = ({ activo, onClick, children, multiple = false, peligro = false }: {
  activo: boolean; onClick: () => void; children: React.ReactNode; multiple?: boolean; peligro?: boolean;
}) => (
  <button
    type="button"
    role={multiple ? "checkbox" : "radio"}
    aria-checked={activo}
    onClick={onClick}
    className={`opcion ${activo ? (peligro ? "opcion-peligro" : "opcion-activa") : ""}`}
  >
    <span aria-hidden="true" className={`marca ${multiple ? "" : "marca-redonda"}`} />
    <span>{children}</span>
  </button>
);

const Pregunta = ({ titulo, ayuda, id }: { titulo: string; ayuda?: string; id?: string }) => (
  <div className="mb-3">
    <p id={id} className="font-bold text-foreground leading-snug">{titulo}</p>
    {ayuda && <p className="mt-0.5 text-sm text-muted-foreground">{ayuda}</p>}
  </div>
);

const Campo = ({ id, label, opcional, children }: { id: string; label: string; opcional?: boolean; children: React.ReactNode }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-semibold text-foreground mb-1.5">
      {label} {opcional && <span className="font-normal text-muted-foreground">(opcional)</span>}
    </label>
    {children}
  </div>
);

const Aviso = ({ children, tono = "neutro" }: { children: React.ReactNode; tono?: "neutro" | "corte" }) => (
  <div role="status" className={`aviso ${tono === "corte" ? "aviso-corte" : ""}`}>{children}</div>
);

// ---------- formulario ----------
const LeadForm = ({ situacion = "" }: { situacion?: string }) => {
  const [paso, setPaso] = useState(0);
  const [d, setD] = useState<Datos>(DATOS_VACIOS);
  const [enviado, setEnviado] = useState(false);
  const [yaEnvio, setYaEnvio] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const [agendando, setAgendando] = useState(false);
  const [intento, setIntento] = useState(false); // muestra los faltantes recién cuando intenta avanzar
  const accionRef = useRef(false);
  const alertaRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const empezoRef = useRef(false);
  const cajaRef = useRef<HTMLDivElement>(null);
  const angulo = useRef("");

  useEffect(() => {
    angulo.current = leerAngulo();
    if (localStorage.getItem(DUPLICATE_KEY)) setYaEnvio(true);
    return () => { if (alertaRef.current) clearTimeout(alertaRef.current); };
  }, []);

  // Situación elegida en otra parte de la página: precarga la respuesta.
  // El perfil "inmobiliaria" no es una situación: precarga quién carga la ficha.
  useEffect(() => {
    if (situacion === "inmobiliaria") setD((p) => ({ ...p, quienCarga: "inmobiliaria", ownership: p.ownership === "familiar" ? "" : p.ownership }));
    else if (situacion) setD((p) => ({ ...p, problemType: situacion }));
  }, [situacion]);

  const set = <K extends keyof Datos>(k: K, v: Datos[K]) => {
    if (!empezoRef.current) {
      empezoRef.current = true;
      track("lead_form_start", { form_name: "CIRE vendedores", form_id: "lead_form", form_version: "v2" });
    }
    setD((p) => ({ ...p, [k]: v }));
  };

  // Cambiar quién carga: la inmobiliaria no ve la opción "familiar" y el dueño no tiene datos de inmobiliaria
  const elegirQuien = (v: string) => {
    set("quienCarga", v);
    setD((p) => v === "inmobiliaria"
      ? { ...p, ownership: p.ownership === "familiar" ? "" : p.ownership, ownersAgree: p.ownership === "familiar" ? "" : p.ownersAgree }
      : { ...p, inmobiliariaNombre: "", autorizacionDueno: "" });
  };

  // Si deja de ser urgente, se borra la respuesta de 30-45 días (no aplica: plazo estándar de 90)
  const elegirUrgencia = (v: string) => {
    set("urgency", v);
    if (v !== "urgente") setD((p) => ({ ...p, closeIn45: "", timeRestriction: "" }));
  };

  const toggleAfectacion = (v: string) => {
    setD((p) => {
      let a = p.afectaciones.includes(v) ? p.afectaciones.filter((x) => x !== v) : [...p.afectaciones, v];
      if (v === "ninguna" || v === "no_se") a = a.includes(v) ? [v] : [];
      else a = a.filter((x) => x !== "ninguna" && x !== "no_se");
      return { ...p, afectaciones: a };
    });
  };

  // ---------- validación por paso ----------
  const inmo = d.quienCarga === "inmobiliaria";
  const tx = (dueno: string, inmobiliaria: string) => (inmo ? inmobiliaria : dueno); // texto según quién carga
  const fueraDeCaba = d.neighborhood === FUERA_DE_CABA;
  const ocupada = d.afectaciones.includes("ocupada");
  const varios = d.ownership === "copropietario" || d.ownership === "heredero_declaratoria";
  const linkOk = d.listed !== "si" || /^https?:\/\/\S+\.\S+/i.test(d.listingUrl.trim());
  const telOk = /^[\d\s\-+()]{8,20}$/.test(d.phone.trim());
  const mailOk = !d.email || /^\S+@\S+\.\S+$/.test(d.email.trim());

  const faltantes: string[][] = [
    [
      !d.propertyAddress.trim() && "la dirección",
      !d.neighborhood && "el barrio",
      !d.propertyType && "el tipo de propiedad",
      !d.propertySize.trim() && "los metros aproximados",
    ].filter(Boolean) as string[],
    [
      !d.quienCarga && "quién carga la ficha",
      inmo && !d.inmobiliariaNombre.trim() && "el nombre de la inmobiliaria",
      inmo && !d.autorizacionDueno && "si tenés autorización del dueño",
      !d.ownership && tx("tu relación con la propiedad", "quiénes son los dueños"),
      varios && !d.ownersCount && "cuántos dueños son",
      (varios || d.ownership === "familiar") && !d.ownersAgree && "si están de acuerdo en vender",
    ].filter(Boolean) as string[],
    [
      !d.problemType && tx("qué describe tu caso", "qué describe el caso"),
      d.afectaciones.length === 0 && "si tiene alguna afectación",
      !d.listed && "si está publicada",
      !linkOk && "el link de la publicación",
    ].filter(Boolean) as string[],
    [
      !d.urgency && tx("para cuándo necesitás vender", "para cuándo necesita vender el dueño"),
      d.urgency === "urgente" && !d.closeIn45 && tx("si avanzarías en 30 a 45 días", "si el dueño avanzaría en 30 a 45 días"),
      d.urgency === "urgente" && d.closeIn45 === "con_restriccion" && !d.timeRestriction.trim() && "cuál es la restricción",
      !d.priceExpectation && tx("qué esperás del precio", "qué espera el dueño del precio"),
    ].filter(Boolean) as string[],
    [
      d.name.trim().length < 2 && "tu nombre",
      !telOk && "un celular válido",
      !mailOk && "un email válido",
      !d.whatsappConsent && "tu autorización para contactarte",
    ].filter(Boolean) as string[],
  ];
  const bloqueado = (paso === 0 && fueraDeCaba) || (paso === 2 && ocupada);

  const irA = (n: number) => {
    setPaso(n);
    setIntento(false);
    track("lead_form_step", { form_version: "v2", step: n + 1 });
    requestAnimationFrame(() => cajaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const siguiente = () => {
    if (bloqueado) return;
    if (faltantes[paso].length) { setIntento(true); return; }
    if (paso < PASOS.length - 1) irA(paso + 1);
  };

  // ---------- envío ----------
  const etiquetaPrecio = PRECIOS.find((p) => p.valor === d.priceExpectation)?.etiqueta || d.priceExpectation;
  const etiquetaSituacion = SITUACIONES.find((s) => s.valor === d.problemType)?.texto || d.problemType;
  const urgenciaCompat = URGENCIAS.find((u) => u.valor === d.urgency)?.texto || "";

  const payload = () => ({
    formVersion: "v2",
    quienCarga: d.quienCarga,
    inmobiliariaNombre: inmo ? d.inmobiliariaNombre.trim() : "",
    autorizacionDueno: inmo ? d.autorizacionDueno : "",
    name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim(),
    propertyAddress: d.propertyAddress.trim(), neighborhood: d.neighborhood,
    propertyType: d.propertyType, roomsCount: d.roomsCount, propertySize: d.propertySize.trim(), hasExpenses: d.hasExpenses.trim(),
    problemType: etiquetaSituacion, urgency: urgenciaCompat,
    priceExpectation: etiquetaPrecio, expectedPrice: d.expectedPrice.trim(),
    additionalInfo: d.additionalInfo.trim(),
    consentWhatsapp: d.whatsappConsent ? "Sí" : "No",
    ownership: d.ownership, ownersCount: d.ownersCount, ownersAgree: d.ownersAgree,
    afectaciones: d.afectaciones, listed: d.listed, listingUrl: d.listingUrl.trim(),
    closeIn45: d.closeIn45, timeRestriction: d.timeRestriction.trim(),
    angle: angulo.current, website: d.website,
    attribution: getAttribution(),
  });

  const guardar = async () => {
    setGuardando(true);
    setErrorGuardado(null);
    try {
      const { data, error } = await supabase.functions.invoke("inmo-submit-lead", { body: payload() });
      if (error) throw new Error(error.message || "No pudimos guardar tus datos");
      if ((data as any)?.error) throw new Error((data as any).error);
      const id = (data as any)?.id ?? null;
      const r = (data as any)?.ref || (id ? `L-${String(id).replace(/-/g, "").slice(0, 4).toUpperCase()}` : null);
      setLeadId(id);
      setRef(r);
      track("lead_form_submit", {
        form_name: "CIRE vendedores", form_id: "lead_form", form_version: "v2", lead_id: id,
        calificacion: calificar(d), problem_type: d.problemType || null, angulo: angulo.current || null,
        quien_carga: d.quienCarga || null,
      });
      return true;
    } catch (e) {
      setErrorGuardado(e instanceof Error ? e.message : "Error desconocido");
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const alertaSinAccion = async () => {
    if (accionRef.current) return;
    const p = payload();
    await supabase.functions.invoke("inmo-followup", {
      body: {
        leadName: p.name, leadEmail: p.email, leadPhone: p.phone, propertyAddress: p.propertyAddress,
        neighborhood: p.neighborhood, problemType: p.problemType, urgency: p.urgency,
        priceExpectation: p.priceExpectation, expectedPrice: p.expectedPrice, additionalInfo: p.additionalInfo,
      },
    }).catch(() => undefined);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (faltantes[4].length) { setIntento(true); return; }
    if (localStorage.getItem(DUPLICATE_KEY)) { setYaEnvio(true); return; }
    localStorage.setItem(DUPLICATE_KEY, Date.now().toString());
    setEnviado(true);
    requestAnimationFrame(() => document.getElementById("formulario")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    alertaRef.current = setTimeout(alertaSinAccion, ACTION_TIMEOUT_MS);
    await guardar();
  };

  const accion = () => {
    accionRef.current = true;
    if (alertaRef.current) clearTimeout(alertaRef.current);
  };

  const abrirWhatsApp = () => {
    accion();
    track("whatsapp_click", { location: "post_form", lead_id: leadId });
    window.open(urlWhatsApp(mensajeFicha(d, ref, angulo.current)), "_blank", "noopener,noreferrer");
  };

  // ---------- pantallas finales ----------
  if (yaEnvio && !enviado) {
    return (
      <div className="py-4">
        <p className="text-2xl font-extrabold text-foreground">Ya nos mandaste tu ficha</p>
        <p className="mt-2 text-muted-foreground">Si querés sumar algo o tenés otra propiedad, escribinos por WhatsApp.</p>
        <a
          href={urlWhatsApp("Hola CIRE, ya completé la ficha en la web y quiero sumar información.")}
          target="_blank" rel="noopener noreferrer"
          onClick={() => track("whatsapp_click", { location: "already_submitted" })}
          className="boton boton-wa mt-6"
        >
          Escribir por WhatsApp
        </a>
      </div>
    );
  }

  if (enviado && agendando) {
    const ubicacion = [d.propertyAddress, d.neighborhood].filter(Boolean).join(", ");
    const nota = [ubicacion && `Propiedad: ${ubicacion}`, inmo && `Carga una inmobiliaria: ${d.inmobiliariaNombre.trim()}`].filter(Boolean).join(" · ");
    return (
      <AgendaLlamada
        leadId={leadId} origenLead="inmo" nombre={d.name} telefono={d.phone} email={d.email || undefined}
        unidad="inmobiliaria" origen="cireinmobiliaria.com" nota={nota || undefined}
        onVolver={() => setAgendando(false)}
        onAgendado={() => { accion(); track("call_scheduled", { location: "post_form", lead_id: leadId }); }}
      />
    );
  }

  if (enviado) {
    const cal = calificar(d);
    const nombre = d.name.trim().split(" ")[0];
    return (
      <div className="py-2" aria-live="polite">
        <p className="dato text-primary">{ref ? `Ficha ${ref}` : guardando ? "Guardando tu ficha…" : "Ficha recibida"}</p>
        {cal === "no_califica" ? (
          <>
            <p className="mt-2 text-2xl font-extrabold text-foreground">Gracias, {nombre}.</p>
            <p className="mt-3 text-foreground/85 leading-relaxed">
              {fueraDeCaba
                ? "Por ahora compramos solo en la Ciudad de Buenos Aires, así que no vamos a poder ofertar por esta propiedad."
                : ocupada
                  ? "No compramos propiedades ocupadas. Si la situación cambia, volvé a escribirnos y la miramos."
                  : "Para comprar necesitamos que la sucesión tenga declaratoria de herederos. Te vamos a escribir para orientarte sobre cómo avanzar."}
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-2xl font-extrabold text-foreground">Listo, {nombre}. Seguimos por WhatsApp.</p>
            <p className="mt-3 text-foreground/85 leading-relaxed">
              Ya tenemos los datos de la propiedad: no te los vamos a volver a pedir. Escribinos y te respondemos en el momento para coordinar la llamada con quien toma tu caso.
            </p>
            <button type="button" onClick={abrirWhatsApp} className="boton boton-wa mt-6">Seguir por WhatsApp</button>
            <button type="button" onClick={() => { setAgendando(true); track("schedule_open", { location: "post_form", lead_id: leadId }); }} className="boton boton-secundario mt-3">
              Prefiero agendar una llamada
            </button>
          </>
        )}
        {errorGuardado && (
          <Aviso>
            <p className="font-semibold">No pudimos guardar tu ficha.</p>
            <p className="mt-1 text-sm text-muted-foreground">Revisá tu conexión y volvé a intentar, o escribinos por WhatsApp.</p>
            <button type="button" onClick={guardar} disabled={guardando} className="boton boton-secundario mt-3">
              {guardando ? "Reintentando…" : "Reintentar"}
            </button>
          </Aviso>
        )}
      </div>
    );
  }

  // ---------- pasos ----------
  const falta = intento && faltantes[paso].length > 0;

  return (
    <div ref={cajaRef} className="scroll-mt-6">
      {/* Avance: segmentos rectos, uno por paso */}
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-bold text-foreground">{PASOS[paso]}</p>
        <p className="dato text-muted-foreground">Paso {paso + 1} de {PASOS.length}</p>
      </div>
      <div className="mt-3 mb-6 grid grid-cols-5 gap-1" aria-hidden="true">
        {PASOS.map((_, i) => <span key={i} className={`h-1 ${i <= paso ? "bg-primary" : "bg-secondary"}`} />)}
      </div>

      <form onSubmit={enviar} noValidate className="space-y-6">
        {/* trampa para bots */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={d.website}
          onChange={(e) => set("website", e.target.value)} className="hidden" aria-hidden="true" />

        {paso === 0 && (
          <>
            <Campo id="direccion" label="Calle y altura">
              <input id="direccion" className="campo" autoComplete="street-address" placeholder="Ej.: Av. Corrientes 4500"
                value={d.propertyAddress} onChange={(e) => set("propertyAddress", e.target.value)} />
            </Campo>
            <Campo id="barrio" label="Barrio">
              <select id="barrio" className="campo" value={d.neighborhood} onChange={(e) => set("neighborhood", e.target.value)}>
                <option value="">Elegí el barrio</option>
                {BARRIOS.map((b) => <option key={b} value={b}>{b}</option>)}
                <option value={FUERA_DE_CABA}>Está fuera de CABA</option>
              </select>
            </Campo>
            {fueraDeCaba && (
              <Aviso tono="corte">
                <p className="font-semibold">Por ahora compramos solo en CABA.</p>
                <p className="mt-1 text-sm">Si tenés otra propiedad dentro de la Ciudad, elegí su barrio y seguimos.</p>
              </Aviso>
            )}
            {!fueraDeCaba && (
              <>
                <div role="radiogroup" aria-labelledby="p-tipo">
                  <Pregunta id="p-tipo" titulo="Tipo de propiedad" />
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {TIPOS.map((t) => <Opcion key={t} activo={d.propertyType === t} onClick={() => set("propertyType", t)}>{t}</Opcion>)}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Campo id="ambientes" label="Ambientes" opcional>
                    <select id="ambientes" className="campo" value={d.roomsCount} onChange={(e) => set("roomsCount", e.target.value)}>
                      <option value="">—</option>
                      {AMBIENTES.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </Campo>
                  <Campo id="m2" label="Metros aprox.">
                    <input id="m2" className="campo" inputMode="numeric" placeholder="Ej.: 65"
                      value={d.propertySize} onChange={(e) => set("propertySize", e.target.value.replace(/[^\d.,]/g, ""))} />
                  </Campo>
                </div>
                <Campo id="expensas" label="¿Paga expensas? ¿Cuánto?" opcional>
                  <input id="expensas" className="campo" placeholder="Ej.: Sí, $50.000 por mes"
                    value={d.hasExpenses} onChange={(e) => set("hasExpenses", e.target.value)} />
                </Campo>
              </>
            )}
          </>
        )}

        {paso === 1 && (
          <>
            <div role="radiogroup" aria-labelledby="p-quien">
              <Pregunta id="p-quien" titulo="¿Quién está cargando la ficha?" />
              <div className="grid gap-2">
                {QUIEN_CARGA.map((q) => (
                  <Opcion key={q.valor} activo={d.quienCarga === q.valor} onClick={() => elegirQuien(q.valor)}>{q.texto}</Opcion>
                ))}
              </div>
            </div>
            {inmo && (
              <>
                <Campo id="inmobiliaria" label="Nombre de la inmobiliaria">
                  <input id="inmobiliaria" className="campo" autoComplete="organization" placeholder="Si trabajás por tu cuenta, poné tu nombre"
                    value={d.inmobiliariaNombre} onChange={(e) => set("inmobiliariaNombre", e.target.value)} />
                </Campo>
                <div role="radiogroup" aria-labelledby="p-autorizacion">
                  <Pregunta id="p-autorizacion" titulo="¿Tenés autorización del dueño para ofrecerla?" />
                  <div className="grid grid-cols-3 gap-2">
                    {AUTORIZACIONES.map((a) => (
                      <Opcion key={a.valor} activo={d.autorizacionDueno === a.valor} onClick={() => set("autorizacionDueno", a.valor)}>{a.texto}</Opcion>
                    ))}
                  </div>
                </div>
                <Aviso>Respetamos tu comisión. Te decimos rápido si podemos comprar y, si aplica, coordinamos la visita con vos.</Aviso>
              </>
            )}
            {d.quienCarga && (
            <div role="radiogroup" aria-labelledby="p-rel">
              <Pregunta id="p-rel" titulo={tx("¿Qué relación tenés con la propiedad?", "¿Quiénes son los dueños?")} ayuda="Para comprar necesitamos que vendan todos los titulares." />
              <div className="grid gap-2">
                {RELACIONES.filter((r) => !inmo || r.textoInmo).map((r) => (
                  <Opcion key={r.valor} activo={d.ownership === r.valor} onClick={() => { set("ownership", r.valor); set("ownersAgree", ""); set("ownersCount", ""); }}>
                    {inmo ? r.textoInmo : r.texto}
                  </Opcion>
                ))}
              </div>
            </div>
            )}
            {varios && (
              <div role="radiogroup" aria-labelledby="p-cuantos">
                <Pregunta id="p-cuantos" titulo="¿Cuántos son en total?" />
                <div className="grid grid-cols-3 gap-2">
                  {["2", "3", "4 o más"].map((n) => <Opcion key={n} activo={d.ownersCount === n} onClick={() => set("ownersCount", n)}>{n}</Opcion>)}
                </div>
              </div>
            )}
            {(varios || d.ownership === "familiar") && (
              <div role="radiogroup" aria-labelledby="p-acuerdo">
                <Pregunta id="p-acuerdo" titulo={d.ownership === "familiar" ? "¿Los dueños están de acuerdo en vender?" : "¿Están todos de acuerdo en vender?"} />
                <div className="grid grid-cols-3 gap-2">
                  {[["si", "Sí"], ["no", "No"], ["no_se", d.ownership === "familiar" ? "Todavía no lo hablamos" : "No sé"]].map(([v, t]) => (
                    <Opcion key={v} activo={d.ownersAgree === v} onClick={() => set("ownersAgree", v)}>{t}</Opcion>
                  ))}
                </div>
              </div>
            )}
            {d.ownership === "familiar" && (
              <Aviso>Podés empezar vos. En la llamada vemos cómo sumar a tus padres a la conversación.</Aviso>
            )}
            {d.ownership === "heredero_sin_declaratoria" && (
              <Aviso>{tx("Para comprar necesitamos la declaratoria de herederos. Podés seguir: te orientamos sobre cómo avanzar con la sucesión.",
                "Para comprar necesitamos la declaratoria de herederos. Podés seguir: lo vemos con vos y orientamos a los herederos sobre cómo avanzar.")}</Aviso>
            )}
          </>
        )}

        {paso === 2 && (
          <>
            <div role="radiogroup" aria-labelledby="p-sit">
              <Pregunta id="p-sit" titulo={tx("¿Qué describe mejor tu caso?", "¿Qué describe mejor el caso?")} />
              <div className="grid grid-cols-2 gap-2">
                {SITUACIONES.map((s) => <Opcion key={s.valor} activo={d.problemType === s.valor} onClick={() => set("problemType", s.valor)}>{inmo ? s.textoInmo : s.texto}</Opcion>)}
              </div>
            </div>
            <div role="group" aria-labelledby="p-afec">
              <Pregunta id="p-afec" titulo="¿Tiene alguna de estas situaciones?" ayuda="Marcá todas las que correspondan." />
              <div className="grid grid-cols-2 gap-2">
                {AFECTACIONES.map((a) => (
                  <Opcion key={a.valor} multiple peligro={a.valor === "ocupada"} activo={d.afectaciones.includes(a.valor)} onClick={() => toggleAfectacion(a.valor)}>
                    {a.texto}
                  </Opcion>
                ))}
              </div>
            </div>
            {ocupada && (
              <Aviso tono="corte">
                <p className="font-semibold">No compramos propiedades ocupadas.</p>
                <p className="mt-1 text-sm">Si se libera, volvé y la miramos. Embargos, deudas e hipotecas sí los analizamos.</p>
              </Aviso>
            )}
            {!ocupada && (
              <div role="radiogroup" aria-labelledby="p-pub">
                <Pregunta id="p-pub" titulo={tx("¿Está publicada con una inmobiliaria?", "¿Está publicada?")} />
                <div className="grid grid-cols-2 gap-2">
                  <Opcion activo={d.listed === "si"} onClick={() => set("listed", "si")}>Sí, te paso el link</Opcion>
                  <Opcion activo={d.listed === "no"} onClick={() => { set("listed", "no"); set("listingUrl", ""); }}>No está publicada</Opcion>
                </div>
                {d.listed === "si" && (
                  <div className="mt-3">
                    <Campo id="link" label="Link de la publicación">
                      <input id="link" type="url" className="campo" placeholder="https://…" value={d.listingUrl} onChange={(e) => set("listingUrl", e.target.value)} />
                    </Campo>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {paso === 3 && (
          <>
            <div role="radiogroup" aria-labelledby="p-urgencia">
              <Pregunta id="p-urgencia" titulo={tx("¿Para cuándo necesitás vender?", "¿Para cuándo necesita vender el dueño?")} />
              <div className="grid gap-2">
                {URGENCIAS.map((u) => <Opcion key={u.valor} activo={d.urgency === u.valor} onClick={() => elegirUrgencia(u.valor)}>{u.texto}</Opcion>)}
              </div>
            </div>
            {/* Solo si es urgente: si no, el plazo es el estándar de 90 días (Mati, 06/12) */}
            {d.urgency === "urgente" && (
            <div role="radiogroup" aria-labelledby="p-plazo">
              <Pregunta id="p-plazo" titulo={tx("Si llegamos a un valor de común acuerdo, ¿podrías avanzar en los próximos 30 a 45 días?",
                "Si llegamos a un valor de común acuerdo, ¿el dueño podría avanzar en los próximos 30 a 45 días?")} />
              <div className="grid gap-2">
                {PLAZOS.map((p) => <Opcion key={p.valor} activo={d.closeIn45 === p.valor} onClick={() => set("closeIn45", p.valor)}>{p.texto}</Opcion>)}
              </div>
              {d.closeIn45 === "con_restriccion" && (
                <div className="mt-3">
                  <Campo id="restriccion" label="¿Cuál?">
                    <input id="restriccion" className="campo" placeholder={tx("Ej.: necesito mudarme antes de marzo", "Ej.: tiene que mudarse antes de marzo")}
                      value={d.timeRestriction} onChange={(e) => set("timeRestriction", e.target.value)} />
                  </Campo>
                </div>
              )}
            </div>
            )}
            {d.urgency && d.urgency !== "urgente" && (
              <p className="text-sm text-muted-foreground -mt-2">{tx("Perfecto. En ese caso trabajamos con el plazo estándar: escritura en hasta 90 días desde que aceptás la oferta.",
                "Perfecto. En ese caso trabajamos con el plazo estándar: escritura en hasta 90 días desde que el dueño acepta la oferta.")}</p>
            )}
            <div role="radiogroup" aria-labelledby="p-precio">
              <Pregunta id="p-precio" titulo={tx("¿Qué esperás del precio?", "¿Qué espera el dueño del precio?")} />
              <div className="grid gap-2">
                {PRECIOS.map((p) => <Opcion key={p.valor} activo={d.priceExpectation === p.valor} onClick={() => set("priceExpectation", p.valor)}>{p.texto}</Opcion>)}
              </div>
            </div>
            {d.priceExpectation === "maximo" && (
              <Aviso>
                {tx("Compramos con descuento porque asumimos el riesgo, la obra y los trámites. Si lo que buscás es el precio máximo y podés esperar, quizás te convenga otra opción. Igual podés seguir.",
                  "Compramos con descuento porque asumimos el riesgo, la obra y los trámites. Si el dueño busca el precio máximo y puede esperar, quizás le convenga otra opción. Igual podés seguir.")}
              </Aviso>
            )}
            <Campo id="valor" label={tx("¿Cuánto pretendés, en dólares?", "¿Cuánto pretende el dueño, en dólares?")} opcional>
              <input id="valor" className="campo" inputMode="numeric" placeholder="Ej.: 95.000"
                value={d.expectedPrice} onChange={(e) => set("expectedPrice", e.target.value.replace(/[^\d.,]/g, ""))} />
            </Campo>
          </>
        )}

        {paso === 4 && (
          <>
            <Campo id="nombre" label="Nombre y apellido">
              <input id="nombre" className="campo" autoComplete="name" value={d.name} onChange={(e) => set("name", e.target.value)} />
            </Campo>
            <Campo id="tel" label="Celular con WhatsApp">
              <input id="tel" type="tel" className="campo" autoComplete="tel" placeholder="11 2345 6789" value={d.phone} onChange={(e) => set("phone", e.target.value)} />
            </Campo>
            <Campo id="mail" label="Email" opcional>
              <input id="mail" type="email" className="campo" autoComplete="email" value={d.email} onChange={(e) => set("email", e.target.value)} />
            </Campo>
            <Campo id="extra" label="¿Hay algo más que tengamos que saber de esta operación?" opcional>
              <textarea id="extra" rows={3} className="campo" value={d.additionalInfo} onChange={(e) => set("additionalInfo", e.target.value)} />
            </Campo>
            <label className="flex items-start gap-3 cursor-pointer text-sm text-foreground/85 leading-relaxed">
              <input type="checkbox" className="check mt-0.5" checked={d.whatsappConsent} onChange={(e) => set("whatsappConsent", e.target.checked)} />
              <span>
                Autorizo a CIRE a contactarme por WhatsApp, teléfono o email por esta consulta. Leí la{" "}
                <a href="/politica-de-privacidad" className="underline underline-offset-2 hover:text-primary" target="_blank">política de privacidad</a>.
              </span>
            </label>
          </>
        )}

        {falta && (
          <p role="alert" className="text-sm text-primary">Falta completar {faltantes[paso].join(", ")}.</p>
        )}

        <div className="flex gap-2 pt-1">
          {paso > 0 && (
            <button type="button" onClick={() => irA(paso - 1)} className="boton boton-secundario w-auto px-5">Volver</button>
          )}
          {paso < PASOS.length - 1 ? (
            <button type="button" onClick={siguiente} disabled={bloqueado} className="boton boton-primario flex-1">
              Continuar
            </button>
          ) : (
            <button type="submit" className="boton boton-primario flex-1">Enviar mi ficha</button>
          )}
        </div>
      </form>
    </div>
  );
};

export default LeadForm;
