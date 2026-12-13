import { motion } from 'motion/react';
import { EASE_OUT_EXPO } from './easing';

/**
 * Fades and slides its content up the first time it scrolls into view.
 *   <Reveal>…</Reveal>
 *   <Reveal as="li" delay={i * 0.08}>…</Reveal>   ← stagger items in a list
 */
export default function Reveal({ as = 'div', delay = 0, y = 24, className = '', children, ...rest }) {
  const Tag = motion[as];
  return (
    <Tag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.7, delay, ease: EASE_OUT_EXPO }}
      className={className}
      {...rest}
    >
      {children}
    </Tag>
  );
}
