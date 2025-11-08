import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import IssueCard from '../../components/IssueCard';
import QuickActionButton from '../../components/QuickActionButton';

interface User {
  id: string;
  name: string;
  email: string;
}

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
    description: 'Street light on Main St has been out for 3 days, creating safety concerns for pedestrians.',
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
    description: 'Dangerous pothole on Highway 101 causing vehicle damage.',
    category: 'Roads',
    status: 'in_progress',
    votes: 28,
    image: 'https://via.placeholder.com/300x160',
    userVoted: true,
    created_at: new Date().toISOString()
  },
  {
    id: '3',
    title: 'Water Leak',
    description: 'Water main leak flooding the intersection.',
    category: 'Water',
    status: 'resolved',
    votes: 42,
    userVoted: false,
    created_at: new Date().toISOString()
  }
];



export default function HomeScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [issues, setIssues] = useState<Issue[]>(mockIssues);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      } else {
        setUser({ id: '1', name: 'John Doe', email: 'john@example.com' });
      }
    } catch (error) {
      console.error('Error checking auth state:', error);
      setUser({ id: '1', name: 'Citizen', email: 'citizen@example.com' });
    }
  };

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

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header with Greeting */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()},</Text>
          <Text style={styles.userName}>{user?.name || 'Citizen'}</Text>
        </View>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Quick Actions */}
        <View style={styles.section}>
          <QuickActionButton
            icon="camera"
            title="📸 Report Issue"
            subtitle="Take photo and report a problem"
            color="#007AFF"
            onPress={() => router.push('/(tabs)/report')}
          />
          <QuickActionButton
            icon="location"
            title="📍 Nearby Issues"
            subtitle="View issues in your area"
            color="#FF9500"
            onPress={() => router.push('/(tabs)/activity')}
          />
        </View>

        {/* Recent Issues Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Issues</Text>
            <Text style={styles.seeAllText}>See All</Text>
          </View>
          
          {issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onPress={() => console.log('Open issue details:', issue.id)}
              onVote={() => handleVote(issue.id)}
            />
          ))}
        </View>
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
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'white',
  },
  greeting: {
    fontSize: 16,
    color: '#8E8E93',
    fontWeight: '500',
  },
  userName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1C1C1E',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  seeAllText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
});