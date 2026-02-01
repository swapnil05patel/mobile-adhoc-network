import React, { useEffect, useState } from 'react';

function Dashboard() {
  const [devices, setDevices] = useState([]);
  const [latency, setLatency] = useState({});
  const [packetCount, setPacketCount] = useState(0);

  // Poll backend every 3 seconds for stats
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://<laptop-IP>:5000/stats`);
        const data = await res.json();
        setDevices(data.devices);
        setPacketCount(data.packet_count);
        setLatency(data.latency);
      } catch(err){ console.error(err); }
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{padding:"20px"}}>
      <h2>SMACN Dashboard</h2>
      <h4>Connected Devices: {devices.length}</h4>
      <ul>
        {devices.map(ip => <li key={ip}>{ip} - {latency[ip] ? `${latency[ip]}ms` : "No response"}</li>)}
      </ul>
      <h4>Total Packets Sent/Received: {packetCount}</h4>
    </div>
  )
}

export default Dashboard;
