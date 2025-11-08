// Quick test to check backend connection
const API_BASE_URL = 'http://10.125.187.147:8000/api';

async function testBackend() {
  try {
    console.log('Testing backend connection...');
    
    // Test basic connection
    const response = await fetch(`${API_BASE_URL}/categories`);
    console.log('Response status:', response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Backend is working!');
      console.log('Categories:', data);
    } else {
      console.log('❌ Backend returned error:', response.status);
    }
  } catch (error) {
    console.log('❌ Cannot connect to backend:', error.message);
    console.log('Make sure backend is running on port 8000');
  }
}

testBackend();