import Hero from "@/components/Hero";
import Estructura from "@/components/Estructura";
import Estrategia from "@/components/Estrategia";
import Crecimiento from "@/components/Crecimiento";
import Historias from "@/components/Historias";
import Prensa, { PrensaBarra } from "@/components/Prensa";
import Operaciones from "@/components/Operaciones";
import QuienOpera from "@/components/QuienOpera";
import Riesgos, { NoEsParaVos } from "@/components/Riesgos";
import Preguntas from "@/components/Preguntas";
import CierreLlave from "@/components/CierreLlave";
import Footer from "@/components/Footer";
import BarraMovil from "@/components/BarraMovil";
import { useTrackVisit } from "@/hooks/useTrackVisit";

const Index = () => {
  useTrackVisit();
  return (
    <main className="min-h-screen">
      <Hero perfil="" />
      <PrensaBarra />
      <Historias />
      <Estrategia />
      <Crecimiento />
      <Estructura />
      <Operaciones />
      <QuienOpera />
      <Prensa />
      <NoEsParaVos />
      <Riesgos />
      <Preguntas />
      <CierreLlave />
      <Footer />
      <div className="h-20 lg:hidden bg-background-darker" aria-hidden="true" />
      <BarraMovil />
    </main>
  );
};

export default Index;
