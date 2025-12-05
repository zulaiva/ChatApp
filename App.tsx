import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import ChatScreen from "./src/screens/ChatScreen";
import { auth } from "./src/services/firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  User,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Chat: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      // ✅ CASE 0: Firebase masih punya session
      if (u) {
        setUser(u);
        setCheckingAuth(false);
        return;
      }

      // 🔥 firebase session null → cek kondisi manual
      const net = await NetInfo.fetch();
      const online = net.isConnected === true;

      const saved = await AsyncStorage.getItem("saved_login");
      const lastSession = await AsyncStorage.getItem("last_session");
      const forceLogout = await AsyncStorage.getItem("force_logout");

      // ✅ kalau sebelumnya logout manual → jangan auto masuk chat
      if (forceLogout === "1") {
        await AsyncStorage.removeItem("force_logout");
        setUser(null);
        setCheckingAuth(false);
        return;
      }

      // ✅ CASE 1: OFFLINE + pernah login → masuk Chat (history lokal)
      // lastSession "1" itu bukti pernah login sukses
      if (!online && (lastSession === "1" || saved)) {
        setUser({} as any); // trick biar masuk Chat
        setCheckingAuth(false);
        return;
      }

      // ✅ CASE 2: ONLINE + ada saved login → login otomatis
      if (online && saved) {
        try {
          const { email, password } = JSON.parse(saved);
          const cred = await signInWithEmailAndPassword(auth, email, password);
          setUser(cred.user);
        } catch {
          setUser(null);
        }
      }

      setCheckingAuth(false);
    });

    return () => unsub();
  }, []);

  if (checkingAuth) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : (
          <Stack.Screen
            name="Chat"
            component={ChatScreen}
            options={{ headerShown: true }} // header cuma untuk chat
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
