import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Track the rendered size of an element: const [ref, { width, height }] = useElementSize();
 * @returns {[import('react').RefObject<HTMLDivElement>, { width: number, height: number }]}
 */
export function useElementSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = ref.current;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, size];
}
