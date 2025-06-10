
import React, { useState } from 'react';
import Accordion, { AccordionItem } from '../Accordion';
import { Icons, APP_NAME } from '../../constants';
import Button from '../Button';
import Input from '../Input';
import { TransformationType, ColumnOperationParams, RowOperationParams, FilterOperator, FillNullsParams, ReplaceValuesParams, TrimSpacesParams, ApplyFormulaParams, GroupByAggregateParams, SummaryStatsParams, UniqueValueCounterParams, DataTypeDetectionParams, AllOperationParams } from '../../types';
import { useAppContext } from '../../contexts/AppContext';


interface SidePanelProps {
  isDrawerOpen?: boolean; 
  onCloseDrawer?: () => void; 
}

interface BaseTransformationControlProps {
  availableColumns: string[];
  allHeaders: string[]; 
}

interface SpecificTransformationControlProps<TParams> extends BaseTransformationControlProps {
  onSubmit: (params: TParams) => void;
}


const operatorOptions: { value: FilterOperator, label: string }[] = [
  { value: 'eq', label: 'Equals' },
  { value: 'neq', label: 'Not Equals' },
  { value: 'gt', label: 'Greater Than' },
  { value: 'lt', label: 'Less Than' },
  { value: 'gte', label: 'Greater Than or Equal To' },
  { value: 'lte', label: 'Less Than or Equal To' },
  { value: 'contains', label: 'Contains' },
  { value: 'startsWith', label: 'Starts With' },
  { value: 'endsWith', label: 'Ends With' },
  { value: 'isEmpty', label: 'Is Empty / Null' },
  { value: 'isNotEmpty', label: 'Is Not Empty / Null' },
];


// --- Individual Control Components for Column Operations ---

const AddColumnControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'newColumnNameForAdd' | 'staticValueForAdd'>>> = ({ onSubmit, allHeaders }) => {
  const [newColumnName, setNewColumnName] = useState('');
  const [staticValue, setStaticValue] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!newColumnName.trim()) {
      setError('New column name is required.');
      return;
    }
    if (allHeaders.includes(newColumnName.trim())) {
        setError(`Column name "${newColumnName.trim()}" already exists.`);
        return;
    }
    setError('');
    onSubmit({ newColumnNameForAdd: newColumnName.trim(), staticValueForAdd: staticValue });
    setNewColumnName('');
    setStaticValue('');
  };

  return (
    <div className="space-y-3">
      <Input 
        label="New Column Name" 
        value={newColumnName} 
        onChange={e => setNewColumnName(e.target.value)} 
        placeholder="e.g., total_sales"
        error={error}
      />
      <Input label="Static Value" value={staticValue} onChange={e => setStaticValue(e.target.value)} placeholder="e.g., 100" />
      <Button onClick={handleSubmit} size="sm" variant="secondary" className="w-full">Add Column</Button>
    </div>
  );
};

const RenameColumnControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'columnToRename' | 'newNameForRename'>>> = ({ onSubmit, availableColumns, allHeaders }) => {
    const [selectedColumn, setSelectedColumn] = useState(availableColumns[0] || '');
    const [newColumnName, setNewColumnName] = useState('');
    const [error, setError] = useState('');
    
    React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(selectedColumn)) setSelectedColumn(availableColumns[0]);}, [availableColumns, selectedColumn]);
    
    const handleSubmit = () => {
        if (!selectedColumn) { setError('Please select a column to rename.'); return; }
        if (!newColumnName.trim()) { setError('New column name is required.'); return; }
        if (allHeaders.includes(newColumnName.trim()) && newColumnName.trim() !== selectedColumn) {
             setError(`Column name "${newColumnName.trim()}" already exists.`); return;
        }
        setError('');
        onSubmit({ columnToRename: selectedColumn, newNameForRename: newColumnName.trim() });
        setNewColumnName('');
    };

    return (
        <div className="space-y-3">
            <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Select Column</label>
            <select value={selectedColumn} onChange={e => setSelectedColumn(e.target.value)} className="input-sm">
                {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
            </select>
            <Input 
                label="New Name" 
                value={newColumnName} 
                onChange={e => setNewColumnName(e.target.value)} 
                placeholder="e.g., renamed_column" 
                error={error}
            />
            <Button onClick={handleSubmit} size="sm" variant="secondary" className="w-full">Rename</Button>
        </div>
    );
};

const DeleteColumnControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'columnToDelete'>>> = ({ onSubmit, availableColumns }) => {
  const [selectedColumn, setSelectedColumn] = useState(availableColumns[0] || '');
   React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(selectedColumn)) setSelectedColumn(availableColumns[0]);}, [availableColumns, selectedColumn]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column to Delete</label>
      <select value={selectedColumn} onChange={e => setSelectedColumn(e.target.value)} className="input-sm">
          {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Button onClick={() => onSubmit({ columnToDelete: selectedColumn })} size="sm" variant="danger" className="w-full">Delete Column</Button>
    </div>
  );
};

const ReorderColumnsControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'newColumnOrder'>>> = ({ onSubmit, allHeaders }) => {
  const [columnOrder, setColumnOrder] = useState(allHeaders.join(', '));
  const [error, setError] = useState('');
  React.useEffect(() => setColumnOrder(allHeaders.join(', ')), [allHeaders]);
  
  const handleSubmit = () => {
      const newOrder = columnOrder.split(',').map(s => s.trim()).filter(Boolean);
      if (newOrder.length === 0 && allHeaders.length > 0) { setError('Column order cannot be empty.'); return; }
      if (newOrder.length !== allHeaders.length) { setError('New order must contain all original columns exactly once.'); return; }
      const newOrderSet = new Set(newOrder);
      if (newOrderSet.size !== newOrder.length) { setError('New column order contains duplicate names.'); return; }
      if (!newOrder.every(col => allHeaders.includes(col))) { setError('New order contains invalid or missing column names.'); return; }
      setError('');
      onSubmit({ newColumnOrder: newOrder });
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">New Column Order (comma-separated)</label>
      <textarea value={columnOrder} onChange={e => setColumnOrder(e.target.value)} placeholder="e.g., colC, colA, colB" rows={2} className={`block w-full px-2 py-1.5 bg-white dark:bg-brand-dark-panel border rounded-md text-brand-text-dark dark:text-brand-text-light focus:outline-none focus:ring-1 text-sm ${error ? 'border-red-500 focus:ring-red-500' : 'border-brand-light-border dark:border-brand-dark-border focus:ring-brand-accent-light-theme dark:focus:ring-brand-accent'}`} />
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      <Button onClick={handleSubmit} size="sm" variant="secondary" className="w-full">Set Order</Button>
    </div>
  );
};

const MergeColumnsControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'columnsToMerge' | 'mergedColumnName' | 'mergeSeparator'>>> = ({ onSubmit, availableColumns, allHeaders }) => {
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [newColumnName, setNewColumnName] = useState('');
  const [separator, setSeparator] = useState(' ');
  const [error, setError] = useState('');
  const handleSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => setSelectedColumns(Array.from(event.target.selectedOptions, option => option.value));
  
  const handleSubmit = () => {
    if (selectedColumns.length < 2) { setError('Please select at least two columns to merge.'); return; }
    if (!newColumnName.trim()) { setError('New merged column name is required.'); return; }
    if (allHeaders.includes(newColumnName.trim()) && !selectedColumns.includes(newColumnName.trim())) {
        setError(`Column name "${newColumnName.trim()}" already exists.`); return;
    }
    setError('');
    onSubmit({ columnsToMerge: selectedColumns, mergedColumnName: newColumnName.trim(), mergeSeparator: separator });
    setNewColumnName('');
    setSelectedColumns([]);
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Columns to Merge (Ctrl/Cmd+click)</label>
      <select multiple value={selectedColumns} onChange={handleSelectChange} className="input-sm h-20">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Input label="New Merged Column Name" value={newColumnName} onChange={e => setNewColumnName(e.target.value)} placeholder="e.g., full_address" error={error && (error.includes('merged column name') || error.includes('already exists')) ? error : ''} />
      <Input label="Separator" value={separator} onChange={e => setSeparator(e.target.value)} placeholder="e.g., , (comma and space)" />
      {error && !error.includes('merged column name') && !error.includes('already exists') && <p className="text-xs text-red-500 mt-1">{error}</p>}
      <Button onClick={handleSubmit} size="sm" variant="secondary" className="w-full">Merge Columns</Button>
    </div>
  );
};

const SplitColumnControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'columnToSplit' | 'splitDelimiter' | 'splitNewColumnNames'>>> = ({ onSubmit, availableColumns, allHeaders }) => {
  const [selectedColumn, setSelectedColumn] = useState(availableColumns[0] || '');
  const [delimiter, setDelimiter] = useState('');
  const [newColumnNamesStr, setNewColumnNamesStr] = useState('');
  const [error, setError] = useState('');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(selectedColumn)) setSelectedColumn(availableColumns[0]);}, [availableColumns, selectedColumn]);
  
  const handleSubmit = () => {
    if (!selectedColumn) { setError('Please select a column to split.'); return; }
    if (!delimiter) { setError('Delimiter is required.'); return; }
    const newNames = newColumnNamesStr.split(',').map(s => s.trim()).filter(Boolean);
    if (newNames.length === 0) { setError('At least one new column name is required.'); return; }
    if (newNames.some(name => allHeaders.includes(name) && name !== selectedColumn)) {
        setError('One or more new column names already exist.'); return;
    }
    setError('');
    onSubmit({ columnToSplit: selectedColumn, splitDelimiter: delimiter, splitNewColumnNames: newNames });
    setNewColumnNamesStr('');
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column to Split</label>
      <select value={selectedColumn} onChange={e => setSelectedColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Input label="Delimiter" value={delimiter} onChange={e => setDelimiter(e.target.value)} placeholder="e.g., ," error={error.includes('Delimiter') ? error : ''} />
      <Input label="New Column Names (comma-separated)" value={newColumnNamesStr} onChange={e => setNewColumnNamesStr(e.target.value)} placeholder="e.g., part1, part2" error={error && !error.includes('Delimiter') && !error.includes('select a column') ? error : ''}/>
      {error && (error.includes('select a column') || error.includes('already exist')) && <p className="text-xs text-red-500 mt-1">{error}</p>}
      <Button onClick={handleSubmit} size="sm" variant="secondary" className="w-full">Split Column</Button>
    </div>
  );
};

const ChangeDataTypeControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'columnForDataTypeChange' | 'newDataType'>>> = ({ onSubmit, availableColumns }) => {
  const [selectedColumn, setSelectedColumn] = useState(availableColumns[0] || '');
  const [newType, setNewType] = useState<'string' | 'number' | 'boolean' | 'date'>('string');
   React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(selectedColumn)) setSelectedColumn(availableColumns[0]);}, [availableColumns, selectedColumn]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column</label>
      <select value={selectedColumn} onChange={e => setSelectedColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">New Data Type</label>
      <select value={newType} onChange={e => setNewType(e.target.value as any)} className="input-sm">
        <option value="string">String</option><option value="number">Number</option>
        <option value="boolean">Boolean (true/false string)</option><option value="date">Date (ISO String)</option>
      </select>
      <Button onClick={() => onSubmit({ columnForDataTypeChange: selectedColumn, newDataType: newType })} size="sm" variant="secondary" className="w-full">Change Type</Button>
    </div>
  );
};

const NormalizeCaseControl: React.FC<SpecificTransformationControlProps<Pick<ColumnOperationParams, 'columnForNormalizeCase' | 'caseNormalizationType'>>> = ({ onSubmit, availableColumns }) => {
  const [selectedColumn, setSelectedColumn] = useState(availableColumns[0] || '');
  const [caseType, setCaseType] = useState<'upper' | 'lower' | 'capital'>('lower');
   React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(selectedColumn)) setSelectedColumn(availableColumns[0]);}, [availableColumns, selectedColumn]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column</label>
      <select value={selectedColumn} onChange={e => setSelectedColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Case Type</label>
      <select value={caseType} onChange={e => setCaseType(e.target.value as any)} className="input-sm">
        <option value="upper">UPPERCASE</option><option value="lower">lowercase</option><option value="capital">Capitalize/Title Case</option>
      </select>
      <Button onClick={() => onSubmit({ columnForNormalizeCase: selectedColumn, caseNormalizationType: caseType })} size="sm" variant="secondary" className="w-full">Normalize Case</Button>
    </div>
  );
};

// --- Individual Control Components for Row Operations ---

const FilterRowsControl: React.FC<SpecificTransformationControlProps<Pick<RowOperationParams, 'filterColumn' | 'filterOperator' | 'filterValue'>>> = ({ onSubmit, availableColumns }) => {
  const [column, setColumn] = useState(availableColumns[0] || '');
  const [operator, setOperator] = useState<FilterOperator>('eq');
  const [value, setValue] = useState('');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(column)) setColumn(availableColumns[0]);}, [availableColumns, column]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column</label>
      <select value={column} onChange={e => setColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Operator</label>
      <select value={operator} onChange={e => setOperator(e.target.value as FilterOperator)} className="input-sm">
        {operatorOptions.map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
      </select>
      {!['isEmpty', 'isNotEmpty'].includes(operator) && <Input label="Value" value={value} onChange={e => setValue(e.target.value)} placeholder="Value to filter by" />}
      <Button onClick={() => onSubmit({ filterColumn: column, filterOperator: operator, filterValue: value })} size="sm" variant="secondary" className="w-full">Apply Filter</Button>
    </div>
  );
};

const SortRowsControl: React.FC<SpecificTransformationControlProps<Pick<RowOperationParams, 'sortColumn' | 'sortDirection'>>> = ({ onSubmit, availableColumns }) => {
  const [column, setColumn] = useState(availableColumns[0] || '');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(column)) setColumn(availableColumns[0]);}, [availableColumns, column]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Sort by Column</label>
      <select value={column} onChange={e => setColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Direction</label>
      <select value={direction} onChange={e => setDirection(e.target.value as 'asc' | 'desc')} className="input-sm">
        <option value="asc">Ascending</option><option value="desc">Descending</option>
      </select>
      <Button onClick={() => onSubmit({ sortColumn: column, sortDirection: direction })} size="sm" variant="secondary" className="w-full">Sort Rows</Button>
    </div>
  );
};

const RemoveRowsByIndexControl: React.FC<SpecificTransformationControlProps<Pick<RowOperationParams, 'rowIndicesToRemove'>>> = ({ onSubmit }) => {
  const [indices, setIndices] = useState('');
  return (
    <div className="space-y-3">
      <Input label="Row Indices (0-based, comma-separated)" value={indices} onChange={e => setIndices(e.target.value)} placeholder="e.g., 0, 2, 5" />
      <Button onClick={() => onSubmit({ rowIndicesToRemove: indices })} size="sm" variant="danger" className="w-full">Remove Rows</Button>
    </div>
  );
};

const RemoveRowsByConditionControl: React.FC<SpecificTransformationControlProps<Pick<RowOperationParams, 'filterColumn' | 'filterOperator' | 'filterValue'>>> = ({ onSubmit, availableColumns }) => {
  const [column, setColumn] = useState(availableColumns[0] || '');
  const [operator, setOperator] = useState<FilterOperator>('eq');
  const [value, setValue] = useState('');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(column)) setColumn(availableColumns[0]);}, [availableColumns, column]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column</label>
      <select value={column} onChange={e => setColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Operator</label>
      <select value={operator} onChange={e => setOperator(e.target.value as FilterOperator)} className="input-sm">
        {operatorOptions.map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
      </select>
      {!['isEmpty', 'isNotEmpty'].includes(operator) && <Input label="Value" value={value} onChange={e => setValue(e.target.value)} placeholder="Value for condition" />}
      <Button onClick={() => onSubmit({ filterColumn: column, filterOperator: operator, filterValue: value })} size="sm" variant="danger" className="w-full">Remove Matching Rows</Button>
    </div>
  );
};

const RemoveDuplicatesControl: React.FC<SpecificTransformationControlProps<Pick<RowOperationParams, 'duplicateCheckColumns'>>> = ({ onSubmit, availableColumns }) => {
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const handleSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => setSelectedColumns(Array.from(event.target.selectedOptions, option => option.value));
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Check Duplicates Based On (Ctrl/Cmd+click, or leave empty for all columns)</label>
      <select multiple value={selectedColumns} onChange={handleSelectChange} className="input-sm h-24">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Button onClick={() => onSubmit({ duplicateCheckColumns: selectedColumns })} size="sm" variant="danger" className="w-full">Remove Duplicates</Button>
    </div>
  );
};

// --- Individual Control Components for Cleaning & Fill Operations ---
const FillNullsControl: React.FC<SpecificTransformationControlProps<FillNullsParams>> = ({ onSubmit, availableColumns }) => {
  const [columnToFill, setColumnToFill] = useState(availableColumns[0] || '');
  const [fillMethod, setFillMethod] = useState<'empty_string' | 'zero' | 'mean' | 'median' | 'custom'>('empty_string');
  const [customFillValue, setCustomFillValue] = useState('');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(columnToFill)) setColumnToFill(availableColumns[0]);}, [availableColumns, columnToFill]);

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column to Fill Nulls/Empty</label>
      <select value={columnToFill} onChange={e => setColumnToFill(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Fill Method</label>
      <select value={fillMethod} onChange={e => setFillMethod(e.target.value as any)} className="input-sm">
        <option value="empty_string">Empty String</option>
        <option value="zero">Zero (0)</option>
        <option value="mean">Mean (numeric columns)</option>
        <option value="median">Median (numeric columns)</option>
        <option value="custom">Custom Value</option>
      </select>
      {fillMethod === 'custom' && (
        <Input label="Custom Value" value={customFillValue} onChange={e => setCustomFillValue(e.target.value)} placeholder="Enter custom value" />
      )}
      <Button onClick={() => onSubmit({ columnToFill, fillMethod, customFillValue: fillMethod === 'custom' ? customFillValue : undefined })} size="sm" variant="secondary" className="w-full">Fill Nulls</Button>
    </div>
  );
};

const ReplaceValuesControl: React.FC<SpecificTransformationControlProps<ReplaceValuesParams>> = ({ onSubmit, availableColumns }) => {
  const [columnToReplaceIn, setColumnToReplaceIn] = useState(availableColumns[0] || '');
  const [valueToFind, setValueToFind] = useState('');
  const [replaceWithValue, setReplaceWithValue] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(columnToReplaceIn)) setColumnToReplaceIn(availableColumns[0]);}, [availableColumns, columnToReplaceIn]);

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column</label>
      <select value={columnToReplaceIn} onChange={e => setColumnToReplaceIn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Input label="Value to Find" value={valueToFind} onChange={e => setValueToFind(e.target.value)} placeholder="Text to search for" />
      <Input label="Replace With" value={replaceWithValue} onChange={e => setReplaceWithValue(e.target.value)} placeholder="Replacement text" />
      <label className="flex items-center space-x-2 text-sm text-brand-text-muted-light dark:text-brand-text-muted">
        <input type="checkbox" checked={matchCase} onChange={e => setMatchCase(e.target.checked)} className="form-checkbox h-4 w-4 text-brand-accent-light-theme dark:text-brand-accent bg-brand-light-panel dark:bg-brand-dark-panel border-brand-light-border dark:border-brand-dark-border focus:ring-brand-accent-light-theme dark:focus:ring-brand-accent" />
        <span>Match Case</span>
      </label>
      <Button onClick={() => onSubmit({ columnToReplaceIn, valueToFind, replaceWithValue, matchCase })} size="sm" variant="secondary" className="w-full">Replace Values</Button>
    </div>
  );
};

const TrimSpacesControl: React.FC<SpecificTransformationControlProps<TrimSpacesParams>> = ({ onSubmit, availableColumns }) => {
  const [columnToTrim, setColumnToTrim] = useState(availableColumns[0] || '');
  const [trimType, setTrimType] = useState<'leading' | 'trailing' | 'both'>('both');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(columnToTrim)) setColumnToTrim(availableColumns[0]);}, [availableColumns, columnToTrim]);

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column to Trim Spaces</label>
      <select value={columnToTrim} onChange={e => setColumnToTrim(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Trim Type</label>
      <select value={trimType} onChange={e => setTrimType(e.target.value as any)} className="input-sm">
        <option value="leading">Leading Spaces</option>
        <option value="trailing">Trailing Spaces</option>
        <option value="both">Leading & Trailing Spaces</option>
      </select>
      <Button onClick={() => onSubmit({ columnToTrim, trimType })} size="sm" variant="secondary" className="w-full">Trim Spaces</Button>
    </div>
  );
};

const ApplyFormulaControl: React.FC<SpecificTransformationControlProps<ApplyFormulaParams>> = ({ onSubmit, allHeaders }) => {
  const [targetColumnFormula, setTargetColumnFormula] = useState('');
  const [formulaExpression, setFormulaExpression] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!targetColumnFormula.trim()) { setError('Target column name is required.'); return; }
    if (!formulaExpression.trim()) { setError('Formula expression is required.'); return; }
    setError('');
    onSubmit({ targetColumnFormula: targetColumnFormula.trim(), formulaExpression: formulaExpression.trim() });
    setTargetColumnFormula('');
    setFormulaExpression('');
  };
  return (
    <div className="space-y-3">
      <Input label="Target Column Name (New or Existing)" value={targetColumnFormula} onChange={e => setTargetColumnFormula(e.target.value)} placeholder="e.g., new_profit_column or existing_col" error={error.includes('Target column') ? error : ''} />
      <Input label="Formula Expression" value={formulaExpression} onChange={e => setFormulaExpression(e.target.value)} placeholder="e.g., {price} * {quantity} or {value} + 10" error={error.includes('Formula expression') ? error : ''} />
       <p className="text-xs text-brand-text-muted-light dark:text-brand-text-muted">Use curly braces for column names: {"{column_name}"}. Supported ops: +, -, *, / for simple two-operand expressions.</p>
      <Button onClick={handleSubmit} size="sm" variant="secondary" className="w-full">Apply Formula</Button>
    </div>
  );
};

// --- Individual Control Components for Aggregation & Grouping ---
const GroupByControl: React.FC<SpecificTransformationControlProps<GroupByAggregateParams>> = ({ onSubmit, availableColumns }) => {
  const [groupByColumn, setGroupByColumn] = useState(availableColumns[0] || '');
  const [aggregationColumn, setAggregationColumn] = useState(availableColumns[0] || '');
  const [aggregationFunction, setAggregationFunction] = useState<'sum' | 'count' | 'avg' | 'min' | 'max'>('count');
  const [outputColumnName, setOutputColumnName] = useState('');
  const [error, setError] = useState('');

  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(groupByColumn)) setGroupByColumn(availableColumns[0]);}, [availableColumns, groupByColumn]);
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(aggregationColumn)) setAggregationColumn(availableColumns[0]);}, [availableColumns, aggregationColumn]);

  const handleSubmit = () => {
    if (!groupByColumn) { setError('Group By column is required.'); return; }
    if (aggregationFunction !== 'count' && !aggregationColumn) { setError('Aggregation column is required for this function.'); return; }
    if (!outputColumnName.trim()) { setError('Output column name is required.'); return; }
    setError('');
    onSubmit({ 
      groupByColumn, 
      aggregationColumn: aggregationFunction === 'count' ? groupByColumn : aggregationColumn, 
      aggregationFunction, 
      outputColumnName: outputColumnName.trim() 
    });
    setOutputColumnName('');
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Group By Column</label>
      <select value={groupByColumn} onChange={e => setGroupByColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={`group-${col}`} value={col}>{col}</option>)}
      </select>
      
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Aggregation Function</label>
      <select value={aggregationFunction} onChange={e => setAggregationFunction(e.target.value as any)} className="input-sm">
        <option value="count">Count</option>
        <option value="sum">Sum</option>
        <option value="avg">Average</option>
        <option value="min">Minimum</option>
        <option value="max">Maximum</option>
      </select>

      {aggregationFunction !== 'count' && (
        <>
          <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column to Aggregate</label>
          <select value={aggregationColumn} onChange={e => setAggregationColumn(e.target.value)} className="input-sm">
            {availableColumns.map(col => <option key={`agg-${col}`} value={col}>{col}</option>)}
          </select>
        </>
      )}
      
      <Input label="Output Column Name" value={outputColumnName} onChange={e => setOutputColumnName(e.target.value)} placeholder="e.g., total_sales_per_region" error={error} />
      
      <Button onClick={handleSubmit} size="sm" variant="secondary" className="w-full">Apply Grouping</Button>
    </div>
  );
};

// --- Individual Control Components for Summary Tools ---
const ViewSummaryStatsControl: React.FC<SpecificTransformationControlProps<SummaryStatsParams>> = ({ onSubmit, availableColumns }) => {
  const [column, setColumn] = useState(availableColumns[0] || '');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(column)) setColumn(availableColumns[0]);}, [availableColumns, column]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column for Stats</label>
      <select value={column} onChange={e => setColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Button onClick={() => onSubmit({ columnForSummary: column })} size="sm" variant="secondary" className="w-full">View Stats (Console)</Button>
    </div>
  );
};

const UniqueValueCounterControl: React.FC<SpecificTransformationControlProps<UniqueValueCounterParams>> = ({ onSubmit, availableColumns }) => {
  const [column, setColumn] = useState(availableColumns[0] || '');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(column)) setColumn(availableColumns[0]);}, [availableColumns, column]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column for Unique Count</label>
      <select value={column} onChange={e => setColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Button onClick={() => onSubmit({ columnForUniqueCount: column })} size="sm" variant="secondary" className="w-full">Count Uniques (Console)</Button>
    </div>
  );
};

const DataTypeDetectionControl: React.FC<SpecificTransformationControlProps<DataTypeDetectionParams>> = ({ onSubmit, availableColumns }) => {
  const [column, setColumn] = useState(availableColumns[0] || '');
  React.useEffect(() => { if (availableColumns.length > 0 && !availableColumns.includes(column)) setColumn(availableColumns[0]);}, [availableColumns, column]);
  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-brand-text-muted-light dark:text-brand-text-muted mb-0.5">Column for Data Type Detection</label>
      <select value={column} onChange={e => setColumn(e.target.value)} className="input-sm">
        {availableColumns.map(col => <option key={col} value={col}>{col}</option>)}
      </select>
      <Button onClick={() => onSubmit({ columnForDataTypeDetection: column })} size="sm" variant="secondary" className="w-full">Detect Data Type (Console)</Button>
    </div>
  );
};


// --- Main SidePanel Component ---
const SidePanel: React.FC<SidePanelProps> = ({ isDrawerOpen, onCloseDrawer }) => {
  const { state, dispatch, loadExampleData, addToast } = useAppContext();

  const handleTransformationSubmit = <TParams extends AllOperationParams>(type: TransformationType, params: TParams) => {
    if (!state.csvData && ![TransformationType.ADD_COLUMN, TransformationType.APPLY_FORMULA, TransformationType.REORDER_COLUMNS].includes(type) && !(type === TransformationType.GROUP_BY_AGGREGATE && state.headers.length > 0) && !(type.startsWith("View") || type.startsWith("Unique") || type.startsWith("Data Type"))) {
        addToast({type: 'error', message: 'No data loaded to apply transformations.'});
        return;
    }
    if (!state.headers || state.headers.length === 0) {
       if (![TransformationType.ADD_COLUMN, TransformationType.APPLY_FORMULA].includes(type)){ 
            addToast({type: 'error', message: 'No columns available. Please load data.'});
            return;
       }
    }

    dispatch({
      type: 'APPLY_TRANSFORMATION',
      payload: {
        id: Date.now().toString(),
        name: type,
        params: params,
        timestamp: new Date(),
        description: `${type} - ${JSON.stringify(params, (key, value) => value === undefined ? null : value, 1)}`
      }
    });
    if (![TransformationType.VIEW_SUMMARY_STATS, TransformationType.UNIQUE_VALUE_COUNTER, TransformationType.DATA_TYPE_DETECTION].includes(type as TransformationType)) {
        addToast({type: 'success', message: `Transformation "${type}" applied.`});
    } else {
         addToast({type: 'info', message: `Summary tool "${type}" executed. Check console.`});
    }
  };

  const availableColumns = state.headers || []; 
  const allHeaders = state.headers || [];

  const isGroupingActive = state.transformations[state.currentStep]?.name === TransformationType.GROUP_BY_AGGREGATE;

  const handleResetGroups = () => {
    if (isGroupingActive) {
        dispatch({ type: 'UNDO_TRANSFORMATION' });
        addToast({type: 'info', message: 'Last grouping operation undone.'});
    } else {
        addToast({type: 'warning', message: "No active grouping to reset by simple undo. Check history."});
    }
  };

  const handleRevertToStep = (stepIndex: number) => {
    dispatch({ type: 'REVERT_TO_STEP', payload: stepIndex });
    addToast({type: 'info', message: `Reverted to history step ${stepIndex + 1}.`});
  };


  const renderTransformationControl = (type: TransformationType) => {
    const baseProps: BaseTransformationControlProps = { availableColumns, allHeaders };
    switch (type) {
      case TransformationType.ADD_COLUMN: return <AddColumnControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.RENAME_COLUMN: return <RenameColumnControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.DELETE_COLUMN: return <DeleteColumnControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.REORDER_COLUMNS: return <ReorderColumnsControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.MERGE_COLUMNS: return <MergeColumnsControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.SPLIT_COLUMN: return <SplitColumnControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.CHANGE_DATA_TYPE: return <ChangeDataTypeControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.NORMALIZE_CASE: return <NormalizeCaseControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.FILTER_ROWS: return <FilterRowsControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.SORT_ROWS: return <SortRowsControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.REMOVE_ROWS_BY_INDEX: return <RemoveRowsByIndexControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.REMOVE_ROWS_BY_CONDITION: return <RemoveRowsByConditionControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.REMOVE_DUPLICATES: return <RemoveDuplicatesControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.FILL_NULLS: return <FillNullsControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.REPLACE_VALUES: return <ReplaceValuesControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.TRIM_SPACES: return <TrimSpacesControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.APPLY_FORMULA: return <ApplyFormulaControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.GROUP_BY_AGGREGATE: return <GroupByControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params)} />;
      case TransformationType.VIEW_SUMMARY_STATS: return <ViewSummaryStatsControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params as SummaryStatsParams)} />;
      case TransformationType.UNIQUE_VALUE_COUNTER: return <UniqueValueCounterControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params as UniqueValueCounterParams)} />;
      case TransformationType.DATA_TYPE_DETECTION: return <DataTypeDetectionControl {...baseProps} onSubmit={params => handleTransformationSubmit(type, params as DataTypeDetectionParams)} />;
      default: return <p className="text-xs text-brand-text-muted-light dark:text-brand-text-muted p-2 text-center">Control not implemented for {type}.</p>;
    }
  };
  
  const columnOperations: { type: TransformationType, label: string }[] = [
    { type: TransformationType.ADD_COLUMN, label: "Add Column" }, { type: TransformationType.RENAME_COLUMN, label: "Rename Column" },
    { type: TransformationType.DELETE_COLUMN, label: "Delete Column" }, { type: TransformationType.REORDER_COLUMNS, label: "Reorder Columns" },
    { type: TransformationType.MERGE_COLUMNS, label: "Merge Columns" }, { type: TransformationType.SPLIT_COLUMN, label: "Split Column" },
    { type: TransformationType.CHANGE_DATA_TYPE, label: "Change Data Type" }, { type: TransformationType.NORMALIZE_CASE, label: "Normalize Case" },
  ];

  const rowOperations: { type: TransformationType, label: string }[] = [
    { type: TransformationType.FILTER_ROWS, label: "Filter Rows" }, { type: TransformationType.SORT_ROWS, label: "Sort Rows" },
    { type: TransformationType.REMOVE_ROWS_BY_INDEX, label: "Remove Rows by Index" }, { type: TransformationType.REMOVE_ROWS_BY_CONDITION, label: "Remove Rows by Condition" },
    { type: TransformationType.REMOVE_DUPLICATES, label: "Remove Duplicates" },
  ];
  
  const cleaningOperations: { type: TransformationType, label: string }[] = [
    { type: TransformationType.FILL_NULLS, label: "Fill Nulls/Empty" },
    { type: TransformationType.REPLACE_VALUES, label: "Replace Values" },
    { type: TransformationType.TRIM_SPACES, label: "Trim Spaces" },
    { type: TransformationType.APPLY_FORMULA, label: "Apply Formula" },
  ];

  const aggregationOperations: { type: TransformationType, label: string }[] = [
    { type: TransformationType.GROUP_BY_AGGREGATE, label: "Group By & Aggregate" },
  ];

  const summaryToolOperations: { type: TransformationType, label: string }[] = [
    { type: TransformationType.VIEW_SUMMARY_STATS, label: "View Summary Stats" },
    { type: TransformationType.UNIQUE_VALUE_COUNTER, label: "Unique Value Counter" },
    { type: TransformationType.DATA_TYPE_DETECTION, label: "Data Type Detection" },
  ];


  const renderOperationList = (operations: { type: TransformationType, label: string }[], sectionTitle: string) => (
     <div className="space-y-0">
        {operations.map(op => (
            <details key={op.type} className="group border-b border-brand-light-border dark:border-brand-dark-border last:border-b-0">
            <summary className="text-sm font-medium text-brand-text-dark dark:text-brand-text-light hover:bg-slate-200 dark:hover:bg-slate-600/50 group-open:bg-slate-300 dark:group-open:bg-slate-600 cursor-pointer py-2.5 px-3 list-none flex justify-between items-center transition-colors duration-150">
                {op.label} 
                <Icons.ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform text-brand-text-muted-light dark:text-brand-text-muted group-open:text-brand-text-dark dark:group-open:text-brand-text-light" />
            </summary>
            <div className="bg-brand-light-bg dark:bg-brand-dark-bg p-3">
                {(availableColumns.length > 0 || 
                  op.type === TransformationType.ADD_COLUMN || 
                  op.type === TransformationType.APPLY_FORMULA ||
                  (op.type === TransformationType.REORDER_COLUMNS && allHeaders.length > 0) ||
                  (sectionTitle === "Aggregation & Grouping" && availableColumns.length > 0) || 
                  (sectionTitle === "Summary Tools" && availableColumns.length > 0) 
                 ) ? (
                    renderTransformationControl(op.type)
                ) : (
                  <p className="p-2 text-xs text-brand-text-muted-light dark:text-brand-text-muted text-center">Load data to use this feature.</p>
                )}
            </div>
            </details>
        ))}
        {sectionTitle === "Aggregation & Grouping" && (
             <div className="bg-brand-light-bg dark:bg-brand-dark-bg p-3 border-t border-brand-light-border dark:border-brand-dark-border">
                <Button onClick={handleResetGroups} size="sm" variant="secondary" className="w-full" disabled={!isGroupingActive && availableColumns.length === 0}>
                    Reset Groups (Undo Last Grouping)
                </Button>
                {!isGroupingActive && availableColumns.length > 0 && <p className="text-xs text-brand-text-muted-light dark:text-brand-text-muted mt-1 text-center">No active grouping to reset by simple undo. Check history.</p>}
            </div>
        )}
    </div>
  );


  return (
    <aside 
      className={`
        w-80 bg-brand-light-bg dark:bg-brand-dark-bg h-full flex flex-col border-r border-brand-light-border dark:border-brand-dark-border
        md:static md:translate-x-0 md:w-80 md:flex-shrink-0 
        fixed top-0 left-0 z-50 transform transition-transform duration-300 ease-in-out
        ${isDrawerOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'}
      `}
    >
      {/* SidePanel Header with app logo removed */}
      
      {/* Scrollable Content Area */}
      <div className="flex-grow overflow-y-auto custom-scrollbar pt-2">
         {isDrawerOpen && onCloseDrawer && ( 
            <div className="flex justify-end p-2 md:hidden sticky top-0 bg-brand-light-bg dark:bg-brand-dark-bg z-10">
                <Button variant="ghost" onClick={onCloseDrawer} className="!p-1.5" aria-label="Close sidebar">
                  <Icons.CloseIcon className="w-5 h-5 text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-accent-light-theme dark:hover:text-brand-accent" />
                </Button>
            </div>
        )}
        <div className="p-4 space-y-4">
            {/* Existing content sections */}
            <div>
            <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-semibold uppercase text-brand-text-muted-light dark:text-brand-text-muted">Data Source</h2>
                <Button size="sm" variant="ghost" onClick={loadExampleData} className="text-xs !px-1.5 !py-0.5">Load Example</Button>
            </div>
            {!state.csvData && !state.fileName && <p className="text-sm text-brand-text-muted-light dark:text-brand-text-muted">No CSV loaded.</p>}
            {state.fileName && (
                <div className="p-2.5 bg-brand-light-panel dark:bg-brand-dark-panel rounded-md text-sm">
                <p className="font-semibold text-brand-text-dark dark:text-brand-text-light truncate" title={state.fileName}>{state.fileName}</p>
                <p className="text-xs text-brand-text-muted-light dark:text-brand-text-muted">{state.csvData?.length || 0} rows, {state.headers?.length || 0} columns</p>
                </div>
            )}
            </div>
                
            <div>
            <h2 className="text-xs font-semibold uppercase text-brand-text-muted-light dark:text-brand-text-muted mb-2">Transformations</h2>
            <Accordion>
                <AccordionItem title="Column Operations" icon={<Icons.Column className="w-5 h-5" />} defaultOpen>
                {renderOperationList(columnOperations, "Column Operations")}
                </AccordionItem>
                <AccordionItem title="Row Operations" icon={<Icons.Rows className="w-5 h-5" />}>
                {renderOperationList(rowOperations, "Row Operations")}
                </AccordionItem>
                <AccordionItem title="Cleaning & Fill" icon={<Icons.Sparkles className="w-5 h-5" />}>
                {renderOperationList(cleaningOperations, "Cleaning & Fill")}
                </AccordionItem>
                <AccordionItem title="Aggregation & Grouping" icon={<Icons.Dashboard className="w-5 h-5" />}>
                {renderOperationList(aggregationOperations, "Aggregation & Grouping")}
                </AccordionItem>
                <AccordionItem title="Summary Tools" icon={<Icons.ChartBar className="w-5 h-5" />}>
                {renderOperationList(summaryToolOperations, "Summary Tools")}
                </AccordionItem>
            </Accordion>
            </div>

            <div>
            <h2 className="text-xs font-semibold uppercase text-brand-text-muted-light dark:text-brand-text-muted mb-2">Transformation History</h2>
            <div className="bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg p-2 max-h-40 overflow-y-auto custom-scrollbar text-sm">
                {state.transformations.length === 0 ? (
                    <p className="text-xs text-brand-text-muted-light dark:text-brand-text-muted text-center py-2">No transformations applied.</p>
                ) : (
                    <ul className="space-y-1">
                    {state.transformations.map((t, index) => ( 
                        <li 
                            key={t.id} 
                            onClick={() => handleRevertToStep(index)} 
                            className={`p-1.5 rounded text-xs truncate cursor-pointer ${state.currentStep === index ? 'bg-slate-300 dark:bg-slate-600 font-semibold text-brand-text-dark dark:text-brand-text-light' : 'hover:bg-slate-200 dark:hover:bg-slate-700/50 text-brand-text-muted-light dark:text-brand-text-muted'}`}
                            title={t.description}
                        >
                            <span className="block font-medium">({index + 1}) {t.name}</span>
                            <span className="block text-[10px] opacity-70">{t.timestamp.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</span>
                        </li>
                    )).reverse()} 
                    </ul>
                )}
            </div>
            </div>
        </div>
      </div>
    </aside>
  );
};

export default SidePanel;
