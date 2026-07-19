import { Platform } from 'react-native';

// Set up the local IP address for the Express server.
// In Android Emulators, 10.0.2.2 points to the developer machine's localhost.
// In iOS Simulator, 127.0.0.1 or localhost works.
// For physical devices, replace with your local computer's IP address (e.g. 192.168.1.50).
const LOCAL_HOST_IP = '10.0.2.2'; // Replace with local machine IP for physical device testing
const BASE_URL = Platform.select({
  android: `http://${LOCAL_HOST_IP}:5000/api/notifications`,
  ios: `http://localhost:5000/api/notifications`,
  default: `http://localhost:5000/api/notifications`,
});

/**
 * Register Expo push token with the Express backend
 */
export async function registerPushToken(token: string, deviceId: string, deviceType: string, userId?: string) {
  try {
    const response = await fetch(`${BASE_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {}),
      },
      body: JSON.stringify({ token, deviceId, deviceType }),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to register token: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error registering push token:', error);
    throw error;
  }
}

/**
 * Unregister push token from the backend
 */
export async function unregisterPushToken(token: string) {
  try {
    const response = await fetch(`${BASE_URL}/unregister`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    });

    if (!response.ok) {
      throw new Error(`Failed to unregister token: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error unregistering push token:', error);
    throw error;
  }
}

/**
 * Retrieve user's notification preferences from backend
 */
export async function getNotificationPreferences(userId?: string) {
  try {
    const response = await fetch(`${BASE_URL}/preferences`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch preferences: ${response.statusText}`);
    }

    const json = await response.json();
    return json.data;
  } catch (error) {
    console.error('Error fetching preferences:', error);
    throw error;
  }
}

/**
 * Update user's notification preferences on backend
 */
export async function updateNotificationPreferences(preferences: Record<string, boolean>, userId?: string) {
  try {
    const response = await fetch(`${BASE_URL}/preferences`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {}),
      },
      body: JSON.stringify({ preferences }),
    });

    if (!response.ok) {
      throw new Error(`Failed to update preferences: ${response.statusText}`);
    }

    const json = await response.json();
    return json.data;
  } catch (error) {
    console.error('Error updating preferences:', error);
    throw error;
  }
}

const THEME_BASE_URL = Platform.select({
  android: `http://${LOCAL_HOST_IP}:5000/api/theme`,
  ios: `http://localhost:5000/api/theme`,
  default: `http://localhost:5000/api/theme`,
});

/**
 * Retrieve user's theme selection from backend
 */
export async function getThemePreference(userId?: string) {
  try {
    const response = await fetch(`${THEME_BASE_URL}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch theme preferences: ${response.statusText}`);
    }

    const json = await response.json();
    return json.data; // Should return { themeMode: 'light' | 'dark' | 'system' }
  } catch (error) {
    console.error('Error fetching theme preferences:', error);
    throw error;
  }
}

/**
 * Sync user's theme selection to backend
 */
export async function updateThemePreference(themeMode: 'light' | 'dark' | 'system', userId?: string) {
  try {
    const response = await fetch(`${THEME_BASE_URL}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {}),
      },
      body: JSON.stringify({ themeMode }),
    });

    if (!response.ok) {
      throw new Error(`Failed to update theme preferences: ${response.statusText}`);
    }

    const json = await response.json();
    return json.data;
  } catch (error) {
    console.error('Error syncing theme preference:', error);
    throw error;
  }
}

const ORDERS_BASE_URL = Platform.select({
  android: `http://${LOCAL_HOST_IP}:5000/api/orders`,
  ios: `http://localhost:5000/api/orders`,
  default: `http://localhost:5000/api/orders`,
});

/**
 * Retrieve user's order history with filters, sorting, and pagination
 */
export async function getOrders(
  params: {
    page?: number;
    limit?: number;
    status?: string;
    paymentMethod?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: string;
  },
  userId?: string
) {
  try {
    const queryParts: string[] = [];
    Object.keys(params).forEach((key) => {
      const val = (params as any)[key];
      if (val !== undefined && val !== null && val !== '') {
        queryParts.push(`${key}=${encodeURIComponent(val.toString())}`);
      }
    });

    const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    const response = await fetch(`${ORDERS_BASE_URL}${queryString}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch orders: ${response.statusText}`);
    }

    return await response.json(); // Returns { success: true, data: [...], pagination: {...} }
  } catch (error) {
    console.error('Error getting order history:', error);
    throw error;
  }
}

/**
 * Fetch detailed individual order info
 */
export async function getOrderDetails(orderId: string) {
  try {
    const response = await fetch(`${ORDERS_BASE_URL}/${orderId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch order details: ${response.statusText}`);
    }

    const json = await response.json();
    return json.data;
  } catch (error) {
    console.error('Error getting order details:', error);
    throw error;
  }
}

/**
 * Request order cancellation
 */
export async function cancelOrder(orderId: string) {
  try {
    const response = await fetch(`${ORDERS_BASE_URL}/${orderId}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errJson = await response.json();
      throw new Error(errJson.message || 'Failed to cancel order.');
    }

    const json = await response.json();
    return json.data;
  } catch (error) {
    console.error('Error cancelling order:', error);
    throw error;
  }
}

/**
 * Request product return
 */
export async function returnOrder(orderId: string) {
  try {
    const response = await fetch(`${ORDERS_BASE_URL}/${orderId}/return`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errJson = await response.json();
      throw new Error(errJson.message || 'Failed to request return.');
    }

    const json = await response.json();
    return json.data;
  } catch (error) {
    console.error('Error returning order:', error);
    throw error;
  }
}

/**
 * Reorder items from a past order
 */
export async function reorderItems(orderId: string, userId?: string) {
  try {
    const response = await fetch(`${ORDERS_BASE_URL}/${orderId}/reorder`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {}),
      },
    });

    if (!response.ok) {
      const errJson = await response.json();
      throw new Error(errJson.message || 'Failed to reorder items.');
    }

    const json = await response.json();
    return json.data;
  } catch (error) {
    console.error('Error reordering items:', error);
    throw error;
  }
}

/**
 * Get HTTP download URL for PDF invoice
 */
export function getInvoiceUrl(orderId: string): string {
  return `${ORDERS_BASE_URL}/${orderId}/invoice`;
}

