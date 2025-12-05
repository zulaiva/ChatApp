import RNFS from "react-native-fs";

export async function imageToBase64(uri: string) {
  const base64 = await RNFS.readFile(uri, "base64");
  return base64;
}
