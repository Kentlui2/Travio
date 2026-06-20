import { Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'

export default function App() {
  return (
    <View className="flex-1 items-center justify-center bg-black">
      <Text className="text-white text-2xl font-bold">Travio 🌍</Text>
      <Text className="text-orange-400 text-sm mt-2">Your travel map awaits</Text>
      <StatusBar style="light" />
    </View>
  )
}