import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Register">;

export default function RegisterScreen({ navigation }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || password.length < 6) {
      Alert.alert("Error", "username wajib diisi & password min 6 karakter");
      return;
    }

    const email = `${username}@chatapp.local`;

    try {
      setLoading(true);

      const cred = await createUserWithEmailAndPassword(auth, email, password);

      await setDoc(doc(db, "users", cred.user.uid), {
        username,
        createdAt: Date.now(),
      });

      Alert.alert("Berhasil");
    } catch (e: any) {
      Alert.alert("Registrasi gagal", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header custom */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backIcon}>←</Text>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.headerSpacer} />
      </View>

      {/* Body */}
      <View style={styles.body}>
        <Text style={styles.title}>Registrasi</Text>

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
          onPress={handleRegister}
          activeOpacity={0.85}
          disabled={loading}
          style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
        >
          <Text style={styles.primaryTxt}>
            {loading ? "Loading..." : "Daftar"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.replace("Login")}
          activeOpacity={0.7}
          style={styles.linkWrap}
        >
          <Text style={styles.linkText}>
            Sudah punya akun? <Text style={styles.linkBold}>Login</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B1020",
  },

  // Header
  header: {
    height: 64,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#141A33",
    borderWidth: 1,
    borderColor: "#232B4D",
  },
  backIcon: {
    color: "white",
    fontSize: 20,
    fontWeight: "900",
    marginTop: -1,
  },
  backText: {
    color: "white",
    fontSize: 14,
    fontWeight: "700",
  },
  headerTitle: {
    color: "white",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  headerSpacer: {
    width: 70,
  },

  // Body
  body: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    marginTop: -30,
  },

  title: {
    fontSize: 30,
    color: "white",
    textAlign: "center",
    fontWeight: "900",
    marginBottom: 24,
  },
  subtitle: {
    fontSize: 13,
    color: "#9AA4BF",
    textAlign: "center",
    marginBottom: 25,
    fontWeight: "600",
  },

  input: {
    backgroundColor: "#141A33",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "white",
    borderWidth: 1,
    borderColor: "#232B4D",
    marginBottom: 12,
    fontSize: 15,
  },

  primaryBtn: {
    marginTop: 6,
    backgroundColor: "#4F7BFF",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#4F7BFF",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 3,
  },
  primaryTxt: {
    color: "white",
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 0.3,
  },

  linkWrap: {
    marginTop: 16,
    alignItems: "center",
  },
  linkText: {
    color: "#B8C0D9",
    fontSize: 13,
    fontWeight: "600",
  },
  linkBold: {
    color: "white",
    fontWeight: "900",
  },
});
