import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert, TextInput, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, router } from 'expo-router';
import { apiService } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';

const statusColor: Record<string, string> = {
  PENDING: '#FF9500', ASSIGNED: '#007AFF', IN_PROGRESS: '#5856D6',
  RESOLVED: '#34C759', REJECTED: '#FF3B30', ESCALATED: '#FF2D55', CLOSED: '#8E8E93'
};

export default function OfficerScreen() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [afterImage, setAfterImage] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [dashboardRes, complaintsRes] = await Promise.all([
        apiService.getOfficerDashboard(),
        apiService.getAssignedComplaints(),
      ]);
      setStats(dashboardRes.data);
      setComplaints(complaintsRes.complaints || []);
    } catch (e) {
      console.log('Not an officer or not logged in');
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, [user]));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const takeAfterPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Camera permission is required'); return; }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.5 });
    if (!result.canceled && result.assets[0]) setAfterImage(result.assets[0].uri);
  };

  const handleStatusUpdate = async (complaintId: string, newStatus: string) => {
    setActionLoading(true);
    try {
      let afterImageBase64: string | undefined;
      if (afterImage) {
        afterImageBase64 = await FileSystem.readAsStringAsync(afterImage, { encoding: FileSystem.EncodingType.Base64 });
      }
      await apiService.updateComplaintStatus(complaintId, {
        status: newStatus,
        remarks: remarks || undefined,
        resolutionNote: newStatus === 'RESOLVED' ? remarks : undefined,
        afterImageBase64,
      });
      Alert.alert('Success', `Complaint ${newStatus.toLowerCase()} successfully`);
      setSelectedComplaint(null);
      setRemarks('');
      setAfterImage(null);
      await loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}><Text style={styles.emptyText}>Login as officer to view dashboard</Text></View>
      </SafeAreaView>
    );
  }

  if (selectedComplaint) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedComplaint(null)}>
            <Ionicons name="arrow-back" size={24} color="#1C1C1E" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Update Status</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView style={styles.content}>
          <View style={styles.detailCard}>
            <Text style={styles.detailTitle}>{selectedComplaint.title}</Text>
            <Text style={styles.detailDesc}>{selectedComplaint.description}</Text>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status:</Text>
              <View style={[styles.badge, { backgroundColor: statusColor[selectedComplaint.status] || '#8E8E93' }]}>
                <Text style={styles.badgeText}>{selectedComplaint.status}</Text>
              </View>
            </View>
            <Text style={styles.detailLabel}>Category: {selectedComplaint.finalCategory}</Text>
            <Text style={styles.detailLabel}>Department: {selectedComplaint.departmentName}</Text>
            <Text style={styles.detailLabel}>Citizen: {selectedComplaint.citizenName}</Text>
          </View>

          <Text style={styles.sectionTitle}>Update Status</Text>
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#007AFF' }]} onPress={() => handleStatusUpdate(selectedComplaint.id, 'IN_PROGRESS')} disabled={actionLoading}>
              <Text style={styles.actionBtnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FF3B30' }]} onPress={() => handleStatusUpdate(selectedComplaint.id, 'REJECTED')} disabled={actionLoading}>
              <Text style={styles.actionBtnText}>Reject</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={[styles.resolveBtn, actionLoading && { opacity: 0.6 }]} onPress={() => handleStatusUpdate(selectedComplaint.id, 'RESOLVED')} disabled={actionLoading}>
            {actionLoading ? <ActivityIndicator color="white" /> : <Text style={styles.resolveBtnText}>Mark as Resolved</Text>}
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Remarks / Resolution Note</Text>
          <TextInput style={styles.input} placeholder="Add remarks or resolution note..." value={remarks} onChangeText={setRemarks} multiline numberOfLines={3} />

          <Text style={styles.sectionTitle}>After-Resolution Photo</Text>
          {afterImage ? (
            <View style={styles.imageContainer}>
              <Image source={{ uri: afterImage }} style={styles.image} />
              <TouchableOpacity onPress={() => setAfterImage(null)}><Text style={styles.removeText}>Remove</Text></TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.photoBtn} onPress={takeAfterPhoto}>
              <Ionicons name="camera" size={24} color="#007AFF" />
              <Text style={styles.photoBtnText}>Take After Photo</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}><Text style={styles.title}>Officer Dashboard</Text></View>
      {stats && (
        <View style={styles.statsRow}>
          <View style={styles.statCard}><Text style={styles.statNum}>{stats.totalAssigned}</Text><Text style={styles.statLabel}>Assigned</Text></View>
          <View style={styles.statCard}><Text style={[styles.statNum, { color: '#5856D6' }]}>{stats.inProgress}</Text><Text style={styles.statLabel}>In Progress</Text></View>
          <View style={styles.statCard}><Text style={[styles.statNum, { color: '#34C759' }]}>{stats.resolved}</Text><Text style={styles.statLabel}>Resolved</Text></View>
          <View style={styles.statCard}><Text style={[styles.statNum, { color: '#FF9500' }]}>{stats.todayCount}</Text><Text style={styles.statLabel}>Today</Text></View>
        </View>
      )}
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <Text style={styles.sectionTitle}>Assigned Complaints ({complaints.length})</Text>
        {complaints.length === 0 && <Text style={styles.emptyText}>No complaints assigned</Text>}
        {complaints.map((c: any) => (
          <TouchableOpacity key={c.id} style={styles.card} onPress={() => setSelectedComplaint(c)}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle} numberOfLines={1}>{c.title}</Text>
              <View style={[styles.badge, { backgroundColor: statusColor[c.status] || '#8E8E93' }]}>
                <Text style={styles.badgeText}>{c.status}</Text>
              </View>
            </View>
            <Text style={styles.cardDesc} numberOfLines={2}>{c.description}</Text>
            <View style={styles.cardFooter}>
              <Text style={styles.category}>{c.finalCategory}</Text>
              <Text style={styles.deadline}>SLA: {c.resolutionDeadline ? new Date(c.resolutionDeadline).toLocaleDateString() : 'N/A'}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { padding: 20, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E5E5E7' },
  title: { fontSize: 24, fontWeight: '700', color: '#1C1C1E' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E', flex: 1, textAlign: 'center' },
  statsRow: { flexDirection: 'row', padding: 16, gap: 8 },
  statCard: { flex: 1, backgroundColor: 'white', borderRadius: 12, padding: 12, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  statNum: { fontSize: 22, fontWeight: '700', color: '#007AFF' },
  statLabel: { fontSize: 11, color: '#8E8E93', marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E', paddingHorizontal: 20, marginTop: 8, marginBottom: 12 },
  emptyText: { textAlign: 'center', color: '#8E8E93', marginTop: 40, fontSize: 15 },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', flex: 1 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: 'white', fontSize: 10, fontWeight: '600' },
  cardDesc: { fontSize: 14, color: '#8E8E93', marginBottom: 8 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  category: { fontSize: 12, color: '#007AFF', fontWeight: '600' },
  deadline: { fontSize: 11, color: '#FF9500', fontWeight: '600' },
  content: { flex: 1, padding: 16 },
  detailCard: { backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 16 },
  detailTitle: { fontSize: 20, fontWeight: '700', color: '#1C1C1E', marginBottom: 8 },
  detailDesc: { fontSize: 14, color: '#3C3C43', marginBottom: 12 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  detailLabel: { fontSize: 14, color: '#8E8E93', marginBottom: 4 },
  actionRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  actionBtn: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
  actionBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  resolveBtn: { backgroundColor: '#34C759', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16 },
  resolveBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  input: { backgroundColor: 'white', borderRadius: 12, padding: 14, fontSize: 15, borderWidth: 1, borderColor: '#E5E5E7', marginBottom: 16, minHeight: 80, textAlignVertical: 'top' },
  imageContainer: { marginBottom: 16 },
  image: { width: '100%', height: 200, borderRadius: 12, marginBottom: 8 },
  removeText: { color: '#FF3B30', fontWeight: '600', textAlign: 'center' },
  photoBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'white', borderRadius: 12, padding: 16, borderWidth: 2, borderColor: '#E5E5E7', borderStyle: 'dashed', marginBottom: 16 },
  photoBtnText: { fontSize: 14, fontWeight: '600', color: '#007AFF' },
});