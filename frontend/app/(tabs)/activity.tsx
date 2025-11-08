import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL + '/api';

interface Issue {
  id: string;
  title: string;
  description: string;
  category_name?: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'escalated';
  vote_count: number;
  location_lat: number;
  location_long: number;
  address?: string;
  user_name?: string;
  created_at: string;
  image_base64?: string;
  user_voted?: boolean;
}

interface User {
  id: string;
  name: string;
  email: string;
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
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  async getIssues(): Promise<Issue[]> {
    return this.request('/issues');
  }

  async getUserIssues(userId: string): Promise<Issue[]> {
    return this.request(`/users/${userId}/issues`);
  }

  async voteIssue(issueId: string, userId: string) {
    return this.request(`/issues/${issueId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });
  }
}

const apiService = new ApiService();

function IssueCard({ 
  issue, 
  onVote, 
  onPress, 
  showVoteButton = true 
}: { 
  issue: Issue; 
  onVote: () => void; 
  onPress: () => void;
  showVoteButton?: boolean;
}) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#FF9500';
      case 'in_progress': return '#007AFF';
      case 'resolved': return '#34C759';
      case 'escalated': return '#FF3B30';
      default: return '#8E8E93';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return 'Just now';
  };

  return (
    <TouchableOpacity style={styles.issueCard} onPress={onPress}>
      <View style={styles.cardHeader}>
        <View style={styles.categoryContainer}>
          <Text style={styles.categoryTag}>{issue.category_name || 'Other'}</Text>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(issue.status) }]} />
          <Text style={styles.statusText}>{issue.status.replace('_', ' ')}</Text>
        </View>
        <Text style={styles.timeText}>{formatTime(issue.created_at)}</Text>
      </View>
      
      <Text style={styles.issueTitle}>{issue.title}</Text>
      <Text style={styles.issueDescription} numberOfLines={3}>{issue.description}</Text>
      
      {issue.address && (
        <View style={styles.locationContainer}>
          <Ionicons name="location-outline" size={14} color="#8E8E93" />
          <Text style={styles.locationText} numberOfLines={1}>{issue.address}</Text>
        </View>
      )}
      
      <View style={styles.cardFooter}>
        <View style={styles.userInfo}>
          <Ionicons name="person-circle-outline" size={16} color="#8E8E93" />
          <Text style={styles.userName}>{issue.user_name || 'Anonymous'}</Text>
        </View>
        
        {showVoteButton && (
          <TouchableOpacity 
            style={[styles.voteButton, issue.user_voted && styles.votedButton]} 
            onPress={onVote}
          >
            <Ionicons 
              name={issue.user_voted ? "chevron-up" : "chevron-up-outline"} 
              size={16} 
              color={issue.user_voted ? "white" : "#007AFF"} 
            />
            <Text style={[styles.voteCount, issue.user_voted && styles.votedText]}>
              {issue.vote_count}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function ActivityScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'community' | 'my_issues'>('community');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'status'>('recent');

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, activeTab]);

  const checkAuth = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      } else {
        router.replace('/auth');
      }
    } catch (error) {
      console.error('Error checking auth:', error);
    }
  };

  const loadData = async () => {
    if (!user) return;
    
    try {
      if (activeTab === 'community') {
        const allIssues = await apiService.getIssues();
        setIssues(allIssues);
      } else {
        const userIssues = await apiService.getUserIssues(user.id);
        setMyIssues(userIssues);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      // Fallback to mock data
      const mockData = [
        {
          id: '1',
          title: 'Broken Street Light',
          description: 'The street light on Main Street has been flickering and finally went out completely. This creates a safety hazard for pedestrians and drivers at night.',
          category_name: 'Infrastructure',
          status: 'pending' as const,
          vote_count: 15,
          location_lat: 40.7128,
          location_long: -74.0060,
          address: '123 Main Street, City',
          user_name: 'John Doe',
          created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          user_voted: false
        },
        {
          id: '2',
          title: 'Large Pothole',
          description: 'There is a large pothole on Highway 101 that is causing damage to vehicles and creating traffic delays.',
          category_name: 'Roads',
          status: 'in_progress' as const,
          vote_count: 32,
          location_lat: 40.7589,
          location_long: -73.9851,
          address: 'Highway 101, Mile Marker 15',
          user_name: 'Jane Smith',
          created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
          user_voted: true
        }
      ];
      
      if (activeTab === 'community') {
        setIssues(mockData);
      } else {
        setMyIssues(mockData.filter(issue => issue.user_name === user?.name));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (issueId: string) => {
    if (!user) return;
    
    try {
      await apiService.voteIssue(issueId, user.id);
      
      // Update local state
      const updateIssues = (issuesList: Issue[]) => 
        issuesList.map(issue => 
          issue.id === issueId 
            ? { 
                ...issue, 
                vote_count: issue.user_voted ? issue.vote_count - 1 : issue.vote_count + 1,
                user_voted: !issue.user_voted 
              }
            : issue
        );
      
      if (activeTab === 'community') {
        setIssues(updateIssues);
      } else {
        setMyIssues(updateIssues);
      }
      
    } catch (error) {
      console.error('Error voting:', error);
      Alert.alert('Error', 'Failed to vote on issue');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getSortedIssues = (issuesList: Issue[]) => {
    let filtered = issuesList.filter(issue =>
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    switch (sortBy) {
      case 'popular':
        return filtered.sort((a, b) => b.vote_count - a.vote_count);
      case 'status':
        return filtered.sort((a, b) => a.status.localeCompare(b.status));
      case 'recent':
      default:
        return filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  };

  const currentIssues = activeTab === 'community' ? issues : myIssues;
  const sortedIssues = getSortedIssues(currentIssues);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Community</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => router.push('/(tabs)/report')}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'community' && styles.activeTab]}
          onPress={() => setActiveTab('community')}
        >
          <Text style={[styles.tabText, activeTab === 'community' && styles.activeTabText]}>
            Community Issues
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'my_issues' && styles.activeTab]}
          onPress={() => setActiveTab('my_issues')}
        >
          <Text style={[styles.tabText, activeTab === 'my_issues' && styles.activeTabText]}>
            My Reports
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search and Sort */}
      <View style={styles.controlsContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#8E8E93" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search issues..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        
        <TouchableOpacity 
          style={styles.sortButton}
          onPress={() => {
            const nextSort = sortBy === 'recent' ? 'popular' : sortBy === 'popular' ? 'status' : 'recent';
            setSortBy(nextSort);
          }}
        >
          <Ionicons name="funnel" size={20} color="#007AFF" />
          <Text style={styles.sortText}>
            {sortBy === 'recent' ? 'Recent' : sortBy === 'popular' ? 'Popular' : 'Status'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Issues List */}
      <ScrollView
        style={styles.issuesList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {sortedIssues.length > 0 ? (
          sortedIssues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onVote={() => handleVote(issue.id)}
              onPress={() => Alert.alert('Issue Details', issue.description)}
              showVoteButton={activeTab === 'community'}
            />
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons 
              name={activeTab === 'community' ? "people-outline" : "document-outline"} 
              size={64} 
              color="#8E8E93" 
            />
            <Text style={styles.emptyTitle}>
              {activeTab === 'community' ? 'No Community Issues' : 'No Reports Yet'}
            </Text>
            <Text style={styles.emptyText}>
              {activeTab === 'community' 
                ? 'Be the first to report an issue in your community'
                : 'Start reporting issues to help improve your community'
              }
            </Text>
            {activeTab === 'my_issues' && (
              <TouchableOpacity 
                style={styles.reportButton}
                onPress={() => router.push('/(tabs)/report')}
              >
                <Text style={styles.reportButtonText}>Report an Issue</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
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
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#8E8E93',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  controlsContainer: {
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
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  sortText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  issuesList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  issueCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryContainer: {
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
  statusText: {
    fontSize: 12,
    color: '#8E8E93',
    textTransform: 'capitalize',
  },
  timeText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  issueTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  issueDescription: {
    fontSize: 14,
    color: '#3C3C43',
    lineHeight: 20,
    marginBottom: 12,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  locationText: {
    fontSize: 12,
    color: '#8E8E93',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 12,
    color: '#8E8E93',
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  votedButton: {
    backgroundColor: '#007AFF',
  },
  voteCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  votedText: {
    color: 'white',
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
    paddingHorizontal: 32,
  },
  reportButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 20,
  },
  reportButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});