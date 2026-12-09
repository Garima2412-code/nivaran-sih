import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import HeroSection from '../../components/landing/HeroSection';
import ProblemSection from '../../components/landing/ProblemSection';
import WorkflowSection from '../../components/landing/WorkflowSection';
import CapabilitiesSection from '../../components/landing/CapabilitiesSection';
import TransparencySection from '../../components/landing/TransparencySection';
import FinalCtaSection from '../../components/landing/FinalCtaSection';
import { pageTransition } from '../../utils/motion';

export default function LandingPage() {
  const { lang } = useOutletContext();

  return (
    <motion.div {...pageTransition}>
      <HeroSection lang={lang} />
      <ProblemSection lang={lang} />
      <WorkflowSection lang={lang} />
      <CapabilitiesSection lang={lang} />
      <TransparencySection lang={lang} />
      <FinalCtaSection lang={lang} />
    </motion.div>
  );
}