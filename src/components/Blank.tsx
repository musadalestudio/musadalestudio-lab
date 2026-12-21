import { useEffect } from 'react';

/** A plain white page with nothing on it, for anyone outside the lab. */
export function Blank() {
  useEffect(() => {
    document.title = '';
  }, []);
  return <div className="blank" aria-hidden="true" />;
}
