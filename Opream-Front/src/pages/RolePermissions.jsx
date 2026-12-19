import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search, ShieldCheck } from "lucide-react";
import ConfirmModal from "../Component/ConfirmModal";
import { ErrorState, LoadingState } from "../Component/StateComponents";
import { useI18n } from "../useI18n";
import { apiRequest } from "../services/apiClient";

const ROLE_LABELS = {
  student: { en: "Student", ar: "الطالب" },
  mentor: { en: "Mentor", ar: "المشرف" },
  company: { en: "Company", ar: "الشركة" },
  college_admin: { en: "College Admin", ar: "مسؤول الكلية" },
};

export default function RolePermissions({ userData, refreshUser }) {
  const { language } = useI18n();
  const ar = language === "ar";
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [defaults, setDefaults] = useState({});
  const [selected, setSelected] = useState({});
  const [saved, setSaved] = useState({});
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mobileRole, setMobileRole] = useState("");
  const [openModules, setOpenModules] = useState(null); // null = only the first module is open

  const ownRole = userData?.role === "company_admin" ? "company" : userData?.role;
  const dirtyRoles = roles.filter((role) =>
    JSON.stringify([...(selected[role.key] || [])].sort()) !==
    JSON.stringify([...(saved[role.key] || [])].sort()),
  );
  const dirty = dirtyRoles.length > 0;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [roleResult, permissionResult] = await Promise.all([
          apiRequest("/api/roles"),
          apiRequest("/api/permissions"),
        ]);
        const roleRows = roleResult.data || [];
        const permissionRows = permissionResult.data || [];
        const rolePermissions = {};
        const defaultPermissions = {};
        await Promise.all(roleRows.map(async (role) => {
          const [current, initial] = await Promise.all([
            apiRequest(`/api/roles/${role.key}/permissions`),
            apiRequest(`/api/roles/${role.key}/default-permissions`),
          ]);
          rolePermissions[role.key] = current.data?.permissions || [];
          defaultPermissions[role.key] = initial.data?.permissions || [];
        }));
        if (!active) return;
        setRoles(roleRows);
        setPermissions(permissionRows);
        setSelected(rolePermissions);
        setSaved(rolePermissions);
        setDefaults(defaultPermissions);
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to load role permissions.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const modules = useMemo(
    () => [...new Set(permissions.map((permission) => permission.module))].sort(),
    [permissions],
  );
  const visiblePermissions = permissions.filter((permission) => {
    const matchesSearch = `${permission.name} ${permission.description} ${permission.key}`
      .toLowerCase().includes(search.trim().toLowerCase());
    const matchesModule = moduleFilter === "all" || permission.module === moduleFilter;
    const matchesRole = roleFilter === "all" || (selected[roleFilter] || []).includes(permission.key);
    return matchesSearch && matchesModule && matchesRole;
  });

  function setRolePermissions(roleKey, nextPermissions) {
    setSelected((current) => ({ ...current, [roleKey]: [...new Set(nextPermissions)] }));
    setNotice("");
  }

  function togglePermission(roleKey, permissionKey) {
    const current = selected[roleKey] || [];
    setRolePermissions(
      roleKey,
      current.includes(permissionKey)
        ? current.filter((key) => key !== permissionKey)
        : [...current, permissionKey],
    );
  }

  async function saveChanges() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updates = Object.fromEntries(
        dirtyRoles
          .filter((role) => role.key !== ownRole)
          .map((role) => [role.key, selected[role.key] || []]),
      );
      if (Object.keys(updates).length) {
        const result = await apiRequest("/api/roles/permissions/bulk", {
          method: "PUT",
          body: JSON.stringify({ roles: updates }),
        });
        const confirmed = result.data?.roles;
        if (!confirmed || Object.keys(updates).some((roleKey) => !Array.isArray(confirmed[roleKey]))) {
          throw new Error(ar ? "استجابة غير مكتملة من الخادم." : "The server returned an incomplete permission update.");
        }
        setSaved((current) => ({ ...current, ...confirmed }));
        setSelected((current) => ({ ...current, ...confirmed }));
      }
      setNotice(ar ? "تم حفظ الصلاحيات وتسجيل التغييرات." : "Permissions saved and changes audited.");
      await refreshUser?.();
    } catch (requestError) {
      setError(requestError.message || "Unable to save permissions.");
    } finally {
      setSaving(false);
      setConfirmOpen(false);
    }
  }

  function cancelChanges() {
    setSelected(saved);
    setNotice("");
    setError("");
  }

  function selectAllForRole(roleKey, enabled) {
    const options = enabled ? permissions.map((permission) => permission.key) : [];
    const withoutProtectedManagement = options.filter((key) => key !== "college.permissions.manage");
    setRolePermissions(roleKey, withoutProtectedManagement);
  }

  const roleLabel = (role) => ROLE_LABELS[role.key]?.[ar ? "ar" : "en"] || role.name;
  const activeRole = roles.find((role) => role.key === mobileRole) || roles.find((role) => role.key !== ownRole) || roles[0];
  const groupedPermissions = visiblePermissions.reduce((groups, permission) => {
    (groups[permission.module] ||= []).push(permission);
    return groups;
  }, {});
  const groupedKeys = Object.keys(groupedPermissions).sort();
  const isModuleOpen = (moduleName) => (search.trim() ? true : openModules ? openModules.has(moduleName) : moduleName === groupedKeys[0]);

  function toggleModule(moduleName) {
    setOpenModules((current) => {
      const next = new Set(current || [groupedKeys[0]]);
      if (next.has(moduleName)) next.delete(moduleName); else next.add(moduleName);
      return next;
    });
  }

  function setModuleForRole(roleKey, moduleName, enabled) {
    const keys = permissions
      .filter((permission) => permission.module === moduleName && permission.key !== "college.permissions.manage")
      .map((permission) => permission.key);
    const current = selected[roleKey] || [];
    setRolePermissions(roleKey, enabled ? [...current, ...keys] : current.filter((key) => !keys.includes(key)));
  }

  if (loading) return <LoadingState label={ar ? "جارٍ تحميل الصلاحيات..." : "Loading permissions..."} />;
  if (error && !permissions.length) return <ErrorState message={error} />;

  return (
    <section className="mx-auto flex h-full w-full max-w-7xl flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
            <ShieldCheck size={16} /> {ar ? "إدارة الوصول" : "Access control"}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            {ar ? "إدارة الصلاحيات والأدوار" : "Role & Permission Management"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {ar
              ? "تُحفظ التغييرات في قاعدة البيانات وتُطبّق على طلبات الخادم."
              : "Changes are persisted in the database and enforced by the API."}
          </p>
        </div>
        {dirty && (
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            {ar ? "تغييرات غير محفوظة" : "Unsaved changes"}
          </span>
        )}
      </header>

      <div className="grid gap-3 md:grid-cols-3">
        <label className="relative">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={ar ? "ابحث عن صلاحية..." : "Search permissions..."} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white ps-10 pe-3 text-sm" />
        </label>
        <select value={moduleFilter} onChange={(event) => setModuleFilter(event.target.value)} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm">
          <option value="all">{ar ? "كل الوحدات" : "All modules"}</option>
          {modules.map((module) => <option key={module} value={module}>{module}</option>)}
        </select>
        <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm">
          <option value="all">{ar ? "كل الصلاحيات" : "All permissions"}</option>
          {roles.map((role) => <option key={role.key} value={role.key}>{ROLE_LABELS[role.key]?.[ar ? "ar" : "en"] || role.name}</option>)}
        </select>
      </div>

      <div className="m-tabs hidden flex-wrap gap-2 md:flex">
        {roles.filter((role) => role.key !== ownRole).map((role) => (
          <div key={role.key} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
            <span className="text-xs font-bold">{ROLE_LABELS[role.key]?.[ar ? "ar" : "en"] || role.name}</span>
            <button type="button" onClick={() => selectAllForRole(role.key, true)} className="text-xs font-semibold text-blue-700 hover:underline">{ar ? "تحديد الكل" : "Select all"}</button>
            <button type="button" onClick={() => selectAllForRole(role.key, false)} className="text-xs font-semibold text-slate-500 hover:underline">{ar ? "إلغاء الكل" : "Deselect all"}</button>
            <button type="button" onClick={() => setRolePermissions(role.key, defaults[role.key] || [])} className="text-xs font-semibold text-teal-700 hover:underline">{ar ? "إعادة الافتراضي" : "Reset default"}</button>
          </div>
        ))}
      </div>

      <div className="space-y-3 md:hidden">
        <div role="tablist" aria-label={ar ? "الدور" : "Role"} className="m-tabs flex gap-2 overflow-x-auto pb-1">
          {roles.map((role) => (
            <button key={role.key} type="button" role="tab" aria-selected={activeRole?.key === role.key} onClick={() => setMobileRole(role.key)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${activeRole?.key === role.key ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-600"}`}>
              {roleLabel(role)}
            </button>
          ))}
        </div>
        {activeRole && activeRole.key === ownRole && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">{ar ? "دورك محمي ولا يمكن تعديله." : "Your own role is protected and cannot be edited."}</p>
        )}
        {activeRole && activeRole.key !== ownRole && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-white px-3 py-2">
            <button type="button" onClick={() => selectAllForRole(activeRole.key, true)} className="text-xs font-semibold text-blue-700">{ar ? "تحديد الكل" : "Select all"}</button>
            <button type="button" onClick={() => selectAllForRole(activeRole.key, false)} className="text-xs font-semibold text-slate-500">{ar ? "إلغاء الكل" : "Deselect all"}</button>
            <button type="button" onClick={() => setRolePermissions(activeRole.key, defaults[activeRole.key] || [])} className="text-xs font-semibold text-teal-700">{ar ? "إعادة الافتراضي" : "Reset default"}</button>
          </div>
        )}
        {groupedKeys.map((moduleName) => {
          const items = groupedPermissions[moduleName];
          const open = isModuleOpen(moduleName);
          const enabledCount = items.filter((permission) => (selected[activeRole?.key] || []).includes(permission.key)).length;
          const roleProtected = activeRole?.key === ownRole;
          return (
            <section key={moduleName} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <button type="button" onClick={() => toggleModule(moduleName)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold capitalize text-slate-900">{moduleName}</span>
                  <span className="block text-[11px] text-slate-500">{enabledCount} / {items.length} {ar ? "مفعّلة" : "enabled"}</span>
                </span>
                <ChevronDown size={18} className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              {open && (
                <div className="border-t border-slate-100">
                  {!roleProtected && activeRole && (
                    <div className="flex gap-4 bg-slate-50 px-4 py-2">
                      <button type="button" onClick={() => setModuleForRole(activeRole.key, moduleName, true)} className="text-[11px] font-semibold text-blue-700">{ar ? "تفعيل الوحدة" : "Enable all"}</button>
                      <button type="button" onClick={() => setModuleForRole(activeRole.key, moduleName, false)} className="text-[11px] font-semibold text-slate-500">{ar ? "إيقاف الوحدة" : "Disable all"}</button>
                    </div>
                  )}
                  <ul className="divide-y divide-slate-100">
                    {items.map((permission) => {
                      const checked = (selected[activeRole?.key] || []).includes(permission.key);
                      const protectedPermission = roleProtected || permission.key === "college.permissions.manage";
                      return (
                        <li key={permission.key} className="flex items-center justify-between gap-3 px-4 py-3">
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold capitalize text-slate-800">{permission.name}</span>
                            <span className="block break-all text-[10px] text-slate-500">{permission.key}</span>
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={checked}
                            aria-label={`${permission.key} — ${activeRole ? roleLabel(activeRole) : ""}`}
                            disabled={protectedPermission}
                            onClick={() => togglePermission(activeRole.key, permission.key)}
                            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-blue-700" : "bg-slate-300"}`}
                          >
                            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? "start-[1.5rem]" : "start-0.5"}`} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>
          );
        })}
        {!groupedKeys.length && <p className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">{ar ? "لا توجد صلاحيات مطابقة." : "No matching permissions."}</p>}
      </div>

      <div className="hidden min-h-0 flex-1 overflow-auto rounded-2xl border border-slate-200 bg-white md:block">
        <table className="w-full min-w-[820px] border-collapse text-start">
          <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm">
            <tr>
              <th className="px-4 py-3 text-start text-xs font-bold text-slate-700">{ar ? "الوحدة / الصفحة" : "Module / page"}</th>
              {roles.map((role) => (
                <th key={role.key} className="px-3 py-3 text-center text-xs font-bold text-slate-700">
                  {ROLE_LABELS[role.key]?.[ar ? "ar" : "en"] || role.name}
                  {role.key === ownRole && <span className="mt-1 block text-[10px] font-medium text-slate-400">{ar ? "دورك محمي" : "Your role protected"}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visiblePermissions.map((permission) => (
              <tr key={permission.key} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <span className="block text-xs font-semibold text-slate-800">{permission.name}</span>
                  <span className="mt-1 block text-[10px] text-slate-500">{permission.module} · {permission.key}</span>
                  <span className="block text-[10px] text-slate-500">{permission.description}</span>
                </td>
                {roles.map((role) => {
                  const checked = (selected[role.key] || []).includes(permission.key);
                  const protectedPermission = role.key === ownRole || permission.key === "college.permissions.manage";
                  return (
                    <td key={role.key} className="px-3 py-3 text-center">
                      <input
                        aria-label={`${permission.key} — ${role.name}`}
                        type="checkbox"
                        checked={checked}
                        disabled={protectedPermission}
                        onChange={() => togglePermission(role.key, permission.key)}
                        className="h-4 w-4 accent-blue-700 disabled:opacity-50"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
            {!visiblePermissions.length && (
              <tr><td colSpan={roles.length + 1} className="px-4 py-12 text-center text-sm text-slate-500">{ar ? "لا توجد صلاحيات مطابقة." : "No matching permissions."}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {error && <ErrorState message={error} />}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{notice}</p>}

      <footer className="sticky bottom-16 z-20 flex gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur md:static md:flex-wrap md:justify-end md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none">
        <button type="button" onClick={cancelChanges} disabled={!dirty || saving} className="flex-1 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50 md:flex-none">{ar ? "إلغاء التغييرات" : "Cancel changes"}</button>
        <button type="button" onClick={() => setConfirmOpen(true)} disabled={!dirty || saving} className="flex-1 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50 md:flex-none">{saving ? (ar ? "جارٍ الحفظ..." : "Saving...") : (ar ? "حفظ التغييرات" : "Save changes")}</button>
      </footer>

      <ConfirmModal
        open={confirmOpen}
        title={ar ? "تأكيد تعديل الصلاحيات" : "Confirm permission changes"}
        body={ar ? "سيتم حفظ الصلاحيات الجديدة في قاعدة البيانات وتسجيلها في سجل التدقيق." : "Updated permissions will be stored in the database and recorded in the audit log."}
        confirmLabel={ar ? "تأكيد الحفظ" : "Confirm save"}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={saveChanges}
      />
    </section>
  );
}
