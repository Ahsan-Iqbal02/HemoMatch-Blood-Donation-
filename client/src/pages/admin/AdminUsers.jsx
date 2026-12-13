import { useState } from 'react';
import { Ban, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { Alert, Badge, BloodGroupBadge, Button, Card, EmptyState, Input, PageHeader, PageSkeleton, Select, useToast } from '../../components/ui';
import { ROLE_LABELS } from '../../utils/constants';
import { formatDate } from '../../utils/format';

// View, verify, suspend or delete donors and requesters.
export default function AdminUsers() {
  const toast = useToast();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // the search actually sent (on submit)
  const params = new URLSearchParams({ ...(role && { role }), ...(query && { q: query }) }).toString();
  const { data, setData, loading, error } = useFetch(`/admin/users${params ? `?${params}` : ''}`);

  function replaceUser(updated) {
    setData((prev) => ({ users: prev.users.map((u) => (u._id === updated._id ? { ...u, ...updated } : u)) }));
  }

  async function update(user, changes, message) {
    try {
      const res = await api.patch(`/admin/users/${user._id}`, changes);
      replaceUser(res.data.user);
      toast.success(message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function remove(user) {
    if (!window.confirm(`Delete ${user.name}'s account? This can't be undone.`)) return;
    try {
      await api.delete(`/admin/users/${user._id}`);
      setData((prev) => ({ users: prev.users.filter((u) => u._id !== user._id) }));
      toast.info('Account deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Admin" title="Manage users" subtitle="Verify trusted members, suspend misuse, or delete accounts." />

      <form className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); }}>
        <Input label="Search" name="search" icon={Search} value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Name, email or area" maxLength={60} />
        <Select label="Role" name="role" value={role} onChange={(e) => setRole(e.target.value)}
          options={[{ value: '', label: 'Everyone' }, { value: 'donor', label: 'Donors' }, { value: 'requester', label: 'Requesters' }]} />
        <Button type="submit" icon={Search}>Search</Button>
      </form>

      {loading && <PageSkeleton />}
      {error && <Alert variant="error">{error}</Alert>}
      {data && (
        data.users.length === 0 ? (
          <Card><EmptyState icon={Users} title="No users found" /></Card>
        ) : (
          <ul className="space-y-3">
            {data.users.map((u) => (
              <li key={u._id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-gray-900">
                        {u.name}
                        {u.isVerified && <Badge color="blue" icon={ShieldCheck}>Verified</Badge>}
                        {u.isSuspended && <Badge color="red" icon={Ban}>Suspended</Badge>}
                      </h2>
                      <p className="break-all text-sm text-gray-600">{u.email} · {u.phone}</p>
                      <p className="text-sm text-gray-500">{ROLE_LABELS[u.role]} · {u.city || '—'} · joined {formatDate(u.createdAt)}</p>
                    </div>
                    {u.bloodGroup && <BloodGroupBadge group={u.bloodGroup} />}
                  </div>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" size="sm" icon={ShieldCheck}
                      onClick={() => update(u, { isVerified: !u.isVerified }, u.isVerified ? 'Verified badge removed.' : 'User verified.')}>
                      {u.isVerified ? 'Unverify' : 'Verify'}
                    </Button>
                    <Button variant="secondary" size="sm" icon={Ban}
                      onClick={() => update(u, { isSuspended: !u.isSuspended }, u.isSuspended ? 'User unsuspended.' : 'User suspended.')}>
                      {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                    </Button>
                    <Button variant="danger" size="sm" icon={Trash2} onClick={() => remove(u)}>Delete</Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
