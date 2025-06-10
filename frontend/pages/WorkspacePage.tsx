import React, { useState, useEffect } from 'react';
import Topbar from '../components/layout/Topbar';
import SidePanel from '../components/layout/SidePanel';
import Table from '../components/Table';
import FileUpload from '../components/FileUpload';
import AIAssistant from '../components/AIAssistant';
import DataVisualizationPanel from '../components/DataVisualizationPanel';
import { useAppContext } from '../contexts/AppContext';
import { TransformationType, EditCellInternalParams } from '../types';
import Button from '../components/Button';
import { Icons } from '../constants';
import DataSummaryWidget from '../components/DataSummaryWidget';
import DataSummaryModal from '../components/DataSummaryModal'; // Import the new modal

const WorkspacePage: React.FC = () => {
  const { state, dispatch, loadExampleData, originalUploadedData, addToast } = useAppContext();
  const [showFileUploadModal, setShowFileUploadModal] = useState(false);
  
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isRightSidebarDrawerOpen, setIsRightSidebarDrawerOpen] = useState(false);
  const [showAIAssistantDesktop, setShowAIAssistantDesktop] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768); 

  const [showDataVisualizationModal, setShowDataVisualizationModal] = useState(false);
  const [showDataSummaryModal, setShowDataSummaryModal] = useState(false); // New state for summary modal

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!state.csvData && !state.fileName && !isMobile) { 
      // setShowFileUploadModal(true); 
    }
  }, [state.csvData, state.fileName, isMobile]);

  const handleCellEdit = (rowIndex: number, columnId: string, value: string) => {
    dispatch({ type: 'EDIT_CELL', payload: { rowIndex, columnId, value } });
    
    const editParams: EditCellInternalParams = { rowIndex, columnId, value };
    dispatch({
      type: 'APPLY_TRANSFORMATION',
      payload: {
        id: Date.now().toString(),
        name: TransformationType.EDIT_CELL_INTERNAL, 
        params: editParams,
        timestamp: new Date(),
        description: `Edit: Row ${rowIndex + 1}, Col '${columnId}' to '${value}'`
      }
    });
  };

  const handleExportCSV = () => {
    if (!state.csvData || !state.headers || state.csvData.length === 0) {
      addToast({type: 'error', message: "No data to export."});
      return;
    }
    
    const headerString = state.headers.join(',') + '\\n';
    const rowStrings = state.csvData.map(row =>
      state.headers.map(header => {
        const cellValue = row[header];
        if (cellValue === null || cellValue === undefined) return '';
        let stringValue = String(cellValue);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\\n')) {
          stringValue = `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      }).join(',')
    ).join('\\n');

    const csvString = headerString + rowStrings;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", state.fileName ? `transformed_${state.fileName}` : "transformed_data.csv");
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url); 
      addToast({type: 'success', message: "CSV exported successfully."});
    } else {
        addToast({type: 'info', message: "CSV Exported (mock). Check console."});
        console.log("CSV Export Data:\\n", csvString);
    }
  };

  const handleSaveSession = () => {
    if (!state.fileName && state.transformations.length === 0) {
        addToast({type: 'warning', message: "No data or transformations to save in session."});
        return;
    }
    const sessionData = {
        fileName: state.fileName, 
        transformations: state.transformations.map(t => ({...t, timestamp: t.timestamp.toISOString()})), 
        currentStep: state.currentStep,
        timestamp: new Date().toISOString()
    };
    const jsonString = JSON.stringify(sessionData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${state.fileName ? state.fileName.split('.')[0] : 'session'}_smartcsv.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
    addToast({type: 'success', message: "Session saved successfully."});
  };

  const handleLoadSession = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json';
    fileInput.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files && target.files[0]) {
        const file = target.files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const sessionDataString = event.target?.result as string;
            const sessionData = JSON.parse(sessionDataString);

            if (!sessionData || typeof sessionData.currentStep !== 'number' || !Array.isArray(sessionData.transformations)) {
              addToast({type: 'error', message: "Invalid session file format."});
              return;
            }
            const transformationsWithDates = sessionData.transformations.map((t: any) => ({
                ...t,
                timestamp: new Date(t.timestamp) 
            }));

            if (!originalUploadedData) {
              addToast({type: 'error', message: "Upload the original CSV for this session first, then load session."});
              return;
            }
            
            dispatch({ 
                type: 'LOAD_SESSION_STATE', 
                payload: { 
                    transformations: transformationsWithDates, 
                    currentStep: sessionData.currentStep,
                    fileName: sessionData.fileName || state.fileName 
                }
            });
            addToast({type: 'success', message: "Session loaded. View will update."});

          } catch (error) {
            console.error("Error loading session:", error);
            addToast({type: 'error', message: "Failed to load session file."});
          }
        };
        reader.readAsText(file);
      }
    };
    fileInput.click();
  };

  const toggleAIAssistant = () => {
    if (isMobile) {
      setIsRightSidebarDrawerOpen(!isRightSidebarDrawerOpen);
    } else {
      setShowAIAssistantDesktop(!showAIAssistantDesktop);
    }
  };
  
  const closeAllDrawers = () => {
    setIsLeftSidebarOpen(false);
    setIsRightSidebarDrawerOpen(false);
  };

  const userVisibleTransformationsCount = state.transformations
    .slice(0, state.currentStep + 1)
    .filter(t => t.name !== TransformationType.EDIT_CELL_INTERNAL).length;

  const handleMoreInfoClick = () => {
    setShowDataSummaryModal(true); // Open the detailed summary modal
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Topbar 
        isWorkspace={true} 
        onUploadClick={() => setShowFileUploadModal(true)}
        onExportCSV={handleExportCSV}
        onSaveSession={handleSaveSession}
        onLoadSession={handleLoadSession}
        onToggleLeftSidebar={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
      />
      <div className="flex flex-1 overflow-hidden relative min-h-0">
        
        {(isLeftSidebarOpen || isRightSidebarDrawerOpen) && isMobile && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={closeAllDrawers}
            aria-hidden="true"
          ></div>
        )}

        <SidePanel 
          isDrawerOpen={isMobile ? isLeftSidebarOpen : false} 
          onCloseDrawer={() => setIsLeftSidebarOpen(false)}
        />
        
        <main className="flex-1 p-4 md:p-6 overflow-y-auto bg-brand-light-bg dark:bg-brand-dark-bg flex flex-col space-y-6 custom-scrollbar min-h-0">
          {!state.fileName && !state.csvData ? ( 
            <div className="flex-grow flex flex-col items-center justify-center bg-brand-light-panel dark:bg-brand-dark-panel rounded-lg p-8 text-center">
              <Icons.TableIcon className="w-20 h-20 text-brand-text-muted-light dark:text-brand-text-muted mb-6" />
              <h2 className="text-2xl font-semibold text-brand-text-dark dark:text-brand-text-light mb-3">Welcome to Your Workspace</h2>
              <p className="text-brand-text-muted-light dark:text-brand-text-muted mb-6 max-w-md">
                Upload a CSV file to begin transforming your data, or load our example dataset to explore the features.
              </p>
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <Button variant="primary" onClick={() => setShowFileUploadModal(true)} leftIcon={<Icons.Upload className="w-5 h-5" />}>
                  Upload CSV File
                </Button>
                <Button variant="secondary" onClick={loadExampleData}>
                  Load Example Data
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                 <div>
                    <h2 className="text-2xl font-semibold text-brand-text-dark dark:text-brand-text-light">Data Table Viewer</h2>
                    {state.fileName && <p className="text-sm text-brand-text-muted-light dark:text-brand-text-muted">Viewing: {state.fileName}</p>}
                 </div>
                <div className="flex space-x-2">
                    <Button variant="ghost" onClick={() => setShowDataVisualizationModal(!showDataVisualizationModal)} leftIcon={<Icons.ChartBar className="w-5 h-5"/>} size="sm">
                        {isMobile ? <Icons.ChartBar className="w-5 h-5"/> : (showDataVisualizationModal ? 'Hide Charts' : 'Show Charts')}
                    </Button>
                    <Button 
                        variant="ghost" 
                        onClick={toggleAIAssistant} 
                        leftIcon={<Icons.ChatBubble className="w-5 h-5"/>}
                        className="md:inline-flex hidden"
                        size="sm"
                    >
                        {showAIAssistantDesktop ? 'Hide AI' : 'Show AI'}
                    </Button>
                </div>
              </div>
              
              {state.fileName && ( 
                <DataSummaryWidget
                  totalRecords={state.csvData?.length ?? 0}
                  totalColumns={state.headers?.length ?? 0}
                  transformationsCount={userVisibleTransformationsCount}
                  onMoreInfoClick={handleMoreInfoClick}
                />
              )}

              <Table onCellEdit={handleCellEdit} />
            </>
          )}
        </main>
        
        {state.csvData && isMobile && (
            <Button
                variant="primary"
                onClick={() => setIsRightSidebarDrawerOpen(true)}
                className="fixed bottom-6 right-6 z-50 !p-4 rounded-full shadow-lg md:hidden"
                aria-label="Toggle AI Assistant"
            >
                <Icons.ChatBubble className="w-6 h-6" />
            </Button>
        )}
        
        {( (isMobile && isRightSidebarDrawerOpen) || (!isMobile && showAIAssistantDesktop && state.csvData) ) && (
            <AIAssistant 
                isDrawerOpen={isMobile ? isRightSidebarDrawerOpen : false}
                onCloseDrawer={() => setIsRightSidebarDrawerOpen(false)}
            />
        )}

      </div>

      {showFileUploadModal && (
        <div className="fixed inset-0 bg-black/70 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-brand-light-bg-deep dark:bg-brand-dark-bg w-full max-w-lg p-6 rounded-xl shadow-2xl relative border border-brand-light-border dark:border-brand-dark-border">
            <Button
              variant="ghost"
              onClick={() => setShowFileUploadModal(false)}
              className="absolute top-3 right-3 !p-2"
              aria-label="Close"
            >
              <Icons.CloseIcon className="w-6 h-6 text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-accent-light-theme dark:hover:text-brand-accent"/>
            </Button>
            <h3 className="text-xl font-semibold text-brand-text-dark dark:text-brand-text-light mb-4">Upload CSV File</h3>
            <FileUpload onUploadComplete={() => setShowFileUploadModal(false)} />
          </div>
        </div>
      )}

      {showDataVisualizationModal && state.csvData && (
         <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <div className="bg-brand-light-bg-deep dark:bg-brand-dark-bg w-full max-w-6xl h-[90vh] max-h-[800px] p-6 rounded-xl shadow-2xl border border-brand-light-border dark:border-brand-dark-border flex flex-col">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-brand-text-dark dark:text-brand-text-light">Data Visualization</h3>
                    <Button
                        variant="ghost"
                        onClick={() => setShowDataVisualizationModal(false)}
                        className="!p-2"
                        aria-label="Close visualization"
                    >
                        <Icons.CloseIcon className="w-6 h-6 text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-accent-light-theme dark:hover:text-brand-accent"/>
                    </Button>
                </div>
                <div className="flex-grow overflow-y-auto custom-scrollbar">
                    <DataVisualizationPanel 
                        csvData={state.csvData} 
                        headers={state.headers} 
                    />
                </div>
            </div>
        </div>
      )}

      {showDataSummaryModal && state.csvData && (
        <DataSummaryModal
          isOpen={showDataSummaryModal}
          onClose={() => setShowDataSummaryModal(false)}
          data={state.csvData}
          headers={state.headers}
          fileName={state.fileName}
        />
      )}
    </div>
  );
};

export default WorkspacePage;