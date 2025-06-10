import React, { createContext, useContext, useReducer, ReactNode, useCallback } from 'react';
import { 
    AppState, AppAction, Theme, CSVData, CSVRow, Transformation, TransformationType, 
    ColumnOperationParams, RowOperationParams, FilterOperator, AllOperationParams,
    FillNullsParams, ReplaceValuesParams, TrimSpacesParams, ApplyFormulaParams, EditCellInternalParams,
    GroupByAggregateParams, SummaryStatsParams, UniqueValueCounterParams, DataTypeDetectionParams,
    ToastMessage, ToastType, CurrentUser
} from '../types';
import { EXAMPLE_CSV_DATA, EXAMPLE_HEADERS } from '../constants';

const getInitialAuthState = (): { isAuthenticated: boolean; currentUser: CurrentUser | null } => {
  try {
    const token = localStorage.getItem('user_auth_token');
    const userName = localStorage.getItem('current_user_name');
    const userEmail = localStorage.getItem('current_user_email');

    if (token && userName && userEmail) {
      return {
        isAuthenticated: true,
        currentUser: { name: userName, email: userEmail },
      };
    }
  } catch (error) {
    console.error("Error reading auth state from localStorage:", error);
  }
  return { isAuthenticated: false, currentUser: null };
};


const initialAppState: AppState = {
  theme: Theme.Dark, // Default theme
  csvData: null,
  headers: [],
  fileName: null,
  transformations: [],
  currentStep: -1,
  toastMessages: [],
  ...getInitialAuthState(), // Initialize auth state
};

// Helper for comparison in filter/condition
const compareValues = (val1: any, operator: FilterOperator, val2: any): boolean => {
  if (operator === 'isEmpty') return val1 === null || val1 === undefined || String(val1).trim() === '';
  if (operator === 'isNotEmpty') return !(val1 === null || val1 === undefined || String(val1).trim() === '');
  if (val1 === null || val1 === undefined) return false;
  if (['eq', 'neq', 'gt', 'lt', 'gte', 'lte', 'contains', 'startsWith', 'endsWith'].includes(operator) && val2 === undefined) return false;

  const num1 = parseFloat(String(val1));
  const num2 = parseFloat(String(val2));

  switch (operator) {
    case 'eq': return String(val1) === String(val2);
    case 'neq': return String(val1) !== String(val2);
    case 'gt': return !isNaN(num1) && !isNaN(num2) ? num1 > num2 : false;
    case 'lt': return !isNaN(num1) && !isNaN(num2) ? num1 < num2 : false;
    case 'gte': return !isNaN(num1) && !isNaN(num2) ? num1 >= num2 : false;
    case 'lte': return !isNaN(num1) && !isNaN(num2) ? num1 <= num2 : false;
    case 'contains': return String(val1).toLowerCase().includes(String(val2).toLowerCase());
    case 'startsWith': return String(val1).toLowerCase().startsWith(String(val2).toLowerCase());
    case 'endsWith': return String(val1).toLowerCase().endsWith(String(val2).toLowerCase());
    default: return false;
  }
};

// Helper to apply transformations
const applyTransformationLogic = (
  data: CSVData | null,
  headers: string[],
  transformation: Transformation
): { newData: CSVData | null; newHeaders: string[] } => {
  if (!data) return { newData: null, newHeaders: headers };

  let newHeaders = [...headers];
  let newData = data.map(row => ({ ...row }));

  console.log(`Applying transformation: ${transformation.name}`, transformation.params);

  switch (transformation.name) {
    // Column Operations (casting params as ColumnOperationParams)
    case TransformationType.ADD_COLUMN: {
      const params = transformation.params as ColumnOperationParams;
      if (params.newColumnNameForAdd && (params.staticValueForAdd !== undefined || params.expressionForAdd)) {
        newHeaders.push(params.newColumnNameForAdd);
        newData = newData.map(row => ({
          ...row,
          [params.newColumnNameForAdd!]: params.staticValueForAdd !== undefined ? String(params.staticValueForAdd) : null // Basic static add
        }));
      }
      break;
    }
     case TransformationType.RENAME_COLUMN: {
      const params = transformation.params as ColumnOperationParams;
      if (params.columnToRename && params.newNameForRename) {
        const oldName = params.columnToRename;
        const newName = params.newNameForRename;
        const headerIndex = newHeaders.indexOf(oldName);
        if (headerIndex > -1 && !newHeaders.includes(newName)) {
          newHeaders[headerIndex] = newName;
          newData = newData.map(row => {
            const { [oldName]: value, ...rest } = row;
            return { ...rest, [newName]: value };
          });
        }
      }
      break;
    }
    case TransformationType.DELETE_COLUMN: {
      const params = transformation.params as ColumnOperationParams;
      if (params.columnToDelete) {
        const colToDelete = params.columnToDelete;
        newHeaders = newHeaders.filter(h => h !== colToDelete);
        newData = newData.map(row => {
          const { [colToDelete]: _, ...rest } = row;
          return rest;
        });
      }
      break;
    }
    case TransformationType.REORDER_COLUMNS: {
      const params = transformation.params as ColumnOperationParams;
      if (params.newColumnOrder && Array.isArray(params.newColumnOrder)) {
        const originalHeaderSet = new Set(headers);
        const newOrderSet = new Set(params.newColumnOrder);
         if (params.newColumnOrder.length === headers.length && params.newColumnOrder.every(h => originalHeaderSet.has(h)) && newOrderSet.size === params.newColumnOrder.length) {
             newHeaders = [...params.newColumnOrder];
        } else {
            console.warn("Invalid column order provided for REORDER_COLUMNS. Order unchanged.");
        }
      }
      break;
    }
    case TransformationType.MERGE_COLUMNS: {
      const params = transformation.params as ColumnOperationParams;
      if (params.columnsToMerge && params.columnsToMerge.length > 0 && params.mergedColumnName && params.mergeSeparator !== undefined) {
        if (!newHeaders.includes(params.mergedColumnName)) newHeaders.push(params.mergedColumnName);
        newData = newData.map(row => {
          const mergedValue = params.columnsToMerge!
            .map(col => String(row[col] ?? ''))
            .join(params.mergeSeparator);
          return { ...row, [params.mergedColumnName!]: mergedValue };
        });
      }
      break;
    }
    case TransformationType.SPLIT_COLUMN: {
      const params = transformation.params as ColumnOperationParams;
      if (params.columnToSplit && params.splitDelimiter !== undefined && params.splitNewColumnNames && params.splitNewColumnNames.length > 0) {
        const { columnToSplit, splitDelimiter, splitNewColumnNames } = params;
        const oldHeaderIndex = newHeaders.indexOf(columnToSplit);
        if (oldHeaderIndex > -1) {
            newHeaders.splice(oldHeaderIndex, 1, ...splitNewColumnNames);
        } else {
            newHeaders = newHeaders.concat(splitNewColumnNames);
        }
        
        newData = newData.map(row => {
          const valueToSplit = String(row[columnToSplit] ?? '');
          const parts = valueToSplit.split(splitDelimiter);
          const newColumnsData: CSVRow = {};
          splitNewColumnNames.forEach((newName, index) => {
            newColumnsData[newName] = parts[index] ?? null;
          });
          const { [columnToSplit]: _, ...rest } = row;
          return { ...rest, ...newColumnsData };
        });
      }
      break;
    }
    case TransformationType.CHANGE_DATA_TYPE: {
      const params = transformation.params as ColumnOperationParams;
      if (params.columnForDataTypeChange && params.newDataType) {
        const col = params.columnForDataTypeChange;
        newData = newData.map(row => {
          let value: string | number | null | undefined = row[col];
          if (value === null || value === undefined) return row;
          try {
            switch (params.newDataType) {
              case 'string': value = String(value); break;
              case 'number': const num = parseFloat(String(value)); value = isNaN(num) ? null : num; break;
              case 'boolean':
                const strVal = String(value).toLowerCase();
                if (['true', '1', 'yes'].includes(strVal)) value = "true";
                else if (['false', '0', 'no'].includes(strVal)) value = "false";
                else value = null; 
                break;
              case 'date': const dateVal = new Date(String(value)); value = isNaN(dateVal.getTime()) ? null : dateVal.toISOString(); break;
            }
          } catch (e) { value = null; }
          return { ...row, [col]: value };
        });
      }
      break;
    }
    case TransformationType.NORMALIZE_CASE: {
      const params = transformation.params as ColumnOperationParams;
      if (params.columnForNormalizeCase && params.caseNormalizationType) {
        const col = params.columnForNormalizeCase;
        newData = newData.map(row => {
          let value = row[col];
          if (typeof value === 'string') {
            switch (params.caseNormalizationType) {
              case 'upper': value = value.toUpperCase(); break;
              case 'lower': value = value.toLowerCase(); break;
              case 'capital': value = value.toLowerCase().replace(/\b\w/g, char => char.toUpperCase()); break;
            }
          }
          return { ...row, [col]: value };
        });
      }
      break;
    }
    // Row Operations (casting params as RowOperationParams)
    case TransformationType.FILTER_ROWS: {
      const params = transformation.params as RowOperationParams;
      if (params.filterColumn && params.filterOperator) {
        newData = newData.filter(row => compareValues(row[params.filterColumn!], params.filterOperator!, params.filterValue));
      }
      break;
    }
    case TransformationType.SORT_ROWS: {
      const params = transformation.params as RowOperationParams;
      if (params.sortColumn && params.sortDirection) {
        const { sortColumn, sortDirection } = params;
        newData.sort((a, b) => {
          const valA = a[sortColumn]; const valB = b[sortColumn];
          if (valA === null || valA === undefined) return 1; if (valB === null || valB === undefined) return -1;
          let comparison = 0;
          if (typeof valA === 'number' && typeof valB === 'number') comparison = valA - valB;
          else if (typeof valA === 'string' && typeof valB === 'string') comparison = valA.localeCompare(valB);
          else comparison = String(valA).localeCompare(String(valB));
          return sortDirection === 'asc' ? comparison : -comparison;
        });
      }
      break;
    }
     case TransformationType.REMOVE_ROWS_BY_INDEX: {
      const params = transformation.params as RowOperationParams;
      if (params.rowIndicesToRemove) {
        const indicesToRemove = params.rowIndicesToRemove.split(',').map(s => parseInt(s.trim(), 10))
          .filter(n => !isNaN(n) && n >= 0 && n < newData.length).sort((a, b) => b - a);
        indicesToRemove.forEach(index => newData.splice(index, 1));
      }
      break;
    }
    case TransformationType.REMOVE_ROWS_BY_CONDITION: {
      const params = transformation.params as RowOperationParams;
      if (params.filterColumn && params.filterOperator) {
        newData = newData.filter(row => !compareValues(row[params.filterColumn!], params.filterOperator!, params.filterValue));
      }
      break;
    }
    case TransformationType.REMOVE_DUPLICATES: {
      const params = transformation.params as RowOperationParams;
      const seen = new Set<string>();
      newData = newData.filter(row => {
        let key = params.duplicateCheckColumns && params.duplicateCheckColumns.length > 0
          ? params.duplicateCheckColumns.map(col => String(row[col] ?? '$_null_$')).join('||')
          : Object.keys(row).sort().map(k => String(row[k] ?? '$_null_$')).join('||');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      break;
    }
    // Cleaning & Fill Operations
    case TransformationType.FILL_NULLS: {
        const params = transformation.params as FillNullsParams;
        const { columnToFill, fillMethod, customFillValue } = params;
        let calculatedFillValue: string | number | null = null;

        if (fillMethod === 'mean' || fillMethod === 'median') {
            const numericValues = newData
                .map(row => parseFloat(String(row[columnToFill])))
                .filter(val => !isNaN(val));
            
            if (numericValues.length > 0) {
                if (fillMethod === 'mean') {
                    calculatedFillValue = numericValues.reduce((sum, val) => sum + val, 0) / numericValues.length;
                } else { // median
                    numericValues.sort((a, b) => a - b);
                    const mid = Math.floor(numericValues.length / 2);
                    calculatedFillValue = numericValues.length % 2 !== 0 ? numericValues[mid] : (numericValues[mid - 1] + numericValues[mid]) / 2;
                }
            }
        }

        newData = newData.map(row => {
            if (row[columnToFill] === null || row[columnToFill] === undefined || String(row[columnToFill]).trim() === '') {
                let valueToFill: string | number | null = null;
                switch (fillMethod) {
                    case 'empty_string': valueToFill = ""; break;
                    case 'zero': valueToFill = 0; break;
                    case 'custom': valueToFill = customFillValue ?? null; break;
                    case 'mean': 
                    case 'median': valueToFill = calculatedFillValue; break;
                }
                return { ...row, [columnToFill]: valueToFill };
            }
            return row;
        });
        break;
    }
    case TransformationType.REPLACE_VALUES: {
        const params = transformation.params as ReplaceValuesParams;
        const { columnToReplaceIn, valueToFind, replaceWithValue, matchCase = false } = params;
        newData = newData.map(row => {
            let cellValue = String(row[columnToReplaceIn] ?? '');
            const search = matchCase ? valueToFind : valueToFind.toLowerCase();
            const originalCellValueForComparison = matchCase ? cellValue : cellValue.toLowerCase();

            if (originalCellValueForComparison.includes(search)) {
                const regex = new RegExp(valueToFind.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
                cellValue = cellValue.replace(regex, replaceWithValue);
            }
            return { ...row, [columnToReplaceIn]: cellValue };
        });
        break;
    }
    case TransformationType.TRIM_SPACES: {
        const params = transformation.params as TrimSpacesParams;
        const { columnToTrim, trimType } = params;
        newData = newData.map(row => {
            let cellValue = String(row[columnToTrim] ?? '');
            if (typeof cellValue === 'string') {
                if (trimType === 'leading') cellValue = cellValue.trimStart();
                else if (trimType === 'trailing') cellValue = cellValue.trimEnd();
                else if (trimType === 'both') cellValue = cellValue.trim();
            }
            return { ...row, [columnToTrim]: cellValue };
        });
        break;
    }
    case TransformationType.APPLY_FORMULA: {
        const params = transformation.params as ApplyFormulaParams;
        const { targetColumnFormula, formulaExpression } = params;

        if (!newHeaders.includes(targetColumnFormula)) {
            newHeaders.push(targetColumnFormula);
        }

        newData = newData.map(row => {
            let evalExpression = formulaExpression;
            for (const header of headers) { // Use original headers for available values
                const regex = new RegExp(`\\{${header}\\}`, 'g');
                const val = row[header];
                evalExpression = evalExpression.replace(regex, String(val === null || val === undefined ? 'null' : val));
            }
            
            let result: string | number | null = null;
            try {
                const parts = evalExpression.match(/(\d+(?:\.\d+)?|null)\s*([+\-*/])\s*(\d+(?:\.\d+)?|null)/);
                if (parts) {
                    const num1 = parseFloat(parts[1]);
                    const operator = parts[2];
                    const num2 = parseFloat(parts[3]);

                    if (!isNaN(num1) && !isNaN(num2)) {
                        if (operator === '+') result = num1 + num2;
                        else if (operator === '-') result = num1 - num2;
                        else if (operator === '*') result = num1 * num2;
                        else if (operator === '/' && num2 !== 0) result = num1 / num2;
                        else if (operator === '/' && num2 === 0) result = null; 
                        else result = null; 
                    } else {
                         result = null; 
                    }
                } else if (/^\d+(?:\.\d+)?$/.test(evalExpression.trim())) { 
                    result = parseFloat(evalExpression.trim());
                }
                else {
                    result = null; 
                }
            } catch (e) {
                console.error("Error evaluating formula:", e, "Expression:", evalExpression);
                result = null;
            }
            return { ...row, [targetColumnFormula]: result };
        });
        break;
    }
    // Aggregation & Grouping
    case TransformationType.GROUP_BY_AGGREGATE: {
        const params = transformation.params as GroupByAggregateParams;
        const { groupByColumn, aggregationColumn, aggregationFunction, outputColumnName } = params;

        if (!headers.includes(groupByColumn) || !headers.includes(aggregationColumn)) {
            console.warn("Group by or aggregation column not found.");
            return { newData, newHeaders }; // Return original data if columns are invalid
        }
        
        const groups: Record<string, CSVRow[]> = {};
        newData.forEach(row => {
            const groupKey = String(row[groupByColumn] ?? '$_NULL_GROUP_KEY_$');
            if (!groups[groupKey]) groups[groupKey] = [];
            groups[groupKey].push(row);
        });

        const aggregatedData: CSVData = [];
        newHeaders = [groupByColumn, outputColumnName];

        for (const key in groups) {
            const groupRows = groups[key];
            let aggregateValue: string | number | null = null;
            
            if (aggregationFunction === 'count') {
                aggregateValue = groupRows.length;
            } else {
                const valuesToAggregate = groupRows
                    .map(r => parseFloat(String(r[aggregationColumn])))
                    .filter(v => !isNaN(v));

                if (valuesToAggregate.length > 0) {
                    switch (aggregationFunction) {
                        case 'sum':
                            aggregateValue = valuesToAggregate.reduce((s, v) => s + v, 0);
                            break;
                        case 'avg':
                            aggregateValue = valuesToAggregate.reduce((s, v) => s + v, 0) / valuesToAggregate.length;
                            break;
                        case 'min':
                            aggregateValue = Math.min(...valuesToAggregate);
                            break;
                        case 'max':
                            aggregateValue = Math.max(...valuesToAggregate);
                            break;
                    }
                }
            }
            
            const newRow: CSVRow = {
                [groupByColumn]: key === '$_NULL_GROUP_KEY_$' ? null : (isNaN(Number(key)) ? key : Number(key)), // Try to restore original type if numeric
                [outputColumnName]: aggregateValue
            };
            aggregatedData.push(newRow);
        }
        newData = aggregatedData;
        break;
    }
    // Summary Tools (These do not modify newData or newHeaders)
    case TransformationType.VIEW_SUMMARY_STATS: {
        const params = transformation.params as SummaryStatsParams;
        const { columnForSummary } = params;
        if (!headers.includes(columnForSummary)) {
            console.warn(`Column "${columnForSummary}" not found for summary stats.`);
            break;
        }
        const columnValues = data.map(row => row[columnForSummary]);
        const numericValues = columnValues.map(v => parseFloat(String(v))).filter(v => !isNaN(v));
        let min: number | null = null;
        let max: number | null = null;
        let mean: number | null = null;
        if (numericValues.length > 0) {
            min = Math.min(...numericValues);
            max = Math.max(...numericValues);
            mean = numericValues.reduce((sum, val) => sum + val, 0) / numericValues.length;
        }
        const nullCount = columnValues.filter(v => v === null || v === undefined || String(v).trim() === '').length;
        console.group(`Summary Stats for Column: ${columnForSummary}`);
        console.log("Total Rows:", columnValues.length);
        console.log("Numeric Values Count:", numericValues.length);
        console.log("Min (numeric):", min);
        console.log("Max (numeric):", max);
        console.log("Mean (numeric):", mean);
        console.log("Null/Empty Count:", nullCount);
        console.groupEnd();
        break;
    }
    case TransformationType.UNIQUE_VALUE_COUNTER: {
        const params = transformation.params as UniqueValueCounterParams;
        const { columnForUniqueCount } = params;
         if (!headers.includes(columnForUniqueCount)) {
            console.warn(`Column "${columnForUniqueCount}" not found for unique value count.`);
            break;
        }
        const valueCounts = new Map<any, number>();
        data.forEach(row => {
            const val = row[columnForUniqueCount];
            valueCounts.set(val, (valueCounts.get(val) || 0) + 1);
        });
        console.group(`Unique Value Counts for Column: ${columnForUniqueCount}`);
        console.log("Total Unique Values:", valueCounts.size);
        valueCounts.forEach((count, value) => {
            console.log(`Value: ${String(value === null || value === undefined ? "NULL/EMPTY" : value)}, Count: ${count}`);
        });
        console.groupEnd();
        break;
    }
    case TransformationType.DATA_TYPE_DETECTION: {
        const params = transformation.params as DataTypeDetectionParams;
        const { columnForDataTypeDetection } = params;
        if (!headers.includes(columnForDataTypeDetection)) {
            console.warn(`Column "${columnForDataTypeDetection}" not found for data type detection.`);
            break;
        }
        const typeCounts: Record<string, number> = { String: 0, Number: 0, Boolean: 0, Date: 0, Null: 0 };
        const sampleSize = Math.min(data.length, 100); // Sample 100 rows or all if less
        let actualSampled = 0;

        for (let i = 0; i < data.length; i++) {
            const value = data[i][columnForDataTypeDetection];
            if (value === null || value === undefined || String(value).trim() === '') {
                typeCounts.Null++;
            } else {
                 if (actualSampled < sampleSize) {
                    const sVal = String(value);
                    if (!isNaN(parseFloat(sVal)) && isFinite(Number(sVal))) typeCounts.Number++;
                    else if (sVal.toLowerCase() === 'true' || sVal.toLowerCase() === 'false') typeCounts.Boolean++;
                    // Basic date check, can be improved for stricter formats
                    else if (!isNaN(new Date(sVal).getTime()) && sVal.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/)) typeCounts.Date++;
                    else typeCounts.String++;
                    actualSampled++;
                }
            }
        }
        // Determine dominant type from sampled non-nulls
        let dominantType = "Mixed";
        let maxCount = 0;
        ['Number', 'Boolean', 'Date', 'String'].forEach(type => {
            if (typeCounts[type as keyof typeof typeCounts] > maxCount) {
                maxCount = typeCounts[type as keyof typeof typeCounts];
                dominantType = type;
            }
        });
         if (actualSampled === 0 && typeCounts.Null > 0) dominantType = "Null_Only";
         else if (actualSampled === 0 && typeCounts.Null === 0) dominantType = "Empty_Column";


        console.group(`Data Type Detection for Column: ${columnForDataTypeDetection}`);
        console.log(`Total Rows Analyzed (including nulls): ${data.length}`);
        console.log(`Non-Null Rows Sampled for Typing: ${actualSampled}`);
        console.log("Type Counts (from sample):", { String: typeCounts.String, Number: typeCounts.Number, Boolean: typeCounts.Boolean, Date: typeCounts.Date });
        console.log("Null/Empty Count:", typeCounts.Null);
        console.log("Dominant Detected Type (from sample):", dominantType);
        console.groupEnd();
        break;
    }
    // Internal Cell Edit
    case TransformationType.EDIT_CELL_INTERNAL: {
        const params = transformation.params as EditCellInternalParams;
        const { rowIndex, columnId, value } = params;
         if (newData[rowIndex]) {
            newData[rowIndex] = { ...newData[rowIndex], [columnId]: value };
        }
        break;
    }
    default:
      console.warn(`Transformation type "${transformation.name}" not implemented.`);
  }
  return { newData, newHeaders };
};

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_THEME':
      localStorage.setItem('app_theme', action.payload);
      return { ...state, theme: action.payload };
    case 'UPLOAD_CSV':
      return {
        ...state,
        csvData: action.payload.data,
        headers: action.payload.headers,
        fileName: action.payload.fileName,
        transformations: [], // Reset transformations on new upload
        currentStep: -1,     // Reset step on new upload
      };
    case 'APPLY_TRANSFORMATION': {
      const newTransformations = state.transformations.slice(0, state.currentStep + 1);
      newTransformations.push(action.payload);
      
      if ([TransformationType.VIEW_SUMMARY_STATS, TransformationType.UNIQUE_VALUE_COUNTER, TransformationType.DATA_TYPE_DETECTION].includes(action.payload.name as TransformationType)){
         applyTransformationLogic(state.csvData, state.headers, action.payload); 
         return {
            ...state,
            transformations: newTransformations,
            currentStep: newTransformations.length -1,
         }
      }

      const { newData, newHeaders } = applyTransformationLogic(state.csvData, state.headers, action.payload);
      
      return {
        ...state,
        csvData: newData, 
        headers: newHeaders,
        transformations: newTransformations,
        currentStep: newTransformations.length - 1,
      };
    }
    case 'UNDO_TRANSFORMATION': {
      if (state.currentStep < 0) return state;
      return { ...state, currentStep: state.currentStep - 1 };
    }
    case 'REDO_TRANSFORMATION': {
      if (state.currentStep >= state.transformations.length - 1) return state;
      return { ...state, currentStep: state.currentStep + 1 };
    }
    case 'REVERT_TO_STEP': {
        if (action.payload >= -1 && action.payload < state.transformations.length) {
            return { ...state, currentStep: action.payload };
        }
        return state;
    }
    case 'LOAD_SESSION_STATE': {
        return {
            ...state,
            fileName: action.payload.fileName || state.fileName, 
            transformations: action.payload.transformations,
            currentStep: action.payload.currentStep,
        };
    }
    case 'RESET_WORKSPACE':
      return {
        ...initialAppState, // Resets to initial state including auth
        theme: state.theme, // Preserve theme
        isAuthenticated: state.isAuthenticated, // Preserve auth state during simple workspace reset
        currentUser: state.currentUser, // Preserve current user
      };
    case 'EDIT_CELL': {
      if (!state.csvData) return state;
      const { rowIndex, columnId, value } = action.payload;
      const updatedCsvData = state.csvData.map((row, index) => {
        if (index === rowIndex) {
          return { ...row, [columnId]: value };
        }
        return row;
      });
      return { 
        ...state, 
        csvData: updatedCsvData,
      };
    }
     case 'SET_CSV_DATA': { 
        return {
            ...state,
            csvData: action.payload.data,
            headers: action.payload.headers,
        };
    }
    case 'ADD_TOAST':
      return { ...state, toastMessages: [...state.toastMessages, action.payload] };
    case 'REMOVE_TOAST':
      return { ...state, toastMessages: state.toastMessages.filter(toast => toast.id !== action.payload) };
    
    case 'LOGIN_SUCCESS':
      try {
        localStorage.setItem('user_auth_token', action.payload.token);
        localStorage.setItem('current_user_name', action.payload.user.name);
        localStorage.setItem('current_user_email', action.payload.user.email);
      } catch (error) {
        console.error("Error saving auth state to localStorage:", error);
      }
      return {
        ...state,
        isAuthenticated: true,
        currentUser: action.payload.user,
      };
    case 'SIGNUP_SUCCESS':
        // Typically, after signup, user is redirected to login.
        // No direct state change for auth here unless app flow changes.
        return state; 
    case 'LOGOUT':
      try {
        localStorage.removeItem('user_auth_token');
        localStorage.removeItem('current_user_name');
        localStorage.removeItem('current_user_email');
      } catch (error) {
        console.error("Error clearing auth state from localStorage:", error);
      }
      return {
        ...initialAppState, // Reset to base initial state
        theme: state.theme, // Preserve theme
        isAuthenticated: false,
        currentUser: null,
        // Workspace data like csvData, transformations etc., are reset by initialAppState
      };
    default:
      return state;
  }
};

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>; // Updated to use handleDispatch
  loadExampleData: () => void;
  getDataAtStep: (step: number) => { data: CSVData | null, headers: string[] };
  originalUploadedData: { data: CSVData, headers: string[] } | null;
  addToast: (toast: { type: ToastType; message: string; duration?: number }) => void;
}

const AppContext = createContext<AppContextType>({
  state: initialAppState,
  dispatch: () => null,
  loadExampleData: () => {},
  getDataAtStep: () => ({ data: null, headers: [] }),
  originalUploadedData: null,
  addToast: () => {},
});

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  // This state holds the raw uploaded data before any transformations
  const [originalUploadedData, setOriginalUploadedData] = React.useState<{data: CSVData, headers: string[]} | null>(null);

  // Wrapper for dispatch to handle side effects like managing originalUploadedData
  const handleDispatch = (action: AppAction) => {
    if (action.type === 'UPLOAD_CSV') {
      setOriginalUploadedData({ data: action.payload.data, headers: action.payload.headers });
      dispatch({ // Proceed with the actual state update
          type: 'UPLOAD_CSV',
          payload: action.payload
      });
    } else if (action.type === 'RESET_WORKSPACE' || action.type === 'LOGOUT') {
      setOriginalUploadedData(null); // Clear original data on workspace reset or logout
      dispatch(action); 
    } else if (action.type === 'APPLY_TRANSFORMATION') {
        // If transformations are applied before originalUploadedData is set (e.g., auto-load scenario),
        // set it from current state.csvData.
        if (!originalUploadedData && state.csvData) {
             setOriginalUploadedData({ data: state.csvData, headers: state.headers });
        }
        dispatch(action);
    }
    // LOAD_SESSION_STATE is typically handled by WorkspacePage, which first ensures CSV is loaded
    // (setting originalUploadedData), then dispatches LOAD_SESSION_STATE. The reducer and useEffect
    // will handle the rest.
    else {
      dispatch(action);
    }
  };

  const loadExampleData = useCallback(() => {
    const exampleSanitizedData = EXAMPLE_CSV_DATA.map(row => 
        Object.entries(row).reduce((acc, [key, value]) => {
            acc[key] = value === null || value === undefined ? null : String(value);
            return acc;
        }, {} as CSVRow)
    );
    const exampleHeaders = [...EXAMPLE_HEADERS];
    // Use handleDispatch to ensure originalUploadedData is set
    handleDispatch({ type: 'UPLOAD_CSV', payload: { data: exampleSanitizedData as CSVData, headers: exampleHeaders, fileName: "example_data.csv" } });
  }, []);
  
  const getDataAtStep = useCallback((step: number): { data: CSVData | null, headers: string[] } => {
    if (!originalUploadedData && step < 0 && !state.csvData) return { data: null, headers: [] }; 
    if (!originalUploadedData && state.csvData && step < 0) return {data: state.csvData, headers: state.headers }; 
    if (!originalUploadedData && state.csvData && state.transformations.length === 0) return {data: state.csvData, headers: state.headers};
    if (!originalUploadedData) return { data: null, headers: [] };


    if (step < 0) return { data: originalUploadedData.data.map(row => ({ ...row })), headers: [...originalUploadedData.headers] };

    let currentData = originalUploadedData.data.map(row => ({ ...row }));
    let currentHeaders = [...originalUploadedData.headers];

    for (let i = 0; i <= step; i++) {
        if (state.transformations[i]) {
            // Summary tools don't modify data/headers for display purposes of prior steps
            if ([TransformationType.VIEW_SUMMARY_STATS, TransformationType.UNIQUE_VALUE_COUNTER, TransformationType.DATA_TYPE_DETECTION].includes(state.transformations[i].name as TransformationType)) {
                continue; 
            }
            const { newData, newHeaders: transformedHeaders } = applyTransformationLogic(currentData, currentHeaders, state.transformations[i]);
            currentData = newData ?? []; 
            currentHeaders = transformedHeaders;
        } else {
            console.warn(`Transformation at step ${i} is undefined. Current max step: ${state.transformations.length -1}`);
            break; 
        }
    }
    return { data: currentData, headers: currentHeaders };
  }, [state.transformations, originalUploadedData, state.csvData, state.headers]);

  // Effect to update csvData in state when currentStep or transformations change
  React.useEffect(() => {
    if (originalUploadedData) { // Only run if there's an original dataset to work from
        const { data, headers } = getDataAtStep(state.currentStep);
        // Only dispatch if data or headers actually changed to avoid infinite loops
        if (JSON.stringify(data) !== JSON.stringify(state.csvData) || JSON.stringify(headers) !== JSON.stringify(state.headers)) {
            dispatch({ type: 'SET_CSV_DATA', payload: { data, headers } });
        }
    } else if (state.fileName && !originalUploadedData && state.csvData) {
      // This handles the initial load from UPLOAD_CSV or after a LOAD_SESSION_STATE sets transformations before this effect runs
      // No specific action needed here if UPLOAD_CSV sets originalUploadedData correctly.
    }
  }, [state.currentStep, originalUploadedData, getDataAtStep, state.fileName, state.csvData, state.headers, state.transformations]); // Added state.transformations to deps

  const addToast = useCallback((toastInfo: { type: ToastType; message: string; duration?: number }) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    dispatch({ type: 'ADD_TOAST', payload: { id, type: toastInfo.type, message: toastInfo.message } });
    
    const duration = toastInfo.duration || 5000; // Default 5 seconds
    setTimeout(() => {
      dispatch({ type: 'REMOVE_TOAST', payload: id });
    }, duration);
  }, [dispatch]);


  return (
    <AppContext.Provider value={{ state, dispatch: handleDispatch, loadExampleData, getDataAtStep, originalUploadedData, addToast }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};