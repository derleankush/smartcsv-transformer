
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CSVData, ChartType, ChartDataStructure, ChartDataset } from '../types';
import { useAppContext } from '../contexts/AppContext'; 
import Button from './Button';
import { Icons } from '../constants';

declare var Chart: any;

const baseLightChartColors = [
  'rgba(134, 239, 172, 0.7)', // Light Green (lime-300 level)
  'rgba(125, 211, 252, 0.7)', // Light Sky Blue (sky-300 level)
  'rgba(253, 224, 71, 0.7)',  // Light Yellow (yellow-300 level)
  'rgba(249, 168, 212, 0.7)', // Light Pink (pink-300 level)
  'rgba(191, 219, 254, 0.7)', // Light Indigo (indigo-200 level)
  'rgba(253, 186, 116, 0.7)', // Light Orange (orange-300 level)
  'rgba(165, 243, 252, 0.7)'  // Light Cyan (cyan-200 level)
];

const baseDarkChartColors = [ 
  'rgba(167, 243, 208, 0.8)', 
  'rgba(186, 230, 253, 0.8)', 
  'rgba(253, 230, 138, 0.8)', 
  'rgba(251, 207, 232, 0.8)', 
  'rgba(199, 210, 254, 0.8)', 
  'rgba(252, 211, 77, 0.8)',  
  'rgba(134, 239, 172, 0.8)', 
  'rgba(253, 164, 175, 0.8)', 
  'rgba(153, 246, 228, 0.8)'  
];

let DVPColorIndex = 0; 

const getNextChartColor = (isDark: boolean) => {
  const palette = isDark ? baseDarkChartColors : baseLightChartColors;
  const color = palette[DVPColorIndex % palette.length];
  DVPColorIndex++;
  return color;
};

const getNextChartBorderColor = (rgbaColor: string) => {
  return rgbaColor.replace(/0\.[78]\)$/, '1)'); 
};


interface DataVisualizationPanelProps {
  csvData: CSVData | null;
  headers: string[];
}

const DataVisualizationPanel: React.FC<DataVisualizationPanelProps> = ({ csvData, headers }) => {
  const { state: appState } = useAppContext(); 
  const [chartType, setChartType] = useState<ChartType>(ChartType.Bar);
  const [xAxisColumn, setXAxisColumn] = useState<string | null>(null);
  const [yAxisColumn, setYAxisColumn] = useState<string | null>(null);
  const [numericHeaders, setNumericHeaders] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const chartCanvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<any>(null); 
  const [isEffectivelyDark, setIsEffectivelyDark] = useState(document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsEffectivelyDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);


  useEffect(() => {
    if (!csvData || csvData.length === 0) {
      setNumericHeaders([]);
      return;
    }
    const detectedNumerics: string[] = [];
    headers.forEach(header => {
      let numericCount = 0;
      const sampleSize = Math.min(50, csvData.length); 
      for (let i = 0; i < sampleSize; i++) {
        const value = csvData[i][header];
        if (value !== null && value !== undefined && String(value).trim() !== '' && !isNaN(Number(value))) {
          numericCount++;
        }
      }
      if (sampleSize > 0 && numericCount / sampleSize > 0.7) {
        detectedNumerics.push(header);
      }
    });
    setNumericHeaders(detectedNumerics);
  }, [csvData, headers]);

  const prepareChartData = useCallback((): ChartDataStructure | null => {
    DVPColorIndex = 0; 

    if (!csvData || !xAxisColumn || (chartType !== ChartType.Pie && !yAxisColumn)) {
      setError("Please select X-axis, Y-axis (for Bar/Line), and ensure data is loaded.");
      return null;
    }

    const labels = [...new Set(csvData.map(row => String(row[xAxisColumn] ?? 'N/A')))];
    let datasets: ChartDataset[] = [];

    let datasetBackgroundColor: string | string[];
    let datasetBorderColor: string | string[];

    switch (chartType) {
      case ChartType.Bar:
      case ChartType.Line:
        if (!yAxisColumn) return null;
        
        const singleColor = getNextChartColor(isEffectivelyDark);
        datasetBackgroundColor = chartType === ChartType.Bar ? singleColor : 'transparent';
        datasetBorderColor = getNextChartBorderColor(singleColor);

        const aggregatedYValues = labels.map(label => {
            const sum = csvData
                .filter(row => String(row[xAxisColumn] ?? 'N/A') === label)
                .reduce((acc, row) => acc + parseFloat(String(row[yAxisColumn!] ?? 0)), 0);
            return sum; 
        });

        datasets.push({
          label: yAxisColumn || 'Values',
          data: aggregatedYValues,
          backgroundColor: datasetBackgroundColor,
          borderColor: datasetBorderColor,
          borderWidth: chartType === ChartType.Bar ? 1 : 2,
          fill: chartType === ChartType.Line,
          tension: chartType === ChartType.Line ? 0.1 : undefined,
        });
        break;

      case ChartType.Pie:
        datasetBackgroundColor = labels.map(() => getNextChartColor(isEffectivelyDark));
        datasetBorderColor = (datasetBackgroundColor as string[]).map(bg => getNextChartBorderColor(bg));
        
        if (!yAxisColumn) { 
             const valueCounts = labels.map(label => 
                csvData.filter(row => String(row[xAxisColumn] ?? 'N/A') === label).length
            );
             datasets.push({
                label: `Count of ${xAxisColumn}`,
                data: valueCounts,
                backgroundColor: datasetBackgroundColor,
                borderColor: datasetBorderColor,
                borderWidth: 1,
            });
        } else {
            const pieValues = labels.map(label =>
                csvData
                .filter(row => String(row[xAxisColumn] ?? 'N/A') === label)
                .reduce((sum, row) => sum + parseFloat(String(row[yAxisColumn!] ?? 0)), 0)
            );
            datasets.push({
                label: yAxisColumn,
                data: pieValues,
                backgroundColor: datasetBackgroundColor,
                borderColor: datasetBorderColor,
                borderWidth: 1,
            });
        }
        break;
    }
    setError(null);
    return { labels, datasets };
  }, [csvData, xAxisColumn, yAxisColumn, chartType, isEffectivelyDark]); 


  const renderChart = useCallback(() => {
    if (!chartCanvasRef.current) return;
    
    const chartData = prepareChartData();
    if (!chartData) {
      if (chartInstanceRef.current) { 
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
      return;
    }

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy(); 
    }

    try {
        chartInstanceRef.current = new Chart(chartCanvasRef.current, {
        type: chartType,
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 800, 
                easing: 'easeInOutQuart',
            },
            plugins: {
              legend: { position: 'top' },
              title: {
                  display: true,
                  text: `${chartType.toUpperCase()} Chart: ${xAxisColumn || ''}${yAxisColumn && chartType !== ChartType.Pie ? ` vs ${yAxisColumn}` : (chartType === ChartType.Pie && yAxisColumn ? ` by ${yAxisColumn}`: (chartType === ChartType.Pie && !yAxisColumn ? ` by Count of ${xAxisColumn}` : ''))}`,
              },
            },
            scales: (chartType === ChartType.Bar || chartType === ChartType.Line) ? {
              x: { title: { display: !!xAxisColumn, text: xAxisColumn || '' } },
              y: { title: { display: !!yAxisColumn, text: yAxisColumn || '' }, beginAtZero: true }
            } : undefined, 
        },
        });
    } catch(e) {
        console.error("Chart.js rendering error:", e);
        setError("Failed to render chart. Please check console.");
    }

  }, [chartType, prepareChartData, xAxisColumn, yAxisColumn]); // Removed isVisible from dependencies

  useEffect(() => {
    if (csvData && csvData.length > 0) {
      if (!xAxisColumn && headers.length > 0) setXAxisColumn(headers[0]);
      if (!yAxisColumn && numericHeaders.length > 0 && chartType !== ChartType.Pie) setYAxisColumn(numericHeaders[0]);
    }
    renderChart(); 
    
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [renderChart, csvData, headers, numericHeaders, xAxisColumn, yAxisColumn, chartType, isEffectivelyDark]); // Removed isVisible


  const handleGenerateChart = () => {
    if (!csvData || csvData.length === 0) {
        setError("No CSV data loaded to generate chart.");
        return;
    }
    if (!xAxisColumn) {
        setError("Please select a column for the X-axis.");
        return;
    }
    if (chartType !== ChartType.Pie && !yAxisColumn) {
        setError("Please select a column for the Y-axis for Bar/Line charts.");
        return;
    }
    renderChart();
  };

  const handleExportChart = () => {
    if (chartInstanceRef.current) {
      const imageURL = chartInstanceRef.current.toBase64Image('image/png');
      const link = document.createElement('a');
      link.href = imageURL;
      link.download = `${chartType}_chart_${xAxisColumn || 'chart'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      setError("No chart to export. Please generate a chart first.");
    }
  };

  return (
    <div className="p-1 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg border border-brand-light-border dark:border-brand-dark-border h-full flex flex-col">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-3 items-end">
        <div>
          <label htmlFor="chartType" className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Chart Type</label>
          <select id="chartType" value={chartType} onChange={e => setChartType(e.target.value as ChartType)} className="input-sm">
            <option value={ChartType.Bar}>Bar Chart</option>
            <option value={ChartType.Line}>Line Chart</option>
            <option value={ChartType.Pie}>Pie Chart</option>
          </select>
        </div>
        <div>
          <label htmlFor="xAxisColumn" className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">X-Axis / Labels</label>
          <select id="xAxisColumn" value={xAxisColumn || ''} onChange={e => setXAxisColumn(e.target.value || null)} className="input-sm">
            <option value="">Select X-axis</option>
            {headers.map(h => <option key={`x-${h}`} value={h}>{h}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="yAxisColumn" className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Y-Axis / Values</label>
          <select 
            id="yAxisColumn" 
            value={yAxisColumn || ''} 
            onChange={e => setYAxisColumn(e.target.value || null)} 
            className="input-sm"
          >
            <option value="">{chartType === ChartType.Pie ? "Select Values (or count X)" : "Select Y-axis"}</option>
            {(chartType === ChartType.Pie ? headers : numericHeaders).map(h => <option key={`y-${h}`} value={h}>{h}</option>)}
          </select>
        </div>
        <div className="flex space-x-2">
            <Button onClick={handleGenerateChart} variant="primary" size="sm" className="w-full">
                <Icons.ChartBar className="w-4 h-4 mr-1 sm:mr-2"/>Generate
            </Button>
            <Button onClick={handleExportChart} variant="secondary" size="sm" className="w-full">
                <Icons.Export className="w-4 h-4 mr-1 sm:mr-2"/>Export
            </Button>
        </div>
      </div>

      {error && <p className="text-sm text-red-500 dark:text-red-400 mb-2 bg-red-200 dark:bg-red-900/30 p-2 rounded-md">{error}</p>}
      
      <div className="relative flex-grow w-full bg-brand-light-bg dark:bg-brand-dark-bg p-1 rounded border border-brand-light-border dark:border-brand-dark-border min-h-[300px]">
        <canvas ref={chartCanvasRef}></canvas>
        {!csvData && !error && <p className="absolute inset-0 flex items-center justify-center text-brand-text-muted-light dark:text-brand-text-muted">Load data and configure options to visualize.</p>}
      </div>
    </div>
  );
};

export default DataVisualizationPanel;
