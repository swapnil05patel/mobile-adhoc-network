// frontend/react_app/src/services/api.js
import { io } from "socket.io-client";

const SERVER_URL = "http://172.20.10.2:8000"; // your backend IP
export const socket = io(SERVER_URL, { transports: ["websocket"] });

export const sendMessage = (msg) => {
  socket.emit("message", msg);
};

export const onMessage = (callback) => {
  socket.on("message", callback);
};

export const onDeviceCount = (callback) => {
  socket.on("device_list", (list) => {
    callback({ devices: list });
  });
};
