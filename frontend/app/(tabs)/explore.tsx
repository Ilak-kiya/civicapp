import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL + '/api';

interface Issue {
  id: string;
  title: string;
  description: string;
  category_name?: string;
  status: string;
  location_lat: number;
  location_long: number;
  address?: string;
  vote_count: number;
  distance?: number;
}

class ApiService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  async getIssues(): Promise<Issue[]> {
    return this.request('/issues');
  }

  async getNearbyIssues(lat: number, lng: number, radius: number = 5): Promise<Issue[]> {
    return this.request(`/issues/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
  }
}

const apiService = new ApiService();

export default function ExploreScreen() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    checkAuth();
    getCurrentLocation();
  }, []);

  useEffect(() => {
    if (userLocation) {
      loadNearbyIssues();
    }
  }, [userLocation]);

  const checkAuth = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (!userData) {
        // Handle unauthenticated state
      }
    } catch (error) {
      console.error('Error checking auth:', error);
    }
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Location permission is required');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setUserLocation(location);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Location Error', 'Unable to get your location. Please enable location services.');
    }
  };

  const loadNearbyIssues = async () => {
    if (!userLocation) return;
    
    try {
      const nearbyIssues = await apiService.getNearbyIssues(
        userLocation.coords.latitude,
        userLocation.coords.longitude,
        5 // 5km radius
      );
      
      // Calculate distances
      const issuesWithDistance = nearbyIssues.map(issue => ({
        ...issue,
        distance: calculateDistance(
          userLocation.coords.latitude,
          userLocation.coords.longitude,
          issue.location_lat,
          issue.location_long
        )
      }));
      
      setIssues(issuesWithDistance);
    } catch (error) {
      console.error('Error loading nearby issues:', error);
      // Fallback to mock data
      const mockIssues = [
        {
          id: '1',
          title: 'Broken Street Light',
          description: 'Street light has been out for days',
          category_name: 'Infrastructure',
          status: 'pending',
          location_lat: userLocation.coords.latitude + 0.001,
          location_long: userLocation.coords.longitude + 0.001,
          vote_count: 12,
          distance: 0.1
        }
      ];
      setIssues(mockIssues);
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const getMarkerColor = (status: string) => {
    switch (status) {
      case 'pending': return '#FF9500';
      case 'in_progress': return '#007AFF';
      case 'resolved': return '#34C759';
      case 'escalated': return '#FF3B30';
      default: return '#8E8E93';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Finding nearby issues...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <Text style={styles.title}>Explore Issues</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={getCurrentLocation}>
          <Ionicons name="refresh" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Search and Filters */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#8E8E93" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search nearby issues..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity style={styles.locationButton} onPress={getCurrentLocation}>
          <Ionicons name="location" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Map Placeholder with Location Info */}
      <View style={styles.mapContainer}>
        <View style={styles.mapPlaceholder}>
          <Ionicons name="map" size={48} color="#007AFF" />
          <Text style={styles.mapTitle}>Interactive Map</Text>
          <Text style={styles.mapSubtext}>
            {userLocation 
              ? `Found ${issues.length} issues nearby`
              : 'Getting your location...'}
          </Text>
          {userLocation && (
            <Text style={styles.locationText}>
              📍 {userLocation.coords.latitude.toFixed(4)}, {userLocation.coords.longitude.toFixed(4)}
            </Text>
          )}
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryFilter}>
        {['All', 'Infrastructure', 'Roads', 'Safety', 'Environment'].map((category) => (
          <TouchableOpacity
            key={category}
            style={[styles.categoryChip, selectedCategory === category && styles.activeCategoryChip]}
            onPress={() => setSelectedCategory(category)}
          >
            <Text style={[styles.categoryText, selectedCategory === category && styles.activeCategoryText]}>
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Issues List */}
      <ScrollView style={styles.issuesList}>
        <Text style={styles.listTitle}>Nearby Issues ({issues.length})</Text>
        {issues
          .filter(issue => selectedCategory === 'All' || issue.category_name === selectedCategory)
          .filter(issue => issue.title.toLowerCase().includes(searchQuery.toLowerCase()))
          .map((issue) => (
            <TouchableOpacity 
              key={issue.id} 
              style={styles.issueItem}
              onPress={() => setSelectedIssue(issue)}
            >
              <View style={styles.issueHeader}>
                <View style={styles.issueCategory}>
                  <Text style={styles.categoryTag}>{issue.category_name || 'Other'}</Text>
                  <View style={[styles.statusDot, { backgroundColor: getMarkerColor(issue.status) }]} />
                </View>
                <Text style={styles.distanceText}>
                  {issue.distance ? `${issue.distance.toFixed(1)} km` : 'Unknown distance'}
                </Text>
              </View>
              
              <Text style={styles.issueTitle}>{issue.title}</Text>
              <Text style={styles.issueDescription} numberOfLines={2}>{issue.description}</Text>
              
              <View style={styles.issueFooter}>
                <View style={styles.voteContainer}>
                  <TouchableOpacity style={styles.voteButton}>
                    <Ionicons name="chevron-up" size={16} color="#007AFF" />
                  </TouchableOpacity>
                  <Text style={styles.voteCount}>{issue.vote_count}</Text>
                </View>
                <Text style={styles.statusText}>{issue.status}</Text>
              </View>
            </TouchableOpacity>
          ))}
        
        {issues.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Ionicons name="location-outline" size={64} color="#8E8E93" />
            <Text style={styles.emptyTitle}>No Issues Found</Text>
            <Text style={styles.emptyText}>No issues reported in your area yet</Text>
          </View>
        )}
      </ScrollView>

      {/* Issue Detail Modal */}
      {selectedIssue && (
        <View style={styles.modal}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedIssue.title}</Text>
              <TouchableOpacity onPress={() => setSelectedIssue(null)}>
                <Ionicons name="close" size={24} color="#8E8E93" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>{selectedIssue.description}</Text>
            
            <View style={styles.modalInfo}>
              <Text style={styles.modalLabel}>Category: {selectedIssue.category_name}</Text>
              <Text style={styles.modalLabel}>Status: {selectedIssue.status}</Text>
              <Text style={styles.modalLabel}>Distance: {selectedIssue.distance?.toFixed(1)} km</Text>
              <Text style={styles.modalLabel}>Votes: {selectedIssue.vote_count}</Text>
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.voteModalButton}>
                <Ionicons name="chevron-up" size={20} color="white" />
                <Text style={styles.voteModalText}>Vote</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.directionsButton}>
                <Ionicons name="navigate" size={20} color="#007AFF" />
                <Text style={styles.directionsText}>Directions</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8E8E93',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F2F2F7',
  },
  searchSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1C1C1E',
  },
  locationButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapContainer: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  mapPlaceholder: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  mapTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginTop: 8,
  },
  mapSubtext: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 4,
  },
  locationText: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 8,
  },
  categoryFilter: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
    marginRight: 8,
  },
  activeCategoryChip: {
    backgroundColor: '#007AFF',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3C3C43',
  },
  activeCategoryText: {
    color: 'white',
  },
  issuesList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 16,
  },
  issueItem: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  issueCategory: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryTag: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    backgroundColor: '#F0F8FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  distanceText: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
  issueTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  issueDescription: {
    fontSize: 14,
    color: '#3C3C43',
    lineHeight: 20,
    marginBottom: 12,
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  voteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  voteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voteCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  statusText: {
    fontSize: 12,
    color: '#8E8E93',
    textTransform: 'capitalize',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 8,
  },
  modal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    margin: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
    flex: 1,
  },
  modalDescription: {
    fontSize: 16,
    color: '#3C3C43',
    lineHeight: 22,
    marginBottom: 16,
  },
  modalInfo: {
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 4,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  voteModalButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
  },
  voteModalText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  directionsButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
  },
  directionsText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
});