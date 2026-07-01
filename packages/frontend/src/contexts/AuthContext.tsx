import React, { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import { setUser, setLoading, setError, logout as logoutAction } from '../store/slices/authSlice';
import { initializeSocket, disconnectSocket } from '../services/socket';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: { id: string; email: string; displayName: string; avatarUrl?: string } | null;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch<AppDispatch>();
  const { isAuthenticated, isLoading, error } = useSelector((state: RootState) => state.auth);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && !initialized) {
      dispatch(setLoading(true));
      fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            query {
              me {
                id
                email
                displayName
                avatarUrl
              }
            }
          `,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.data?.me) {
            dispatch(setUser({ user: data.data.me, token }));
            initializeSocket(token);
          } else {
            dispatch(logoutAction());
          }
          setInitialized(true);
        })
        .catch(() => {
          dispatch(logoutAction());
          setInitialized(true);
        });
    } else {
      setInitialized(true);
    }
  }, [dispatch, initialized]);

  const login = async (email: string, password: string) => {
    dispatch(setLoading(true));
    dispatch(setError(''));

    const response = await fetch('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation Login($input: LoginInput!) {
            login(input: $input) {
              token
              user {
                id
                email
                displayName
                avatarUrl
              }
            }
          }
        `,
        variables: { input: { email, password } },
      }),
    });

    const data = await response.json();

    if (data.errors) {
      dispatch(setError(data.errors[0].message));
      throw new Error(data.errors[0].message);
    }

    dispatch(setUser({ user: data.data.login.user, token: data.data.login.token }));
    initializeSocket(data.data.login.token);
  };

  const register = async (email: string, password: string, displayName: string) => {
    dispatch(setLoading(true));
    dispatch(setError(''));

    const response = await fetch('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation Register($input: CreateUserInput!) {
            register(input: $input) {
              token
              user {
                id
                email
                displayName
                avatarUrl
              }
            }
          }
        `,
        variables: { input: { email, password, displayName } },
      }),
    });

    const data = await response.json();

    if (data.errors) {
      dispatch(setError(data.errors[0].message));
      throw new Error(data.errors[0].message);
    }

    dispatch(setUser({ user: data.data.register.user, token: data.data.register.token }));
    initializeSocket(data.data.register.token);
  };

  const logout = () => {
    disconnectSocket();
    dispatch(logoutAction());
  };

  const user = useSelector((state: RootState) => state.auth.user);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        user,
        error,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
