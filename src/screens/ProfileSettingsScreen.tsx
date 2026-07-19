import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { getNotificationPreferences, updateNotificationPreferences } from '../utils/api';

interface PreferenceCategories {
  order_confirmation: boolean;
  payment_success: boolean;
  payment_failure: boolean;
  shipping_updates: boolean;
  out_for_delivery: boolean;
  delivered: boolean;
  wishlist_price_drop: boolean;
  back_in_stock: boolean;
  promotional_campaigns: boolean;
  abandoned_cart: boolean;
}

export const ProfileSettingsScreen = () => {
  const [preferences, setPreferences] = useState<PreferenceCategories | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  // Fetch preferences on mount
  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      setIsLoading(true);
      const data = await getNotificationPreferences();
      setPreferences(data);
    } catch (err: any) {
      Alert.alert('Error', 'Failed to load your notification preferences. Ensure the server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePreference = async (key: keyof PreferenceCategories) => {
    if (!preferences) return;

    const updatedValue = !preferences[key];
    const newPreferences = { ...preferences, [key]: updatedValue };

    try {
      setIsUpdating(key);
      // Optimistic Update UI
      setPreferences(newPreferences);
      
      // Update Backend
      await updateNotificationPreferences({ [key]: updatedValue });
    } catch (err) {
      // Revert UI on failure
      setPreferences({ ...preferences, [key]: !updatedValue });
      Alert.alert('Error', 'Failed to update settings. Please check your network connection.');
    } finally {
      setIsUpdating(null);
    }
  };

  // Helper to trigger a live demo notification from backend
  const triggerDemoNotification = async (type: string, title: string, body: string) => {
    try {
      // Static mock user ID matching backend default fallback
      const mockUserId = "64b8fb492fd3714dfb074a3f";
      const response = await fetch(`http://10.0.2.2:5000/api/notifications/send-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: mockUserId,
          type,
          title,
          body,
          data: { screen: 'OrderDetails' }
        })
      });
      const data = await response.json();
      if (data.success) {
        if (data.result.reason === 'preference_disabled') {
          Alert.alert('Category Muted', `You have disabled notifications for '${type}'. Enable it first to see the notification!`);
        } else {
          Alert.alert('Success', 'Push notification triggered successfully!');
        }
      } else {
        throw new Error(data.message || 'Trigger failed');
      }
    } catch (err) {
      // Fallback for iOS simulator localhost connection
      try {
        const response = await fetch(`http://localhost:5000/api/notifications/send-test`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: "64b8fb492fd3714dfb074a3f",
            type,
            title,
            body,
            data: { screen: 'OrderDetails' }
          })
        });
        const data = await response.json();
        if (data.success && data.result.reason !== 'preference_disabled') {
          Alert.alert('Success', 'Push notification triggered successfully!');
          return;
        }
      } catch (e) {}
      Alert.alert('Connection Error', 'Could not contact server to trigger push notification.');
    }
  };

  const renderSettingRow = (
    label: string,
    description: string,
    key: keyof PreferenceCategories
  ) => {
    if (!preferences) return null;

    const value = preferences[key];
    const isRowUpdating = isUpdating === key;

    return (
      <View style={styles.settingRow} key={key}>
        <View style={styles.textContainer}>
          <Text style={styles.settingLabel}>{label}</Text>
          <Text style={styles.settingDescription}>{description}</Text>
        </View>
        <View style={styles.controlContainer}>
          {isRowUpdating ? (
            <ActivityIndicator size="small" color="#FF3E6C" style={styles.spinner} />
          ) : (
            <Switch
              value={value}
              onValueChange={() => handleTogglePreference(key)}
              trackColor={{ false: '#D4D5D9', true: '#FFB6C1' }}
              thumbColor={value ? '#FF3E6C' : '#F5F5F6'}
              ios_backgroundColor="#D4D5D9"
              accessible={true}
              accessibilityLabel={`${label} category switch`}
              accessibilityRole="switch"
            />
          )}
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF3E6C" />
        <Text style={styles.loadingText}>Loading Preferences...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notification Settings</Text>
        <Text style={styles.headerSubtitle}>Customize how we contact you</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Shopping & Order Section */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>SHOPPING & ORDERS</Text>
          <View style={styles.card}>
            {renderSettingRow('Order Confirmations', 'Receive updates when your order is placed', 'order_confirmation')}
            <View style={styles.divider} />
            {renderSettingRow('Payment Success Alerts', 'Immediate receipt of payment confirmation', 'payment_success')}
            <View style={styles.divider} />
            {renderSettingRow('Payment Failures', 'Alerts when dynamic transactions fail', 'payment_failure')}
            <View style={styles.divider} />
            {renderSettingRow('Shipping Updates', 'Track package movements from warehouse', 'shipping_updates')}
            <View style={styles.divider} />
            {renderSettingRow('Out for Delivery', 'Know when driver is arriving in your area', 'out_for_delivery')}
            <View style={styles.divider} />
            {renderSettingRow('Delivered notifications', 'Instant arrival status and secure code confirmations', 'delivered')}
          </View>
        </View>

        {/* Wishlist & Price Section */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>ALERTS & WISHLIST</Text>
          <View style={styles.card}>
            {renderSettingRow('Wishlist Price Drops', 'Get alerts when items in your wishlist go on sale', 'wishlist_price_drop')}
            <View style={styles.divider} />
            {renderSettingRow('Back in Stock', 'Immediate notifications when favorite sizes return', 'back_in_stock')}
          </View>
        </View>

        {/* Offers & Campaigns */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>PROMOTIONS & REMINDERS</Text>
          <View style={styles.card}>
            {renderSettingRow('Promotional Campaigns', 'Never miss flash sales, coupons and seasonal deals', 'promotional_campaigns')}
            <View style={styles.divider} />
            {renderSettingRow('Abandoned Cart Reminders', 'Gentle reminders when cart has item pending', 'abandoned_cart')}
          </View>
        </View>

        {/* Live Evaluation Simulator */}
        <View style={styles.demoSection}>
          <Text style={styles.demoHeader}>INTERNSHIP EVALUATION DEMO PANELS</Text>
          <Text style={styles.demoSubtext}>Trigger instant backend dispatches using these controls:</Text>
          
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={styles.demoButton} 
              onPress={() => triggerDemoNotification('ORDER_CONFIRMATION', '🎉 Order Placed!', 'Your order #ORD98231 has been successfully confirmed. Tracking link attached.')}
            >
              <Text style={styles.demoButtonText}>Test Order Info</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.demoButton, styles.secondaryButton]}
              onPress={() => triggerDemoNotification('WISHLIST_PRICE_DROP', '📉 Price Drop Alert!', 'Your wishlisted item is now 40% OFF! Buy now.')}
            >
              <Text style={styles.demoButtonText}>Test Price Drop</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={[styles.demoButton, styles.tertiaryButton]}
              onPress={() => triggerDemoNotification('ABANDONED_CART', '🛒 Cart Pending', 'Hurry! Items in your shopping bag are running out of stock.')}
            >
              <Text style={styles.demoButtonText}>Test Cart Alert</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#F5F5F8',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#535665',
    fontWeight: '600'
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#EAEAEC',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#282C3F',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#94969F',
    marginTop: 2,
  },
  scrollContainer: {
    paddingVertical: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94969F',
    marginLeft: 20,
    marginBottom: 8,
    letterSpacing: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  textContainer: {
    flex: 0.85,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#282C3F',
  },
  settingDescription: {
    fontSize: 11,
    color: '#94969F',
    marginTop: 2,
  },
  controlContainer: {
    flex: 0.15,
    alignItems: 'flex-end',
  },
  spinner: {
    marginRight: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#F5F5F6',
    marginHorizontal: 16,
  },
  demoSection: {
    marginTop: 10,
    marginHorizontal: 16,
    padding: 16,
    backgroundColor: '#FFF0F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD1DC',
    marginBottom: 40,
  },
  demoHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D11A5B',
    letterSpacing: 0.5,
  },
  demoSubtext: {
    fontSize: 11,
    color: '#6c757d',
    marginTop: 4,
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  demoButton: {
    flex: 1,
    backgroundColor: '#FF3E6C',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  secondaryButton: {
    backgroundColor: '#3F51B5',
  },
  tertiaryButton: {
    backgroundColor: '#4CAF50',
  },
  demoButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  }
});
export default ProfileSettingsScreen;
