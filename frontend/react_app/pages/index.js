import { useEffect, useState, useRef } from "react";
import axios from "axios";
import io from "socket.io-client";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function Home() {
  const [devices, setDevices] = useState(0);
  const [latency, setLatency] = useState(0);
  const [traffic, setTraffic] = useState(0);
  const [message, setMessage] = useState("");
  const [logs, setLogs] = useState([]);
  const [channel, setChannel] = useState("emergency");
  const [broadcasts, setBroadcasts] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [latencyHistory, setLatencyHistory] = useState([]);
  const [trafficHistory, setTrafficHistory] = useState([]);
  const [deviceHistory, setDeviceHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [socketId, setSocketId] = useState("");
  const canvasRef = useRef(null);

  const API_BASE = "http://172.20.10.2:8000";
  const deviceIP = "172.20.10.2";

  // Particle background animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const particleCount = 50;

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
        this.radius = Math.random() * 2 + 1;
        this.opacity = Math.random() * 0.5 + 0.2;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
        if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
      }

      draw() {
        ctx.fillStyle = `rgba(100, 200, 255, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const animate = () => {
      ctx.fillStyle = "rgba(10, 20, 40, 0.1)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.update();
        p.draw();
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.strokeStyle = `rgba(100, 200, 255, ${0.2 * (1 - dist / 150)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await axios.get(`${API_BASE}/status`);
      setDevices(res.data.devices || 0);
      setLatency(res.data.latency || 0);
      setTraffic(res.data.traffic || 0);
      setLogs(res.data.logs || []);
      setBroadcasts(res.data.broadcasts || []);

      // Update history for graphs
      setLatencyHistory(prev => [...prev.slice(-19), res.data.latency || 0]);
      setTrafficHistory(prev => [...prev.slice(-19), res.data.traffic || 0]);
      setDeviceHistory(prev => [...prev.slice(-19), res.data.devices || 0]);
    } catch (err) {
      console.error("Backend not reachable", err.message);
    }
  };

  useEffect(() => {
    const socket = io(API_BASE, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    socket.on("connect", () => {
      console.log("Connected to backend via WebSocket");
      setSocketId(socket.id);
      socket.emit("register_device", { ip: deviceIP });
      fetchStatus();
    });

    socket.on("device_list", (deviceList) => {
      console.log("Device list updated:", deviceList);
      setDevices(deviceList.length);
      fetchStatus();
    });

    socket.on("ping_request", (data) => {
      console.log("Ping request received:", data);
      socket.emit("ping_response", { start: data.start, ip: data.ip });
    });

    socket.on("log_update", (data) => {
      console.log("Log update received:", data);
      setLogs(data.logs || []);
    });

    socket.on("broadcast", (data) => {
      console.log("Broadcast received:", data);
      setBroadcasts(prev => [...prev, data]);
    });

    fetchStatus();
    const interval = setInterval(fetchStatus, 2000);

    return () => {
      clearInterval(interval);
      socket.disconnect();
    };
  }, []);

  const sendBroadcast = async () => {
    if (!message.trim()) {
      alert("Enter a message first");
      return;
    }

    const broadcastData = {
      message: message,
      channel: channel,
      sender_sid: socketId,
      timestamp: new Date().toLocaleTimeString()
    };

    try {
      await axios.post(`${API_BASE}/broadcast`, broadcastData);
      setMessage("");
      fetchStatus();
    } catch (err) {
      console.error("Broadcast error:", err.response?.data || err.message);
      alert("Failed to send broadcast");
    }
  };

  const getChannelIcon = (ch) => {
    switch(ch) {
      case "emergency": return "🚨";
      case "info": return "ℹ️";
      case "chat": return "💬";
      default: return "📢";
    }
  };

  const getChannelColor = (ch) => {
    switch(ch) {
      case "emergency": return "#ff4444";
      case "info": return "#4488ff";
      case "chat": return "#44ff44";
      default: return "#888";
    }
  };

  const latencyChartData = {
    labels: Array.from({length: latencyHistory.length}, (_, i) => i),
    datasets: [{
      label: "Latency (ms)",
      data: latencyHistory,
      borderColor: "#64c8ff",
      backgroundColor: "rgba(100, 200, 255, 0.1)",
      tension: 0.4,
      fill: true
    }]
  };

  const trafficChartData = {
    labels: Array.from({length: trafficHistory.length}, (_, i) => i),
    datasets: [{
      label: "Traffic (KB)",
      data: trafficHistory,
      borderColor: "#00ff88",
      backgroundColor: "rgba(0, 255, 136, 0.1)",
      tension: 0.4,
      fill: true
    }]
  };

  const deviceChartData = {
    labels: Array.from({length: deviceHistory.length}, (_, i) => i),
    datasets: [{
      label: "Connected Devices",
      data: deviceHistory,
      borderColor: "#ff8844",
      backgroundColor: "rgba(255, 136, 68, 0.1)",
      tension: 0.4,
      fill: true
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        labels: { color: "#64c8ff" }
      }
    },
    scales: {
      y: {
        ticks: { color: "#64c8ff" },
        grid: { color: "rgba(100, 200, 255, 0.1)" }
      },
      x: {
        ticks: { color: "#64c8ff" },
        grid: { color: "rgba(100, 200, 255, 0.1)" }
      }
    }
  };

  return (
    <div style={containerStyle}>
      <canvas ref={canvasRef} style={canvasStyle} />
      
      <div style={layoutStyle} data-layout="true">
        {/* Hamburger Menu Button */}
        <button 
          style={hamburgerStyle}
          data-hamburger="true"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          ☰
        </button>

        {/* Sidebar */}
        <aside style={{...sidebarStyle, ...(sidebarOpen ? sidebarOpenStyle : sidebarClosedStyle)}} data-sidebar="true">
          <div style={logoStyle}>
            <h2>📡 SMACN</h2>
          </div>
          
          <nav style={navStyle}>
            <button 
              style={{...navItemStyle, ...(activeTab === "dashboard" ? activeTabStyle : {})}}
              onClick={() => {
                setActiveTab("dashboard");
                setSidebarOpen(false);
              }}
            >
              📊 Dashboard
            </button>
            <button 
              style={{...navItemStyle, ...(activeTab === "broadcasts" ? activeTabStyle : {})}}
              onClick={() => {
                setActiveTab("broadcasts");
                setSidebarOpen(false);
              }}
            >
              📢 Broadcasts
            </button>
            <button 
              style={{...navItemStyle, ...(activeTab === "logs" ? activeTabStyle : {})}}
              onClick={() => {
                setActiveTab("logs");
                setSidebarOpen(false);
              }}
            >
              📜 Logs
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main style={mainContentStyle} data-main-content="true">
          <header style={headerStyle}>
            <h1 style={titleStyle}>Secure Mobile Ad-Hoc Network</h1>
          </header>

          {/* Dashboard Tab */}
          {activeTab === "dashboard" && (
            <div style={contentStyle}>
              <div style={statsGridStyle} data-stats-grid="true">
                <div style={statCardStyle}>
                  <div style={statLabelStyle}>Connected Devices</div>
                  <div style={statValueStyle}>{devices}</div>
                  <div style={statUnitStyle}>nodes</div>
                </div>

                <div style={statCardStyle}>
                  <div style={statLabelStyle}>Network Latency</div>
                  <div style={statValueStyle}>{latency}</div>
                  <div style={statUnitStyle}>ms</div>
                </div>

                <div style={statCardStyle}>
                  <div style={statLabelStyle}>Traffic</div>
                  <div style={statValueStyle}>{traffic}</div>
                  <div style={statUnitStyle}>KB</div>
                </div>
              </div>

              <div style={chartsGridStyle} data-charts-grid="true">
                <div style={chartContainerStyle}>
                  <h3 style={chartTitleStyle}>Latency Trend</h3>
                  <Line data={latencyChartData} options={chartOptions} />
                </div>

                <div style={chartContainerStyle}>
                  <h3 style={chartTitleStyle}>Traffic Trend</h3>
                  <Line data={trafficChartData} options={chartOptions} />
                </div>

                <div style={chartContainerStyle}>
                  <h3 style={chartTitleStyle}>Connected Devices Trend</h3>
                  <Line data={deviceChartData} options={chartOptions} />
                </div>
              </div>
            </div>
          )}

          {/* Broadcasts Tab */}
          {activeTab === "broadcasts" && (
            <div style={contentStyle}>
              <div style={broadcastSectionStyle}>
                <h2 style={sectionTitleStyle}>Send Broadcast</h2>
                
                <div style={broadcastInputStyle}>
                  <select 
                    value={channel} 
                    onChange={(e) => setChannel(e.target.value)}
                    style={channelSelectStyle}
                  >
                    <option value="emergency">🚨 Emergency</option>
                    <option value="info">ℹ️ Info</option>
                    <option value="chat">💬 Chat</option>
                  </select>
                  
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && sendBroadcast()}
                    placeholder="Type your message..."
                    style={inputStyle}
                  />
                  
                  <button onClick={sendBroadcast} style={sendButtonStyle}>
                    Send
                  </button>
                </div>
              </div>

              <div style={broadcastSectionStyle}>
                <h2 style={sectionTitleStyle}>Messages</h2>
                <div style={messagesContainerStyle}>
                  {broadcasts.length === 0 ? (
                    <div style={emptyMessageStyle}>No broadcasts yet</div>
                  ) : (
                    broadcasts.map((bc, index) => (
                      <div key={index} style={{...messageItemStyle, borderLeftColor: getChannelColor(bc.channel)}}>
                        <div style={messageHeaderStyle}>
                          <span style={channelBadgeStyle(bc.channel)}>
                            {getChannelIcon(bc.channel)} {bc.channel.toUpperCase()}
                          </span>
                          <span style={senderStyle}>{bc.sender}</span>
                          <span style={timestampStyle}>{bc.timestamp}</span>
                        </div>
                        <div style={messageContentStyle}>{bc.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Logs Tab */}
          {activeTab === "logs" && (
            <div style={contentStyle}>
              <div style={broadcastSectionStyle}>
                <h2 style={sectionTitleStyle}>Network Logs</h2>
                <div style={logsContainerStyle}>
                  {logs.length === 0 ? (
                    <div style={emptyLogsStyle}>No logs yet</div>
                  ) : (
                    logs.map((log, index) => (
                      <div key={index} style={logLineStyle}>{log}</div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

const containerStyle = {
  position: "relative",
  width: "100vw",
  height: "100vh",
  overflow: "hidden",
  backgroundColor: "#0a1428",
  fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
};

const canvasStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  zIndex: 1
};

const layoutStyle = {
  position: "relative",
  zIndex: 2,
  display: "flex",
  height: "100vh"
};

const sidebarStyle = {
  width: "250px",
  backgroundColor: "rgba(10, 20, 40, 0.95)",
  borderRight: "2px solid rgba(100, 200, 255, 0.2)",
  padding: "20px",
  overflowY: "auto",
  backdropFilter: "blur(10px)",
  transition: "all 0.3s ease"
};

const sidebarOpenStyle = {
  position: "fixed",
  left: 0,
  top: 0,
  height: "100vh",
  zIndex: 999,
  width: "250px"
};

const sidebarClosedStyle = {
  display: "none"
};

const hamburgerStyle = {
  display: "none",
  position: "fixed",
  top: "20px",
  left: "20px",
  zIndex: 1000,
  backgroundColor: "rgba(100, 200, 255, 0.2)",
  border: "2px solid rgba(100, 200, 255, 0.5)",
  color: "#64c8ff",
  fontSize: "24px",
  padding: "10px 15px",
  borderRadius: "8px",
  cursor: "pointer",
  transition: "all 0.3s ease"
};

const logoStyle = {
  textAlign: "center",
  marginBottom: "30px",
  color: "#64c8ff",
  fontSize: "24px",
  fontWeight: "bold"
};

const navStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "10px"
};

const navItemStyle = {
  padding: "12px 15px",
  backgroundColor: "transparent",
  color: "#64c8ff",
  border: "2px solid rgba(100, 200, 255, 0.2)",
  borderRadius: "8px",
  cursor: "pointer",
  fontSize: "14px",
  fontWeight: "500",
  transition: "all 0.3s ease",
  textAlign: "left"
};

const activeTabStyle = {
  backgroundColor: "rgba(100, 200, 255, 0.2)",
  borderColor: "rgba(100, 200, 255, 0.8)",
  color: "#00ff88"
};

const mainContentStyle = {
  flex: 1,
  overflowY: "auto",
  padding: "30px"
};

const headerStyle = {
  marginBottom: "30px",
  color: "#fff"
};

const titleStyle = {
  fontSize: "32px",
  fontWeight: "bold",
  margin: 0,
  background: "linear-gradient(135deg, #64c8ff, #00ff88)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text"
};

const contentStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "30px"
};

const statsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "20px"
};

const statCardStyle = {
  background: "rgba(20, 40, 80, 0.8)",
  border: "2px solid rgba(100, 200, 255, 0.3)",
  borderRadius: "12px",
  padding: "25px",
  textAlign: "center",
  backdropFilter: "blur(10px)",
  transition: "all 0.3s ease"
};

const statLabelStyle = {
  fontSize: "14px",
  color: "#64c8ff",
  marginBottom: "10px",
  textTransform: "uppercase",
  letterSpacing: "1px"
};

const statValueStyle = {
  fontSize: "42px",
  fontWeight: "bold",
  color: "#00ff88",
  margin: "10px 0"
};

const statUnitStyle = {
  fontSize: "12px",
  color: "#888",
  textTransform: "uppercase"
};

const chartsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
  gap: "20px"
};

const chartContainerStyle = {
  background: "rgba(20, 40, 80, 0.8)",
  border: "2px solid rgba(100, 200, 255, 0.2)",
  borderRadius: "12px",
  padding: "20px",
  backdropFilter: "blur(10px)"
};

const chartTitleStyle = {
  color: "#64c8ff",
  margin: "0 0 15px 0",
  fontSize: "16px"
};

const broadcastSectionStyle = {
  background: "rgba(20, 40, 80, 0.6)",
  border: "2px solid rgba(100, 200, 255, 0.2)",
  borderRadius: "12px",
  padding: "25px",
  backdropFilter: "blur(10px)"
};

const sectionTitleStyle = {
  fontSize: "20px",
  color: "#64c8ff",
  margin: "0 0 20px 0",
  borderBottom: "2px solid rgba(100, 200, 255, 0.3)",
  paddingBottom: "10px"
};

const broadcastInputStyle = {
  display: "flex",
  gap: "10px",
  marginBottom: "20px"
};

const channelSelectStyle = {
  padding: "12px 15px",
  backgroundColor: "rgba(10, 20, 40, 0.8)",
  color: "#64c8ff",
  border: "2px solid rgba(100, 200, 255, 0.3)",
  borderRadius: "8px",
  fontSize: "14px",
  cursor: "pointer",
  transition: "all 0.3s ease"
};

const inputStyle = {
  flex: 1,
  padding: "12px 15px",
  backgroundColor: "rgba(10, 20, 40, 0.8)",
  color: "#fff",
  border: "2px solid rgba(100, 200, 255, 0.3)",
  borderRadius: "8px",
  fontSize: "14px",
  transition: "all 0.3s ease",
  outline: "none"
};

const sendButtonStyle = {
  padding: "12px 30px",
  backgroundColor: "linear-gradient(135deg, #ff4444, #ff8844)",
  color: "#fff",
  border: "none",
  borderRadius: "8px",
  fontSize: "14px",
  fontWeight: "bold",
  cursor: "pointer",
  transition: "all 0.3s ease",
  background: "linear-gradient(135deg, #ff4444, #ff8844)"
};

const messagesContainerStyle = {
  maxHeight: "500px",
  overflowY: "auto",
  display: "flex",
  flexDirection: "column",
  gap: "12px"
};

const messageItemStyle = {
  background: "rgba(10, 20, 40, 0.6)",
  border: "1px solid rgba(100, 200, 255, 0.2)",
  borderLeft: "4px solid #ff4444",
  borderRadius: "8px",
  padding: "15px",
  transition: "all 0.3s ease"
};

const messageHeaderStyle = {
  display: "flex",
  gap: "15px",
  alignItems: "center",
  marginBottom: "8px",
  fontSize: "12px",
  flexWrap: "wrap"
};

const channelBadgeStyle = (channel) => ({
  background: getChannelColor(channel),
  color: "#fff",
  padding: "4px 10px",
  borderRadius: "4px",
  fontWeight: "bold",
  fontSize: "11px"
});

const senderStyle = {
  color: "#64c8ff",
  fontWeight: "bold"
};

const timestampStyle = {
  color: "#888",
  marginLeft: "auto"
};

const messageContentStyle = {
  color: "#ddd",
  fontSize: "14px",
  lineHeight: "1.5"
};

const emptyMessageStyle = {
  textAlign: "center",
  color: "#666",
  padding: "30px",
  fontSize: "14px"
};

const logsContainerStyle = {
  backgroundColor: "#0a1428",
  color: "#00ff88",
  padding: "15px",
  borderRadius: "8px",
  fontFamily: "monospace",
  fontSize: "12px",
  maxHeight: "600px",
  overflowY: "auto",
  border: "1px solid rgba(0, 255, 136, 0.2)"
};

const logLineStyle = {
  margin: "4px 0",
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
  color: "#00ff88"
};

const emptyLogsStyle = {
  textAlign: "center",
  color: "#666",
  padding: "20px"
};

const getChannelColor = (ch) => {
  switch(ch) {
    case "emergency": return "#ff4444";
    case "info": return "#4488ff";
    case "chat": return "#44ff44";
    default: return "#888";
  }
};

// Add media query styles
if (typeof window !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    @media (max-width: 768px) {
      [data-hamburger] {
        display: block !important;
      }
      
      [data-sidebar] {
        position: fixed !important;
        left: -250px !important;
        top: 0 !important;
        height: 100vh !important;
        z-index: 999 !important;
        width: 250px !important;
        transition: left 0.3s ease !important;
      }
      
      [data-sidebar].open {
        left: 0 !important;
      }
      
      [data-main-content] {
        padding: 60px 15px 30px 15px !important;
      }
      
      [data-stats-grid] {
        grid-template-columns: 1fr !important;
      }
      
      [data-charts-grid] {
        grid-template-columns: 1fr !important;
      }
      
      [data-layout] {
        flex-direction: row !important;
      }
    }
    
    @media (min-width: 769px) {
      [data-hamburger] {
        display: none !important;
      }
      
      [data-sidebar] {
        position: relative !important;
        left: auto !important;
        width: 250px !important;
        display: block !important;
        height: auto !important;
        z-index: auto !important;
      }
      
      [data-layout] {
        flex-direction: row !important;
      }
    }
  `;
  if (document.head) {
    document.head.appendChild(style);
  }
}
