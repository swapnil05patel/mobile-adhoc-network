import React, { useState } from 'react';
import { sendMessage } from '../services/api';

function FileTransfer({deviceList}) {
  const [file, setFile] = useState(null);

  const handleSendFile = () => {
    if(!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const data = reader.result;
      deviceList.forEach(ip => sendMessage(ip, data));
      alert("File sent to all devices");
    }
    reader.readAsText(file);
  }

  return (
    <div style={{padding:"20px"}}>
      <h3>File Transfer</h3>
      <input type="file" onChange={e=>setFile(e.target.files[0])}/><br/><br/>
      <button onClick={handleSendFile}>Send File</button>
    </div>
  )
}

export default FileTransfer;
