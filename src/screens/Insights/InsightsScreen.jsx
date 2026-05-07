import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppSafeArea from '../../components/common/AppSafeArea';
import AppView from '../../components/common/AppView';
import AppText from '../../components/common/AppText';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Header from '../../components/common/Header';
import { BASE_URL } from '../../api/apiClient';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { getAuthData } from '../../utils/secureStore';
import { getAppType } from '../../config/appConfig';
import { logViewInsights } from '../../utils/analytics';
import * as Sentry from '@sentry/react-native';

export default function InsightsScreen() {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [priceChanges, setPriceChanges] = useState([]);
  const retailerId = useSelector(state => state.retailer.profile?.retailerId);
  const navigation = useNavigation();

  useEffect(() => {
    logViewInsights();
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      setError(null);

      // 🔐 Get token + retailerId from secure storage
      const authData = await getAuthData();

      const id = retailerId || authData?.retailerId;
      const token = authData?.token;

      if (!id || !token) {
        throw new Error('Authentication data missing');
      }

      const url = `${BASE_URL}/retailer/${id}/insights`;
      const appType = getAppType();

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-App-Type': appType,
        },
      });

      if (!response.ok) {
        throw new Error(`Server Error (${response.status})`);
      }

      const json = await response.json();

      if (!json?.success || !json?.data) {
        throw new Error('Invalid response from server');
      }

      const data = json.data;

      setStats([
        {
          id: '1',
          title: 'Monthly Purchase',
          value: `₹${Number(data?.monthlyPurchase?.amount ?? 0).toLocaleString(
            'en-IN',
          )}`,
          change: data?.monthlyPurchase?.changePercent ?? 0,
          icon: 'mic',
          type: 'percent',
        },
        {
          id: '2',
          title: 'Savings from Bulk',
          value: `₹${Number(data?.savingsFromBulk?.amount ?? 0).toLocaleString(
            'en-IN',
          )}`,
          change: data?.savingsFromBulk?.changePercent ?? 0,
          icon: 'trending-up',
          type: 'percent',
        },
        {
          id: '3',
          title: 'Total Orders',
          value: `${data?.totalOrders?.count ?? 0}`,
          change: data?.totalOrders?.change ?? 0,
          icon: 'cube',
          type: 'number',
        },
      ]);

      const formattedPriceChanges =
        data?.upcomingPriceChanges?.map((item, index) => ({
          id: index.toString(),
          name: item.product,
          days: `Expected in ${item.expectedInDays} days`,
          change:
            item.type === 'INCREASE'
              ? `+${item.changePercent}%`
              : `-${item.changePercent}%`,
        })) ?? [];

      setPriceChanges(formattedPriceChanges);
    } catch (err) {
      Sentry.captureException(err);
      console.log('Insights API Error:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOrders = () => {
    navigation.navigate('Orders');
  };

  return (
    <AppSafeArea style={styles.container}>
      <Header />
      <AppView style={styles.contentWrapper}>
        <FlatList
          data={[]}
          keyExtractor={() => 'key'}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              {loading && (
                <AppView style={styles.centerState}>
                  <ActivityIndicator size="large" color="#22c55e" />
                  <AppText style={styles.stateText}>
                    Fetching insights...
                  </AppText>
                </AppView>
              )}

              {error && !loading && (
                <AppView style={styles.centerState}>
                  <Ionicons
                    name="cloud-offline-outline"
                    size={48}
                    color="#f59e0b"
                  />

                  <AppText style={styles.errorTitle}>
                    We’re experiencing high demand
                  </AppText>

                  <AppText style={styles.errorSub}>
                    Sorry for the inconvenience. Our servers are a little busy
                    right now. Please try again in a moment.
                  </AppText>

                  <TouchableOpacity
                    style={styles.retryBtn}
                    onPress={fetchInsights}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh-outline" size={16} color="#000" />
                    <AppText style={styles.retryText}> Try Again</AppText>
                  </TouchableOpacity>
                </AppView>
              )}

              {!loading && !error && (
                <AppView style={styles.grid}>
                  {stats.map((item, index) => {
                    const isTotalOrders = item.title === 'Total Orders';

                    const CardWrapper = isTotalOrders
                      ? TouchableOpacity
                      : AppView;

                    return (
                      <CardWrapper
                        key={item.id}
                        style={[
                          styles.statCard,
                          index === 2 && styles.fullCard,
                        ]}
                        onPress={isTotalOrders ? handleOrders : undefined}
                        activeOpacity={isTotalOrders ? 0.8 : undefined}
                      >
                        <AppView style={styles.iconCircle}>
                          <Ionicons
                            name={item.icon}
                            size={18}
                            color="#22c55e"
                          />
                        </AppView>

                        <AppText style={styles.statTitle}>{item.title}</AppText>

                        <AppText style={styles.statValue}>{item.value}</AppText>
                      </CardWrapper>
                    );
                  })}
                </AppView>
              )}

              <AppText style={styles.sectionTitle}>
                Upcoming Price Changes
              </AppText>

              <FlatList
                data={priceChanges}
                keyExtractor={item => item.id}
                scrollEnabled={false}
                renderItem={({ item }) => {
                  const isPositive = item.change.includes('+');

                  return (
                    <AppView style={styles.priceCard}>
                      <AppView style={styles.priceInfo}>
                        <AppText style={styles.priceTitle}>{item.name}</AppText>
                        <AppText style={styles.priceSub}>{item.days}</AppText>
                      </AppView>

                      <AppText
                        style={[
                          styles.priceChange,
                          { color: isPositive ? '#ef4444' : '#22c55e' },
                        ]}
                      >
                        {item.change}
                      </AppText>
                    </AppView>
                  );
                }}
              />
            </>
          }
        />
      </AppView>
    </AppSafeArea>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentWrapper: {
    flex: 1,
    paddingHorizontal: 16,
  },

  stateText: {
    marginTop: 10,
    color: '#9ca3af',
  },

  centerState: {
    marginTop: 80,
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 16,
    textAlign: 'center',
  },

  errorSub: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 20,
  },

  retryBtn: {
    marginTop: 20,
    backgroundColor: '#22c55e',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  retryText: {
    color: '#000',
    fontWeight: '600',
    fontSize: 14,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 12,
    justifyContent: 'space-evenly',
  },

  statCard: {
    width: '45%',
    backgroundColor: '#141414',
    borderRadius: 16,
    padding: 16,
  },

  fullCard: {
    width: '100%',
  },

  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1f2933',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  statTitle: {
    fontSize: 13,
    color: '#9ca3af',
  },

  statValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginVertical: 6,
  },

  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#141414',
  },

  changeText: {
    fontSize: 12,
  },
  sectionTitle: {
    marginTop: 28,
    marginBottom: 12,
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },

  priceCard: {
    backgroundColor: '#141414',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  priceTitle: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '500',
    backgroundColor: '#141414',
  },

  priceSub: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },

  priceChange: {
    fontSize: 14,
    fontWeight: '600',
  },
  priceInfo: {
    backgroundColor: '#141414',
  },
});
