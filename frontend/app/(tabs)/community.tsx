import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, router } from 'expo-router';
import { apiService } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Issue } from '../../types';

const statusColor: Record<string, string> = { pending: '#FF9500', in_progress: '#007AFF', resolved: '#34C759', rejected: '#FF3B30' };
const statusLabel: Record<string, string> = { pending: 'Pending', in_progress: 'In Progress', resolved: 'Resolved', rejected: 'Rejected' };
const filters = ['All', 'Pending', 'In Progress', 'Resolved'];

export default function CommunityScreen() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const loadIssues = async () => {
    try {
      const data = await apiService.getIssues();
      setIssues(data);
    } catch {}
  };

  useFocusEffect(useCallback(() => { loadIssues(); }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadIssues();
    setRefreshing(false);
  };

  const handleVote = async (id: string) => {
    if (!user) { router.push('/auth'); return; }
    try {
      await apiService.voteIssue(id, user.id);
      await loadIssues();
    } catch {}
  };

  const filtered = issues.filter(i => {
    const matchSearch = i.title.toLowerCase().includes(search.toLowerCase()) || i.description.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All'
      || (filter === 'Pending' && i.status === 'pending')
      || (filter === 'In Progress' && i.status === 'in_progress')
      || (filter === 'Resolved' && i.status === 'resolved');
    return matchSearch && matchFilter;
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}><Text style={styles.title}>Community</Text></View>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#8E8E93" />
        <TextInput style={styles.searchInput} placeholder="Search issues..." value={search} onChangeText={setSearch} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {filters.map(f => (
          <TouchableOpacity key={f} style={[styles.filterTab, filter === f && styles.activeTab]} onPress={() => setFilter(f)}>
            <Text style={[styles.filterText, filter === f && styles.activeText]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <Text style={styles.count}>{filtered.length} Issues Found</Text>
        {filtered.map(issue => (
          <TouchableOpacity key={issue.id} style={styles.card} onPress={() => router.push(`/issue/${issue.id}` as any)}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{issue.title}</Text>
              <View style={[styles.badge, { backgroundColor: statusColor[issue.status] }]}>
                <Text style={styles.badgeText}>{statusLabel[issue.status]}</Text>
              </View>
            </View>
            <Text style={styles.cardDesc}>{issue.description}</Text>
            <View style={styles.cardFooter}>
              <Text style={styles.category}>{issue.category}</Text>
              <TouchableOpacity onPress={(e) => { e.stopPropagation?.(); handleVote(issue.id); }}>
                <Text style={[styles.voteText, issue.userVoted && { color: '#007AFF' }]}>▲ {issue.votes}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}
        {filtered.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="search" size={48} color="#8E8E93" />
            <Text style={styles.emptyText}>No issues found</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { padding: 20, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E5E5E7' },
  title: { fontSize: 24, fontWeight: '700', color: '#1C1C1E' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', margin: 16, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, gap: 8, borderWidth: 1, borderColor: '#E5E5E7' },
  searchInput: { flex: 1, fontSize: 16, color: '#1C1C1E' },
  filterRow: { paddingHorizontal: 16, marginBottom: 8 },
  filterTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F2F2F7', marginRight: 8 },
  activeTab: { backgroundColor: '#007AFF' },
  filterText: { fontSize: 14, fontWeight: '600', color: '#3C3C43' },
  activeText: { color: 'white' },
  count: { paddingHorizontal: 20, paddingVertical: 8, fontSize: 14, color: '#8E8E93', fontWeight: '600' },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', flex: 1 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: 'white', fontSize: 11, fontWeight: '600' },
  cardDesc: { fontSize: 14, color: '#8E8E93', marginBottom: 12 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  category: { fontSize: 12, color: '#007AFF', fontWeight: '600' },
  voteText: { fontSize: 14, fontWeight: '600', color: '#8E8E93' },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 16, color: '#8E8E93', marginTop: 12 },
});
