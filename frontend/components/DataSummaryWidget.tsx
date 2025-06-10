import React, { useState, useEffect } from 'react';
import Button from './Button';
import { Icons } from '../constants';

interface AnimatedCounterProps {
  targetValue: number;
  duration?: number;
  className?: string;
  ariaLabel?: string;
}

const AnimatedCounter: React.FC<AnimatedCounterProps> = ({ targetValue, duration = 1000, className, ariaLabel }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const initialCount = 0; // Always start from 0 for the animation effect upon change

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCount(Math.floor(initialCount + progress * (targetValue - initialCount)));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    
    // Reset count to 0 before starting animation if targetValue changes to ensure animation runs.
    // If targetValue is 0 initially, it will just show 0.
    if (targetValue > 0 || count !== 0) { // Only animate if target is >0 or if count needs to reset to 0
        setCount(0); // Reset for animation effect on change
        requestAnimationFrame(step);
    } else {
        setCount(targetValue); // Directly set if target is 0 and count is already 0
    }
    
    // Cleanup function to cancel animation frame if component unmounts or deps change
    return () => {
        // Since requestAnimationFrame handles its own lifecycle, direct cleanup is tricky.
        // The main effect of re-running useEffect is to restart the animation.
    };

  }, [targetValue, duration]); // Rerun animation when targetValue or duration changes

  return (
    <span className={className} aria-label={ariaLabel || `${targetValue}`}>
      {count.toLocaleString()}
    </span>
  );
};


interface StatCardProps {
  label: string;
  value: number;
  icon?: React.ReactNode;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon }) => (
  <div className="bg-brand-light-bg dark:bg-brand-dark-bg p-4 sm:p-6 rounded-lg shadow-md text-center flex-1">
    {icon && <div className="text-brand-accent dark:text-brand-accent-hover mb-2 mx-auto w-8 h-8">{icon}</div>}
    <AnimatedCounter 
        targetValue={value} 
        className="block text-3xl sm:text-4xl font-bold text-brand-text-dark dark:text-brand-text-light" 
    />
    <p className="text-sm text-brand-text-muted-light dark:text-brand-text-muted mt-1">{label}</p>
  </div>
);

interface DataSummaryWidgetProps {
  totalRecords: number;
  totalColumns: number;
  transformationsCount: number;
  onMoreInfoClick: () => void;
}

const DataSummaryWidget: React.FC<DataSummaryWidgetProps> = ({
  totalRecords,
  totalColumns,
  transformationsCount,
  onMoreInfoClick,
}) => {
  return (
    <div className="mb-6 p-4 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg shadow">
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        <StatCard label="Total Records" value={totalRecords} />
        <StatCard label="Total Columns" value={totalColumns} />
      </div>
      <div className="text-center mb-4">
        <p className="text-md text-brand-text-dark dark:text-brand-text-light">
          <span className="font-semibold">{transformationsCount}</span> Transformations Applied
        </p>
        <p className="text-xs text-brand-text-muted-light dark:text-brand-text-muted">
          (Excludes internal cell edits from history count)
        </p>
      </div>
      <Button 
        variant="primary" 
        size="md" 
        onClick={onMoreInfoClick} 
        className="w-full"
        leftIcon={<Icons.Info className="w-5 h-5"/>}
      >
        More Info
      </Button>
    </div>
  );
};

export default DataSummaryWidget;
