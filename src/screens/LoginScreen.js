import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import axios from 'axios';
import {useUserStore}  from '../store/useUserStore';

// Emulator ke liye 10.0.2.2 use karein, Physical device ke liye Computer ka IP
const BASE_URL = 'http://192.168.0.100:3000'; 

const LoginScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(''); // Password state add ki
  const [loading, setLoading] = useState(false);
    const setUser = useUserStore((state) => state.setUser);

  const handleLogin = async () => {
    // Validation mein password check bhi add kiya
    if (!email || !password) {
      Alert.alert('Error', 'Name, Email and Password are required');
      return;
    }

    setLoading(true);

    const userData = {
      email: email.toLowerCase().trim(),
      password: password, // Password bhej rahe hain
    };

    try {
      const response = await axios.post(`${BASE_URL}/login`, userData);
      console.log("Login Successful", response.data);

      if (response.status === 200) {
        setUser(response?.data?.user);
        setLoading(false);
        navigation.navigate('CallingScreen', { user: response.data.user });
      }
    } catch (error) {
      setLoading(false);
      const errorMsg = error.response?.data?.message || 'Server connection failed';
      Alert.alert('Login Error', errorMsg);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>WebRTC Video Call</Text>
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Email Address"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        {/* Password Input Field */}
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#999"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={true} // Taake password nazar na aaye
        />

        <TouchableOpacity 
          style={styles.loginBtn} 
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.loginText}>LOGIN</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4CAF50',
    textAlign: 'center',
    marginBottom: 40,
  },
  inputContainer: {
    backgroundColor: '#1e1e1e',
    padding: 20,
    borderRadius: 15,
    elevation: 10,
  },
  input: {
    backgroundColor: '#2c2c2c',
    color: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 16,
  },
  loginBtn: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  loginText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default LoginScreen;