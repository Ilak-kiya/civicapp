import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in_progress' | 'resolved';
  votes: number;
  image?: string;
  userVoted?: boolean;
}

interface IssueCardProps {
  issue: Issue;
  onPress: () => void;
  onVote: () => void;
  showVoteButton?: boolean;
}

export default function IssueCard({ issue, onPress, onVote, showVoteButton = true }: IssueCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#FF9500';
      case 'in_progress': return '#007AFF';
      case 'resolved': return '#34C759';
      default: return '#8E8E93';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'in_progress': return 'In Progress';
      case 'resolved': return 'Resolved';
      default: return 'Unknown';
    }
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {issue.image && (
        <Image source={{ uri: issue.image }} style={styles.image} />
      )}
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.category}>{issue.category}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
            <Text style={styles.statusText}>{getStatusText(issue.status)}</Text>
          </View>
        </View>
        
        <Text style={styles.title} numberOfLines={2}>{issue.title}</Text>
        <Text style={styles.description} numberOfLines={2}>{issue.description}</Text>
        
        <View style={styles.footer}>
          <View style={styles.voteContainer}>
            <Ionicons name="people" size={16} color="#8E8E93" />
            <Text style={styles.voteText}>{issue.votes} votes</Text>
          </View>
          
          {showVoteButton && (
            <TouchableOpacity 
              style={[styles.voteButton, issue.userVoted && styles.votedButton]} 
              onPress={onVote}
              activeOpacity={0.7}
            >
              <Ionicons 
                name={issue.userVoted ? "thumbs-up" : "thumbs-up-outline"} 
                size={16} 
                color={issue.userVoted ? "white" : "#007AFF"} 
              />
              <Text style={[styles.voteButtonText, issue.userVoted && styles.votedButtonText]}>
                Vote
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#F2F2F7',
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  category: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    backgroundColor: '#F0F8FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 4,
    lineHeight: 22,
  },
  description: {
    fontSize: 14,
    color: '#3C3C43',
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  voteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  voteText: {
    fontSize: 14,
    color: '#8E8E93',
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  votedButton: {
    backgroundColor: '#007AFF',
  },
  voteButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  votedButtonText: {
    color: 'white',
  },
});