
import React, { useState, useRef, useEffect } from 'react';
import Papa from 'papaparse';
import { AIMessage, CSVData, CSVRow } from '../types';
import Button from './Button';
import { API_BASE_URL } from '../config';
import Input from './Input';
import { Icons } from '../constants';
import { useAppContext } from '../contexts/AppContext';

interface AIAssistantProps {
  isDrawerOpen?: boolean; 
  onCloseDrawer?: () => void; 
}

const AIAssistant: React.FC<AIAssistantProps> = ({ isDrawerOpen, onCloseDrawer }) => {
  const { state, dispatch, addToast } = useAppContext();
  const [messages, setMessages] = useState<AIMessage[]>([
    { id: '1', text: "Hello! How can I help you transform your data today? Send your entire CSV to the backend Pandas Agent for processing.", sender: 'ai', timestamp: new Date() },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSendMessage = async () => {
    if (inputValue.trim() === '' || isLoading) return;

    const userMessage: AIMessage = {
      id: String(Date.now()),
      text: inputValue,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    if (!state.csvData || state.csvData.length === 0) {
      const errorMsg: AIMessage = {
        id: String(Date.now() + 1),
        text: "Please upload a CSV file before using the AI agent.",
        sender: 'system',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
      addToast({ type: 'warning', message: "No CSV data to process."});
      setIsLoading(false);
      return;
    }

    const systemProcessingMessage: AIMessage = {
        id: String(Date.now() + 1),
        text: "Working on it... The AI agent is processing your data. This might take a moment.",
        sender: 'system',
        timestamp: new Date()
    };
    setMessages(prev => [...prev, systemProcessingMessage]);

    try {
      const csvString = Papa.unparse(state.csvData, { headers: state.headers });
      
      const response = await fetch(`${API_BASE_URL}/api/pandas-agent-transform`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            query: userMessage.text, 
            csvString: csvString, 
            headers: state.headers 
        }),
      });
      
      const backendResponse = await response.json();

      if (!response.ok) {
        throw new Error(backendResponse.detail || `Backend processing failed with status ${response.status}`);
      }

      if (!backendResponse.transformedCsvString || !backendResponse.transformedHeaders) {
        throw new Error("Invalid response from AI agent: missing transformedCsvString or transformedHeaders.");
      }

      Papa.parse(backendResponse.transformedCsvString, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            console.error("Parsing errors from AI response:", results.errors);
            throw new Error(`Error parsing AI response: ${results.errors[0].message}`);
          }
          const newFileName = state.fileName ? `ai_transformed_${state.fileName}` : 'ai_transformed_data.csv';
          
          // Dispatch UPLOAD_CSV to replace current data with AI transformed data
          // This will also reset the transformation history, which is appropriate
          // as the AI provides a new baseline dataset.
          dispatch({
            type: 'UPLOAD_CSV',
            payload: {
              data: results.data as CSVData,
              headers: results.meta.fields || backendResponse.transformedHeaders, // Use PapaParse headers if available, else backend's
              fileName: newFileName,
            },
          });

          const aiSuccessMessage: AIMessage = {
            id: String(Date.now() + 2),
            text: "Done! I've applied the transformations. The dataset and history have been updated.",
            sender: 'ai',
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, aiSuccessMessage]);
          addToast({ type: 'success', message: 'AI transformation applied successfully!' });
        },
        error: (err: any) => { 
            console.error("PapaParse error during AI response processing:", err);
            throw new Error(err.message || "Failed to parse CSV from AI agent."); 
        }
      });

    } catch (error: any) {
      console.error("AI Assistant Error:", error);
      const aiErrorMessage: AIMessage = {
        id: String(Date.now() + 2),
        text: `Sorry, an error occurred: ${error.message || 'Unknown error during AI processing.'}`,
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiErrorMessage]);
      addToast({ type: 'error', message: `AI Agent Error: ${error.message || 'Processing failed.'}` });
    } finally {
      setIsLoading(false);
      // Remove system processing message
      setMessages(prev => prev.filter(msg => msg.id !== systemProcessingMessage.id));
    }
  };
  
  const suggestionPrompts = [
    "Fill missing values in 'Age' column with the mean.",
    "Remove rows where 'City' is 'London'.",
    "Add column 'Category' with static value 'Default'.",
    "Convert 'Price' column to number.",
  ];

  return (
    <div 
      className={`
        h-full flex flex-col bg-brand-light-panel dark:bg-brand-dark-panel 
        md:static md:translate-x-0 md:w-80 md:flex-shrink-0 md:rounded-none md:shadow-none md:border-l md:border-brand-light-border dark:md:border-brand-dark-border
        fixed top-0 right-0 z-50 transform transition-transform duration-300 ease-in-out
        ${isDrawerOpen ? 'translate-x-0 w-80 shadow-2xl border-l border-brand-light-border dark:border-brand-dark-border' : 'translate-x-full w-80'} 
      `}
    >
      <div className="p-4 border-b border-brand-light-border dark:border-brand-dark-border flex justify-between items-center">
        <h3 className="text-lg font-semibold text-brand-text-dark dark:text-brand-text-light flex items-center">
            <Icons.Sparkles className="w-5 h-5 mr-2 text-brand-accent-light-theme dark:text-brand-accent" />
            AI Assistant
        </h3>
        {isDrawerOpen && onCloseDrawer && (
          <Button 
            variant="ghost" 
            onClick={onCloseDrawer} 
            className="!p-2 md:hidden" 
            aria-label="Close AI assistant"
          >
            <Icons.CloseIcon className="w-6 h-6 text-brand-text-muted-light dark:text-brand-text-muted hover:text-brand-accent-light-theme dark:hover:text-brand-accent" />
          </Button>
        )}
      </div>
      
      <div className="flex-grow p-4 space-y-4 overflow-y-auto custom-scrollbar">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : (msg.sender === 'system' ? 'justify-center' : 'justify-start')}`}>
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-xl shadow ${
                msg.sender === 'user'
                  ? 'bg-brand-accent-light-theme text-white dark:bg-brand-accent dark:text-slate-900 rounded-br-none'
                  : msg.sender === 'ai' 
                  ? 'bg-slate-300 text-slate-800 dark:bg-slate-700 dark:text-brand-text-light rounded-bl-none'
                  : 'bg-transparent text-slate-500 dark:text-slate-400 text-xs italic text-center w-full' /* System message */
              }`}
            >
              <p className={`text-sm ${msg.sender === 'system' ? 'text-xs' : ''}`}>{msg.text}</p>
              {msg.sender !== 'system' && (
                <p className={`text-xs mt-1 text-right ${msg.sender === 'user' ? 'opacity-80' : 'opacity-70'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
              {/* Preview data might be less relevant if backend returns full CSV for update */}
              {msg.previewData && ( 
                <div className="mt-2 p-2 bg-slate-200 dark:bg-slate-600 rounded">
                  <p className="text-xs font-semibold mb-1">Preview (first 3 rows):</p>
                  <pre className="text-xs overflow-x-auto">{JSON.stringify(msg.previewData.slice(0,3), null, 2)}</pre>
                  {/* Buttons for preview interaction could be added here if needed */}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
        
      <div className="p-2 border-t border-brand-light-border dark:border-brand-dark-border">
         <div className="flex flex-wrap gap-2 mb-2 px-2">
            {suggestionPrompts.slice(0,2).map(prompt => (
                 <Button key={prompt} size="sm" variant="ghost" className="text-xs !px-2 !py-1 border border-brand-light-border dark:border-brand-dark-border hover:bg-slate-200 dark:hover:bg-slate-600" onClick={() => !isLoading && setInputValue(prompt)}>
                    {prompt}
                </Button>
            ))}
        </div>
        <div className="flex items-center space-x-2 p-2">
          <Input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSendMessage()}
            placeholder="Describe your transformation..."
            className="flex-grow"
            disabled={isLoading || !state.csvData}
            aria-label="AI command input"
          />
          <Button onClick={handleSendMessage} isLoading={isLoading} disabled={inputValue.trim() === '' || !state.csvData} aria-label="Send message to AI">
            <Icons.Send className="w-5 h-5"/>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
