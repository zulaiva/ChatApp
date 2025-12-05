import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "local_messages_v1";

export async function saveLocalMessages(messages: any[]) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(messages));
  } catch (e) {
    console.log("saveLocalMessages error:", e);
  }
}

export async function loadLocalMessages(): Promise<any[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.log("loadLocalMessages error:", e);
    return [];
  }
}
