import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, AlertCircle, CheckCircle2, Pencil, Trash2, X } from 'lucide-react';
import Button from '../../components/common/Button';
import FormField, { inputBaseClass } from '../../components/common/FormField';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import {
  createDepartment,
  deleteDepartment,
  getDepartments,
  updateDepartment,
} from '../../services/departmentService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/grievanceHelpers';
import { useTranslation } from '../../utils/i18n';
import { pageTransition } from '../../utils/motion';

export default function StaffDepartmentsPage() {
  const { isAdmin } = useAuth();
  const { language, t, formatMessage } = useTranslation();

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Admin Create / Edit Department Form
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [slaHours, setSlaHours] = useState('72');
  const [contactEmail, setContactEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const loadDepartments = useCallback(async () => {
    setError(null);
    try {
      const list = await getDepartments();
      setDepartments(Array.isArray(list) ? list : []);
    } catch (err) {
      setError({ message: extractApiError(err, '') });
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
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError({ message: extractApiError(err, '') });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('');
    setSlaHours('72');
    setContactEmail('');
  };

  const handleStartEdit = (dept) => {
    setActionError('');
    setActionSuccess('');
    setEditingId(dept._id);
    setName(dept.name || '');
    setCategory(dept.category || '');
    setSlaHours(String(dept.slaHours || 72));
    setContactEmail(dept.contactEmail || '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');
    if (!name.trim() || !category.trim()) {
      setActionError(t.staffDepartments.requiredError);
      return;
    }

    setSaving(true);
    try {
      const trimmedName = name.trim();
      if (editingId) {
        await updateDepartment(editingId, { name, category, slaHours, contactEmail });
        setActionSuccess(
          formatMessage(t.staffDepartments.updateSuccess, { name: trimmedName })
        );
      } else {
        await createDepartment({ name, category, slaHours, contactEmail });
        setActionSuccess(
          formatMessage(t.staffDepartments.createSuccess, { name: trimmedName })
        );
      }
      resetForm();
      await loadDepartments();
    } catch (err) {
      setActionError(
        extractApiError(
          err,
          editingId ? t.staffDepartments.updateError : t.staffDepartments.createError
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    const confirmed = window.confirm(
      formatMessage(t.staffDepartments.confirmDeleteMsg, { name: dept.name })
    );
    if (!confirmed) return;

    setDeletingId(dept._id);
    setActionError('');
    setActionSuccess('');
    try {
      await deleteDepartment(dept._id);
      if (editingId === dept._id) resetForm();
      setActionSuccess(
        formatMessage(t.staffDepartments.deleteSuccess, { name: dept.name })
      );
      await loadDepartments();
    } catch (err) {
      setActionError(extractApiError(err, t.staffDepartments.deleteError));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <motion.div {...pageTransition} className="space-y-10">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          {t.staffDepartments.eyebrow}
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          {t.staffDepartments.heading}
        </h1>
        <p className="text-sm text-[#585751] mt-1">
          {t.staffDepartments.subtitle}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error.message || t.staffDepartments.loadError}</span>
        </div>
      )}

      <div className={`grid grid-cols-1 ${isAdmin ? 'lg:grid-cols-12' : ''} gap-8 items-start`}>
        {/* Department Table */}
        <div className={isAdmin ? 'lg:col-span-8' : ''}>
          {loading ? (
            <LoadingState label={t.staffDepartments.loadingLabel} rows={4} />
          ) : departments.length === 0 ? (
            <div className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 text-sm text-[#585751]">
              {t.staffDepartments.noDepartments}
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#D6CFC2] bg-[#FAF8F4]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D6CFC2] bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] text-[#585751]">
                    <th className="py-3 px-4 font-semibold">{t.staffDepartments.colDept}</th>
                    <th className="py-3 px-4 font-semibold">{t.staffDepartments.colCategory}</th>
                    <th className="py-3 px-4 font-semibold">{t.staffDepartments.colSlaWindow}</th>
                    <th className="py-3 px-4 font-semibold">{t.staffDepartments.colContactDesk}</th>
                    <th className="py-3 px-4 font-semibold text-right">{t.staffDepartments.colCreated}</th>
                    {isAdmin && (
                      <th className="py-3 px-4 font-semibold text-right">
                        {t.staffDepartments.colActions}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3D9]">
                  {departments.map((d) => (
                    <tr key={d._id} className="hover:bg-[#F6F3EC] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-[#242725]">{d.name}</td>
                      <td className="py-3.5 px-4 text-[#585751]">{d.category}</td>
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#713B3B] tabular-nums">
                        {d.slaHours || 72} {t.common.hours}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#585751]">
                        {d.contactEmail || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-[#585751]">
                        {formatDate(d.createdAt, language)}
                      </td>
                      {isAdmin && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(d)}
                              aria-label={`${t.staffDepartments.editBtn} ${d.name}`}
                              className="inline-flex items-center gap-1 border border-[#C9C1B2] bg-[#FFFFFF] px-2 py-1 text-xs text-[#242725] hover:border-[#242725] cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{t.staffDepartments.editBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(d)}
                              disabled={deletingId === d._id}
                              aria-label={`${t.staffDepartments.deleteBtn} ${d.name}`}
                              className="inline-flex items-center gap-1 border border-[#713B3B]/40 bg-[#FFFFFF] px-2 py-1 text-xs text-[#713B3B] hover:border-[#713B3B] disabled:opacity-40 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>
                                {deletingId === d._id
                                  ? t.staffDepartments.deletingBtn
                                  : t.staffDepartments.deleteBtn}
                              </span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Admin-Only Create / Edit Department Form */}
        {isAdmin && (
          <aside className="lg:col-span-4 border border-[#D6CFC2] bg-[#FAF8F4] p-6 space-y-5">
            <div className="border-b border-[#E8E3D9] pb-3 flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#713B3B]">
                  {t.staffDepartments.adminEyebrow}
                </p>
                <h2 className="font-heading text-lg font-semibold text-[#242725] mt-0.5">
                  {editingId
                    ? t.staffDepartments.editTitle
                    : t.staffDepartments.registerTitle}
                </h2>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label={t.staffDepartments.cancelBtn}
                  className="p-1 text-[#585751] hover:text-[#242725] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {actionSuccess && (
              <div className="border border-[#B6D0BF] bg-[#E2ECE5]/60 px-3.5 py-2.5 text-xs text-[#2B533F] flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{actionSuccess}</span>
              </div>
            )}

            {actionError && (
              <div className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-3.5 py-2.5 text-xs text-[#713B3B] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField id="dept-name" label={t.staffDepartments.nameLabel} required>
                <input
                  id="dept-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.staffDepartments.namePlaceholder}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="dept-category" label={t.staffDepartments.categoryLabel} required>
                <input
                  id="dept-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder={t.staffDepartments.categoryPlaceholder}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="dept-sla" label={t.staffDepartments.slaLabel}>
                <input
                  id="dept-sla"
                  type="number"
                  min={1}
                  value={slaHours}
                  onChange={(e) => setSlaHours(e.target.value)}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="dept-email" label={t.staffDepartments.emailLabel}>
                <input
                  id="dept-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={t.staffDepartments.emailPlaceholder}
                  className={inputBaseClass}
                />
              </FormField>

              <div className="flex flex-col gap-2">
                <Button type="submit" variant="primary" size="md" loading={saving} className="w-full">
                  <Plus className="w-4 h-4" />
                  <span>
                    {editingId
                      ? saving
                        ? t.staffDepartments.savingBtn
                        : t.staffDepartments.saveBtn
                      : saving
                      ? t.staffDepartments.creatingBtn
                      : t.staffDepartments.createBtn}
                  </span>
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetForm}
                    className="w-full"
                  >
                    {t.staffDepartments.cancelBtn}
                  </Button>
                )}
              </div>
            </form>
          </aside>
        )}
      </div>
    </motion.div>
  );
}
