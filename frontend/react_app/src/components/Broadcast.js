// frontend/react_app/src/components/Broadcast.js
import React, { useState } from "react";

function Broadcast({ onSend }) {
  const [alertMsg, setAlertMsg] = useState("");

  const broadcast = () => {
    if (alertMsg.trim()) {
      onSend(`[ALERT] ${alertMsg}`);
      setAlertMsg("");
    }
  };

  return (
    <div>
      <h2>Broadcast Alert</h2>
      <input value={alertMsg} onChange={(e) => setAlertMsg(e.target.value)} />
      <button onClick={broadcast}>Send Alert</button>
    </div>
  );
}

export default Broadcast;
