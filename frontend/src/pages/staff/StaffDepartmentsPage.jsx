import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, AlertCircle, CheckCircle2 } from 'lucide-react';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { createDepartment, getDepartments } from '../../services/departmentService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

export default function StaffDepartmentsPage() {
  const { isAdmin } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin Create Department Form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [slaHours, setSlaHours] = useState('72');
  const [contactEmail, setContactEmail] = useState('');
  const [creating, setCreating] = useState(false);
  const [createSuccess, setCreateSuccess] = useState('');
  const [createError, setCreateError] = useState('');

  const loadDepartments = useCallback(async () => {
    setError('');
    try {
      const list = await getDepartments();
      setDepartments(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load departments.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getDepartments()
      .then((list) => {
        if (active) {
          setDepartments(Array.isArray(list) ? list : []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load departments.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreateSuccess('');
    if (!name.trim() || !category.trim()) {
      setCreateError('Department name and primary category are required.');
      return;
    }

    setCreating(true);
    try {
      await createDepartment({ name, category, slaHours, contactEmail });
      setCreateSuccess(`Department "${name.trim()}" created.`);
      setName('');
      setCategory('');
      setSlaHours('72');
      setContactEmail('');
      await loadDepartments();
    } catch (err) {
      setCreateError(extractApiError(err, 'Failed to create department.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <motion.div {...pageTransition} className="space-y-10">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          Municipal Directory
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          Departments &amp; SLA Configuration
        </h1>
        <p className="text-sm text-[#585751] mt-1">
          Registered departments and their Service Level Agreement resolution windows.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className={`grid grid-cols-1 ${isAdmin ? 'lg:grid-cols-12' : ''} gap-8 items-start`}>
        {/* Department Table */}
        <div className={isAdmin ? 'lg:col-span-8' : ''}>
          {loading ? (
            <LoadingState label="Loading department registry..." rows={4} />
          ) : (
            <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                    <th className="py-3 px-4 font-semibold">Department</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">SLA Window</th>
                    <th className="py-3 px-4 font-semibold">Contact Desk</th>
                    <th className="py-3 px-4 font-semibold text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3D9]">
                  {departments.map((d) => (
                    <tr key={d._id} className="hover:bg-[#F6F3EC] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-[#242725]">{d.name}</td>
                      <td className="py-3.5 px-4 text-[#585751]">{d.category}</td>
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] tabular-nums">
                        {d.slaHours || 72} hours
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#585751]">
                        {d.contactEmail || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-[#585751]">
                        {formatDate(d.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Admin-Only Create Department Form */}
        {isAdmin && (
          <aside className="lg:col-span-4 border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-5">
            <div className="border-b border-[#E8E3D9] pb-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                Administrator Action
              </p>
              <h2 className="font-heading text-lg font-semibold text-[#242725] mt-0.5">
                Register New Department
              </h2>
            </div>

            {createSuccess && (
              <div className="border border-[#B6D0BF] bg-[#E2ECE5]/60 px-3.5 py-2.5 text-xs text-[#2B533F] flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{createSuccess}</span>
              </div>
            )}

            {createError && (
              <div className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-3.5 py-2.5 text-xs text-[#713B3B] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <FormField id="dept-name" label="Department Name" required>
                <input
                  id="dept-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Public Parks Division"
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="dept-category" label="Primary Category" required>
                <input
                  id="dept-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Horticulture"
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="dept-sla" label="Target SLA (Hours)">
                <input
                  id="dept-sla"
                  type="number"
                  min={1}
                  value={slaHours}
                  onChange={(e) => setSlaHours(e.target.value)}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="dept-email" label="Contact Email">
                <input
                  id="dept-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="parks@city.gov.in"
                  className={inputBaseClass}
                />
              </FormField>

              <Button type="submit" variant="primary" size="md" loading={creating} className="w-full">
                <Plus className="w-4 h-4" />
                <span>{creating ? 'Registering...' : 'Create Department'}</span>
              </Button>
            </form>
          </aside>
        )}
      </div>
    </motion.div>
  );
}
