// src/components/CategoryCard.js
// Square category tile with emoji icon and label

import { StyleSheet, Text, TouchableOpacity, Dimensions, Image, View } from 'react-native';
import { COLORS } from '../constants/colors';
import { SHADOWS } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH / 3) - 16;

const localImages = {
  'pink_wedding_cake': require('../../assets/categories/pink_wedding_cake.png'),
  'tasty_brownie': require('../../assets/categories/tasty_brownie.png'),
  'anniversary_cake': require('../../assets/categories/anniversary_cake.png'),
  'vanilla_cake': require('../../assets/categories/vanilla_cake.png'),
  'baby_cake': require('../../assets/categories/baby_cake.png'),
  'chocolate_cake': require('../../assets/categories/chocolate_cake.png'),
  'red_velvet_cake': require('../../assets/categories/red_velvet_cake.png'),
  'cookies': require('../../assets/categories/cookies.png'),
  'custom_cake': require('../../assets/categories/custom_cake.png'),
};

const getLocalImage = (imageStr) => {
  if (typeof imageStr !== 'string') return imageStr;
  for (const key of Object.keys(localImages)) {
    if (imageStr.includes(key)) return localImages[key];
  }
  return { uri: imageStr };
};

const CategoryCard = ({ category, onPress }) => {
  return (
    <TouchableOpacity
      style={[styles.card, SHADOWS.light]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {category.image ? (
        <Image 
          source={getLocalImage(category.image)} 
          style={styles.image} 
        />
      ) : (
        <Text style={styles.emoji}>{category.emoji || '🎂'}</Text>
      )}
      <Text style={styles.name}>{category.name}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: 90,
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 4,
  },
  emoji: {
    fontSize: 32,
    marginBottom: 6,
  },
  image: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginBottom: 6,
  },
  name: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.black,
  },
});

export default CategoryCard;
