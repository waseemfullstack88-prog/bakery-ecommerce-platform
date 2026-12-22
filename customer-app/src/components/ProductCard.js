// src/components/ProductCard.js
// Product grid card with image placeholder, price, discount badge, and add-to-cart

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Dimensions, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { SHADOWS } from '../constants/theme';
import { useFavorites } from '../context/FavoritesContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH / 2) - 24;

const isCake = (category) => {
  return (
    category &&
    category.toLowerCase().includes('cake') &&
    !category.toLowerCase().includes('cupcake') &&
    !category.toLowerCase().includes('cup')
  );
};

const ProductCard = ({ product, onPress, onAddToCart }) => {
  const { isFavorited, toggleFavorite } = useFavorites();
  // Calculate discounted price
  const discountedPrice = product.discount > 0
    ? product.price - (product.price * product.discount / 100)
    : product.price;

  // Format PKR currency
  const formatPrice = (amount) => {
    if (amount === 0) return 'Price on Request';
    const suffix = isCake(product.category) ? ' / lb' : '';
    return `Rs. ${amount.toLocaleString()}${suffix}`;
  };

  return (
    <TouchableOpacity
      style={[styles.card, SHADOWS.light]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* Image placeholder */}
      <View style={styles.imageArea}>
        {product.image ? (
          <Image 
            source={
              product.image.startsWith('http') 
                ? { uri: product.image } 
                : product.image.includes('chocolate_truffle')
                  ? require('../../assets/products/chocolate_truffle.png')
                  : product.image.includes('rose_velvet_cupcake')
                    ? require('../../assets/products/rose_velvet_cupcake.png')
                    : product.image.includes('pink_donut')
                      ? require('../../assets/products/pink_donut.png')
                      : product.image.includes('royal_wedding_cake')
                        ? require('../../assets/products/royal_wedding_cake.png')
                        : { uri: product.image }
            } 
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <Text style={styles.imageEmoji}>🎂</Text>
        )}

        {/* Discount badge top-right */}
        {product.discount > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{product.discount}% OFF</Text>
          </View>
        )}

        {/* Featured badge top-left */}
        {product.featured === true && (
          <View style={styles.featuredBadge}>
            <Text style={styles.featuredText}>⭐ Featured</Text>
          </View>
        )}
        
        {/* Favorite button overlay */}
        <TouchableOpacity 
          style={styles.favBtn} 
          onPress={(e) => {
            e.stopPropagation && e.stopPropagation();
            toggleFavorite(product.id);
          }}
          activeOpacity={0.7}
        >
          <Ionicons 
            name={isFavorited(product.id) ? "heart" : "heart-outline"} 
            size={15} 
            color={COLORS.error} 
          />
        </TouchableOpacity>
      </View>

      {/* Product info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>

        {/* Price row */}
        <View style={styles.priceRow}>
          {product.discount > 0 ? (
            <>
              <Text style={styles.originalPrice}>{formatPrice(product.price)}</Text>
              <Text style={styles.discountedPrice}>{formatPrice(Math.round(discountedPrice))}</Text>
            </>
          ) : (
            <Text style={styles.discountedPrice}>{formatPrice(product.price)}</Text>
          )}
        </View>

        {/* Rating row */}
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={12} color="#FBBF24" />
          <Text style={styles.ratingText}>{product.rating}</Text>
          <Text style={styles.reviewCount}>({product.reviewCount})</Text>
        </View>

        {/* Add to Cart button */}
        <TouchableOpacity
          style={styles.addBtn}
          onPress={(e) => {
            e.stopPropagation && e.stopPropagation();
            onAddToCart && onAddToCart(product);
          }}
        >
          <Ionicons name="cart-outline" size={14} color={COLORS.white} />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    overflow: 'hidden',
    margin: 6,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  imageArea: {
    height: 140,
    backgroundColor: '#E8F4FD',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageEmoji: {
    fontSize: 50,
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: COLORS.error,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  featuredBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  featuredText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  info: {
    padding: 10,
  },
  name: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 4,
    minHeight: 34,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  originalPrice: {
    fontSize: 11,
    color: COLORS.gray,
    textDecorationLine: 'line-through',
  },
  discountedPrice: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 8,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.black,
  },
  reviewCount: {
    fontSize: 12,
    color: COLORS.gray,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  favBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
});

export default ProductCard;
