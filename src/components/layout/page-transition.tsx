"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

/**
 * Smoothly fades + lifts route content on navigation. Keyed on pathname so each
 * page mounts fresh and animates in. Kept subtle to avoid layout jank.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
