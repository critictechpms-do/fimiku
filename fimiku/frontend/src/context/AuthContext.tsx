
'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface User {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
}

interface AuthResult {
  success: boolean;
  error?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<AuthResult>;
  loginWithGoogle: (idToken: string) => Promise<AuthResult>;
  register: (userData: {
    username: string;
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
  }) => Promise<AuthResult>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/auth/me/');
      setUser(res.data);
      return true;
    } catch {
      setUser(null);
      localStorage.removeItem('fimiku_token');
      setToken(null);
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('fimiku_token');

    if (savedToken) {
      setToken(savedToken);
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  // Existing username and password login
  const login = async (username: string, password: string): Promise<AuthResult> => {
    try {
      const res = await api.post('/auth/login/', {
        username,
        password,
      });

      const accessToken = res.data.access;

      localStorage.setItem('fimiku_token', accessToken);
      setToken(accessToken);

      const profileLoaded = await fetchProfile();

      if (!profileLoaded) {
        return {
          success: false,
          error: 'Login succeeded, but your profile could not be loaded. Please try again.',
        };
      }

      return { success: true };
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        'Invalid username or password';

      return { success: false, error: msg };
    }
  };

  // Google authentication
  const loginWithGoogle = async (idToken: string): Promise<AuthResult> => {
    try {
      if (!idToken) {
        return {
          success: false,
          error: 'Google authentication token is missing.',
        };
      }

      const res = await api.post('/auth/google/', {
        id_token: idToken,
      });

      const accessToken = res.data.access;

      if (!accessToken) {
        return {
          success: false,
          error: 'Google login did not return an access token.',
        };
      }

      localStorage.setItem('fimiku_token', accessToken);
      setToken(accessToken);

      const profileLoaded = await fetchProfile();

      if (!profileLoaded) {
        return {
          success: false,
          error: 'Google login succeeded, but your profile could not be loaded.',
        };
      }

      return { success: true };
    } catch (err: any) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.detail ||
        'Google sign-in failed. Please try again.';

      return {
        success: false,
        error: msg,
      };
    }
  };

  // Existing registration
  const register = async (userData: {
    username: string;
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
  }): Promise<AuthResult> => {
    try {
      await api.post('/auth/register/', userData);
      return await login(userData.username, userData.password);
    } catch (err: any) {
      const errors = err.response?.data;
      let msg = 'Registration failed. Please try again.';

      if (errors && typeof errors === 'object') {
        msg = Object.values(errors).flat().join(' ');
      }

      return {
        success: false,
        error: msg,
      };
    }
  };

  // Existing logout
  const logout = () => {
    localStorage.removeItem('fimiku_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        login,
        loginWithGoogle,
        register,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
