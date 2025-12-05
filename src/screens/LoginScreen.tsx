import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../services/firebase";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";
import AsyncStorage from "@react-native-async-storage/async-storage";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      Alert.alert("Error", "Username/password tidak boleh kosong");
      return;
    }

    const email = `${username}@chatapp.local`;

    try {
      setLoading(true);

      await signInWithEmailAndPassword(auth, email, password);

      await AsyncStorage.setItem(
        "saved_login",
        JSON.stringify({ email, password })
      );
      await AsyncStorage.setItem("last_session", "1");

      navigation.reset({
        index: 0,
        routes: [{ name: "Chat" }],
      });

    } catch (e: any) {
      Alert.alert("Login gagal", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        placeholderTextColor="#9AA4BF"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#9AA4BF"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={[styles.btn, loading && { opacity: 0.7 }]}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator />
        ) : (
          <Text style={styles.btnText}>Masuk</Text>
        )}
      </TouchableOpacity>

     <TouchableOpacity onPress={() => navigation.navigate("Register")}>
        <Text style={styles.toRegisterText}>
          Belum punya akun? <Text style={styles.toRegisterLink}>Daftar</Text>
        </Text>
     </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B1020",
    justifyContent: "center",
    padding: 22,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "white",
    textAlign: "center",
    marginBottom: 24,
  },
  input: {
    backgroundColor: "#141A33",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "white",
    borderWidth: 1,
    borderColor: "#232B4D",
    marginBottom: 12,
  },
  btn: {
    backgroundColor: "#4F7BFF",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 4,
  },
  btnText: {
    color: "white",
    fontWeight: "800",
    fontSize: 16,
  },
  linkBtn: {
    marginTop: 14,
    alignItems: "center",
  },
  linkText: {
    color: "#9AA4BF",
    fontSize: 14,
    fontWeight: "600",
  },
  toRegisterText: {
  marginTop: 18,
  textAlign: "center",
  color: "#AAB3CC", 
  fontSize: 14,
  fontWeight: "600",
  },
  toRegisterLink: {
    color: "white",  
    fontWeight: "800",
  },

});
