import React, { useEffect, useState } from 'react';
import {
  Building2,
  Trash2,
  Droplet,
  Zap,
  Truck,
  Trees,
  Construction,
  Clock,
  Plus,
  Pencil,
  Mail,
  AlertCircle,
  CheckCircle2,
  X,
  ShieldCheck
} from 'lucide-react';
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from '../utils/api';

const getDepartmentVisuals = (dept) => {
  const text = `${dept.name || ''} ${dept.category || ''}`.toLowerCase();
  if (text.includes('water') || text.includes('drainage') || text.includes('sewage')) {
    return { icon: Droplet, color: 'bg-emerald-100 text-emerald-800' };
  }
  if (text.includes('electric') || text.includes('power') || text.includes('light')) {
    return { icon: Zap, color: 'bg-purple-100 text-purple-800' };
  }
  if (text.includes('road') || text.includes('pwd') || text.includes('infrastructure')) {
    return { icon: Construction, color: 'bg-blue-100 text-blue-800' };
  }
  if (text.includes('waste') || text.includes('sanitation') || text.includes('municipal')) {
    return { icon: Trash2, color: 'bg-amber-100 text-[#D97706]' };
  }
  if (text.includes('transport') || text.includes('traffic')) {
    return { icon: Truck, color: 'bg-red-100 text-red-800' };
  }
  if (text.includes('park') || text.includes('horticulture') || text.includes('tree')) {
    return { icon: Trees, color: 'bg-green-100 text-green-800' };
  }
  return { icon: Building2, color: 'bg-slate-100 text-[#0F2E5A]' };
};

export default function Departments({ t, user }) {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Admin form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    slaHours: '72',
    contactEmail: ''
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation modal state
  const [deptToDelete, setDeptToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = user?.role === 'admin' && Boolean(user?.token);

  useEffect(() => {
    let ignore = false;

    async function loadDepartments() {
      try {
        const data = await getDepartments();
        if (!ignore) {
          setDepartments(Array.isArray(data) ? data : []);
          setApiError('');
        }
      } catch (err) {
        if (!ignore) {
          setApiError(err.message || 'Failed to load departments');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDepartments();
    return () => {
      ignore = true;
    };
  }, []);

  const openAddModal = () => {
    setEditingDept(null);
    setFormData({
      name: '',
      category: '',
      slaHours: '72',
      contactEmail: ''
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (dept) => {
    setEditingDept(dept);
    setFormData({
      name: dept.name || '',
      category: dept.category || '',
      slaHours: String(dept.slaHours ?? 72),
      contactEmail: dept.contactEmail || ''
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setStatusMessage('');

    const slaNum = Number(formData.slaHours);
    if (!Number.isInteger(slaNum) || slaNum < 1) {
      setFormError('slaHours must be a positive whole number (at least 1).');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      category: formData.category.trim(),
      slaHours: slaNum,
      contactEmail: formData.contactEmail.trim()
    };

    setSubmitting(true);
    try {
      if (editingDept) {
        const updated = await updateDepartment(editingDept._id, payload, user.token);
        setDepartments((prev) =>
          prev
            .map((d) => (d._id === updated._id ? updated : d))
            .sort((a, b) => a.name.localeCompare(b.name))
        );
        setStatusMessage(t.deptUpdateSuccess);
      } else {
        const created = await createDepartment(payload, user.token);
        setDepartments((prev) =>
          [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
        );
        setStatusMessage(t.deptCreateSuccess);
      }
      setFormOpen(false);
      setEditingDept(null);
    } catch (err) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deptToDelete) return;
    setDeleting(true);
    setApiError('');
    setStatusMessage('');

    try {
      await deleteDepartment(deptToDelete._id, user.token);
      setDepartments((prev) => prev.filter((d) => d._id !== deptToDelete._id));
      setStatusMessage(t.deptDeleteSuccess);
      setDeptToDelete(null);
    } catch (err) {
      setApiError(err.message || 'Failed to delete department');
      setDeptToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section id="departments" className="py-14 bg-slate-50 text-slate-900 border-b border-slate-200 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">

        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[#D97706]">
            {t.deptBadge}
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#0F2E5A] uppercase mt-1">
            {t.deptHeading}
          </h3>
          <p className="text-slate-600 text-xs sm:text-sm mt-2">
            {t.deptSubheading}
          </p>
        </div>

        {/* Admin Department Management Toolbar */}
        {isAdmin && (
          <div className="mb-6 bg-[#0F2E5A] text-white rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs border border-slate-700">
            <div className="flex items-center space-x-2.5">
              <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
              <div>
                <h4 className="text-sm font-extrabold font-heading tracking-wide">
                  {t.deptAdminPanelTitle}
                </h4>
                <p className="text-[11px] text-slate-300">
                  {departments.length} {t.statDepts}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center justify-center space-x-1.5 bg-[#D97706] hover:bg-[#C2410C] text-white text-xs font-extrabold px-4 py-2 rounded shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>{t.deptAddBtn}</span>
            </button>
          </div>
        )}

        {/* Status / Error Alerts */}
        {statusMessage && (
          <div className="mb-6 bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-3 rounded-lg text-xs flex items-center justify-between font-bold">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage('')}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {apiError && (
          <div className="mb-6 bg-rose-50 border border-rose-300 text-rose-800 px-4 py-3 rounded-lg text-xs flex items-center justify-between font-semibold">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{apiError}</span>
            </div>
            <button
              type="button"
              onClick={() => setApiError('')}
              className="text-rose-700 hover:text-rose-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Department Grid */}
        {loading ? (
          <div className="text-center py-12 text-xs font-semibold text-slate-500">
            {t.deptLoading}
          </div>
        ) : departments.length === 0 ? (
          <div className="text-center py-12 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-500">
            {t.deptEmpty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((dept) => {
              const { icon: Icon, color } = getDepartmentVisuals(dept);
              return (
                <div
                  key={dept._id}
                  className="bg-white border border-slate-300 p-5 rounded-lg shadow-2xs hover:shadow-xs transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`p-2.5 rounded ${color} font-bold`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex items-center space-x-1.5 bg-slate-100 px-2 py-0.5 rounded border border-slate-300 text-[11px] text-slate-700 font-mono font-bold">
                        <Clock className="w-3 h-3 text-[#D97706]" />
                        <span>
                          {t.deptSlaLabel}: {dept.slaHours} {t.deptHoursUnit}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-xs sm:text-sm font-extrabold text-[#0F2E5A] mb-1 font-heading">
                      {dept.name}
                    </h4>

                    <p className="text-slate-600 text-xs leading-relaxed">
                      <span className="font-semibold text-slate-700">{t.deptCategoryLabel}:</span>{' '}
                      {dept.category}
                    </p>

                    {dept.contactEmail && (
                      <p className="text-slate-500 text-[11px] mt-2 flex items-center space-x-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{dept.contactEmail}</span>
                      </p>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(dept)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition"
                      >
                        <Pencil className="w-3 h-3 text-[#0F2E5A]" />
                        <span>{t.deptEditBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeptToDelete(dept)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t.deptDeleteBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Department Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-300 w-full max-w-md rounded-lg p-6 text-slate-900 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h4 className="text-base font-extrabold font-heading text-[#0F2E5A] mb-4">
              {editingDept ? t.deptFormEditTitle : t.deptFormAddTitle}
            </h4>

            {formError && (
              <div className="mb-4 bg-rose-50 border border-rose-300 text-rose-800 p-2.5 rounded text-xs flex items-center space-x-1.5 font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {t.deptNameLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Municipal Sanitation"
                  className="w-full bg-white border border-slate-300 rounded py-2 px-3 text-slate-900 focus:border-[#0F2E5A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {t.deptCategoryLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="e.g. Waste Management"
                  className="w-full bg-white border border-slate-300 rounded py-2 px-3 text-slate-900 focus:border-[#0F2E5A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {t.deptSlaHoursLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.slaHours}
                  onChange={(e) => setFormData({ ...formData, slaHours: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded py-2 px-3 text-slate-900 focus:border-[#0F2E5A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {t.deptEmailLabel}
                </label>
                <input
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                  placeholder="department@city.gov.in"
                  className="w-full bg-white border border-slate-300 rounded py-2 px-3 text-slate-900 focus:border-[#0F2E5A] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold transition"
                >
                  {t.deptCancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded bg-[#D97706] hover:bg-[#C2410C] disabled:opacity-60 text-white font-extrabold transition"
                >
                  {submitting
                    ? t.deptSavingBtn
                    : editingDept
                    ? t.deptSaveBtn
                    : t.deptCreateBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deptToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-300 w-full max-w-md rounded-lg p-6 text-slate-900 shadow-2xl">
            <h4 className="text-base font-extrabold font-heading text-rose-700 mb-2">
              {t.deptConfirmDeleteTitle}
            </h4>
            <p className="text-xs text-slate-700 font-semibold mb-1">
              {deptToDelete.name} ({deptToDelete.category})
            </p>
            <p className="text-xs text-slate-600 mb-5 leading-relaxed">
              {t.deptConfirmDeleteMsg}
            </p>

            <div className="flex items-center justify-end space-x-2 text-xs">
              <button
                type="button"
                onClick={() => setDeptToDelete(null)}
                disabled={deleting}
                className="px-4 py-2 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold transition"
              >
                {t.deptCancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 rounded bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-extrabold transition"
              >
                {deleting ? t.deptDeletingBtn : t.deptConfirmDeleteBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
