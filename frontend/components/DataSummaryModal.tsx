
import React, { useEffect, useRef, useCallback, useState } from 'react';
import { CSVData, CSVRow } from '../types';
import Button from './Button';
import { Icons } from '../constants';
import Accordion, { AccordionItem } from './Accordion';

declare var Chart: any; // Assuming Chart.js is globally available

interface DataSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: CSVData | null;
  headers: string[];
  fileName: string | null;
}

interface BasicStat {
  count: number | string;
  mean?: number | string;
  std?: number | string;
  min?: number | string;
  '25%'?: number | string;
  '50%'?: number | string;
  '75%'?: number | string;
  max?: number | string;
  unique?: number | string;
  top?: string;
  freq?: number | string;
}

const calculateStats = (
  data: CSVData,
  headers: string[]
): {
  nullCounts: Record<string, { count: number; percentage: string }>;
  uniqueCounts: Record<string, number>;
  dataTypes: Record<string, string>;
  basicStats: Record<string, BasicStat>;
} => {
  const nullCounts: Record<string, { count: number; percentage: string }> = {};
  const uniqueCounts: Record<string, number> = {};
  const dataTypes: Record<string, string> = {};
  const basicStats: Record<string, BasicStat> = {};
  const totalRows = data.length;

  headers.forEach((header) => {
    const columnValues = data.map((row) => row[header]);

    // Null Counts
    const nullCount = columnValues.filter(
      (val) => val === null || val === undefined || String(val).trim() === ''
    ).length;
    nullCounts[header] = {
        count: nullCount,
        percentage: totalRows > 0 ? ((nullCount / totalRows) * 100).toFixed(1) + '%' : '0.0%'
    };

    // Unique Counts
    const validValues = columnValues.filter(val => val !== null && val !== undefined && String(val).trim() !== '');
    uniqueCounts[header] = new Set(validValues.map(val => String(val))).size;

    // Data Types (Simple Inference) & Basic Stats
    let numericValues: number[] = [];
    let stringValues: string[] = [];
    let allNumeric = true;
    let allBoolean = true;

    validValues.forEach((val) => {
      const sVal = String(val);
      if (sVal.toLowerCase() !== 'true' && sVal.toLowerCase() !== 'false') {
        allBoolean = false;
      }
      const num = parseFloat(sVal);
      if (isNaN(num) || !isFinite(num)) {
        allNumeric = false;
      } else {
        numericValues.push(num);
      }
      stringValues.push(sVal);
    });

    if (validValues.length === 0) {
        dataTypes[header] = 'Empty';
    } else if (allNumeric) {
        dataTypes[header] = 'Number';
    } else if (allBoolean && validValues.length > 0 && new Set(validValues.map(v => String(v).toLowerCase())).size <= 2) {
        dataTypes[header] = 'Boolean';
    } else {
        dataTypes[header] = 'String';
    }


    // Basic Stats
    if (dataTypes[header] === 'Number' && numericValues.length > 0) {
      numericValues.sort((a, b) => a - b);
      const sum = numericValues.reduce((acc, val) => acc + val, 0);
      const mean = sum / numericValues.length;
      const std = Math.sqrt(
        numericValues.map((x) => Math.pow(x - mean, 2)).reduce((a, b) => a + b, 0) / numericValues.length
      );
      basicStats[header] = {
        count: numericValues.length,
        mean: parseFloat(mean.toFixed(2)),
        std: parseFloat(std.toFixed(2)),
        min: parseFloat(numericValues[0].toFixed(2)),
        '25%': parseFloat(numericValues[Math.floor(numericValues.length * 0.25)].toFixed(2)),
        '50%': parseFloat(numericValues[Math.floor(numericValues.length * 0.5)].toFixed(2)),
        '75%': parseFloat(numericValues[Math.floor(numericValues.length * 0.75)].toFixed(2)),
        max: parseFloat(numericValues[numericValues.length - 1].toFixed(2)),
        unique: uniqueCounts[header]
      };
    } else { // String, Boolean or Empty
      const valueFrequencies: Record<string, number> = {};
      stringValues.forEach(sVal => {
        valueFrequencies[sVal] = (valueFrequencies[sVal] || 0) + 1;
      });
      let top = 'N/A';
      let freq = 0;
      if (stringValues.length > 0) {
        top = Object.keys(valueFrequencies).reduce((a, b) => valueFrequencies[a] > valueFrequencies[b] ? a : b);
        freq = valueFrequencies[top];
      }
      basicStats[header] = {
        count: validValues.length,
        unique: uniqueCounts[header],
        top: top,
        freq: freq,
        mean: "N/A", std: "N/A", min: "N/A", '25%': "N/A", '50%': "N/A", '75%': "N/A", max: "N/A",
      };
    }
  });

  return { nullCounts, uniqueCounts, dataTypes, basicStats };
};

// Chart color helpers (similar to DataVisualizationPanel)
const baseLightChartColors = [
  'rgba(134, 239, 172, 0.7)', 'rgba(125, 211, 252, 0.7)', 'rgba(253, 224, 71, 0.7)',
  'rgba(249, 168, 212, 0.7)', 'rgba(191, 219, 254, 0.7)', 'rgba(253, 186, 116, 0.7)',
  'rgba(165, 243, 252, 0.7)'
];
const baseDarkChartColors = [
  'rgba(167, 243, 208, 0.8)', 'rgba(186, 230, 253, 0.8)', 'rgba(253, 230, 138, 0.8)',
  'rgba(251, 207, 232, 0.8)', 'rgba(199, 210, 254, 0.8)', 'rgba(252, 211, 77, 0.8)',
  'rgba(134, 239, 172, 0.8)'
];
let chartColorIndex = 0;
const getNextChartColor = (isDark: boolean): string => {
  const palette = isDark ? baseDarkChartColors : baseLightChartColors;
  const color = palette[chartColorIndex % palette.length];
  chartColorIndex++;
  return color;
};
const getNextChartBorderColor = (rgbaColor: string): string => rgbaColor.replace(/0\.[78]\)$/, '1)');


const DataSummaryModal: React.FC<DataSummaryModalProps> = ({ isOpen, onClose, data, headers, fileName }) => {
  const [isEffectivelyDark, setIsEffectivelyDark] = useState(document.documentElement.classList.contains('dark'));

  const dataTypeChartRef = useRef<HTMLCanvasElement>(null);
  const dataTypeChartInstanceRef = useRef<any>(null);
  const missingValuesChartRef = useRef<HTMLCanvasElement>(null);
  const missingValuesChartInstanceRef = useRef<any>(null);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsEffectivelyDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  
  const calculatedData = React.useMemo(() => {
    if (!data || !headers) return null;
    return calculateStats(data, headers);
  }, [data, headers]);


  const renderDataTypeDistributionChart = useCallback(() => {
    if (!dataTypeChartRef.current || !calculatedData) return;
    chartColorIndex = 0; // Reset color index for this chart

    const typeCounts: Record<string, number> = {};
    Object.values(calculatedData.dataTypes).forEach(type => {
      typeCounts[type] = (typeCounts[type] || 0) + 1;
    });

    const chartLabels = Object.keys(typeCounts);
    const chartValues = Object.values(typeCounts);
    const backgroundColors = chartLabels.map(() => getNextChartColor(isEffectivelyDark));
    const borderColors = backgroundColors.map(bg => getNextChartBorderColor(bg));

    if (dataTypeChartInstanceRef.current) {
      dataTypeChartInstanceRef.current.destroy();
    }
    dataTypeChartInstanceRef.current = new Chart(dataTypeChartRef.current, {
      type: 'pie',
      data: {
        labels: chartLabels,
        datasets: [{
          label: 'Data Type Distribution',
          data: chartValues,
          backgroundColor: backgroundColors,
          borderColor: borderColors,
          borderWidth: 1,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { 
            legend: { 
                position: 'right',
                labels: { boxWidth: 12, padding: 15 }
            },
            title: { display: false }
        }
      }
    });
  }, [calculatedData, isEffectivelyDark]);

  const renderMissingValuesChart = useCallback(() => {
    if (!missingValuesChartRef.current || !calculatedData) return;
    chartColorIndex = 0; // Reset color index

    const chartLabels = headers;
    const chartValues = headers.map(header => calculatedData.nullCounts[header]?.count || 0);
    const singleColor = getNextChartColor(isEffectivelyDark);

    if (missingValuesChartInstanceRef.current) {
      missingValuesChartInstanceRef.current.destroy();
    }
    missingValuesChartInstanceRef.current = new Chart(missingValuesChartRef.current, {
      type: 'bar',
      data: {
        labels: chartLabels,
        datasets: [{
          label: 'Missing Values',
          data: chartValues,
          backgroundColor: singleColor,
          borderColor: getNextChartBorderColor(singleColor),
          borderWidth: 1,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { 
            y: { beginAtZero: true, title: { display: false, text: 'Number of Missing Values' } },
            x: { ticks: { autoSkip: false, maxRotation: 45, minRotation: 45 }}
        },
        plugins: { 
            legend: { display: true, position: 'top' },
            title: { display: false }
        }
      }
    });
  }, [calculatedData, headers, isEffectivelyDark]);
  
  useEffect(() => {
    if (isOpen && calculatedData) {
      renderDataTypeDistributionChart();
      renderMissingValuesChart();
    }
    return () => { 
      if (dataTypeChartInstanceRef.current) dataTypeChartInstanceRef.current.destroy();
      if (missingValuesChartInstanceRef.current) missingValuesChartInstanceRef.current.destroy();
       dataTypeChartInstanceRef.current = null;
       missingValuesChartInstanceRef.current = null;
    };
  }, [isOpen, calculatedData, renderDataTypeDistributionChart, renderMissingValuesChart, isEffectivelyDark]);


  if (!isOpen || !data || !calculatedData) return null;
  const { nullCounts, uniqueCounts, dataTypes, basicStats } = calculatedData;
  const previewData = data.slice(0, 5);
  const statDisplayOrder: (keyof BasicStat)[] = ['count', 'unique', 'top', 'freq', 'mean', 'std', 'min', '25%', '50%', '75%', 'max'];

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-brand-light-bg-deep dark:bg-brand-dark-bg w-full max-w-6xl h-[90vh] max-h-[800px] p-4 sm:p-6 rounded-xl shadow-2xl border border-brand-light-border dark:border-brand-dark-border flex flex-col">
        <div className="flex justify-between items-center mb-4 pb-4 border-b border-brand-light-border dark:border-brand-dark-border">
          <h2 className="text-xl font-semibold text-brand-text-dark dark:text-brand-text-light">Detailed Data Summary</h2>
          <Button variant="ghost" onClick={onClose} className="!p-1.5" aria-label="Close data summary modal">
            <Icons.CloseIcon className="w-6 h-6 text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-accent-light-theme dark:hover:text-brand-accent" />
          </Button>
        </div>

        <div className="flex-grow overflow-y-auto custom-scrollbar pr-2 space-y-6">
          {/* Always Visible Charts Section */}
          <div>
            <h3 className="text-lg font-semibold text-brand-text-dark dark:text-brand-text-light mb-3">Data Analysis Charts</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-3 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg shadow border border-brand-light-border dark:border-brand-dark-border">
                <h4 className="text-md font-medium text-brand-text-dark dark:text-brand-text-light mb-2 text-center">Data Type Distribution</h4>
                <div className="h-64 sm:h-72"> {/* Adjusted height */}
                  <canvas ref={dataTypeChartRef}></canvas>
                </div>
              </div>
              <div className="p-3 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg shadow border border-brand-light-border dark:border-brand-dark-border">
                <h4 className="text-md font-medium text-brand-text-dark dark:text-brand-text-light mb-2 text-center">Missing Values Analysis</h4>
                <div className="h-64 sm:h-72"> {/* Adjusted height */}
                  <canvas ref={missingValuesChartRef}></canvas>
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible Accordion Sections */}
          <Accordion>
            <AccordionItem title="Overall Metrics" icon={<Icons.Info className="w-5 h-5" />} defaultOpen={false}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm p-2">
                <div className="bg-brand-light-bg dark:bg-brand-dark-bg p-3 rounded-md">
                  <span className="font-medium text-brand-text-muted-light dark:text-brand-text-muted">File Name:</span>
                  <p className="text-brand-text-dark dark:text-brand-text-light truncate" title={fileName || 'N/A'}>{fileName || 'N/A'}</p>
                </div>
                <div className="bg-brand-light-bg dark:bg-brand-dark-bg p-3 rounded-md">
                  <span className="font-medium text-brand-text-muted-light dark:text-brand-text-muted">Total Rows:</span>
                  <p className="text-brand-text-dark dark:text-brand-text-light">{data.length.toLocaleString()}</p>
                </div>
                <div className="bg-brand-light-bg dark:bg-brand-dark-bg p-3 rounded-md">
                  <span className="font-medium text-brand-text-muted-light dark:text-brand-text-muted">Total Columns:</span>
                  <p className="text-brand-text-dark dark:text-brand-text-light">{headers.length.toLocaleString()}</p>
                </div>
              </div>
            </AccordionItem>

            <AccordionItem title="Column Analysis" icon={<Icons.Column className="w-5 h-5" />} defaultOpen={false}>
                 <div className="overflow-x-auto custom-scrollbar max-h-60">
                    <table className="min-w-full text-sm divide-y divide-brand-light-border dark:divide-brand-dark-border">
                        <thead className="bg-slate-200/80 dark:bg-slate-700/60 sticky top-0 backdrop-blur-sm">
                            <tr>
                                <th className="px-3 py-2 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted">Column</th>
                                <th className="px-3 py-2 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted">Nulls</th>
                                <th className="px-3 py-2 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted">% Null</th>
                                <th className="px-3 py-2 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted">Unique</th>
                                <th className="px-3 py-2 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted">Data Type</th>
                            </tr>
                        </thead>
                        <tbody className="bg-brand-light-panel dark:bg-brand-dark-panel divide-y divide-brand-light-border dark:divide-brand-dark-border">
                            {headers.map(header => (
                                <tr key={`col-analysis-${header}`} className="hover:bg-slate-200/50 dark:hover:bg-slate-700/30">
                                    <td className="px-3 py-2 font-medium text-brand-text-dark dark:text-brand-text-light whitespace-nowrap">{header}</td>
                                    <td className="px-3 py-2 text-brand-text-muted-light dark:text-brand-text-muted">{nullCounts[header].count}</td>
                                    <td className="px-3 py-2 text-brand-text-muted-light dark:text-brand-text-muted">{nullCounts[header].percentage}</td>
                                    <td className="px-3 py-2 text-brand-text-muted-light dark:text-brand-text-muted">{uniqueCounts[header]}</td>
                                    <td className="px-3 py-2 text-brand-text-muted-light dark:text-brand-text-muted">{dataTypes[header]}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                 </div>
            </AccordionItem>
            
            <AccordionItem title="Descriptive Statistics (Per Column)" icon={<Icons.PresentationChartLineIcon className="w-5 h-5" /> } defaultOpen={false}>
                 <div className="overflow-x-auto custom-scrollbar max-h-80">
                    <table className="min-w-full text-sm divide-y divide-brand-light-border dark:divide-brand-dark-border">
                        <thead className="bg-slate-200/80 dark:bg-slate-700/60 sticky top-0 backdrop-blur-sm">
                            <tr>
                                <th className="px-3 py-2 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted">Column</th>
                                {statDisplayOrder.map(statKey => (
                                    <th key={statKey} className="px-3 py-2 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted capitalize">{statKey}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-brand-light-panel dark:bg-brand-dark-panel divide-y divide-brand-light-border dark:divide-brand-dark-border">
                            {headers.map(header => (
                                <tr key={`stat-${header}`} className="hover:bg-slate-200/50 dark:hover:bg-slate-700/30">
                                    <td className="px-3 py-2 font-medium text-brand-text-dark dark:text-brand-text-light whitespace-nowrap">{header}</td>
                                    {statDisplayOrder.map(statKey => (
                                        <td key={`${header}-${statKey}`} className="px-3 py-2 text-brand-text-muted-light dark:text-brand-text-muted whitespace-nowrap">
                                            {String(basicStats[header]?.[statKey] ?? 'N/A')}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                 </div>
            </AccordionItem>

            <AccordionItem title="Data Preview (First 5 Rows)" icon={<Icons.TableIcon className="w-5 h-5" />} defaultOpen={false}>
              <div className="overflow-x-auto custom-scrollbar max-h-60">
                <table className="min-w-full text-xs divide-y divide-brand-light-border dark:divide-brand-dark-border">
                  <thead className="bg-slate-200/80 dark:bg-slate-700/60 sticky top-0 backdrop-blur-sm">
                    <tr>
                      {headers.map((header) => (
                        <th key={`preview-h-${header}`} className="px-2 py-1.5 text-left font-medium text-brand-text-muted-light dark:text-brand-text-muted">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-brand-light-panel dark:bg-brand-dark-panel divide-y divide-brand-light-border dark:divide-brand-dark-border">
                    {previewData.map((row, rowIndex) => (
                      <tr key={`preview-r-${rowIndex}`} className="hover:bg-slate-200/50 dark:hover:bg-slate-700/30">
                        {headers.map((header) => (
                          <td key={`preview-c-${rowIndex}-${header}`} className="px-2 py-1.5 text-brand-text-dark dark:text-brand-text-light whitespace-nowrap max-w-[100px] truncate" title={String(row[header] ?? '')}>
                            {row[header] === null || row[header] === undefined ? <i className="opacity-60">NULL</i> : String(row[header])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AccordionItem>
          </Accordion>
        </div>
      </div>
    </div>
  );
};

export default DataSummaryModal;
