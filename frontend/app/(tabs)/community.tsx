import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import IssueCard from '../../components/IssueCard';

interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in_progress' | 'resolved';
  votes: number;
  image?: string;
  userVoted?: boolean;
  created_at: string;
}

const mockIssues: Issue[] = [
  {
    id: '1',
    title: 'Broken Street Light',
    description: 'Street light on Main St has been out for 3 days, creating safety concerns for pedestrians and drivers.',
    category: 'Infrastructure',
    status: 'pending',
    votes: 15,
    image: 'https://via.placeholder.com/300x160',
    userVoted: false,
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    title: 'Large Pothole',
    description: 'Dangerous pothole on Highway 101 causing vehicle damage and traffic delays.',
    category: 'Roads',
    status: 'in_progress',
    votes: 28,
    image: 'https://via.placeholder.com/300x160',
    userVoted: true,
    created_at: new Date().toISOString()
  },
  {
    id: '3',
    title: 'Water Main Leak',
    description: 'Water main leak flooding the intersection and causing water pressure issues.',
    category: 'Water',
    status: 'resolved',
    votes: 42,
    image: 'https://via.placeholder.com/300x160',
    userVoted: false,
    created_at: new Date().toISOString()
  },
  {
    id: '4',
    title: 'Overflowing Trash Bins',
    description: 'Multiple trash bins overflowing in the park area, attracting pests.',
    category: 'Waste',
    status: 'pending',
    votes: 8,
    userVoted: false,
    created_at: new Date().toISOString()
  }
];

export default function CommunityScreen() {
  const [issues, setIssues] = useState<Issue[]>(mockIssues);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  const handleVote = (issueId: string) => {
    setIssues(prevIssues => 
      prevIssues.map(issue => 
        issue.id === issueId 
          ? { 
              ...issue, 
              votes: issue.userVoted ? issue.votes - 1 : issue.votes + 1,
              userVoted: !issue.userVoted 
            }
          : issue
      )
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    // Simulate API call
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const filteredIssues = issues
    .filter(issue => {
      const matchesSearch = issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           issue.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = selectedFilter === 'All' || 
                           (selectedFilter === 'Pending' && issue.status === 'pending') ||
                           (selectedFilter === 'In Progress' && issue.status === 'in_progress') ||
                           (selectedFilter === 'Resolved' && issue.status === 'resolved');
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => b.votes - a.votes); // Sort by votes (most voted first)

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Community</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={[styles.viewToggle, viewMode === 'list' && styles.activeViewToggle]}
            onPress={() => setViewMode('list')}
          >
            <Ionicons name="list" size={20} color={viewMode === 'list' ? 'white' : '#007AFF'} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.viewToggle, viewMode === 'map' && styles.activeViewToggle]}
            onPress={() => setViewMode('map')}
          >
            <Ionicons name="map" size={20} color={viewMode === 'map' ? 'white' : '#007AFF'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#8E8E93" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search community issues..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
        {['All', 'Pending', 'In Progress', 'Resolved'].map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[styles.filterTab, selectedFilter === filter && styles.activeFilterTab]}
            onPress={() => setSelectedFilter(filter)}
          >
            <Text style={[styles.filterText, selectedFilter === filter && styles.activeFilterText]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Content */}
      {viewMode === 'map' ? (
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <Ionicons name="map" size={64} color="#8E8E93" />
            <Text style={styles.mapTitle}>Map View</Text>
            <Text style={styles.mapSubtext}>
              {filteredIssues.length} issues in your area
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView
          style={styles.issuesList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>
              {filteredIssues.length} Issues Found
            </Text>
            <Text style={styles.listSubtitle}>
              Sorted by most voted
            </Text>
          </View>

          {filteredIssues.map((issue) => (
            <View key={issue.id} style={styles.issueContainer}>
              <IssueCard
                issue={issue}
                onPress={() => console.log('Open issue details:', issue.id)}
                onVote={() => handleVote(issue.id)}
              />
            </View>
          ))}

          {filteredIssues.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="search" size={64} color="#8E8E93" />
              <Text style={styles.emptyTitle}>No Issues Found</Text>
              <Text style={styles.emptyText}>
                Try adjusting your search or filter criteria
              </Text>
            </View>
          )}
        </ScrollView>
      )}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  viewToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeViewToggle: {
    backgroundColor: '#007AFF',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'white',
  },
  searchBar: {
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
  filterContainer: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: 'white',
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
    marginRight: 8,
  },
  activeFilterTab: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3C3C43',
  },
  activeFilterText: {
    color: 'white',
  },
  mapContainer: {
    flex: 1,
    margin: 20,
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
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  mapTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginTop: 16,
  },
  mapSubtext: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 4,
  },
  issuesList: {
    flex: 1,
  },
  listHeader: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  listSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 2,
  },
  issueContainer: {
    paddingHorizontal: 20,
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
});