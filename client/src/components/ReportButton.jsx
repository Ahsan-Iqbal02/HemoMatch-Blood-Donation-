import { useState } from 'react';
import { Flag, Send } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import { Alert, Button, Modal, Textarea, useToast } from './ui';

/**
 * A small "Report" button that opens a dialog to tell the admin about a fake request or a
 * misbehaving user.   <ReportButton targetType="request" targetId={id} label="this request" />
 */
export default function ReportButton({ targetType, targetId, label }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function send() {
    setError('');
    setSending(true);
    try {
      await api.post('/reports', { targetType, targetId, reason });
      toast.success('Thank you. The admin will look into it.');
      setOpen(false);
      setReason('');
    } catch (err) {
      setError(getFieldErrors(err).reason || getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Button variant="ghost" size="sm" icon={Flag} onClick={() => setOpen(true)}>Report</Button>
      {open && (
        <Modal
          open
          onClose={() => setOpen(false)}
          title={`Report ${label}`}
          description="Tell the admin what's wrong. Your report is private."
          footer={
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button icon={Send} loading={sending} onClick={send}>Send report</Button>
            </>
          }
        >
          <div className="space-y-3">
            <Textarea label="What's the problem?" name={`report-${targetId}`} rows={4} maxLength={500} value={reason}
              onChange={(e) => setReason(e.target.value)} hint="For example: fake request, duplicate, rude or unsafe behaviour." />
            {error && <Alert variant="error">{error}</Alert>}
          </div>
        </Modal>
      )}
    </>
  );
}
