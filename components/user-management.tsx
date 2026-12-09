"use client";

import { FormEvent, useMemo, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, Monitor, Plus, Search, ShieldCheck, UserRound, X } from "lucide-react";

type ManagedUser = {
  id: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "ADMIN" | "CLIENT";
  status: "ACTIVE" | "INVITED" | "DISABLED";
  hasAuthAccount: boolean;
  portalPasswordUpdatedAt: string | null;
  allowedScreens: string[];
  client: { id: string; businessName: string } | null;
};

const ALL_PORTAL_SCREENS = [
  { id: "overview", label: "Overview" },
  { id: "website-seo", label: "Website GSC" },
  { id: "analytics", label: "Analytics" },
  { id: "gbp", label: "GBP" },
  { id: "reports", label: "Reports" },
  { id: "feedback", label: "Feedback" },
  { id: "settings", label: "Settings" },
] as const;

type ClientOption = { id: string; businessName: string };

function formatPasswordDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function UserManagement({ initialUsers, clients, currentUserRole }: { initialUsers: ManagedUser[]; clients: ClientOption[]; currentUserRole: string }) {
  const [users, setUsers] = useState(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | ManagedUser["role"]>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ManagedUser["status"]>("ALL");
  const filteredUsers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return users.filter((user) => {
      if (roleFilter !== "ALL" && user.role !== roleFilter) return false;
      if (statusFilter !== "ALL" && user.status !== statusFilter) return false;
      if (query && !user.name.toLowerCase().includes(query) && !user.email.toLowerCase().includes(query) && !(user.client?.businessName.toLowerCase().includes(query))) return false;
      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);
  const [savingId, setSavingId] = useState("");
  const [screenAccessUserId, setScreenAccessUserId] = useState("");
  const [passwordUserId, setPasswordUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createRole, setCreateRole] = useState<ManagedUser["role"]>("CLIENT");
  const [createClientId, setCreateClientId] = useState("");
  const [createSaving, setCreateSaving] = useState(false);

  function openPasswordPanel(user: ManagedUser) {
    setPasswordUserId(user.id);
    setNewPassword("");
    setPasswordConfirmation("");
    setShowPassword(false);
    setMessage("");
    setError("");
  }

  function closePasswordPanel() {
    setPasswordUserId("");
    setNewPassword("");
    setPasswordConfirmation("");
    setShowPassword(false);
  }

  async function toggleScreen(userId: string, screenId: string) {
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    const current = user.allowedScreens.length > 0 ? user.allowedScreens : ALL_PORTAL_SCREENS.map((s) => s.id);
    const next = current.includes(screenId) ? current.filter((s) => s !== screenId) : [...current, screenId];
    await updateUser(userId, { allowedScreens: next } as never);
  }

  async function updateUser(id: string, changes: Partial<Pick<ManagedUser, "role" | "status">> & { clientId?: string | null; allowedScreens?: string[] }) {
    setSavingId(id);
    setMessage("");
    setError("");
    const response = await fetch(`/api/admin/users/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(changes) });
    const body = await response.json().catch(() => null) as { error?: string; user?: ManagedUser } | null;
    if (!response.ok || !body?.user) {
      setError(body?.error || "We could not update this user.");
      setSavingId("");
      return;
    }
    setUsers((current) => current.map((user) => user.id === id ? body.user! : user));
    setMessage("Access updated");
    setSavingId("");
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const user = users.find((item) => item.id === passwordUserId);
    if (!user) return;
    setMessage("");
    setError("");
    if (newPassword.length < 8) {
      setError("Use at least 8 characters for the new portal password.");
      return;
    }
    if (newPassword.length > 128) {
      setError("Use 128 characters or fewer for the new portal password.");
      return;
    }
    if (newPassword !== passwordConfirmation) {
      setError("The password confirmation does not match.");
      return;
    }

    setPasswordSaving(true);
    const response = await fetch(`/api/admin/users/${user.id}/password`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ newPassword, confirmation: passwordConfirmation }) });
    const body = await response.json().catch(() => null) as { error?: string; user?: ManagedUser } | null;
    if (!response.ok || !body?.user) {
      setError(body?.error || "We could not update this portal password.");
      setPasswordSaving(false);
      return;
    }
    setUsers((current) => current.map((item) => item.id === user.id ? body.user! : item));
    setPasswordSaving(false);
    setMessage(`Portal password updated for ${user.name}.`);
    closePasswordPanel();
  }

  function resetCreateForm() {
    setShowCreateForm(false);
    setCreateName("");
    setCreateEmail("");
    setCreateRole("CLIENT");
    setCreateClientId("");
  }

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!createName.trim()) { setError("Name is required."); return; }
    if (!createEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createEmail.trim())) { setError("A valid email is required."); return; }
    setCreateSaving(true);
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: createName.trim(), email: createEmail.trim(), role: createRole, clientId: createRole === "CLIENT" ? createClientId || null : null }),
    });
    const body = await response.json().catch(() => null) as { error?: string; user?: ManagedUser } | null;
    if (!response.ok || !body?.user) {
      setError(body?.error || "Could not create user.");
      setCreateSaving(false);
      return;
    }
    setUsers((current) => [body.user!, ...current]);
    setMessage(`${body.user!.name} has been created. Set a portal password to enable login.`);
    setCreateSaving(false);
    resetCreateForm();
  }

  return <section className="card panel user-management"><div className="panel-heading"><div><p className="eyebrow">Access control</p><h2>Users and roles</h2><p>Keep every workspace assignment explicit and reversible.</p></div><ShieldCheck size={18} color="#148f83" /></div><div className="user-password-notice"><KeyRound size={16} /><div><strong>Portal password controls</strong><span>Passwords are never displayed or stored in this screen. A super admin can securely set a new password for any portal user.</span></div></div><div className="user-filter-bar"><div className="user-search-wrap"><Search size={14} /><input className="user-search-input" type="search" placeholder="Search by name, email, or workspace" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></div><select className="user-filter-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}><option value="ALL">All roles</option><option value="SUPER_ADMIN">Super admin</option><option value="ADMIN">Admin</option><option value="CLIENT">Client</option></select><select className="user-filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INVITED">Invited</option><option value="DISABLED">Disabled</option></select>{currentUserRole === "SUPER_ADMIN" && <button className="button primary create-user-btn" type="button" onClick={() => setShowCreateForm(!showCreateForm)}>{showCreateForm ? <><X size={13} /> Cancel</> : <><Plus size={13} /> Create user</>}</button>}</div>{showCreateForm && <form className="create-user-form" onSubmit={createUser}><div className="create-user-heading"><strong>Create a new user</strong><p>Add a team member or client user. Set a portal password after creation to enable login.</p></div><div className="create-user-fields"><label className="create-user-field">Full name<input type="text" value={createName} onChange={(e) => setCreateName(e.target.value)} placeholder="Jane Smith" maxLength={120} required /></label><label className="create-user-field">Email address<input type="email" value={createEmail} onChange={(e) => setCreateEmail(e.target.value)} placeholder="jane@example.com" maxLength={254} required /></label><label className="create-user-field">Role<select value={createRole} onChange={(e) => setCreateRole(e.target.value as ManagedUser["role"])}><option value="SUPER_ADMIN">Super admin</option><option value="ADMIN">Admin</option><option value="CLIENT">Client</option></select></label>{createRole === "CLIENT" && <label className="create-user-field">Client workspace<select value={createClientId} onChange={(e) => setCreateClientId(e.target.value)}><option value="">No workspace</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.businessName}</option>)}</select></label>}</div><div className="create-user-actions"><button className="button primary" type="submit" disabled={createSaving}>{createSaving ? "Creating…" : "Create user"}</button><button className="button secondary" type="button" onClick={resetCreateForm} disabled={createSaving}>Cancel</button></div></form>}<div className="form-actions user-feedback"><span className="save-status">{error || message}</span><span className="panel-meta">{filteredUsers.length} of {users.length} users</span></div><div className="user-list">{filteredUsers.length === 0 ? <div className="empty-state"><UserRound size={18} /><p>{users.length === 0 ? "No users yet. Send the first client invitation from a workspace." : "No users match the current filters."}</p></div> : filteredUsers.map((user) => <div className="user-row" key={user.id}><div className="user-identity"><span className="avatar user-avatar">{user.name.slice(0, 2).toUpperCase()}</span><div><strong>{user.name}</strong><span>{user.email}</span></div></div><label className="user-control"><span>Role</span><select value={user.role} disabled={savingId === user.id} onChange={(event) => updateUser(user.id, { role: event.target.value as ManagedUser["role"] })}><option value="SUPER_ADMIN">Super admin</option><option value="ADMIN">Admin</option><option value="CLIENT">Client</option></select></label><label className="user-control"><span>Workspace</span><select value={user.client?.id ?? ""} disabled={savingId === user.id || user.role !== "CLIENT"} onChange={(event) => updateUser(user.id, { clientId: event.target.value || null })}><option value="">No workspace</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.businessName}</option>)}</select></label><label className="user-control"><span>Status</span><select value={user.status} disabled={savingId === user.id} onChange={(event) => updateUser(user.id, { status: event.target.value as ManagedUser["status"] })}><option value="ACTIVE">Active</option><option value="INVITED">Invited</option><option value="DISABLED">Disabled</option></select></label><div className="user-password-control"><span>Password</span><strong>{user.hasAuthAccount ? "Portal account linked" : "Account not linked"}</strong><small>{user.portalPasswordUpdatedAt ? `Last changed ${formatPasswordDate(user.portalPasswordUpdatedAt)}` : "Current value is hidden"}</small><button className="button secondary user-password-action" type="button" disabled={savingId === user.id || passwordSaving} onClick={() => passwordUserId === user.id ? closePasswordPanel() : openPasswordPanel(user)}>{passwordUserId === user.id ? <><X size={13} /> Close</> : <><KeyRound size={13} /> {user.hasAuthAccount ? "Change password" : "Set password"}</>}</button></div>{user.role === "CLIENT" && <div className="user-screen-control"><span>Screen access</span><button className="button secondary user-password-action" type="button" disabled={savingId === user.id} onClick={() => setScreenAccessUserId(screenAccessUserId === user.id ? "" : user.id)}>{screenAccessUserId === user.id ? <><X size={13} /> Close</> : <><Monitor size={13} /> Manage screens</>}</button></div>}{screenAccessUserId === user.id && <div className="user-screen-panel"><div><strong>Portal screen access</strong><p>Toggle which screens this user can see in the client portal.</p></div><div className="screen-toggle-list">{ALL_PORTAL_SCREENS.map((screen) => { const allowed = user.allowedScreens.length === 0 || user.allowedScreens.includes(screen.id); return <label key={screen.id} className="screen-toggle-row"><input type="checkbox" checked={allowed} disabled={savingId === user.id} onChange={() => toggleScreen(user.id, screen.id)} /><span>{screen.label}</span></label>; })}</div></div>}<span className={`status ${user.status === "ACTIVE" ? "complete" : user.status === "INVITED" ? "progress" : "muted"}`}>{user.status === "ACTIVE" ? <Check size={12} /> : null}{user.status.toLowerCase()}</span>{passwordUserId === user.id && <form className="user-password-panel" onSubmit={savePassword}><div><strong>{user.hasAuthAccount ? "Change portal password" : "Set portal password"}</strong><p>The current password cannot be viewed. Setting a new one replaces the existing portal password for this user.</p></div><label>New password<input type={showPassword ? "text" : "password"} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /></label><label>Confirm new password<input type={showPassword ? "text" : "password"} value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /></label><button className="password-visibility" type="button" onClick={() => setShowPassword((current) => !current)}>{showPassword ? <EyeOff size={14} /> : <Eye size={14} />} {showPassword ? "Hide passwords" : "Show passwords"}</button><div className="user-password-actions"><button className="button primary" type="submit" disabled={passwordSaving}>{passwordSaving ? "Saving…" : "Save password"}</button><button className="button secondary" type="button" onClick={closePasswordPanel} disabled={passwordSaving}>Cancel</button></div></form>}</div>)}</div></section>;
}
