import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Image,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getOrders } from '../utils/api';

interface OrderItem {
  _id: string;
  invoiceNumber: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  createdAt: string;
  items: {
    productId: string;
    name: string;
    brand: string;
    price: number;
    quantity: number;
    imageUrl: string;
  }[];
}

interface OrderHistoryScreenProps {
  onSelectOrder: (orderId: string) => void;
}

export const OrderHistoryScreen = ({ onSelectOrder }: OrderHistoryScreenProps) => {
  const { theme } = useTheme();
  const { colors, spacing, borderRadius, typography } = theme;

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  
  // Filtering & Sorting State
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [payMethodFilter, setPayMethodFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');
  
  const [isFilterModalVisible, setIsFilterModalVisible] = useState<boolean>(false);

  useEffect(() => {
    fetchOrders(1, false);
  }, [statusFilter, payMethodFilter, sortBy]);

  const fetchOrders = async (pageNum: number, append: boolean) => {
    try {
      if (pageNum === 1 && !append) {
        setIsLoading(true);
      }
      
      const response = await getOrders({
        page: pageNum,
        limit: 10,
        status: statusFilter,
        paymentMethod: payMethodFilter,
        sortBy
      });

      if (response.success) {
        if (append) {
          setOrders(prev => [...prev, ...response.data]);
        } else {
          setOrders(response.data);
        }
        setPage(response.pagination.page);
        setTotalPages(response.pagination.pages);
      }
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchOrders(1, false);
  };

  const handleLoadMore = () => {
    if (page < totalPages && !isLoading) {
      fetchOrders(page + 1, true);
    }
  };

  // Helper to trigger database seeding (easy demo flow)
  const triggerDbSeed = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('http://10.0.2.2:5000/api/orders/seed');
      const data = await response.json();
      if (data.success) {
        fetchOrders(1, false);
      }
    } catch (e) {
      // Fallback for iOS
      try {
        const response = await fetch('http://localhost:5000/api/orders/seed');
        const data = await response.json();
        if (data.success) {
          fetchOrders(1, false);
        }
      } catch (err) {
        console.error('Failed to seed orders:', err);
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return colors.success;
      case 'PROCESSING':
      case 'SHIPPED':
        return colors.warning;
      case 'CANCELLED':
        return colors.danger;
      case 'RETURNED':
      case 'RETURN_REQUESTED':
        return '#8E44AD'; // Purple accents for returns
      default:
        return colors.secondaryText;
    }
  };

  const renderOrderItem = ({ item }: { item: OrderItem }) => {
    const firstItem = item.items[0];
    const itemQuantity = item.items.reduce((acc, curr) => acc + curr.quantity, 0);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onSelectOrder(item._id)}
        style={[
          styles.orderCard,
          {
            backgroundColor: colors.cardBackground,
            borderColor: colors.border,
            borderRadius: borderRadius.medium,
            padding: spacing.md,
            marginBottom: spacing.md,
          }
        ]}
        accessible={true}
        accessibilityLabel={`Order ${item.invoiceNumber}, Status is ${item.status}`}
        accessibilityRole="button"
      >
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.invoiceNum, { color: colors.primaryText, fontSize: typography.fontSize.sm }]}>
              Invoice: {item.invoiceNumber}
            </Text>
            <Text style={[styles.orderDate, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]}>
              Ordered on {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '15' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status), fontSize: typography.fontSize.xs }]}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border, marginVertical: spacing.sm }]} />

        {/* Card Body (Products info) */}
        <View style={styles.cardBody}>
          <Image
            source={{ uri: firstItem?.imageUrl || 'https://via.placeholder.com/100' }}
            style={[styles.productThumb, { borderRadius: borderRadius.small }]}
          />
          <View style={[styles.productInfo, { marginLeft: spacing.md }]}>
            <Text style={[styles.brandText, { color: colors.primaryText, fontSize: typography.fontSize.sm }]} numberOfLines={1}>
              {firstItem?.brand}
            </Text>
            <Text style={[styles.nameText, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]} numberOfLines={1}>
              {firstItem?.name}
            </Text>
            <Text style={[styles.itemCountText, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]}>
              {item.items.length > 1 ? `+ ${itemQuantity - 1} more items` : `${itemQuantity} Item`}
            </Text>
          </View>
          <View style={styles.priceContainer}>
            <Text style={[styles.priceText, { color: colors.primaryText, fontSize: typography.fontSize.md }]}>
              ₹{item.totalAmount}
            </Text>
            <Text style={[styles.payMethodText, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]}>
              via {item.paymentMethod}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.cardBackground} />
      
      {/* Search/Filter Bar */}
      <View style={[styles.topBar, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
        <View style={styles.titleWrapper}>
          <Text style={[styles.pageTitle, { color: colors.primaryText, fontSize: typography.fontSize.xl }]}>
            My Orders
          </Text>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: colors.border, padding: spacing.xs, borderRadius: borderRadius.small }]}
            onPress={() => setIsFilterModalVisible(true)}
          >
            <Text style={{ color: colors.accent, fontWeight: '600', fontSize: typography.fontSize.sm }}>
              ⚙️ Filter & Sort
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      {isLoading && page === 1 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={{ color: colors.secondaryText, marginTop: spacing.md, fontSize: typography.fontSize.sm }}>
            Fetching orders...
          </Text>
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={[styles.emptyTitle, { color: colors.primaryText, fontSize: typography.fontSize.lg }]}>
            No Orders Found
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.secondaryText, fontSize: typography.fontSize.sm, paddingHorizontal: spacing.xl }]}>
            Try adjusting your filters, or seed mock orders to view a demo checkout history list.
          </Text>
          <TouchableOpacity
            style={[styles.seedBtn, { backgroundColor: colors.accent, borderRadius: borderRadius.medium, marginTop: spacing.lg }]}
            onPress={triggerDbSeed}
          >
            <Text style={styles.seedBtnText}>Seed Mock Order History</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrderItem}
          keyExtractor={item => item._id}
          contentContainerStyle={{ padding: spacing.md }}
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={() => (
            page < totalPages ? (
              <ActivityIndicator size="small" color={colors.accent} style={{ marginVertical: spacing.md }} />
            ) : null
          )}
        />
      )}

      {/* Filter and Sort Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isFilterModalVisible}
        onRequestClose={() => setIsFilterModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { backgroundColor: colors.cardBackground, borderTopLeftRadius: borderRadius.large, borderTopRightRadius: borderRadius.large, padding: spacing.lg }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.primaryText, fontSize: typography.fontSize.lg }]}>
                Filter & Sort Orders
              </Text>
              <TouchableOpacity onPress={() => setIsFilterModalVisible(false)}>
                <Text style={{ color: colors.danger, fontWeight: 'bold', fontSize: typography.fontSize.md }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Sorting Row */}
            <Text style={[styles.modalSectionTitle, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]}>
              SORT BY
            </Text>
            <View style={styles.optionsGrid}>
              {[
                { key: 'newest', label: 'Newest First' },
                { key: 'oldest', label: 'Oldest First' },
                { key: 'highest_amount', label: 'Price: High to Low' },
                { key: 'lowest_amount', label: 'Price: Low to High' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.gridBtn,
                    {
                      borderColor: colors.border,
                      backgroundColor: sortBy === opt.key ? colors.accent + '15' : 'transparent',
                      borderWidth: sortBy === opt.key ? 1.5 : 1,
                      borderRadius: borderRadius.small
                    }
                  ]}
                  onPress={() => setSortBy(opt.key)}
                >
                  <Text style={{ color: sortBy === opt.key ? colors.accent : colors.primaryText, fontSize: typography.fontSize.xs, fontWeight: '600' }}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Order Status Filters */}
            <Text style={[styles.modalSectionTitle, { color: colors.secondaryText, fontSize: typography.fontSize.xs, marginTop: spacing.md }]}>
              FILTER BY STATUS
            </Text>
            <View style={styles.optionsGrid}>
              {[
                { key: '', label: 'All Statuses' },
                { key: 'PENDING', label: 'Pending' },
                { key: 'PROCESSING', label: 'Processing' },
                { key: 'SHIPPED', label: 'Shipped' },
                { key: 'DELIVERED', label: 'Delivered' },
                { key: 'CANCELLED', label: 'Cancelled' },
                { key: 'RETURNED', label: 'Returned' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.gridBtn,
                    {
                      borderColor: colors.border,
                      backgroundColor: statusFilter === opt.key ? colors.accent + '15' : 'transparent',
                      borderWidth: statusFilter === opt.key ? 1.5 : 1,
                      borderRadius: borderRadius.small
                    }
                  ]}
                  onPress={() => setStatusFilter(opt.key)}
                >
                  <Text style={{ color: statusFilter === opt.key ? colors.accent : colors.primaryText, fontSize: typography.fontSize.xs, fontWeight: '600' }}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Payment Method Filters */}
            <Text style={[styles.modalSectionTitle, { color: colors.secondaryText, fontSize: typography.fontSize.xs, marginTop: spacing.md }]}>
              PAYMENT METHOD
            </Text>
            <View style={styles.optionsGrid}>
              {[
                { key: '', label: 'All Methods' },
                { key: 'CARD', label: 'Credit/Debit Card' },
                { key: 'UPI', label: 'UPI / NetBanking' },
                { key: 'COD', label: 'COD' }
              ].map(opt => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.gridBtn,
                    {
                      borderColor: colors.border,
                      backgroundColor: payMethodFilter === opt.key ? colors.accent + '15' : 'transparent',
                      borderWidth: payMethodFilter === opt.key ? 1.5 : 1,
                      borderRadius: borderRadius.small
                    }
                  ]}
                  onPress={() => setPayMethodFilter(opt.key)}
                >
                  <Text style={{ color: payMethodFilter === opt.key ? colors.accent : colors.primaryText, fontSize: typography.fontSize.xs, fontWeight: '600' }}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Apply and Reset Row */}
            <View style={styles.modalActionContainer}>
              <TouchableOpacity
                style={[styles.resetBtn, { borderColor: colors.border, borderRadius: borderRadius.medium }]}
                onPress={() => {
                  setStatusFilter('');
                  setPayMethodFilter('');
                  setSortBy('newest');
                  setIsFilterModalVisible(false);
                }}
              >
                <Text style={{ color: colors.primaryText, fontWeight: '600', fontSize: typography.fontSize.sm }}>Reset All</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.applyBtn, { backgroundColor: colors.accent, borderRadius: borderRadius.medium }]}
                onPress={() => setIsFilterModalVisible(false)}
              >
                <Text style={styles.applyText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  titleWrapper: {
    flexDirection: 'column',
  },
  pageTitle: {
    fontWeight: '700',
  },
  actionButtons: {
    flexDirection: 'row',
  },
  actionBtn: {
    borderWidth: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    textAlign: 'center',
    lineHeight: 18,
  },
  seedBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  seedBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  orderCard: {
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  invoiceNum: {
    fontWeight: '600',
  },
  orderDate: {
    marginTop: 2,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  statusText: {
    fontWeight: '700',
  },
  divider: {
    height: 1,
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productThumb: {
    width: 60,
    height: 60,
    backgroundColor: '#eee',
  },
  productInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  brandText: {
    fontWeight: '700',
  },
  nameText: {
    marginTop: 2,
  },
  itemCountText: {
    marginTop: 4,
  },
  priceContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  priceText: {
    fontWeight: '700',
  },
  payMethodText: {
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontWeight: '700',
  },
  modalSectionTitle: {
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  gridBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  modalActionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  resetBtn: {
    flex: 0.45,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  applyBtn: {
    flex: 0.45,
    paddingVertical: 12,
    alignItems: 'center',
  },
  applyText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  }
});
export default OrderHistoryScreen;
