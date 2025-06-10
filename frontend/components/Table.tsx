
import React, { useState, useEffect } from 'react';
import { CSVData, CSVRow } from '../types';
import Button from './Button';
import Input from './Input'; 
import { Icons } from '../constants'; 
import { useAppContext } from '../contexts/AppContext';

interface TableProps {
  onCellEdit?: (rowIndex: number, columnId: string, value: string) => void;
  rowsPerPage?: number;
}

const Table: React.FC<TableProps> = ({ onCellEdit, rowsPerPage = 10 }) => {
  const { state, getDataAtStep } = useAppContext();
  const { currentStep } = state;

  const [currentPage, setCurrentPage] = useState(1);
  const [editingCell, setEditingCell] = useState<{rowIndex: number; columnId: string} | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'ascending' | 'descending' } | null>(null);

  const { data: currentDisplayData, headers: currentDisplayHeaders } = React.useMemo(() => {
    return getDataAtStep(currentStep);
  }, [getDataAtStep, currentStep]);


  useEffect(() => {
    setCurrentPage(1); 
    setSortConfig(null); 
  }, [currentDisplayData, currentDisplayHeaders]);

  const sortedData = React.useMemo(() => {
    if (!currentDisplayData) return null;
    let sortableItems = [...currentDisplayData];
    if (sortConfig !== null && currentDisplayHeaders.includes(sortConfig.key)) {
      sortableItems.sort((a, b) => {
        const valA = a[sortConfig.key];
        const valB = b[sortConfig.key];
        
        if (valA === null || valA === undefined) return sortConfig.direction === 'ascending' ? 1 : -1;
        if (valB === null || valB === undefined) return sortConfig.direction === 'ascending' ? -1 : 1;

        if (typeof valA === 'number' && typeof valB === 'number') {
            return sortConfig.direction === 'ascending' ? valA - valB : valB - valA;
        }
        if (typeof valA === 'string' && typeof valB === 'string') {
            return sortConfig.direction === 'ascending' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortConfig.direction === 'ascending' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
      });
    }
    return sortableItems;
  }, [currentDisplayData, sortConfig, currentDisplayHeaders]);


  if (!sortedData || sortedData.length === 0) {
    if (state.fileName === null) {
        return <p className="text-brand-text-muted-light dark:text-brand-text-muted text-center py-8">No data to display. Upload a CSV file to get started.</p>;
    }
    return <p className="text-brand-text-muted-light dark:text-brand-text-muted text-center py-8">Current transformation resulted in no data to display.</p>;
  }

  const totalPages = Math.ceil(sortedData.length / rowsPerPage);
  const paginatedData = sortedData.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleEditClick = (rowIndexInPage: number, columnId: string) => {
    const actualRowIndex = (currentPage - 1) * rowsPerPage + rowIndexInPage;
    setEditingCell({ rowIndex: actualRowIndex, columnId });
    setEditValue(String(sortedData[actualRowIndex][columnId] ?? ''));
  };

  const handleSaveEdit = () => {
    if (editingCell && onCellEdit) {
      onCellEdit(editingCell.rowIndex, editingCell.columnId, editValue);
    }
    setEditingCell(null);
  };

  const requestSort = (key: string) => {
    if (!currentDisplayHeaders.includes(key)) return; 
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <Icons.ChevronDown className="w-3 h-3 opacity-30 inline-block ml-1" />; 
    }
    if (sortConfig.direction === 'ascending') {
      return <Icons.ChevronUp className="w-3 h-3 inline-block ml-1 text-brand-accent-light-theme dark:text-brand-accent" />;
    }
    return <Icons.ChevronDown className="w-3 h-3 inline-block ml-1 text-brand-accent-light-theme dark:text-brand-accent" />;
  };

  return (
    <div className="bg-brand-light-panel dark:bg-brand-dark-panel shadow-lg rounded-lg flex flex-col flex-1 min-h-0">
      <div className="overflow-auto custom-scrollbar flex-1 min-h-0">
        <table className="min-w-full divide-y divide-brand-light-border dark:divide-brand-dark-border">
          <thead className="bg-slate-200/80 dark:bg-slate-700/50 sticky top-0 z-10 backdrop-blur-sm">
            <tr>
              {currentDisplayHeaders.map((header) => (
                <th
                  key={header}
                  scope="col"
                  onClick={() => requestSort(header)}
                  className="px-4 py-3 text-left text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted uppercase tracking-wider cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-600 select-none"
                >
                  {header} {getSortIcon(header)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-brand-light-panel dark:bg-brand-dark-panel divide-y divide-brand-light-border dark:divide-brand-dark-border">
            {paginatedData.map((row, pageRowIndex) => {
              const actualRowIndex = (currentPage - 1) * rowsPerPage + pageRowIndex;
              return (
              <tr key={`row-${actualRowIndex}`} className="hover:bg-slate-200/50 dark:hover:bg-slate-700/30 transition-colors">
                {currentDisplayHeaders.map((header) => (
                  <td key={`${header}-${actualRowIndex}`} className="px-4 py-3 whitespace-nowrap text-sm text-brand-text-dark dark:text-brand-text-light max-w-xs truncate" title={String(row[header] ?? '')}>
                    {editingCell && editingCell.rowIndex === actualRowIndex && editingCell.columnId === header ? (
                      <div className="flex items-center space-x-1">
                        <Input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={handleSaveEdit} 
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEdit();
                            } else if (e.key === 'Escape') {
                              setEditingCell(null);
                            }
                          }}
                          autoFocus
                          className="text-sm py-1 w-full" // Input component is now theme-aware
                        />
                      </div>
                    ) : (
                      <span onDoubleClick={() => onCellEdit && currentDisplayHeaders.includes(header) ? handleEditClick(pageRowIndex, header) : null} className="block min-h-[20px]">
                        {row[header] === null || row[header] === undefined ? <span className="italic text-slate-400 dark:text-slate-500">NULL</span> : String(row[header])}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            )})}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="px-4 py-3 flex items-center justify-between border-t border-brand-light-border dark:border-brand-dark-border bg-brand-light-panel dark:bg-brand-dark-panel">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-brand-text-muted-light dark:text-brand-text-muted">
            Page {currentPage} of {totalPages} ({sortedData.length} total rows)
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default Table;
