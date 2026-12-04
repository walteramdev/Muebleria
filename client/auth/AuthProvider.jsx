import { useState, useEffect } from "react";
import { AuthContext } from "./AuthContext";
import { API_BASE_URL } from "../src/config";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = Boolean(user);

  useEffect(() => {
    let isMounted = true;

    try {
      localStorage.removeItem("authToken");
      localStorage.removeItem("authUser");
    } catch {
      // Ignorar errores de acceso a localStorage
    }

    const verifySession = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/users/check-session`, {
          credentials: "include",
        });

        if (!isMounted) return;

        if (response.ok) {
          const data = await response.json();
          setUser(data.user || null);
        } else {
          setUser(null);
        }
      } catch (error) {
        if (!isMounted) return;
        console.error("Error al verificar la sesión:", error);
        setUser(null);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = (userData) => {
    setUser(userData || null);
  };

  const logout = async () => {
    try {
      await fetch(`${API_BASE_URL}/users/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Error al cerrar sesión en el servidor:", error);
    } finally {
      setUser(null);
      try {
        localStorage.removeItem("authToken");
        localStorage.removeItem("authUser");
      } catch {
        // Ignorar errores de acceso a localStorage
      }
    }
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
