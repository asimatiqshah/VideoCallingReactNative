import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Alert,
  Text,
  Platform,
  StyleSheet,
  FlatList,
} from 'react-native';
import {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  RTCView,
  mediaDevices,
} from 'react-native-webrtc';
import io from 'socket.io-client';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import {useUserStore}  from '../store/useUserStore';

// 1. Apne Laptop ka IP yahan dalein
const SOCKET_URL = 'http://192.168.0.100:3000'; 

const configuration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

const CallingScreen = () => {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isCallStarted, setIsCallStarted] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [remoteSocketId, setRemoteSocketId] = useState(null); // Jis se baat ho rahi hai

  const peerConnectionRef = useRef(null);
  const socketRef = useRef(null);

  // Fake User for Testing (Aap isko login screen se pass kar sakte hain)
  
  const currentUser = useUserStore((state) => state.user);
  console.log(currentUser);

  useEffect(() => {
    setupSocket();
    return () => {
      socketRef.current?.disconnect();
      stopMedia();
    };
  }, []);

  const setupSocket = () => {
    socketRef.current = io(SOCKET_URL);

    socketRef.current.on('connect', () => {
      console.log('Connected to Server:', socketRef.current.id);
      // Backend ko join event bhejna
      socketRef.current.emit('user-join', { user: currentUser });
    });

    // Online users ki list update karna
    socketRef.current.on('activeUsers', (users) => {
      console.log("activeUsers calling",users)
      setOnlineUsers(users);
    });

    socketRef.current.on('new-user-join', (newUser) => {
      console.log("new-user-join");
      setOnlineUsers((prev) => [...prev, newUser]);
    });

    // --- WebRTC Signaling Listeners ---

    socketRef.current.on('offer', async (data) => {
      console.log('Incoming Call from:', data.from);
      setRemoteSocketId(data.from);
      
      const stream = await initializeMedia();
      if (stream) {
        peerConnectionRef.current = createPeerConnection(stream, data.from);
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.offer));
        
        const answer = await peerConnectionRef.current.createAnswer();
        await peerConnectionRef.current.setLocalDescription(answer);
        
        socketRef.current.emit('answer', { to: data.from, answer });
        setIsCallStarted(true);
      }
    });

    socketRef.current.on('answer', async (data) => {
      console.log('Call Answered');
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
    });

    socketRef.current.on('ice-candidate', async (data) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    });

    socketRef.current.on('end-call',()=>{
      console.log("Call ended by other user");
      stopMedia();
    })
  };

  const requestPermissions = async () => {
    const cameraPerm = Platform.OS === 'android' ? PERMISSIONS.ANDROID.CAMERA : PERMISSIONS.IOS.CAMERA;
    const micPerm = Platform.OS === 'android' ? PERMISSIONS.ANDROID.RECORD_AUDIO : PERMISSIONS.IOS.MICROPHONE;
    const results = await Promise.all([request(cameraPerm), request(micPerm)]);
    return results.every(res => res === RESULTS.GRANTED);
  };

  const initializeMedia = async () => {
    const hasPermissions = await requestPermissions();
    if (!hasPermissions) {
      Alert.alert('Permission Error', 'Camera/Mic not granted');
      return null;
    }
    try {
      const stream = await mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode: 'user' },
      });
      setLocalStream(stream);
      return stream;
    } catch (err) {
      console.error('Media Error:', err);
      return null;
    }
  };

  const createPeerConnection = (stream, targetId) => {
    const pc = new RTCPeerConnection(configuration);

    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      if (event.streams[0]) setRemoteStream(event.streams[0]);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('ice-candidate', { to: targetId, candidate: event.candidate });
      }
    };

    return pc;
  };

  const startCall = async (targetSocketId) => {
    setRemoteSocketId(targetSocketId);
    const stream = await initializeMedia();
    if (stream) {
      peerConnectionRef.current = createPeerConnection(stream, targetSocketId);
      const offer = await peerConnectionRef.current.createOffer();
      await peerConnectionRef.current.setLocalDescription(offer);
      
      socketRef.current.emit('offer', { to: targetSocketId, offer });
      setIsCallStarted(true);
    }
  };

  const stopMedia = () => {

    if(peerConnectionRef.current){
      socketRef.current.emit('end-call',{to:remoteSocketId})
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setRemoteStream(null);
    setIsCallStarted(false);
  };

  console.log(currentUser)
  return (
    <View style={styles.container}>
      {/* Remote Video (Full Screen) */}
      <View style={styles.remoteContainer}>
        {remoteStream ? (
          <RTCView streamURL={remoteStream.toURL()} style={styles.video} objectFit="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Text style={{ color: 'white' }}>{isCallStarted ? "Connecting..." : "No Active Call"}</Text>
          </View>
        )}
      </View>

      {/* Local Video (Floating) */}
      {localStream && (
        <View style={styles.localVideoContainer}>
          <RTCView streamURL={localStream.toURL()} style={styles.video} objectFit="cover" />
        </View>
      )}

      {/* User List & Controls */}
      {!isCallStarted ? (
        <View style={styles.listContainer}>
          <Text style={styles.title}>Online Users</Text>
          <FlatList
            data={onlineUsers}
            keyExtractor={(item) => item.socketID}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.userCard} onPress={() => startCall(item.socketID)}>
                <Text style={styles.userName}>{item.email}</Text>
                <Text style={{ color: '#4CAF50' }}>Call</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      ) : (
        <TouchableOpacity style={styles.endCallBtn} onPress={stopMedia}>
          <Text style={styles.btnText}>End Call</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default CallingScreen;
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  remoteContainer: { flex: 1 },
  video: { flex: 1 },
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  localVideoContainer: {
    width: 120,
    height: 180,
    position: 'absolute',
    top: 40,
    right: 20,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#000',
    elevation: 5,
  },
  listContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: '40%',
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  userCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: '#222',
    borderRadius: 10,
    marginBottom: 10,
  },
  userName: { color: 'white' },
  endCallBtn: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: '#ff3b30',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
  },
  btnText: { color: 'white', fontWeight: 'bold' },
});