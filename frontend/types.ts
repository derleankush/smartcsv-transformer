export type CSVRow = Record<string, string | number | null | undefined>;
export type CSVData = CSVRow[];

export interface Transformation {
  id: string;
  name: TransformationType; // Use the enum for strong typing
  params: AllOperationParams; // Union type for all possible params
  timestamp: Date;
  description: string; // User-friendly description of the transformation
}

export enum Theme {
  Light = 'light',
  Dark = 'dark',
  System = 'system',
}

// --- Toast Notification Types ---
export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}
// --- End Toast Notification Types ---

// --- Authentication Types ---
export interface CurrentUser {
  name: string;
  email: string;
}
// --- End Authentication Types ---

export interface AppState {
  theme: Theme;
  csvData: CSVData | null;
  headers: string[];
  fileName: string | null;
  transformations: Transformation[];
  currentStep: number; // For undo/redo, points to index in transformations array
  toastMessages: ToastMessage[]; // For toast notifications
  isAuthenticated: boolean;
  currentUser: CurrentUser | null;
}

export type AppAction =
  | { type: 'SET_THEME'; payload: Theme }
  | { type: 'UPLOAD_CSV'; payload: { data: CSVData; headers: string[]; fileName: string } }
  | { type: 'APPLY_TRANSFORMATION'; payload: Transformation }
  | { type: 'UNDO_TRANSFORMATION' }
  | { type: 'REDO_TRANSFORMATION' }
  | { type: 'RESET_WORKSPACE' }
  | { type: 'EDIT_CELL'; payload: { rowIndex: number; columnId: string; value: string } }
  | { type: 'SET_CSV_DATA'; payload: { data: CSVData; headers: string[] } }
  | { type: 'REVERT_TO_STEP'; payload: number } // New action for reverting to a specific history step
  | { type: 'LOAD_SESSION_STATE'; payload: { transformations: Transformation[]; currentStep: number; fileName: string | null } } // New action for loading session
  | { type: 'ADD_TOAST'; payload: ToastMessage } // For toast notifications
  | { type: 'REMOVE_TOAST'; payload: string } // For toast notifications (payload is toast id)
  | { type: 'LOGIN_SUCCESS'; payload: { user: CurrentUser; token: string } }
  | { type: 'SIGNUP_SUCCESS' } // Payload might be added if needed later (e.g., user data)
  | { type: 'LOGOUT' };


// AI Assistant related types
export interface AIMessage {
  id: string;
  text: string;
  sender: 'user' | 'ai' | 'system';
  timestamp: Date;
  previewData?: CSVData; // Optional: for AI to show preview of transformation
}

export enum TransformationType {
  // Column Operations
  ADD_COLUMN = 'Add Column',
  RENAME_COLUMN = 'Rename Column',
  DELETE_COLUMN = 'Delete Column',
  REORDER_COLUMNS = 'Reorder Columns',
  MERGE_COLUMNS = 'Merge Columns',
  SPLIT_COLUMN = 'Split Column',
  CHANGE_DATA_TYPE = 'Change Data Type',
  NORMALIZE_CASE = 'Normalize Case',
  // Row Operations
  FILTER_ROWS = 'Filter Rows',
  SORT_ROWS = 'Sort Rows',
  REMOVE_ROWS_BY_INDEX = 'Remove Rows by Index',
  REMOVE_ROWS_BY_CONDITION = 'Remove Rows by Condition',
  REMOVE_DUPLICATES = 'Remove Duplicates',
  // Cleaning & Fill
  FILL_NULLS = 'Fill Nulls',
  REPLACE_VALUES = 'Replace Values',
  TRIM_SPACES = 'Trim Spaces',
  APPLY_FORMULA = 'Apply Formula',
  // Aggregation & Grouping
  GROUP_BY_AGGREGATE = 'Group By & Aggregate',
  // Summary Tools
  VIEW_SUMMARY_STATS = 'View Summary Stats',
  UNIQUE_VALUE_COUNTER = 'Unique Value Counter',
  DATA_TYPE_DETECTION = 'Data Type Detection',
  // Cell Edit (Internal)
  EDIT_CELL_INTERNAL = 'Edit Cell (Internal)',
}

export interface ColumnOperationParams {
  newColumnNameForAdd?: string;
  staticValueForAdd?: string | number;
  expressionForAdd?: string;
  columnToRename?: string;
  newNameForRename?: string;
  columnToDelete?: string;
  newColumnOrder?: string[];
  columnsToMerge?: string[];
  mergedColumnName?: string;
  mergeSeparator?: string;
  columnToSplit?: string;
  splitDelimiter?: string;
  splitNewColumnNames?: string[];
  columnForDataTypeChange?: string;
  newDataType?: 'string' | 'number' | 'boolean' | 'date';
  columnForNormalizeCase?: string;
  caseNormalizationType?: 'upper' | 'lower' | 'capital';
}

export type FilterOperator = 
  | 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte'
  | 'contains' | 'startsWith' | 'endsWith'
  | 'isEmpty' | 'isNotEmpty';

export interface RowOperationParams {
  filterColumn?: string;
  filterOperator?: FilterOperator;
  filterValue?: string | number;
  sortColumn?: string;
  sortDirection?: 'asc' | 'desc';
  rowIndicesToRemove?: string;
  duplicateCheckColumns?: string[];
}

// --- Cleaning & Fill Parameter Types ---
export interface FillNullsParams {
  columnToFill: string;
  fillMethod: 'empty_string' | 'zero' | 'mean' | 'median' | 'custom';
  customFillValue?: string | number;
}

export interface ReplaceValuesParams {
  columnToReplaceIn: string;
  valueToFind: string;
  replaceWithValue: string;
  matchCase?: boolean; // default false
}

export interface TrimSpacesParams {
  columnToTrim: string;
  trimType: 'leading' | 'trailing' | 'both';
}

export interface ApplyFormulaParams {
  targetColumnFormula: string; // Name of the new column or existing column to overwrite
  formulaExpression: string; // e.g., "{colA} + {colB}" or "{colA} * 10"
}
// --- End Cleaning & Fill Parameter Types ---

// --- Aggregation & Grouping Parameter Types ---
export interface GroupByAggregateParams {
  groupByColumn: string;
  aggregationColumn: string; // Column on which aggregation function is applied
  aggregationFunction: 'sum' | 'count' | 'avg' | 'min' | 'max';
  outputColumnName: string; // Name for the new aggregated column
}
// --- End Aggregation & Grouping Parameter Types ---

// --- Summary Tool Parameter Types ---
export interface SummaryStatsParams {
    columnForSummary: string;
}

export interface UniqueValueCounterParams {
    columnForUniqueCount: string;
}

export interface DataTypeDetectionParams {
    columnForDataTypeDetection: string;
}
// --- End Summary Tool Parameter Types ---

// For internal cell editing, not a user-selectable transformation from panel
export interface EditCellInternalParams {
    rowIndex: number;
    columnId: string;
    value: string;
}


// Union type for all possible operation parameters
export type AllOperationParams = 
  | ColumnOperationParams 
  | RowOperationParams 
  | FillNullsParams
  | ReplaceValuesParams
  | TrimSpacesParams
  | ApplyFormulaParams
  | GroupByAggregateParams
  | SummaryStatsParams
  | UniqueValueCounterParams
  | DataTypeDetectionParams
  | EditCellInternalParams; // For cell edits treated as transformations

// --- Data Visualization Types ---
export enum ChartType {
  Bar = 'bar',
  Line = 'line',
  Pie = 'pie',
}

export interface ChartConfig {
  type: ChartType;
  xAxisColumn: string | null;
  yAxisColumn: string | null; // For Bar/Line: value axis. For Pie: value to segment by.
  title?: string;
}

export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor?: string | string[];
  borderColor?: string | string[];
  borderWidth?: number;
  fill?: boolean; // For line charts
  tension?: number; // For line charts
}

export interface ChartDataStructure {
  labels: string[];
  datasets: ChartDataset[];
}
// --- End Data Visualization Types ---