import React from 'react';
import { View, Text, FlatList, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import { ViewedProduct } from '../types/product';

interface RecentlyViewedListProps {
  onProductPress: (product: ViewedProduct) => void;
  onAddToCart: (product: ViewedProduct) => void;
  onAddToWishlist: (product: ViewedProduct) => void;
}

export const RecentlyViewedList = ({
  onProductPress,
  onAddToCart,
  onAddToWishlist
}: RecentlyViewedListProps) => {
  const { recentlyViewed, isLoading } = useRecentlyViewed();

  if (isLoading || recentlyViewed.length === 0) {
    return null; // Do not render if loading or history is empty
  }

  const renderItem = ({ item }: { item: ViewedProduct }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      onPress={() => onProductPress(item)}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.image} />
      
      <View style={styles.infoContainer}>
        <Text style={styles.brand} numberOfLines={1}>{item.brand}</Text>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        
        <View style={styles.priceContainer}>
          <Text style={styles.price}>₹{item.price}</Text>
          {item.originalPrice && (
            <>
              <Text style={styles.originalPrice}>₹{item.originalPrice}</Text>
              <Text style={styles.discount}>({item.discountPercentage}% OFF)</Text>
            </>
          )}
        </View>

        {/* Quick Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.wishlistButton]}
            onPress={() => onAddToWishlist(item)}
          >
            <Text style={styles.wishlistText}>♡ Wishlist</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.cartButton]}
            onPress={() => onAddToCart(item)}
          >
            <Text style={styles.cartText}>+ Cart</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Recently Viewed</Text>
        <Text style={styles.subtitle}>{recentlyViewed.length} items</Text>
      </View>
      
      <FlatList
        data={recentlyViewed}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.45;

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
    backgroundColor: '#fff',
    paddingVertical: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#282C3F',
    marginRight: 8,
  },
  subtitle: {
    fontSize: 12,
    color: '#94969F',
  },
  listContent: {
    paddingHorizontal: 12,
  },
  card: {
    width: CARD_WIDTH,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EAEAEC',
    overflow: 'hidden',
    elevation: 2, // shadow for Android
    shadowColor: '#000', // shadow for iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  image: {
    width: '100%',
    height: CARD_WIDTH * 1.2,
    backgroundColor: '#F5F5F6',
  },
  infoContainer: {
    padding: 8,
  },
  brand: {
    fontSize: 13,
    fontWeight: '700',
    color: '#282C3F',
  },
  name: {
    fontSize: 12,
    color: '#535665',
    marginTop: 2,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    flexWrap: 'wrap',
  },
  price: {
    fontSize: 13,
    fontWeight: '700',
    color: '#282C3F',
  },
  originalPrice: {
    fontSize: 11,
    color: '#94969F',
    textDecorationLine: 'line-through',
    marginLeft: 4,
  },
  discount: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FF905A',
    marginLeft: 4,
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F6',
    paddingTop: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 4,
    alignItems: 'center',
  },
  wishlistButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D4D5D9',
    marginRight: 4,
  },
  cartButton: {
    backgroundColor: '#FF3E6C',
    marginLeft: 4,
  },
  wishlistText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#282C3F',
  },
  cartText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
});
