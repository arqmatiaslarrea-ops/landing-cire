import { useState } from "react";
import HeroSection from "@/components/HeroSection";
import ProblemsSection from "@/components/ProblemsSection";
import DifferentialsSection from "@/components/DifferentialsSection";
import ProcessSection from "@/components/ProcessSection";
import NotForYouSection from "@/components/NotForYouSection";
import FAQSection from "@/components/FAQSection";
import FinalCTASection from "@/components/FinalCTASection";
import Footer from "@/components/Footer";
import BarraMovil from "@/components/BarraMovil";
import SalidaModal from "@/components/SalidaModal";

const Index = () => {
  // "Es mi caso" en la sección de situaciones precarga la respuesta en la ficha
  const [situacion, setSituacion] = useState("");
  const elegir = (valor: string) => {
    setSituacion(valor);
    document.getElementById("formulario")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="min-h-screen">
      <HeroSection situacion={situacion} />
      <ProblemsSection onElegir={elegir} />
      <DifferentialsSection />
      <ProcessSection />
      <NotForYouSection />
      <FAQSection />
      <FinalCTASection />
      <Footer />
      <div className="h-20 lg:hidden bg-background-darker" aria-hidden="true" />
      <BarraMovil />
      <SalidaModal />
    </main>
  );
};

export default Index;
