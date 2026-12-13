import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';

// Loads data from a GET endpoint:
//   const { data, setData, loading, error, reload } = useFetch('/donor/dashboard')
// - setData lets a page update what's shown after a change (e.g. with the server's response)
// - reload fetches again quietly (no loading skeleton), e.g. after a live update
export default function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false; // ignore the result if the page was left before it arrived
    setLoading(true);
    setError('');
    api.get(url)
      .then((res) => !cancelled && setData(res.data))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [url]);

  const reload = useCallback(() => {
    api.get(url).then((res) => setData(res.data)).catch(() => {}); // keep showing the old data on failure
  }, [url]);

  return { data, setData, loading, error, reload };
}
