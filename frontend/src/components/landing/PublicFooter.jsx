import React from 'react';
import { Link } from 'react-router-dom';
import BrandMark from '../common/BrandMark';

export default function PublicFooter() {
  return (
    <footer id="contact" className="bg-[#242725] text-[#D6CFC2] pt-14 pb-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-4">
            <BrandMark inverted subtitle="Intelligent Civic Grievance Platform" />
            <p className="text-sm text-[#B9B4AA] leading-relaxed max-w-md">
              JanSahayAI is a 5th Semester Computer Science Engineering Mini Project designed for structured civic grievance intake, automated departmental routing, duplicate clustering, and transparent SLA tracking.
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/#top" className="hover:text-[#FFFFFF] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-[#FFFFFF] transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#features" className="hover:text-[#FFFFFF] transition-colors">
                  Capabilities
                </a>
              </li>
              <li>
                <a href="/#about" className="hover:text-[#FFFFFF] transition-colors">
                  About
                </a>
              </li>
              <li>
                <Link to="/track" className="hover:text-[#FFFFFF] transition-colors">
                  Track Grievance
                </Link>
              </li>
            </ul>
          </div>

          {/* Access & Platform */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              Access
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/login" className="hover:text-[#FFFFFF] transition-colors">
                  Citizen &amp; Staff Login
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-[#FFFFFF] transition-colors">
                  Citizen Registration
                </Link>
              </li>
              <li>
                <Link to="/citizen/lodge" className="hover:text-[#FFFFFF] transition-colors">
                  Lodge a Grievance
                </Link>
              </li>
            </ul>
          </div>

          {/* Project & Contact Information */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A68B59]">
              Platform &amp; Contact
            </h3>
            <ul className="space-y-2 text-sm text-[#B9B4AA]">
              <li>5th Semester CSE Mini Project</li>
              <li>Architecture: React + Express + FastAPI + MongoDB</li>
              <li>
                Support Desk:{' '}
                <a
                  href="mailto:support@jansahayai.local"
                  className="text-[#F6F3EC] underline underline-offset-4 hover:text-[#E3A98F]"
                >
                  support@jansahayai.local
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Governance & Accessibility Strip */}
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9B968C]">
          <p>
            © {new Date().getFullYear()} JanSahayAI — 5th Semester Computer Science Engineering Mini Project. Independent academic civic-tech prototype.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href="/#about" className="hover:text-[#F6F3EC] transition-colors">
              Privacy &amp; Data Handling
            </a>
            <a href="/#features" className="hover:text-[#F6F3EC] transition-colors">
              Accessibility Commitment
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
