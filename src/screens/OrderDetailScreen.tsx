import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Linking,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getOrderDetails, cancelOrder, returnOrder, reorderItems, getInvoiceUrl } from '../utils/api';

interface TimelineEvent {
  status: string;
  title: string;
  description: string;
  timestamp: string;
}

interface OrderDetails {
  _id: string;
  invoiceNumber: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  transactionId: string;
  deliveryTimeline: TimelineEvent[];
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

interface OrderDetailScreenProps {
  orderId: string;
  onBack: () => void;
}

export const OrderDetailScreen = ({ orderId, onBack }: OrderDetailScreenProps) => {
  const { theme } = useTheme();
  const { colors, spacing, borderRadius, typography } = theme;

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      setIsLoading(true);
      const data = await getOrderDetails(orderId);
      setOrder(data);
    } catch (err: any) {
      Alert.alert('Error', 'Failed to retrieve order details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!order) return;
    const url = getInvoiceUrl(order._id);
    try {
      // Direct deep link query to open browser to download the compiled PDFKit stream
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        // Fallback: alert the URL
        Alert.alert('Download Link', `Open in your browser: ${url}`);
      }
    } catch (e) {
      // In simulator, it may fail to open browser or PDF directly depending on setups.
      Alert.alert('PDF Triggered', `Server invoice endpoint called: ${url}`);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to request cancellation for this order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsActionLoading(true);
              await cancelOrder(orderId);
              Alert.alert('Cancelled', 'Your order was successfully cancelled.');
              fetchOrderDetails();
            } catch (err: any) {
              Alert.alert('Action Failed', err.message || 'Could not cancel order.');
            } finally {
              setIsActionLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleReturn = () => {
    Alert.alert(
      'Return Items',
      'Are you sure you want to request a return for this order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Return',
          onPress: async () => {
            try {
              setIsActionLoading(true);
              await returnOrder(orderId);
              Alert.alert('Return Requested', 'Your product return request has been submitted.');
              fetchOrderDetails();
            } catch (err: any) {
              Alert.alert('Action Failed', err.message || 'Could not initiate return.');
            } finally {
              setIsActionLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleReorder = async () => {
    try {
      setIsActionLoading(true);
      const newOrder = await reorderItems(orderId);
      if (newOrder) {
        Alert.alert(
          'Reorder Placed',
          `Your items have been successfully reordered! New invoice number is ${newOrder.invoiceNumber}`,
          [{ text: 'OK', onPress: onBack }]
        );
      }
    } catch (err: any) {
      Alert.alert('Action Failed', err.message || 'Could not process reorder.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const isReturnAvailable = (): boolean => {
    if (!order || order.status !== 'DELIVERED') return false;
    const fourteenDays = 14 * 24 * 60 * 60 * 1000;
    return (new Date().getTime() - new Date(order.createdAt).getTime()) <= fourteenDays;
  };

  if (isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={{ color: colors.secondaryText, marginTop: spacing.md }}>Loading Details...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.primaryText, fontSize: typography.fontSize.md }}>Order Details not found.</Text>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.accent, marginTop: spacing.md }]} onPress={onBack}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.cardBackground} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.headerBackBtn} onPress={onBack}>
          <Text style={{ color: colors.accent, fontSize: typography.fontSize.lg, fontWeight: 'bold' }}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.primaryText, fontSize: typography.fontSize.md }]}>
          Order Details
        </Text>
        <TouchableOpacity style={styles.invoiceBtn} onPress={handleDownloadInvoice}>
          <Text style={{ color: colors.accent, fontSize: typography.fontSize.sm, fontWeight: '600' }}>Invoice 📄</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md }} showsVerticalScrollIndicator={false}>
        
        {/* Order Details card */}
        <View style={[styles.infoCard, { backgroundColor: colors.cardBackground, borderColor: colors.border, borderRadius: borderRadius.medium, padding: spacing.md }]}>
          <View style={styles.infoRow}>
            <Text style={{ color: colors.secondaryText, fontSize: typography.fontSize.xs }}>Order Invoice</Text>
            <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: typography.fontSize.sm }}>{order.invoiceNumber}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border, marginVertical: spacing.xs }]} />
          
          <View style={styles.infoRow}>
            <Text style={{ color: colors.secondaryText, fontSize: typography.fontSize.xs }}>Transaction ID</Text>
            <Text style={{ color: colors.primaryText, fontFamily: 'Courier', fontSize: typography.fontSize.sm }}>{order.transactionId}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border, marginVertical: spacing.xs }]} />

          <View style={styles.infoRow}>
            <Text style={{ color: colors.secondaryText, fontSize: typography.fontSize.xs }}>Payment Method</Text>
            <Text style={{ color: colors.primaryText, fontWeight: '600', fontSize: typography.fontSize.sm }}>{order.paymentMethod} ({order.paymentStatus})</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border, marginVertical: spacing.xs }]} />

          <View style={styles.infoRow}>
            <Text style={{ color: colors.secondaryText, fontSize: typography.fontSize.xs }}>Total Amount</Text>
            <Text style={{ color: colors.accent, fontWeight: 'bold', fontSize: typography.fontSize.md }}>₹{order.totalAmount}</Text>
          </View>
        </View>

        {/* Delivery Timeline Tracker */}
        <Text style={[styles.sectionHeader, { color: colors.secondaryText, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          DELIVERY TIMELINE
        </Text>
        <View style={[styles.timelineCard, { backgroundColor: colors.cardBackground, borderColor: colors.border, borderRadius: borderRadius.medium, padding: spacing.md }]}>
          {order.deliveryTimeline.map((evt, idx) => {
            const isLast = idx === order.deliveryTimeline.length - 1;
            return (
              <View style={styles.timelineRow} key={idx}>
                {/* Visual Line indicators */}
                <View style={styles.leftLineCol}>
                  <View style={[styles.timelineNode, { backgroundColor: colors.accent }]} />
                  {!isLast && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
                </View>
                {/* Event text details */}
                <View style={styles.timelineTextCol}>
                  <Text style={[styles.timelineTitle, { color: colors.primaryText, fontSize: typography.fontSize.sm }]}>
                    {evt.title}
                  </Text>
                  <Text style={[styles.timelineDesc, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]}>
                    {evt.description}
                  </Text>
                  <Text style={[styles.timelineTime, { color: colors.secondaryText, fontSize: 9 }]}>
                    {new Date(evt.timestamp).toLocaleString()}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Products List */}
        <Text style={[styles.sectionHeader, { color: colors.secondaryText, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          ORDERED ITEMS
        </Text>
        <View style={[styles.itemsCard, { backgroundColor: colors.cardBackground, borderColor: colors.border, borderRadius: borderRadius.medium, paddingHorizontal: spacing.md }]}>
          {order.items.map((item, idx) => (
            <View key={item.productId}>
              <View style={[styles.productRow, { py: spacing.md, paddingVertical: spacing.md }]}>
                <Image source={{ uri: item.imageUrl }} style={[styles.productThumb, { borderRadius: borderRadius.small }]} />
                <View style={[styles.productDetails, { marginLeft: spacing.md }]}>
                  <Text style={[styles.brandText, { color: colors.primaryText, fontSize: typography.fontSize.sm }]}>{item.brand}</Text>
                  <Text style={[styles.nameText, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={{ color: colors.secondaryText, fontSize: typography.fontSize.xs, marginTop: spacing.xs }}>Qty: {item.quantity}</Text>
                </View>
                <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: typography.fontSize.sm }}>₹{item.price * item.quantity}</Text>
              </View>
              {idx < order.items.length - 1 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
            </View>
          ))}
        </View>

        {/* Action Controls Section */}
        <View style={{ marginTop: spacing.xl, marginBottom: spacing.xxl }}>
          {isActionLoading ? (
            <ActivityIndicator size="large" color={colors.accent} />
          ) : (
            <>
              {/* Cancel Button */}
              {['PENDING', 'PROCESSING'].includes(order.status) && (
                <TouchableOpacity
                  style={[styles.actionBtn, styles.cancelBtn, { borderRadius: borderRadius.medium, marginBottom: spacing.md }]}
                  onPress={handleCancel}
                >
                  <Text style={styles.cancelBtnText}>Request Order Cancellation</Text>
                </TouchableOpacity>
              )}

              {/* Return Button */}
              {order.status === 'DELIVERED' && (
                <TouchableOpacity
                  disabled={!isReturnAvailable()}
                  style={[
                    styles.actionBtn,
                    styles.returnBtn,
                    {
                      backgroundColor: isReturnAvailable() ? '#FFFFFF' : '#F5F5F6',
                      borderColor: isReturnAvailable() ? '#8E44AD' : colors.border,
                      borderRadius: borderRadius.medium,
                      marginBottom: spacing.md
                    }
                  ]}
                  onPress={handleReturn}
                >
                  <Text style={[styles.returnBtnText, { color: isReturnAvailable() ? '#8E44AD' : colors.placeholder }]}>
                    {isReturnAvailable() ? 'Request Product Return' : 'Return Period Expired (14 Days)'}
                  </Text>
                </TouchableOpacity>
              )}

              {/* One-click Reorder CTA */}
              <TouchableOpacity
                style={[styles.actionBtn, styles.reorderBtn, { backgroundColor: colors.accent, borderRadius: borderRadius.medium }]}
                onPress={handleReorder}
              >
                <Text style={styles.reorderBtnText}>⚡ Reorder Items in 1-Click</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerBackBtn: {
    paddingVertical: 4,
  },
  headerTitle: {
    fontWeight: '700',
  },
  invoiceBtn: {
    paddingVertical: 4,
  },
  infoCard: {
    borderWidth: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  divider: {
    height: 1,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginLeft: 4,
  },
  timelineCard: {
    borderWidth: 1,
  },
  timelineRow: {
    flexDirection: 'row',
  },
  leftLineCol: {
    width: 24,
    alignItems: 'center',
  },
  timelineNode: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 36,
  },
  timelineTextCol: {
    flex: 1,
    marginLeft: 8,
    paddingBottom: 16,
  },
  timelineTitle: {
    fontWeight: '700',
  },
  timelineDesc: {
    marginTop: 2,
  },
  timelineTime: {
    marginTop: 4,
  },
  itemsCard: {
    borderWidth: 1,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productThumb: {
    width: 50,
    height: 50,
    backgroundColor: '#eee',
  },
  productDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  brandText: {
    fontWeight: '700',
  },
  nameText: {
    marginTop: 2,
  },
  actionBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FF3E6C',
  },
  cancelBtnText: {
    color: '#FF3E6C',
    fontWeight: '700',
    fontSize: 14,
  },
  returnBtn: {
    borderWidth: 1.5,
  },
  returnBtnText: {
    fontWeight: '700',
    fontSize: 14,
  },
  reorderBtn: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  reorderBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  }
});
export default OrderDetailScreen;
