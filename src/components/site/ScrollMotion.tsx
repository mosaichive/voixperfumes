import { useEffect, useRef, type ReactNode } from "react";
import "./scroll-motion.css";

export function ScrollMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window)) return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const nodes = Array.from(root.current.querySelectorAll<HTMLElement>('section:not(.voix-hero) h2, section:not(.voix-hero) h3, section:not(.voix-hero) p, section:not(.voix-hero) blockquote, section:not(.voix-hero) .btn, section:not(.voix-hero) article, section:not(.voix-hero) img'))
      .filter(node => (!node.closest('article') || node.matches('article')) && !node.closest('.product-images, .voix-strip, .voix-gallery'));
    if (media.matches) return;
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
        const node = entry.target as HTMLElement;
        node.style.setProperty('--reveal-delay', `${Math.min(index % 5, 4) * 80}ms`);
        node.classList.add('voix-in-view');
        observer.unobserve(node);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
    nodes.forEach(node => {
      // Already-visible content stays visible; prepare only upcoming sections.
      if (node.getBoundingClientRect().top < innerHeight) return;
      node.classList.add('voix-scroll-reveal');
      observer.observe(node);
    });
    const showAll = () => nodes.forEach(node => node.classList.add('voix-in-view'));
    media.addEventListener('change', showAll);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', showAll);
      nodes.forEach(node => { node.classList.remove('voix-scroll-reveal', 'voix-in-view'); node.style.removeProperty('--reveal-delay'); });
    };
  }, []);
  return <main ref={root}>{children}</main>;
}
