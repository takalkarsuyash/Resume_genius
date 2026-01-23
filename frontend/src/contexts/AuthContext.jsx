import React, { createContext, useState, useContext, useEffect } from "react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";

const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const API = `${BACKEND_URL}/api`;

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set axios default authorization header
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      loadUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const loadUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      // If it's a 401, the token is just expired/invalid. No need to scream error.
      if (error.response && error.response.status === 401) {
        // quiet failure
      } else {
        console.error("Failed to load user:", error);
      }
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await axios.post(`${API}/auth/login`, { email, password });
    const { access_token, user: userData } = response.data;

    localStorage.setItem("token", access_token);
    setToken(access_token);
    setUser(userData);
    axios.defaults.headers.common["Authorization"] = `Bearer ${access_token}`;

    return userData;
  };

  const signup = async (email, password, full_name) => {
    const response = await axios.post(`${API}/auth/signup`, {
      email,
      password,
      full_name,
    });
    const { access_token, user: userData } = response.data;

    localStorage.setItem("token", access_token);
    setToken(access_token);
    setUser(userData);
    axios.defaults.headers.common["Authorization"] = `Bearer ${access_token}`;

    return userData;
  };

  const googleLogin = async (googleToken) => {
    const response = await axios.post(`${API}/auth/google`, {
      token: googleToken,
    });
    const { access_token, user: userData } = response.data;

    localStorage.setItem("token", access_token);
    setToken(access_token);
    setUser(userData);
    axios.defaults.headers.common["Authorization"] = `Bearer ${access_token}`;

    return userData;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common["Authorization"];
  };

  const value = {
    user,
    token,
    loading,
    login,
    signup,
    googleLogin,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
