import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { usePushNotifications } from './src/hooks/usePushNotifications';
import { ProfileSettingsScreen } from './src/screens/ProfileSettingsScreen';
import { ThemeSettingsScreen } from './src/screens/ThemeSettingsScreen';
import { OrderHistoryScreen } from './src/screens/OrderHistoryScreen';
import { OrderDetailScreen } from './src/screens/OrderDetailScreen';
import { StatusBar } from 'expo-status-bar';

type TabType = 'orders' | 'notifications' | 'theme';

const MainApp = () => {
  const { theme, themeMode } = useTheme();
  const { colors, spacing, typography, borderRadius } = theme;
  
  // 1. Initialize Expo Push Notifications Hook
  // Tracks permission, token registration with Express, and foreground listeners
  usePushNotifications();

  // Navigation tab states
  const [activeTab, setActiveTab] = useState<TabType>('orders');
  // Order selection drill-down state
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Render content based on selected tab
  const renderContent = () => {
    switch (activeTab) {
      case 'orders':
        if (selectedOrderId) {
          return (
            <OrderDetailScreen
              orderId={selectedOrderId}
              onBack={() => setSelectedOrderId(null)}
            />
          );
        }
        return (
          <OrderHistoryScreen
            onSelectOrder={(id) => setSelectedOrderId(id)}
          />
        );
      case 'notifications':
        return <ProfileSettingsScreen />;
      case 'theme':
        return <ThemeSettingsScreen />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      
      {/* Active Screen Area */}
      <View style={styles.contentArea}>
        {renderContent()}
      </View>

      {/* Centralized Dynamic Bottom Tab Navigator Bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.cardBackground, borderTopColor: colors.border }]}>
        
        {/* Tab 1: Orders */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            setActiveTab('orders');
            setSelectedOrderId(null); // Reset detail stack on tab press
          }}
          style={styles.tabItem}
          accessible={true}
          accessibilityLabel="Orders Tab"
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'orders' }}
        >
          <Text style={{ fontSize: 20 }}>🛍️</Text>
          <Text
            style={[
              styles.tabLabel,
              {
                color: activeTab === 'orders' ? colors.accent : colors.secondaryText,
                fontSize: typography.fontSize.xs,
                fontWeight: activeTab === 'orders' ? '700' : '500',
              }
            ]}
          >
            Orders
          </Text>
        </TouchableOpacity>

        {/* Tab 2: Notifications */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveTab('notifications')}
          style={styles.tabItem}
          accessible={true}
          accessibilityLabel="Notifications Settings Tab"
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'notifications' }}
        >
          <Text style={{ fontSize: 20 }}>🔔</Text>
          <Text
            style={[
              styles.tabLabel,
              {
                color: activeTab === 'notifications' ? colors.accent : colors.secondaryText,
                fontSize: typography.fontSize.xs,
                fontWeight: activeTab === 'notifications' ? '700' : '500',
              }
            ]}
          >
            Alerts
          </Text>
        </TouchableOpacity>

        {/* Tab 3: Themes */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveTab('theme')}
          style={styles.tabItem}
          accessible={true}
          accessibilityLabel="Theme Customizer Tab"
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'theme' }}
        >
          <Text style={{ fontSize: 20 }}>🎨</Text>
          <Text
            style={[
              styles.tabLabel,
              {
                color: activeTab === 'theme' ? colors.accent : colors.secondaryText,
                fontSize: typography.fontSize.xs,
                fontWeight: activeTab === 'theme' ? '700' : '500',
              }
            ]}
          >
            Theme
          </Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    height: 60,
    borderTopWidth: 1,
    paddingBottom: 6,
    paddingTop: 8,
    justifyContent: 'space-around',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 8,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  tabLabel: {
    marginTop: 4,
  },
});
