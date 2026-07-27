import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system/legacy';
import { router } from 'expo-router';
import { apiService } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const categories = [
  { id: 'Roads', name: 'Roads', icon: 'car', color: '#FF9500' },
  { id: 'Water', name: 'Water', icon: 'water', color: '#007AFF' },
  { id: 'Electricity', name: 'Electricity', icon: 'flash', color: '#FF3B30' },
  { id: 'Waste', name: 'Waste', icon: 'trash', color: '#34C759' },
  { id: 'Safety', name: 'Safety', icon: 'shield', color: '#5856D6' },
  { id: 'Other', name: 'Other', icon: 'help-circle', color: '#8E8E93' },
];

export default function ReportScreen() {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [locationLat, setLocationLat] = useState(0);
  const [locationLong, setLocationLong] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => { getCurrentLocation(); }, []);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Camera permission is required'); return; }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.5 });
    if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Gallery permission is required'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.5 });
    if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLocationLat(loc.coords.latitude);
      setLocationLong(loc.coords.longitude);
      const geo = await Location.reverseGeocodeAsync({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      if (geo.length > 0) {
        const a = geo[0];
        setAddress(`${a.street || ''} ${a.city || ''} ${a.region || ''}`.trim());
      }
    } catch {}
  };

  const submitReport = async () => {
    if (!title.trim() || !description.trim() || !selectedCategory) {
      Alert.alert('Error', 'Please fill in all required fields'); return;
    }
    if (!user) { Alert.alert('Error', 'Please login first'); router.push('/auth'); return; }

    setLoading(true);
    try {
      let imageBase64: string | undefined;
      if (imageUri) {
        imageBase64 = await FileSystem.readAsStringAsync(imageUri, { encoding: FileSystem.EncodingType.Base64 });
      }
      await apiService.createIssue({
        title: title.trim(),
        description: description.trim(),
        categoryId: selectedCategory,
        imageBase64,
        locationLat,
        locationLong,
        address,
        userId: user.id,
      });
      Alert.alert('Success ✅', 'Your report has been submitted.', [{
        text: 'OK', onPress: () => {
          setTitle(''); setDescription(''); setSelectedCategory(''); setImageUri(null);
          router.push('/(tabs)');
        }
      }]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#1C1C1E" /></TouchableOpacity>
        <Text style={styles.title}>Report Issue</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📸 Add Photo</Text>
          {imageUri ? (
            <View style={styles.imageContainer}>
              <Image source={{ uri: imageUri }} style={styles.image} />
              <TouchableOpacity style={styles.removeButton} onPress={() => setImageUri(null)}>
                <Ionicons name="close-circle" size={24} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.photoButtons}>
              <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
                <Ionicons name="camera" size={32} color="#007AFF" />
                <Text style={styles.photoButtonText}>Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
                <Ionicons name="images" size={32} color="#007AFF" />
                <Text style={styles.photoButtonText}>Gallery</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 Issue Details</Text>
          <Text style={styles.label}>Title *</Text>
          <TextInput style={styles.input} placeholder="What's the problem?" value={title} onChangeText={setTitle} maxLength={100} />
          <Text style={styles.label}>Description *</Text>
          <TextInput style={[styles.input, styles.textArea]} placeholder="Describe the issue..." value={description} onChangeText={setDescription} multiline numberOfLines={4} maxLength={500} />
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏷️ Category *</Text>
          <View style={styles.categoryGrid}>
            {categories.map(cat => (
              <TouchableOpacity key={cat.id} style={[styles.categoryCard, { borderColor: cat.color }, selectedCategory === cat.id && { backgroundColor: cat.color }]} onPress={() => setSelectedCategory(cat.id)}>
                <Ionicons name={cat.icon as any} size={24} color={selectedCategory === cat.id ? 'white' : cat.color} />
                <Text style={[styles.categoryText, selectedCategory === cat.id && { color: 'white' }]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Location</Text>
          <TouchableOpacity style={styles.locationCard} onPress={getCurrentLocation}>
            <Ionicons name="location" size={24} color="#007AFF" />
            <Text style={styles.locationText}>{address || 'Tap to detect location'}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={[styles.submitButton, loading && { opacity: 0.6 }]} onPress={submitReport} disabled={loading}>
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.submitText}>Submit Report</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E5E5E7' },
  title: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },
  content: { flex: 1 },
  section: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E', marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#1C1C1E', marginBottom: 8 },
  input: { backgroundColor: 'white', borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: '#E5E5E7', marginBottom: 16 },
  textArea: { height: 100, textAlignVertical: 'top' },
  photoButtons: { flexDirection: 'row', gap: 12 },
  photoButton: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', borderRadius: 16, padding: 24, borderWidth: 2, borderColor: '#E5E5E7', borderStyle: 'dashed' },
  photoButtonText: { fontSize: 13, fontWeight: '600', color: '#007AFF', marginTop: 8 },
  imageContainer: { position: 'relative', borderRadius: 16, overflow: 'hidden' },
  image: { width: '100%', height: 200, borderRadius: 16 },
  removeButton: { position: 'absolute', top: 8, right: 8, backgroundColor: 'white', borderRadius: 12 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  categoryCard: { width: '30%', alignItems: 'center', backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 2 },
  categoryText: { fontSize: 12, fontWeight: '600', color: '#1C1C1E', marginTop: 8 },
  locationCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5E5E7', gap: 12 },
  locationText: { fontSize: 14, color: '#1C1C1E', flex: 1 },
  submitButton: { backgroundColor: '#007AFF', borderRadius: 16, padding: 18, margin: 20, alignItems: 'center' },
  submitText: { color: 'white', fontSize: 18, fontWeight: '700' },
});
