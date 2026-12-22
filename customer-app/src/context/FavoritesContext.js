import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { addToFavorites, removeFromFavorites, subscribeToUserFavorites } from '../firebase/favoritesService';
import Toast from 'react-native-toast-message';

const FavoritesContext = createContext();

export const FavoritesProvider = ({ children }) => {
  const { currentUser } = useAuth() || { currentUser: null };
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    if (!currentUser || currentUser.uid === 'guest') {
      setFavorites([]);
      return;
    }

    const unsubscribe = subscribeToUserFavorites(currentUser.uid, (favList) => {
      setFavorites(favList);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const isFavorited = (productId) => {
    return favorites.some(fav => fav.productId === productId);
  };

  const toggleFavorite = async (productId) => {
    if (!currentUser || currentUser.uid === 'guest') {
      Toast.show({
        type: 'error',
        text1: 'Login Required',
        text2: 'Please log in to add products to your favorites list.'
      });
      return;
    }

    try {
      if (isFavorited(productId)) {
        await removeFromFavorites(currentUser.uid, productId);
        Toast.show({
          type: 'success',
          text1: 'Removed from Favorites'
        });
      } else {
        await addToFavorites(currentUser.uid, productId);
        Toast.show({
          type: 'success',
          text1: 'Added to Favorites'
        });
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to update favorites. Please try again.'
      });
    }
  };

  return (
    <FavoritesContext.Provider value={{ favorites, isFavorited, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  return useContext(FavoritesContext);
};
