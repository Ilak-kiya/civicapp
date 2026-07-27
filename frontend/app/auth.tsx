import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';

export default function AuthScreen() {
  const { setUser } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) { Alert.alert('Error', 'Please fill in all fields'); return; }
    if (!isLogin && !name.trim()) { Alert.alert('Error', 'Please enter your name'); return; }
    setLoading(true);
    try {
      const res = isLogin
        ? await apiService.login(email.trim(), password)
        : await apiService.register(name.trim(), email.trim(), password);
      // setUser triggers AuthGuard which handles navigation — do NOT call router here
      setUser(res.user);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>🏛️</Text>
        <Text style={styles.appName}>CivicApp</Text>
        <Text style={styles.subtitle}>Report. Vote. Resolve.</Text>
        <View style={styles.form}>
          {!isLogin && (
            <TextInput style={styles.input} placeholder="Full Name" value={name} onChangeText={setName} />
          )}
          <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
          <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>{isLogin ? 'Login' : 'Register'}</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setIsLogin(!isLogin)}>
            <Text style={styles.toggle}>{isLogin ? "Don't have an account? Register" : 'Already have an account? Login'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#007AFF' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  logo: { fontSize: 64 },
  appName: { fontSize: 36, fontWeight: '800', color: 'white', marginTop: 8 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.8)', marginTop: 4, marginBottom: 40 },
  form: { width: '100%', backgroundColor: 'white', borderRadius: 24, padding: 24 },
  input: { backgroundColor: '#F2F2F7', borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 12 },
  btn: { backgroundColor: '#007AFF', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  btnText: { color: 'white', fontSize: 16, fontWeight: '700' },
  toggle: { textAlign: 'center', color: '#007AFF', marginTop: 16, fontSize: 14, fontWeight: '600' },
});
