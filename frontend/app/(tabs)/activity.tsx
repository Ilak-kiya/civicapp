import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import { Issue } from '../../types';

const statusColor: Record<string, string> = { pending: '#FF9500', in_progress: '#007AFF', resolved: '#34C759', rejected: '#FF3B30' };
const statusLabel: Record<string, string> = { pending: 'Pending', in_progress: 'In Progress', resolved: 'Resolved', rejected: 'Rejected' };
const statusIcon: Record<string, any> = { pending: 'time-outline', in_progress: 'construct-outline', resolved: 'checkmark-circle-outline', rejected: 'close-circle-outline' };

export default function ActivityScreen() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!user) return;
    try {
      const data = await apiService.getUserIssues(user.id);
      setIssues(data);
    } catch {}
  };

  useFocusEffect(useCallback(() => { load(); }, [user]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch { return iso; }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}><Text style={styles.title}>My Activity</Text></View>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {!user && (
          <View style={styles.empty}>
            <Ionicons name="person-outline" size={48} color="#C7C7CC" />
            <Text style={styles.emptyText}>Login to see your activity</Text>
            <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.loginBtnText}>Login</Text>
            </TouchableOpacity>
          </View>
        )}
        {user && issues.length === 0 && !refreshing && (
          <View style={styles.empty}>
            <Ionicons name="document-outline" size={48} color="#C7C7CC" />
            <Text style={styles.emptyText}>No reports yet</Text>
            <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/(tabs)/report')}>
              <Text style={styles.loginBtnText}>Report an Issue</Text>
            </TouchableOpacity>
          </View>
        )}
        {issues.map(issue => (
          <TouchableOpacity
            key={issue.id}
            style={styles.item}
            onPress={() => router.push(`/issue/${issue.id}` as any)}
          >
            <View style={[styles.iconWrap, { backgroundColor: statusColor[issue.status] + '20' }]}>
              <Ionicons name={statusIcon[issue.status]} size={22} color={statusColor[issue.status]} />
            </View>
            <View style={styles.content}>
              <Text style={styles.issueTitle} numberOfLines={1}>{issue.title}</Text>
              <View style={styles.metaRow}>
                <View style={[styles.badge, { backgroundColor: statusColor[issue.status] }]}>
                  <Text style={styles.badgeText}>{statusLabel[issue.status]}</Text>
                </View>
                <Text style={styles.category}>{issue.category}</Text>
                <Text style={styles.date}>{formatDate(issue.created_at)}</Text>
              </View>
            </View>
            <View style={styles.voteWrap}>
              <Ionicons name="arrow-up" size={14} color="#8E8E93" />
              <Text style={styles.votes}>{issue.votes}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { padding: 20, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E5E5E7' },
  title: { fontSize: 24, fontWeight: '700', color: '#1C1C1E' },
  empty: { alignItems: 'center', paddingVertical: 80, gap: 12 },
  emptyText: { fontSize: 15, color: '#8E8E93' },
  loginBtn: { backgroundColor: '#007AFF', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, marginTop: 4 },
  loginBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: 'white', marginHorizontal: 16, marginTop: 10, borderRadius: 16, gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  iconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
  issueTitle: { fontSize: 15, fontWeight: '600', color: '#1C1C1E', marginBottom: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { color: 'white', fontSize: 10, fontWeight: '600' },
  category: { fontSize: 11, color: '#007AFF', fontWeight: '600' },
  date: { fontSize: 11, color: '#C7C7CC' },
  voteWrap: { alignItems: 'center', gap: 2 },
  votes: { fontSize: 13, fontWeight: '600', color: '#8E8E93' },
});
