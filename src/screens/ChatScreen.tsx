import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ListRenderItem,
} from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { auth, messagesCollection, db } from "../services/firebase";
import {
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  doc,
  getDoc,
} from "firebase/firestore";
import { loadLocalMessages, saveLocalMessages } from "../services/localChat";
import { launchImageLibrary } from "react-native-image-picker";
import { imageToBase64 } from "../services/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { signOut } from "firebase/auth";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Chat">;

type MessageType = {
  id: string;
  text?: string;
  imageBase64?: string;
  user: string;
  createdAt: any;
};

export default function ChatScreen({ navigation }: Props) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [username, setUsername] = useState("Anon");
  const [isOnline, setIsOnline] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const unsubRef = useRef<null | (() => void)>(null);

  const handleLogout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      unsubRef.current?.();
      unsubRef.current = null;

      await AsyncStorage.setItem("force_logout", "1");

      await AsyncStorage.removeItem("saved_login");
      await AsyncStorage.removeItem("last_session");

      await signOut(auth);

    } catch (e) {
      Alert.alert("Logout gagal", "Coba lagi ya.");
    } finally {
      setLoggingOut(false);
    }
  }, [loggingOut]);

  // header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      headerTitle: "ChatApp",
      headerStyle: { backgroundColor: "#0F1429" },
      headerShadowVisible: false,
      headerTintColor: "white",
      headerTitleStyle: {
        color: "white",
        fontWeight: "800",
        fontSize: 18,
      },
      headerRight: () => (
        <TouchableOpacity
          onPress={handleLogout}
          disabled={loggingOut}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={{
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 999,
            backgroundColor: "#7baee9ff",
            borderWidth: 1,
            borderColor: "#003585ff",
            opacity: loggingOut ? 0.6 : 1,
          }}
        >
          <Text style={{ color: "#061d2cff", fontWeight: "800", fontSize: 12 }}>
            {loggingOut ? "..." : "Logout"}
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, loggingOut, handleLogout]);

  useEffect(() => {
    (async () => {
      const u = auth.currentUser;
      if (!u) return;
      const snap = await getDoc(doc(db, "users", u.uid));
      if (snap.exists()) setUsername(snap.data().username);
    })();
  }, []);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOnline(!!state.isConnected);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let unsubSnapshot: null | (() => void) = null;

    (async () => {
      const local = await loadLocalMessages();
      if (local.length) setMessages(local);
    })();

    if (isOnline) {
      const q = query(messagesCollection, orderBy("createdAt", "asc"));

      unsubSnapshot = onSnapshot(
        q,
        (snapshot) => {
          const list: MessageType[] = [];
          snapshot.forEach((d) => {
            list.push({ id: d.id, ...(d.data() as any) });
          });
          setMessages(list);
          saveLocalMessages(list);
        },
        (error) => {
          console.log("snapshot error:", error.code, error.message);
        }
      );

      unsubRef.current = unsubSnapshot;
    } else {
      unsubRef.current?.();
      unsubRef.current = null;
    }

    return () => {
      unsubSnapshot?.();
    };
  }, [isOnline]);

  const sendText = async () => {
    if (!message.trim()) return;

    const newMsg: MessageType = {
      id: Date.now().toString(),
      text: message,
      user: username,
      createdAt: new Date().toISOString(),
    };

    const next = [...messages, newMsg];
    setMessages(next);
    saveLocalMessages(next);

    if (isOnline) {
      try {
        await addDoc(messagesCollection, {
          text: message,
          user: username,
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.log("send firestore error:", e);
      }
    }

    setMessage("");
  };

  const pickAndSendImage = async () => {
    const res = await launchImageLibrary({
      mediaType: "photo",
      quality: 0.5,
      maxWidth: 800,
      maxHeight: 800,
    });

    const asset = res.assets?.[0];
    if (!asset?.uri) return;

    const base64 = await imageToBase64(asset.uri);

    if (base64.length > 800000) {
      Alert.alert("Gambar terlalu besar", "Pilih gambar yang lebih kecil ya.");
      return;
    }

    const newMsg: MessageType = {
      id: Date.now().toString(),
      imageBase64: base64,
      user: username,
      createdAt: new Date().toISOString(),
    };

    const next = [...messages, newMsg];
    setMessages(next);
    saveLocalMessages(next);

    if (isOnline) {
      try {
        await addDoc(messagesCollection, {
          imageBase64: base64,
          user: username,
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.log("upload image firestore error:", e);
      }
    }
  };

  const renderItem: ListRenderItem<MessageType> = ({ item }) => {
    const mine = item.user === username;

    return (
      <View style={[styles.msgRow, mine ? styles.rowRight : styles.rowLeft]}>
        {!mine && <Text style={styles.sender}>{item.user}</Text>}

        <View style={[styles.msgBox, mine ? styles.myMsg : styles.otherMsg]}>
          {item.text ? <Text style={styles.msgText}>{item.text}</Text> : null}

          {item.imageBase64 ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${item.imageBase64}` }}
              style={styles.image}
            />
          ) : null}
        </View>

        {mine && <Text style={styles.senderMe}>You</Text>}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {!isOnline && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>Kamu sedang offline</Text>
        </View>
      )}

      <FlatList<MessageType>
        data={messages}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
      />

      <View style={styles.inputBar}>
        <TouchableOpacity onPress={pickAndSendImage} style={styles.iconBtn}>
          <Text style={styles.iconText}>📷</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="Ketik pesan..."
          placeholderTextColor="#9AA4BF"
          value={message}
          onChangeText={setMessage}
        />

        <TouchableOpacity
          onPress={sendText}
          style={[styles.sendBtn, !message.trim() && { opacity: 0.5 }]}
          disabled={!message.trim()}
        >
          <Text style={styles.sendText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1020" },
  listContent: { padding: 12, paddingBottom: 90 },

  offlineBanner: {
    backgroundColor: "#2B2100",
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  offlineText: {
    color: "#FFD36E",
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
  },

  msgRow: { marginVertical: 6, maxWidth: "85%" },
  rowLeft: { alignSelf: "flex-start" },
  rowRight: { alignSelf: "flex-end", alignItems: "flex-end" },

  sender: {
    color: "#B8C0D9",
    fontSize: 11,
    marginBottom: 4,
    marginLeft: 4,
    fontWeight: "700",
  },
  senderMe: {
    color: "#7F8BB0",
    fontSize: 10,
    marginTop: 4,
    marginRight: 6,
    fontWeight: "700",
  },

  msgBox: {
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  myMsg: {
    backgroundColor: "#4F7BFF",
    borderColor: "#4F7BFF",
  },
  otherMsg: {
    backgroundColor: "#141A33",
    borderColor: "#232B4D",
  },
  msgText: {
    color: "white",
    fontSize: 15,
    lineHeight: 20,
  },

  image: {
    width: 210,
    height: 210,
    marginTop: 8,
    borderRadius: 10,
    backgroundColor: "#000",
  },

  inputBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: "#0F1429",
    borderTopWidth: 1,
    borderTopColor: "#232B4D",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#141A33",
    borderWidth: 1,
    borderColor: "#232B4D",
  },
  iconText: { fontSize: 18 },

  input: {
    flex: 1,
    backgroundColor: "#141A33",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "white",
    borderWidth: 1,
    borderColor: "#232B4D",
  },

  sendBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#7baee9ff",
  },
  sendText: {
    color: "white",
    fontWeight: "800",
    fontSize: 14,
  },
});
