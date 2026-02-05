import { NavigationContainer } from "@react-navigation/native";
import LoginScreen from "./LoginScreen";
import CallingScreen from "./CallingScreen"
import { createNativeStackNavigator } from "@react-navigation/native-stack";

const Stack = createNativeStackNavigator();
const Navigation = ()=>{
    return(
<NavigationContainer>
      <Stack.Navigator initialRouteName="LoginScreen" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="LoginScreen" component={LoginScreen} />
        <Stack.Screen name="CallingScreen" component={CallingScreen} />
      </Stack.Navigator>
    </NavigationContainer>
    )
}
export default Navigation;