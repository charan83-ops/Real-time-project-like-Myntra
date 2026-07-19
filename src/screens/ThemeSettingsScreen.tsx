import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TextInput,
  Image
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { ThemeType } from '../theme/themes';

type ThemeOption = ThemeType | 'system';

export const ThemeSettingsScreen = () => {
  const { theme, themeMode, setThemeMode } = useTheme();
  const { colors, spacing, borderRadius, typography } = theme;

  const themeOptions: { key: ThemeOption; label: string; description: string; emoji: string }[] = [
    {
      key: 'system',
      label: 'System Default',
      description: 'Auto-adapts to your device display settings',
      emoji: '⚙️'
    },
    {
      key: 'light',
      label: 'Light Theme',
      description: 'Classic clean styling with high visibility',
      emoji: '☀️'
    },
    {
      key: 'dark',
      label: 'Dark Theme',
      description: 'Elegant night styling that saves battery life',
      emoji: '🌙'
    },
    {
      key: 'sunset',
      label: 'Sunset Lavender',
      description: 'Warm purple accents for an aesthetic custom vibe',
      emoji: '🌆'
    }
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={colors.statusBar}
        backgroundColor={colors.cardBackground}
      />
      
      {/* Header Panel */}
      <View style={[styles.header, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.primaryText, fontSize: typography.fontSize.xxl }]}>
          Theme Preferences
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.secondaryText, fontSize: typography.fontSize.sm }]}>
          Centralized Design Token Integration
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg }} showsVerticalScrollIndicator={false}>
        
        {/* Selection Options List */}
        <Text style={[styles.sectionTitle, { color: colors.secondaryText, marginVertical: spacing.sm }]}>
          CHOOSE THEME MODE
        </Text>
        
        {themeOptions.map((opt) => {
          const isSelected = themeMode === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.8}
              onPress={() => setThemeMode(opt.key)}
              style={[
                styles.optionCard,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: isSelected ? colors.accent : colors.border,
                  padding: spacing.md,
                  marginBottom: spacing.md,
                  borderRadius: borderRadius.medium
                }
              ]}
              accessible={true}
              accessibilityLabel={`${opt.label} option`}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityHint={opt.description}
            >
              <View style={styles.cardHeaderRow}>
                <Text style={{ fontSize: typography.fontSize.xl, marginRight: spacing.sm }}>
                  {opt.emoji}
                </Text>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionLabel, { color: colors.primaryText, fontSize: typography.fontSize.md }]}>
                    {opt.label}
                  </Text>
                  <Text style={[styles.optionDesc, { color: colors.secondaryText, fontSize: typography.fontSize.xs }]}>
                    {opt.description}
                  </Text>
                </View>
                {isSelected && (
                  <View style={[styles.checkCircle, { backgroundColor: colors.accent }]}>
                    <Text style={styles.checkIcon}>✓</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Live UI Mock Components Showcase */}
        <Text style={[styles.sectionTitle, { color: colors.secondaryText, marginTop: spacing.lg, marginBottom: spacing.sm }]}>
          LIVE DYNAMIC PREVIEW COMPONENT
        </Text>

        <View style={[styles.previewWrapper, { backgroundColor: colors.cardBackground, padding: spacing.md, borderRadius: borderRadius.large, borderColor: colors.border }]}>
          
          {/* Mock Product Card */}
          <View style={styles.productRow}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400' }}
              style={[styles.productImage, { borderRadius: borderRadius.medium }]}
            />
            <View style={[styles.productDetails, { marginLeft: spacing.md }]}>
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: typography.fontSize.xs }}>
                NEW ARRIVAL
              </Text>
              <Text style={[styles.productTitle, { color: colors.primaryText, fontSize: typography.fontSize.md }]}>
                Air Retro Premium Sneakers
              </Text>
              <Text style={{ color: colors.secondaryText, fontSize: typography.fontSize.xs, marginVertical: spacing.xs }}>
                Sports Edition • Nike Inc.
              </Text>
              <View style={styles.priceRow}>
                <Text style={{ color: colors.primaryText, fontWeight: 'bold', fontSize: typography.fontSize.md }}>
                  ₹8,995
                </Text>
                <Text style={{ color: colors.secondaryText, textDecorationLine: 'line-through', fontSize: typography.fontSize.xs, marginLeft: spacing.xs }}>
                  ₹14,995
                </Text>
                <Text style={{ color: colors.success, fontSize: typography.fontSize.xs, fontWeight: '600', marginLeft: spacing.xs }}>
                  (40% OFF)
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border, marginVertical: spacing.md }]} />

          {/* Text Input Block */}
          <Text style={{ color: colors.primaryText, fontWeight: '600', fontSize: typography.fontSize.sm, marginBottom: spacing.xs }}>
            Discount Voucher Code
          </Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.inputBg,
                  color: colors.inputText,
                  paddingHorizontal: spacing.md,
                  borderRadius: borderRadius.medium,
                  borderColor: colors.border,
                  fontSize: typography.fontSize.sm
                }
              ]}
              placeholder="Enter coupon (e.g. MONSOON50)"
              placeholderTextColor={colors.placeholder}
              editable={false}
            />
            <TouchableOpacity style={[styles.applyButton, { backgroundColor: colors.accent, borderRadius: borderRadius.medium, paddingHorizontal: spacing.md }]}>
              <Text style={styles.applyBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.syncStatusText, { color: colors.secondaryText, fontSize: typography.fontSize.xs, marginTop: spacing.md }]}>
            ☁️ Active Preferences Synced to Cloud DB for: <Text style={{ fontWeight: 'bold' }}>User_0799</Text>
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontWeight: '700',
  },
  headerSubtitle: {
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  optionCard: {
    borderWidth: 1.5,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionLabel: {
    fontWeight: '600',
  },
  optionDesc: {
    marginTop: 2,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkIcon: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  previewWrapper: {
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  productRow: {
    flexDirection: 'row',
  },
  productImage: {
    width: 80,
    height: 80,
    backgroundColor: '#eee',
  },
  productDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  productTitle: {
    fontWeight: '600',
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  divider: {
    height: 1,
  },
  inputContainer: {
    flexDirection: 'row',
  },
  textInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
  },
  applyButton: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    height: 44,
  },
  applyBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  syncStatusText: {
    textAlign: 'center',
    fontStyle: 'italic',
  }
});

export default ThemeSettingsScreen;
