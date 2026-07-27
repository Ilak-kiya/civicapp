import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/api';

interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
  phone?: string;
  profileImage?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  setUser: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('user')
      .then((data) => {
        if (data) setUserState(JSON.parse(data));
      })
      .finally(() => setLoading(false));
  }, []);

  const setUser = (u: User | null) => {
    // Update state synchronously first so AuthGuard reacts immediately
    setUserState(u);
    // Persist to storage in background — do not await
    if (u) {
      AsyncStorage.setItem('user', JSON.stringify(u));
    } else {
      AsyncStorage.removeItem('user');
    }
  };

  const logout = () => {
    setUser(null);
    apiService.logout();
  };

  return (
    <AuthContext.Provider value={{ user, loading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
