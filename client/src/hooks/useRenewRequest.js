import { useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../components/ui';
import { pluralize } from '../utils/format';

/**
 * Renewing a blood request, shared by the requester dashboard and the request page.
 *   const { renew, renewingId } = useRenewRequest((updated) => …put it in the page…);
 *   renew(request, 48)
 * Only one renewal runs at a time.
 */
export default function useRenewRequest(onRenewed) {
  const toast = useToast();
  const [renewingId, setRenewingId] = useState(null);

  async function renew(request, expiryHours) {
    if (renewingId) return;
    setRenewingId(request._id);
    try {
      const res = await api.patch(`/requests/${request._id}/renew`);
      onRenewed(res.data.request);
      const extra = res.data.newlyNotified ? ` ${pluralize(res.data.newlyNotified, 'more donor')} alerted.` : '';
      toast.success(`Request renewed. It stays open for another ${expiryHours} hours.${extra}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRenewingId(null);
    }
  }

  return { renew, renewingId };
}
