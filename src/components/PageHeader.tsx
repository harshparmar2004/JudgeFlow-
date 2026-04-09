import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions, className }) => {
  return (
    <div className={cn("relative -mx-4 sm:-mx-6 lg:-mx-8 mb-10", className)}>
      <div className="px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/50 dark:bg-neutral-950/50 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          {/* Subtle Vertical Accent */}
          <div className="w-1 h-8 bg-neutral-900 dark:bg-white rounded-full" />
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold text-neutral-900 dark:text-white tracking-tight uppercase">
              {title}
            </h1>
            {description && (
              <p className="text-[10px] text-neutral-500 dark:text-neutral-400 font-bold uppercase tracking-widest">
                {description}
              </p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex items-center gap-2">
            {actions}
          </div>
        )}
      </div>
      {/* Basic End-to-End Line */}
      <div className="h-[1px] w-full bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
};
