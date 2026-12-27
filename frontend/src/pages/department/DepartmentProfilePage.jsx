import React from 'react';
import { motion } from 'framer-motion';
import { Building2, Mail, Clock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { pageTransition } from '../../utils/motion';

export default function DepartmentProfilePage() {
  const { user } = useAuth();
  const dept = user?.department;

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          Account &amp; Jurisdiction
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          Department Head Profile
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#713B3B]">
            <ShieldCheck className="w-4 h-4" />
            <h2 className="font-heading text-base font-semibold">Credentials &amp; Role</h2>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">Full Name</dt>
              <dd className="font-medium text-[#242725] mt-0.5">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">Official Email</dt>
              <dd className="font-mono text-xs text-[#242725] mt-0.5">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">Access Role</dt>
              <dd className="inline-block mt-1 px-2 py-0.5 text-xs font-mono bg-[#242725] text-[#F6F3EC]">
                department_head
              </dd>
            </div>
          </dl>
        </div>

        <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#713B3B]">
            <Building2 className="w-4 h-4" />
            <h2 className="font-heading text-base font-semibold">Assigned Department</h2>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">Department Name</dt>
              <dd className="font-semibold text-[#713B3B] mt-0.5">{dept?.name || 'Not Linked'}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold">Category</dt>
              <dd className="text-[#242725] mt-0.5">{dept?.category || '—'}</dd>
            </div>
            <div className="flex items-center gap-6">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold flex items-center gap-1">
                  <Clock className="w-3 h-3" /> SLA Window
                </dt>
                <dd className="font-mono text-xs font-semibold text-[#242725] mt-0.5">
                  {dept?.slaHours || 72} hours
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-[#77766F] font-semibold flex items-center gap-1">
                  <Mail className="w-3 h-3" /> Contact Desk
                </dt>
                <dd className="font-mono text-xs text-[#242725] mt-0.5">
                  {dept?.contactEmail || '—'}
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>
    </motion.div>
  );
}
