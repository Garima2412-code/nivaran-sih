import React from 'react';
import { motion } from 'framer-motion';
import HeroSection from '../../components/landing/HeroSection';
import ProblemSection from '../../components/landing/ProblemSection';
import WorkflowSection from '../../components/landing/WorkflowSection';
import CapabilitiesSection from '../../components/landing/CapabilitiesSection';
import TransparencySection from '../../components/landing/TransparencySection';
import FinalCtaSection from '../../components/landing/FinalCtaSection';
import { pageTransition } from '../../utils/motion';

export default function LandingPage() {
  return (
    <motion.div {...pageTransition}>
      <HeroSection />
      <ProblemSection />
      <WorkflowSection />
      <CapabilitiesSection />
      <TransparencySection />
      <FinalCtaSection />
    </motion.div>
  );
}
