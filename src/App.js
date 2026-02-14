import React, { useState, useEffect } from "react";

/* ---------- MAP SECTION (iframe) ---------- */
function MapSection() {
  return (
    <iframe
      src="/map.html"
      title="Map"
      style={{
        width: "100%",
        height: "80vh",
        border: "none",
        borderRadius: "15px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
      }}
    />
  );
}

/* ---------- MAIN APP ---------- */
export default function App() {
  const [page, setPage] = useState("home");
  const [location, setLocation] = useState("busstand");
  const [statusData, setStatusData] = useState({});

  const cameraConfig = {
    busstand: ["entry", "exit", "waiting", "busstop"],
    railway: ["entry", "exit", "ticket", "platform1", "platform2", "platform3", "waiting"],
    mall: ["entry", "exit", "shops", "waiting"],
    temple: ["entry", "exit", "food", "inside"],
  };

  const cameras = cameraConfig[location];

  useEffect(() => {
    const interval = setInterval(() => {
      fetch("http://127.0.0.1:5000/status")
        .then(res => res.json())
        .then(data => setStatusData(data))
        .catch(() => {});
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const totalPeople = Object.values(statusData).reduce(
    (sum, val) => sum + (val.count || 0),
    0
  );

  const NavBtn = ({ name }) => (
    <button
      onClick={() => setPage(name)}
      style={{
        background: page === name ? "#1e40af" : "transparent",
        color: "#fff",
        border: "none",
        padding: "10px 16px",
        cursor: "pointer",
        fontSize: "15px",
        borderRadius: "8px",
      }}
    >
      {name.toUpperCase()}
    </button>
  );

  return (
    <div style={{ fontFamily: "Arial", background: "#e0f2fe", minHeight: "100vh" }}>
      
      {/* NAVBAR */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "15px 30px",
        background: "#1e3a8a",
        color: "#fff"
      }}>
        <h2>Smart City Crowd System</h2>
        <div style={{ display: "flex", gap: "10px" }}>
          <NavBtn name="home" />
          <NavBtn name="map" />
          <NavBtn name="district" />
          <NavBtn name="about" />
          <NavBtn name="contact" />
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ padding: "25px" }}>

        {page === "home" && (
          <>
            <h1>Live Crowd Dashboard</h1>
            <p>Total People Detected: <b>{totalPeople}</b></p>

            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              style={{ padding: "10px", borderRadius: "10px" }}
            >
              <option value="busstand">Bus Stand</option>
              <option value="railway">Railway Station</option>
              <option value="mall">Mall</option>
              <option value="temple">Temple</option>
            </select>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px,1fr))",
              gap: "20px",
              marginTop: "20px"
            }}>
              {cameras.map(area => {
                const key = `${location}_${area}`;
                const status = statusData[key] || {};
                return (
                  <div key={key} style={{ background: "#fff", borderRadius: "15px" }}>
                    <img
                      src={`http://127.0.0.1:5000/video/${location}/${area}`}
                      alt={area}
                      style={{ width: "100%", height: "180px", objectFit: "cover" }}
                    />
                    <div style={{ padding: "10px" }}>
                      <h3>{area}</h3>
                      <p>People: {status.count || 0}</p>
                      <b>{status.zone}</b>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {page === "map" && <MapSection />}

        {page === "district" && (
          <>
            <h1>District Places</h1>
            <ul>
              <li>Bus Stand</li>
              <li>Railway Station</li>
              <li>Mall</li>
              <li>Temple</li>
            </ul>
          </>
        )}

        {page === "about" && (
          <>
            <h1>About</h1>
            <p>
              Smart City Crowd Monitoring System using CCTV,
              YOLO-based people detection, and real-time alerts.
            </p>
          </>
        )}

        {page === "contact" && (
          <>
            <h1>Contact</h1>
            <p>Email: smartcity@gmail.com</p>
            <p>Phone: +91 9876543210</p>
          </>
        )}
      </div>
    </div>
  );
}
