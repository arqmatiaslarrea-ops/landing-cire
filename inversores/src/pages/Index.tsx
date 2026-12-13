import { useState } from "react";
import Hero from "@/components/Hero";
import Perfiles from "@/components/Perfiles";
import Estructura from "@/components/Estructura";
import Estrategia from "@/components/Estrategia";
import Crecimiento from "@/components/Crecimiento";
import Historias from "@/components/Historias";
import Prensa, { PrensaBarra } from "@/components/Prensa";
import Operaciones from "@/components/Operaciones";
import QuienOpera from "@/components/QuienOpera";
import Riesgos from "@/components/Riesgos";
import ComoInvertir from "@/components/ComoInvertir";
import Preguntas from "@/components/Preguntas";
import CierreLlave from "@/components/CierreLlave";
import Footer from "@/components/Footer";
import BarraMovil from "@/components/BarraMovil";
import { useTrackVisit } from "@/hooks/useTrackVisit";

const Index = () => {
  useTrackVisit();
  // "Es mi caso" en los perfiles precarga la ficha del hero
  const [perfil, setPerfil] = useState("");
  const elegir = (id: string) => {
    setPerfil("");
    setTimeout(() => setPerfil(id), 0);
    document.getElementById("formulario")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <main className="min-h-screen">
      <Hero perfil={perfil} />
      <PrensaBarra />
      <Historias />
      <Estrategia />
      <Crecimiento />
      <Estructura />
      <Perfiles onElegir={elegir} />
      <Operaciones />
      <QuienOpera />
      <Prensa />
      <Riesgos />
      <ComoInvertir />
      <Preguntas />
      <CierreLlave />
      <Footer />
      <div className="h-20 lg:hidden bg-background-darker" aria-hidden="true" />
      <BarraMovil />
    </main>
  );
};

export default Index;
