import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, AlertCircle, CheckCircle2, UserCheck } from 'lucide-react';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { getDepartments } from '../../services/departmentService';
import {
  getDepartmentHeads,
  createDepartmentHead,
  deleteDepartmentHead,
} from '../../services/userService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/grievanceHelpers';
import { useLanguage } from '../../context/LanguageContext';
import { pageTransition } from '../../utils/motion';

export default function AdminDepartmentHeadsPage() {
  const { language } = useLanguage();
  const [heads, setHeads] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [hList, dList] = await Promise.all([
        getDepartmentHeads(),
        getDepartments(),
      ]);
      setHeads(Array.isArray(hList) ? hList : []);
      const depts = Array.isArray(dList) ? dList : [];
      setDepartments(depts);
      setDepartmentId((prev) => prev || depts[0]?._id || '');
    } catch (err) {
      setError(extractApiError(err, 'Unable to load department heads.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError('');
    setSuccessMsg('');

    if (!name.trim() || !email.trim() || !password || !departmentId) {
      setCreateError('All fields including department selection are required.');
      return;
    }
    if (password.length < 6) {
      setCreateError('Password must be at least 6 characters.');
      return;
    }

    setCreating(true);
    try {
      const res = await createDepartmentHead({
        name,
        email,
        password,
        departmentId,
      });
      setSuccessMsg(
        `Department Head "${res.departmentHead?.name}" created for ${res.departmentHead?.department?.name || 'department'}.`
      );
      setName('');
      setEmail('');
      setPassword('');
      await loadData();
    } catch (err) {
      setCreateError(extractApiError(err, 'Failed to create department head account.'));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id, headName) => {
    setError('');
    setSuccessMsg('');
    try {
      await deleteDepartmentHead(id);
      setSuccessMsg(`Removed department head "${headName}".`);
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete department head.'));
    }
  };

  return (
    <motion.div {...pageTransition} className="space-y-10">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          Admin Access Control
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          Department Head Accounts
        </h1>
        <p className="text-sm text-[#585751] mt-1">
          Create and manage department-scoped head logins. Each department head can only view and manage grievances assigned to their department.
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

      {successMsg && (
        <div
          role="status"
          className="border border-[#B6D0BF] bg-[#E2ECE5]/70 px-4 py-3 text-sm text-[#2B533F] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          {loading ? (
            <LoadingState label="Loading department heads..." rows={4} />
          ) : heads.length === 0 ? (
            <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-8 text-center text-sm text-[#585751]">
              <UserCheck className="w-6 h-6 text-[#713B3B] mx-auto mb-2" />
              <p className="font-medium text-[#242725]">No Department Head accounts yet</p>
              <p className="mt-1">Use the form on the right to provision a Department Head login.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                    <th className="py-3 px-4 font-semibold">Department Head</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Assigned Department</th>
                    <th className="py-3 px-4 font-semibold">SLA</th>
                    <th className="py-3 px-4 font-semibold">Created</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3D9]">
                  {heads.map((h) => (
                    <tr key={h._id} className="hover:bg-[#F6F3EC] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-[#242725]">{h.name}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#585751]">{h.email}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#713B3B]">
                        {h.department?.name || 'Unlinked'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#585751]">
                        {h.department?.slaHours || 72} hrs
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#585751]">
                        {formatDate(h.createdAt, language)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(h._id, h.name)}
                          className="inline-flex items-center gap-1 text-xs text-[#713B3B] hover:underline cursor-pointer"
                          title="Delete department head"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-5">
          <div className="border-b border-[#E8E3D9] pb-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
              Admin Provisioning
            </p>
            <h2 className="font-heading text-lg font-semibold text-[#242725] mt-0.5">
              Create Department Head
            </h2>
          </div>

          {createError && (
            <div className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-3.5 py-2.5 text-xs text-[#713B3B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{createError}</span>
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-4">
            <FormField id="dh-name" label="Full Name" required>
              <input
                id="dh-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Kulkarni"
                className={inputBaseClass}
              />
            </FormField>

            <FormField id="dh-email" label="Official Email" required>
              <input
                id="dh-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. waste.head@nivaran.gov.in"
                className={inputBaseClass}
              />
            </FormField>

            <FormField id="dh-password" label="Password" hint="Minimum 6 characters" required>
              <input
                id="dh-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputBaseClass}
              />
            </FormField>

            <FormField id="dh-dept" label="Assigned Department" required>
              <select
                id="dh-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className={inputBaseClass}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.category})
                  </option>
                ))}
              </select>
            </FormField>

            <Button type="submit" variant="primary" size="md" loading={creating} className="w-full">
              <Plus className="w-4 h-4" />
              <span>{creating ? 'Creating...' : 'Create Department Head'}</span>
            </Button>
          </form>
        </aside>
      </div>
    </motion.div>
  );
}
