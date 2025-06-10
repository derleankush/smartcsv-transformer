
import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import { useAppContext } from '../contexts/AppContext';
import { CSVData, CSVRow } from '../types';
import Button from './Button';
import { Icons } from '../constants';

interface FileUploadProps {
  onUploadComplete?: () => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onUploadComplete }) => {
  const { dispatch } = useAppContext();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setError(null);
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        setError('Invalid file type. Please upload a CSV file.');
        return;
      }
      setIsLoading(true);
      Papa.parse<CSVRow>(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true, 
        complete: (results) => {
          setIsLoading(false);
          if (results.errors.length > 0) {
            console.error("Parsing errors:", results.errors);
            setError(`Error parsing CSV: ${results.errors[0].message}. Please check console.`);
            return;
          }
          const sanitizedData = results.data.map(row => 
            Object.entries(row).reduce((acc, [key, value]) => {
              acc[key] = value === null || value === undefined ? null : String(value);
              return acc;
            }, {} as CSVRow)
          );

          dispatch({
            type: 'UPLOAD_CSV',
            payload: {
              data: sanitizedData as CSVData, 
              headers: results.meta.fields || [],
              fileName: file.name,
            },
          });
          if (onUploadComplete) onUploadComplete();
        },
        error: (err) => {
          setIsLoading(false);
          console.error("PapaParse error:", err);
          setError(`Failed to parse CSV file: ${err.message}`);
        }
      });
    }
  }, [dispatch, onUploadComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
  });

  return (
    <div className="p-6 bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg shadow-lg text-center">
      <div
        {...getRootProps()}
        className={`p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors
                    ${isDragActive ? 
                        'border-brand-accent-light-theme bg-lime-50 dark:border-brand-accent dark:bg-slate-700' : 
                        'border-brand-light-border hover:border-slate-400 dark:border-brand-dark-border dark:hover:border-slate-500'}
                    ${error ? 'border-red-500' : ''}`}
      >
        <input {...getInputProps()} />
        <Icons.Upload className="w-12 h-12 mx-auto text-brand-text-muted-light dark:text-brand-text-muted mb-4" />
        {isLoading ? (
          <p className="text-brand-text-dark dark:text-brand-text-light">Processing CSV...</p>
        ) : isDragActive ? (
          <p className="text-brand-accent-light-theme dark:text-brand-accent">Drop the CSV file here ...</p>
        ) : (
          <p className="text-brand-text-muted-light dark:text-brand-text-muted">
            Drag 'n' drop a CSV file here, or <span className="text-brand-accent-light-theme dark:text-brand-accent font-semibold">click to select</span>
          </p>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-red-500 dark:text-red-400">{error}</p>}
      <div className="mt-4 text-sm text-brand-text-muted-light dark:text-brand-text-muted">
        Max file size: 5MB. Only .csv files accepted.
      </div>
    </div>
  );
};

export default FileUpload;
