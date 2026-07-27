import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import { Issue } from '../../types';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);

  useFocusEffect(useCallback(() => {
    if (!user) return;
    apiService.getUserIssues(user.id).then(setIssues).catch(() => {});
  }, [user]));

  const totalReports = issues.length;
  const totalVotes = issues.reduce((sum, i) => sum + i.votes, 0);
  const resolved = issues.filter(i => i.status === 'resolved').length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}><Text style={styles.title}>Profile</Text></View>
      <View style={styles.avatar}>
        <Ionicons name="person-circle" size={80} color="#007AFF" />
        <Text style={styles.name}>{user?.name || 'Citizen'}</Text>
        <Text style={styles.email}>{user?.email || ''}</Text>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{totalReports}</Text>
          <Text style={styles.statLabel}>Reports</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={styles.statNum}>{totalVotes}</Text>
          <Text style={styles.statLabel}>Votes</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={styles.statNum}>{resolved}</Text>
          <Text style={styles.statLabel}>Resolved</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { padding: 20, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E5E5E7' },
  title: { fontSize: 24, fontWeight: '700', color: '#1C1C1E' },
  avatar: { alignItems: 'center', padding: 32, backgroundColor: 'white', margin: 16, borderRadius: 16 },
  name: { fontSize: 22, fontWeight: '700', color: '#1C1C1E', marginTop: 8 },
  email: { fontSize: 14, color: '#8E8E93', marginTop: 4 },
  stats: { flexDirection: 'row', backgroundColor: 'white', marginHorizontal: 16, borderRadius: 16, padding: 20, alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center' },
  divider: { width: 1, height: 40, backgroundColor: '#E5E5E7' },
  statNum: { fontSize: 24, fontWeight: '700', color: '#007AFF' },
  statLabel: { fontSize: 12, color: '#8E8E93', marginTop: 4 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, margin: 16, padding: 16, backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#FF3B30' },
  logoutText: { fontSize: 16, fontWeight: '600', color: '#FF3B30' },
});
