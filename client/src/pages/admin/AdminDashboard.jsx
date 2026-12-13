import { useState } from 'react';
import { motion } from 'motion/react';
import { CircleCheck, Droplets, Flag, HeartPulse, MapPin, Megaphone, Siren, Trash2, Users } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import {
  Alert, BloodGroupBadge, Button, Card, EmptyState, GlossyDrop, HeroBanner, Input, PageSkeleton, StatCard, Textarea, useToast,
} from '../../components/ui';
import { EASE_OUT_EXPO } from '../../components/motion';
import { formatDateTime } from '../../utils/format';

export default function AdminDashboard() {
  const { data, loading, error } = useFetch('/admin/dashboard');

  if (loading) return <PageSkeleton />;
  if (error) return <Alert variant="error">{error}</Alert>;

  const { counts, donorsByBloodGroup, donorsByArea, lowStock, lowStockThreshold } = data;
  const groups = Object.entries(donorsByBloodGroup);
  const largest = Math.max(1, ...groups.map(([, g]) => g.total)); // the longest bar is 100%

  return (
    <div className="space-y-6">
      <HeroBanner
        eyebrow="Admin"
        title="Admin dashboard"
        subtitle="An overview of everyone using HemoMatch."
        visual={<GlossyDrop className="w-20 drop-shadow-[0_20px_24px_rgb(76_5_25/0.45)] sm:w-28" />}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Registered donors" value={counts.donors} icon={HeartPulse} />
        <StatCard label="Registered requesters" value={counts.requesters} icon={Users} />
        <StatCard label="Active requests" value={counts.activeRequests} icon={Siren} />
        <StatCard label="Fulfilled requests" value={counts.fulfilledRequests} icon={CircleCheck} />
        <StatCard label="Open reports" value={counts.openReports} icon={Flag} />
      </div>

      {lowStock.length > 0 && (
        <Alert variant="warning" title="Few donors available">
          {lowStock.join(', ')} {lowStock.length === 1 ? 'has' : 'have'} fewer than {lowStockThreshold} donors available right now.
          Consider an announcement for a blood drive.
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card title="Donors by blood group" subtitle="Dark = available now · light = all registered" icon={Droplets} className="lg:col-span-2">
          <ul className="space-y-3">
            {groups.map(([group, { total, available }], i) => (
              <li key={group} className="flex items-center gap-4">
                <div className="w-16 shrink-0"><BloodGroupBadge group={group} /></div>
                {/* Two bars on one track: all donors (light) and those available now (dark) */}
                <div aria-hidden="true" className="relative h-3 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <motion.div className="absolute inset-y-0 left-0 rounded-full bg-brand-200" initial={{ width: 0 }}
                    whileInView={{ width: `${(total / largest) * 100}%` }} viewport={{ once: true }}
                    transition={{ duration: 1, delay: i * 0.05, ease: EASE_OUT_EXPO }} />
                  <motion.div className="absolute inset-y-0 left-0 rounded-full bg-brand-gradient" initial={{ width: 0 }}
                    whileInView={{ width: `${(available / largest) * 100}%` }} viewport={{ once: true }}
                    transition={{ duration: 1, delay: 0.2 + i * 0.05, ease: EASE_OUT_EXPO }} />
                </div>
                <span className="w-32 shrink-0 text-right text-sm">
                  <span className={`font-semibold ${lowStock.includes(group) ? 'text-brand-700' : 'text-gray-900'}`}>{available}</span>
                  <span className="text-gray-500"> available / {total}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Donors by area" icon={MapPin}>
          {donorsByArea.length === 0 ? (
            <p className="text-sm text-gray-500">No donors yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {donorsByArea.map((area) => (
                <li key={area.city} className="flex justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="truncate text-gray-700">{area.city || '—'}</span>
                  <span className="font-semibold text-gray-900">{area.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <AnnouncementsManager />
    </div>
  );
}

// Post and delete blood drive / camp announcements (donors see them on their dashboard).
function AnnouncementsManager() {
  const toast = useToast();
  const { data, setData, loading } = useFetch('/announcements');
  const [form, setForm] = useState({ title: '', body: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function post(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/admin/announcements', form);
      setData((prev) => ({ announcements: [res.data.announcement, ...prev.announcements] }));
      setForm({ title: '', body: '' });
      setFieldErrors({});
      toast.success('Announcement posted. Donors will see it on their dashboard.');
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/admin/announcements/${id}`);
      setData((prev) => ({ announcements: prev.announcements.filter((a) => a._id !== id) }));
      toast.info('Announcement deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <Card title="Announcements" subtitle="Blood drives and camps, shown to donors" icon={Megaphone}>
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={post} className="space-y-4">
          <Input label="Title" name="title" value={form.title} maxLength={120} required error={fieldErrors.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Blood drive at Mayo Hospital" />
          <Textarea label="Message" name="body" value={form.body} maxLength={1000} required rows={3} error={fieldErrors.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="When, where and who should come" />
          <Button type="submit" icon={Megaphone} loading={saving}>Post announcement</Button>
        </form>

        <div>
          {loading ? null : data?.announcements.length ? (
            <ul className="space-y-3">
              {data.announcements.map((a) => (
                <li key={a._id} className="rounded-xl border border-gray-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900">{a.title}</p>
                      <p className="text-xs text-gray-500">{formatDateTime(a.createdAt)}</p>
                    </div>
                    <Button variant="ghost" size="sm" icon={Trash2} onClick={() => remove(a._id)} aria-label={`Delete "${a.title}"`} />
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-gray-600">{a.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Megaphone} title="No announcements yet" text="Post one to tell donors about a blood drive or camp." />
          )}
        </div>
      </div>
    </Card>
  );
}
