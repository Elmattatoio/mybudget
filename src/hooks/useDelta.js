import { useEffect, useRef, useState } from 'react';

// Restituisce di quanto è cambiato `value` dall'ultima volta (0 finché non cambia)
export function useDelta(value) {
  const [delta, setDelta] = useState(0);
  const previous = useRef(value);

  useEffect(() => {
    if (previous.current !== value) {
      setDelta(Math.round((value - previous.current) * 100) / 100);
      previous.current = value;
    }
  }, [value]);

  return delta;
}
