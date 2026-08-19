import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Image, KeyboardAvoidingView, Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { apiService } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Issue, Comment } from '../../types';

const statusColor: Record<string, string> = { pending: '#FF9500', in_progress: '#007AFF', resolved: '#34C759', rejected: '#FF3B30' };
const statusLabel: Record<string, string> = { pending: 'Pending', in_progress: 'In Progress', resolved: 'Resolved', rejected: 'Rejected' };

export default function IssueDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const [issueData, commentsData] = await Promise.all([
        apiService.getIssue(id),
        apiService.getComments(id),
      ]);
      setIssue(issueData);
      setComments(commentsData);
    } catch {
      Alert.alert('Error', 'Failed to load issue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleVote = async () => {
    if (!user) { router.push('/auth'); return; }
    if (!issue) return;
    try {
      await apiService.voteIssue(issue.id, user.id);
      const updated = await apiService.getIssue(id);
      setIssue(updated);
    } catch {}
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;
    if (!user) { router.push('/auth'); return; }
    setSubmitting(true);
    try {
      const res = await apiService.addComment(id, commentText.trim(), user.id);
      setComments(prev => [...prev, res.comment]);
      setCommentText('');
    } catch {
      Alert.alert('Error', 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch { return iso; }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}><ActivityIndicator size="large" color="#007AFF" /></View>
      </SafeAreaView>
    );
  }

  if (!issue) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}><Text style={styles.errorText}>Issue not found</Text></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1C1C1E" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Issue Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {issue.image ? (
            <Image source={{ uri: issue.image }} style={styles.image} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={48} color="#C7C7CC" />
            </View>
          )}

          <View style={styles.body}>
            <View style={styles.topRow}>
              <View style={[styles.badge, { backgroundColor: statusColor[issue.status] }]}>
                <Text style={styles.badgeText}>{statusLabel[issue.status]}</Text>
              </View>
              <Text style={styles.category}>{issue.category}</Text>
            </View>

            <Text style={styles.title}>{issue.title}</Text>
            <Text style={styles.description}>{issue.description}</Text>

            {issue.address ? (
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={16} color="#8E8E93" />
                <Text style={styles.locationText}>{issue.address}</Text>
              </View>
            ) : null}

            <Text style={styles.date}>Reported on {formatDate(issue.created_at)}</Text>

            <TouchableOpacity
              style={[styles.voteBtn, issue.userVoted && styles.voteBtnActive]}
              onPress={handleVote}
            >
              <Ionicons name="arrow-up" size={20} color={issue.userVoted ? 'white' : '#007AFF'} />
              <Text style={[styles.voteBtnText, issue.userVoted && { color: 'white' }]}>
                {issue.userVoted ? 'Voted' : 'Upvote'} · {issue.votes}
              </Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Comments ({comments.length})</Text>

            {comments.length === 0 && (
              <Text style={styles.noComments}>No comments yet. Be the first!</Text>
            )}

            {comments.map(c => (
              <View key={c.id} style={styles.commentCard}>
                <View style={styles.commentHeader}>
                  <Ionicons name="person-circle" size={32} color="#007AFF" />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.commentUser}>{c.userId.slice(0, 8)}...</Text>
                    <Text style={styles.commentDate}>{formatDate(c.created_at)}</Text>
                  </View>
                </View>
                <Text style={styles.commentText}>{c.message}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.commentInputRow}>
          <TextInput
            style={styles.commentInput}
            placeholder="Add a comment..."
            value={commentText}
            onChangeText={setCommentText}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!commentText.trim() || submitting) && { opacity: 0.4 }]}
            onPress={handleComment}
            disabled={!commentText.trim() || submitting}
          >
            {submitting
              ? <ActivityIndicator size="small" color="white" />
              : <Ionicons name="send" size={18} color="white" />
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: 16, color: '#8E8E93' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E5E5E7' },
  backBtn: { width: 40 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E' },
  image: { width: '100%', height: 220 },
  imagePlaceholder: { width: '100%', height: 160, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center' },
  body: { padding: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: 'white', fontSize: 12, fontWeight: '600' },
  category: { fontSize: 13, color: '#007AFF', fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: '#1C1C1E', marginBottom: 10 },
  description: { fontSize: 15, color: '#3C3C43', lineHeight: 22, marginBottom: 12 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  locationText: { fontSize: 13, color: '#8E8E93', flex: 1 },
  date: { fontSize: 12, color: '#C7C7CC', marginBottom: 20 },
  voteBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: '#007AFF', borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, alignSelf: 'flex-start', marginBottom: 28 },
  voteBtnActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  voteBtnText: { fontSize: 15, fontWeight: '700', color: '#007AFF' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E', marginBottom: 14 },
  noComments: { fontSize: 14, color: '#8E8E93', marginBottom: 16 },
  commentCard: { backgroundColor: 'white', borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  commentHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  commentUser: { fontSize: 13, fontWeight: '600', color: '#1C1C1E' },
  commentDate: { fontSize: 11, color: '#8E8E93', marginTop: 1 },
  commentText: { fontSize: 14, color: '#3C3C43', lineHeight: 20 },
  commentInputRow: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#E5E5E7', gap: 10 },
  commentInput: { flex: 1, backgroundColor: '#F2F2F7', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, maxHeight: 100 },
  sendBtn: { backgroundColor: '#007AFF', borderRadius: 20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
