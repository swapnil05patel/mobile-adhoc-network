// frontend/react_app/src/components/Chat.js
import React, { useState } from "react";

function Chat({ messages, onSend }) {
  const [input, setInput] = useState("");

  const send = () => {
    if (input.trim()) {
      onSend(input.trim());
      setInput("");
    }
  };

  return (
    <div>
      <h2>Chat</h2>
      <div style={{ border: "1px solid black", height: "200px", overflow: "auto" }}>
        {messages.map((msg, i) => <div key={i}>{msg}</div>)}
      </div>
      <input value={input} onChange={(e) => setInput(e.target.value)} />
      <button onClick={send}>Send</button>
    </div>
  );
}

export default Chat;
