import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import { Issue } from '../../types';

const statusColor: Record<string, string> = { pending: '#FF9500', in_progress: '#007AFF', resolved: '#34C759', rejected: '#FF3B30' };
const statusLabel: Record<string, string> = { pending: 'Pending', in_progress: 'In Progress', resolved: 'Resolved', rejected: 'Rejected' };

export default function HomeScreen() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadIssues = async () => {
    try {
      const data = await apiService.getIssues({ limit: 10 });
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

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.greeting}>{getGreeting()},</Text>
        <Text style={styles.userName}>{user?.name || 'Citizen'}</Text>
      </View>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/(tabs)/report')}>
            <Text style={styles.actionText}>📸 Report Issue</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FF9500' }]} onPress={() => router.push('/(tabs)/community')}>
            <Text style={styles.actionText}>👥 Community</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Issues</Text>
          {issues.length === 0 && (
            <Text style={styles.empty}>No issues yet. Be the first to report!</Text>
          )}
          {issues.map(issue => (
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
                <TouchableOpacity onPress={(e) => { e.stopPropagation?.(); handleVote(issue.id); }} style={styles.voteBtn}>
                  <Text style={[styles.voteText, issue.userVoted && { color: '#007AFF' }]}>▲ {issue.votes}</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { padding: 20, backgroundColor: 'white' },
  greeting: { fontSize: 16, color: '#8E8E93' },
  userName: { fontSize: 28, fontWeight: '700', color: '#1C1C1E' },
  actions: { flexDirection: 'row', gap: 12, padding: 20 },
  actionBtn: { flex: 1, backgroundColor: '#007AFF', borderRadius: 12, padding: 16, alignItems: 'center' },
  actionText: { color: 'white', fontWeight: '700', fontSize: 14 },
  section: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 22, fontWeight: '700', color: '#1C1C1E', marginBottom: 16 },
  empty: { textAlign: 'center', color: '#8E8E93', marginTop: 40, fontSize: 15 },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', flex: 1 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: 'white', fontSize: 11, fontWeight: '600' },
  cardDesc: { fontSize: 14, color: '#8E8E93', marginBottom: 12 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  category: { fontSize: 12, color: '#007AFF', fontWeight: '600' },
  voteBtn: { padding: 4 },
  voteText: { fontSize: 14, fontWeight: '600', color: '#8E8E93' },
});
