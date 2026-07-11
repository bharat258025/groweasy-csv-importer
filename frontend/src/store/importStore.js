import { create } from 'zustand';

const initialState = {
  stage: 'idle', // 'idle' | 'preview' | 'importing' | 'result' | 'error'
  file: null,
  csvHeaders: [],
  csvPreviewRows: [],
  totalParsedRows: 0,
  result: null,
  errorMessage: null,
};

export const useImportStore = create((set) => ({
  ...initialState,

  setFile: (file) => set({ file }),

  setPreview: (headers, rows, totalRows) =>
    set({ csvHeaders: headers, csvPreviewRows: rows, totalParsedRows: totalRows, stage: 'preview' }),

  startImporting: () => set({ stage: 'importing', errorMessage: null }),

  setResult: (result) => set({ result, stage: 'result' }),

  setError: (message) => set({ errorMessage: message, stage: 'error' }),

  reset: () => set({ ...initialState }),
}));
