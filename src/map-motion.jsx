import { useLayoutEffect, useRef } from 'react';

// Render the intermediate route corners as well as the end of each tick.
export function useMapMotion({ x,y,motion }) {
  const node = useRef(null);
  const animation = useRef(null);
  const previous = useRef({x,y});
  const sampled = useRef(motion);
  sampled.current = motion;
  useLayoutEffect(() => {
    animation.current?.cancel();
    const from = previous.current;
    previous.current = {x,y};
    const points = sampled.current;
    if (!points?.length || !node.current?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = points.at(-1);
    if (Math.hypot(to.x-x,to.y-y) > .1 || Math.hypot(points[0].x-from.x,points[0].y-from.y) > .1) return;
    let length = 0;
    const lengths = points.map((point,index) => {
      const before = points[index-1];
      if (before) length += Math.hypot(point.x-before.x,point.y-before.y);
      return length;
    });
    if (!length) return;
    animation.current = node.current.animate(points.map((point,index) => ({
      offset:lengths[index]/length, translate:`${point.x-x}px ${point.y-y}px`,
    })), {duration:75,easing:'linear'});
    return () => animation.current?.cancel();
  },[x,y]);
  return node;
}
