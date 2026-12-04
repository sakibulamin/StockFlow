// LocalStorage adapter: keeps browser storage operations separate from UI and business rules.
const KEY = 'stockflow_data_v1';

// Read saved application data. Return null when no valid saved data exists.
export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error('Could not read StockFlow data:', error);
    return null;
  }
}

// Save the complete application state and report whether saving succeeded.
export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Could not save StockFlow data:', error);
    return false;
  }
}
