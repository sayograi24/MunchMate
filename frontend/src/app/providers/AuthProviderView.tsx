import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isAxiosError } from "axios";

import {
  login as loginRequest,
  register as registerRequest,
  getCurrentUser,
  logout as logoutRequest,
} from "../../services/api/auth.api";

import type {
  AuthUser,
  LoginInput,
  RegisterInput,
} from "../../types/auth.types";

import { AuthContext } from "./AuthProvider";

const AUTH_CHANNEL_NAME = "grab24-auth";

type AuthMessage = {
  type: "SESSION_CHANGED";
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authChannel = useRef<BroadcastChannel | null>(null);

  // Check the existing login session when the app starts.
  useEffect(() => {
    async function checkSession() {
      try {
        const response = await getCurrentUser();
        setUser(response.user);
      } catch {
        // No valid session exists.
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    checkSession();
  }, []);

  useEffect(() => {
    // Cross-tab updates are optional in browsers that restrict storage APIs.
    let channel: BroadcastChannel;
    try {
      channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    } catch {
      return;
    }
    authChannel.current = channel;

    channel.onmessage = async (event: MessageEvent<AuthMessage>) => {
      if (event.data?.type !== "SESSION_CHANGED") return;

      setIsLoading(true);

      try {
        const response = await getCurrentUser();
        setUser(response.user);
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    return () => {
      authChannel.current = null;
      channel.close();
    };
  }, []);

  function notifyOtherTabs() {
    authChannel.current?.postMessage({
      type: "SESSION_CHANGED",
    });
  }

  function clearSession(): void {
    setUser(null);
    notifyOtherTabs();
  }

  async function login(input: LoginInput): Promise<AuthUser> {
    await loginRequest(input);

    // Ask the backend to verify the newly created session.
    const response = await getCurrentUser();

    setUser(response.user);
    notifyOtherTabs();

    return response.user;
  }

  async function register(input: RegisterInput): Promise<AuthUser> {
    await registerRequest(input);

    // Registration creates a login session, so retrieve the authenticated user.
    const response = await getCurrentUser();

    setUser(response.user);
    notifyOtherTabs();

    return response.user;
  }

  async function logout(): Promise<void> {
    try {
      await logoutRequest();
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 401) throw error;
    }
    clearSession();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        login,
        register,
        logout,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
