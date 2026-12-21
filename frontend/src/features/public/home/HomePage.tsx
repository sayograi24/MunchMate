import HeroSection from "./components/HeroSection";
import FeaturedMachines from "./components/FeaturedMachines";
import HowItWorks from "./components/HowItWorks";
import CallToAction from "./components/CallToAction";

import Reveal from "../../../components/ui/Reveal"; // adjust to where Reveal lives
import { usePageTitle } from "../../../utils/usePageTitle";

const featuredMachineModels = ["AF-60C(10SP)", "AF-CSC-60C(V22)"] as const;

function HomePage() {
  usePageTitle("Home");
  return (
    <>
      
      <HeroSection />

      <Reveal>
        <FeaturedMachines modelNumbers={featuredMachineModels} />
      </Reveal>

      <Reveal>
        <HowItWorks />
      </Reveal>

      <Reveal>
        <CallToAction />
      </Reveal>
    </>
  );
}

export default HomePage;