import React, { createContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product, ViewedProduct } from '../types/product';
import { updateHistoryList, mergeHistories } from '../utils/historyHelper';

// Mock backend API call - replace with your actual API services
const syncHistoryWithBackend = async (history: ViewedProduct[]): Promise<void> => {
  // e.g. await fetch('https://api.yoursite.com/activity/sync', { method: 'POST', body: JSON.stringify({ history }) })
  return new Promise((resolve) => setTimeout(resolve, 800));
};

interface RecentlyViewedContextProps {
  recentlyViewed: ViewedProduct[];
  trackProductView: (product: Product) => Promise<void>;
  syncWithServer: (userId: string) => Promise<void>;
  getContinueShoppingList: (purchasedIds: string[]) => ViewedProduct[];
  clearHistory: () => Promise<void>;
  isLoading: boolean;
}

export const RecentlyViewedContext = createContext<RecentlyViewedContextProps | undefined>(undefined);

const ASYNC_STORAGE_KEY = '@myntra_recently_viewed';

export const RecentlyViewedProvider = ({ children }: { children: ReactNode }) => {
  const [recentlyViewed, setRecentlyViewed] = useState<ViewedProduct[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false); // Bind this to your AuthState in production

  // Load history from AsyncStorage on mount
  useEffect(() => {
    const loadLocalHistory = async () => {
      try {
        const storedData = await AsyncStorage.getItem(ASYNC_STORAGE_KEY);
        if (storedData) {
          setRecentlyViewed(JSON.parse(storedData));
        }
      } catch (error) {
        console.error('Failed to load recently viewed history from AsyncStorage', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadLocalHistory();
  }, []);

  const trackProductView = async (product: Product) => {
    const newViewedProduct: ViewedProduct = {
      ...product,
      viewedAt: Date.now(),
    };

    setRecentlyViewed(prevHistory => {
      const updatedList = updateHistoryList(prevHistory, newViewedProduct);
      
      // Update local storage asynchronously
      AsyncStorage.setItem(ASYNC_STORAGE_KEY, JSON.stringify(updatedList)).catch(err =>
        console.error('Failed to write to AsyncStorage', err)
      );

      // If logged in, also sync directly to database
      if (isLoggedIn) {
        syncHistoryWithBackend(updatedList).catch(err =>
          console.error('Failed to sync view with backend', err)
        );
      }

      return updatedList;
    });
  };

  const syncWithServer = async (userId: string) => {
    try {
      setIsLoggedIn(true);
      
      // 1. Fetch server history from API (Placeholder data for demonstration)
      // In production: const serverHistory = await fetchHistoryFromServer(userId);
      const serverHistory: ViewedProduct[] = []; 

      // 2. Reconcile differences: Merge local stack and server stack
      const mergedList = mergeHistories(recentlyViewed, serverHistory);

      // 3. Update memory state and AsyncStorage
      setRecentlyViewed(mergedList);
      await AsyncStorage.setItem(ASYNC_STORAGE_KEY, JSON.stringify(mergedList));

      // 4. Push final consistent state back to server database
      await syncHistoryWithBackend(mergedList);
    } catch (error) {
      console.error('Error synchronizing histories on login', error);
    }
  };

  // "Continue Shopping" filters out products that have already been purchased
  const getContinueShoppingList = (purchasedIds: string[]) => {
    return recentlyViewed.filter(product => !purchasedIds.includes(product.id));
  };

  const clearHistory = async () => {
    try {
      await AsyncStorage.removeItem(ASYNC_STORAGE_KEY);
      setRecentlyViewed([]);
    } catch (error) {
      console.error('Failed to clear history', error);
    }
  };

  return (
    <RecentlyViewedContext.Provider
      value={{
        recentlyViewed,
        trackProductView,
        syncWithServer,
        getContinueShoppingList,
        clearHistory,
        isLoading,
      }}
    >
      {children}
    </RecentlyViewedContext.Provider>
  );
};
