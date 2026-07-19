import { ViewedProduct } from '../types/product';

/**
 * Adds a new product view to the existing history.
 * Removes duplicates by moving the product to the top and enforces a maximum limit (default: 20).
 */
export const updateHistoryList = (
  currentHistory: ViewedProduct[],
  newProduct: ViewedProduct,
  limit: number = 20
): ViewedProduct[] => {
  // Remove the product if it already exists to avoid duplicates
  const filtered = currentHistory.filter(item => item.id !== newProduct.id);
  
  // Add the new product to the front (index 0)
  const updated = [newProduct, ...filtered];
  
  // Enforce the upper limit of items
  return updated.slice(0, limit);
};

/**
 * Merges local offline history with server history.
 * Resolves duplicates by keeping the most recently viewed timestamp, sorts descending, and limits to 20.
 */
export const mergeHistories = (
  localHistory: ViewedProduct[],
  serverHistory: ViewedProduct[],
  limit: number = 20
): ViewedProduct[] => {
  const mergedMap = new Map<string, ViewedProduct>();

  // Helper to process items into map, keeping the latest timestamp on duplicate
  const processItem = (item: ViewedProduct) => {
    const existing = mergedMap.get(item.id);
    if (!existing || item.viewedAt > existing.viewedAt) {
      mergedMap.set(item.id, item);
    }
  };

  // Process both arrays
  serverHistory.forEach(processItem);
  localHistory.forEach(processItem);

  // Convert map back to array, sort by viewedAt descending, and slice to limit
  return Array.from(mergedMap.values())
    .sort((a, b) => b.viewedAt - a.viewedAt)
    .slice(0, limit);
};
