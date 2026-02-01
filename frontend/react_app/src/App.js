// frontend/react_app/src/App.js
import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import Chat from "./components/Chat";
import Broadcast from "./components/Broadcast";

// Replace this with your laptop IP where Flask-SocketIO server is running
const SERVER_URL = "http://172.20.10.2:8000";

function App() {
  const [messages, setMessages] = useState([]);
  const [devices, setDevices] = useState([]);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Connect to backend via SocketIO
    const newSocket = io(SERVER_URL, { transports: ["websocket"] });
    setSocket(newSocket);

    // Listen for connected device list
    newSocket.on("device_list", (list) => {
      setDevices(list);
    });

    // Listen for broadcast messages
    newSocket.on("message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Send a message to the server
  const handleSend = (msg) => {
    if (socket) {
      socket.emit("message", msg);
      setMessages((prev) => [...prev, `You: ${msg}`]);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>SMACN - Secure Mobile Ad-Hoc Network</h1>
      <h3>Connected Devices: {devices.length}</h3>
      <ul>
        {devices.map((ip, i) => (
          <li key={i}>{ip}</li>
        ))}
      </ul>

      <Chat messages={messages} onSend={handleSend} />
      <Broadcast onSend={handleSend} />
    </div>
  );
}

export default App;
