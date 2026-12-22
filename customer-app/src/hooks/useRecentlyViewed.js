// src/hooks/useRecentlyViewed.js
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENTLY_VIEWED_KEY = '@recently_viewed';
const MAX_ITEMS = 6;

export const useRecentlyViewed = () => {
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  useEffect(() => {
    const loadRecentlyViewed = async () => {
      try {
        const stored = await AsyncStorage.getItem(RECENTLY_VIEWED_KEY);
        if (stored) {
          setRecentlyViewed(JSON.parse(stored));
        }
      } catch (error) {
        console.error('Error loading recently viewed:', error);
      }
    };
    loadRecentlyViewed();
  }, []);

  const addToRecentlyViewed = async (product) => {
    try {
      const stored = await AsyncStorage.getItem(RECENTLY_VIEWED_KEY);
      let current = stored ? JSON.parse(stored) : [];
      
      // Remove duplicate if it exists
      const filtered = current.filter(item => item.id !== product.id);
      
      // Add to front
      const updated = [product, ...filtered].slice(0, MAX_ITEMS);
      
      // Save to storage
      await AsyncStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
      setRecentlyViewed(updated);
    } catch (error) {
      console.error('Error adding to recently viewed:', error);
    }
  };

  const clearRecentlyViewed = async () => {
    try {
      await AsyncStorage.removeItem(RECENTLY_VIEWED_KEY);
      setRecentlyViewed([]);
    } catch (error) {
      console.error('Error clearing recently viewed:', error);
    }
  };

  return {
    recentlyViewed,
    addToRecentlyViewed,
    clearRecentlyViewed
  };
};
