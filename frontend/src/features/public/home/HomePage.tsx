import HeroSection from "./components/HeroSection";
import FeaturedMachines from "./components/FeaturedMachines";
import HowItWorks from "./components/HowItWorks";
import CallToAction from "./components/CallToAction";

import { usePageTitle } from '../../../utils/usePageTitle';

const featuredMachineModels = ['AF-60C(10SP)', 'AF-CSC-60C(V22)'] as const;

function HomePage() {
  usePageTitle("Home");
  return (
    <>
      <HeroSection />
      <FeaturedMachines modelNumbers={featuredMachineModels} />
      <HowItWorks />
      <CallToAction />
    </>
  );
}

export default HomePage;
