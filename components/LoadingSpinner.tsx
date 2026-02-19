import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center h-full min-h-[150px] text-agri-600 dark:text-agri-100">
    <Loader2 className="w-8 h-8 animate-spin opacity-70" />
    <span className="ml-2 text-sm font-medium opacity-70">Syncing with the Intelligence...</span>
  </div>
);