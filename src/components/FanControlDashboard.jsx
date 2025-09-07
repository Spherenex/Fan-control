import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';
import './FanControlDashboard.css';

// Firebase configuration and imports
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyBi4imuMT5imCT-8IBULdyFqj-ZZtl68Do",
  authDomain: "regal-welder-453313-d6.firebaseapp.com",
  databaseURL: "https://regal-welder-453313-d6-default-rtdb.firebaseio.com",
  projectId: "regal-welder-453313-d6",
  storageBucket: "regal-welder-453313-d6.firebasestorage.app",
  messagingSenderId: "981360128010",
  appId: "1:981360128010:web:5176a72c013f26b8dbeff3",
  measurementId: "G-T67CCEJ8LW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

const FanControlDashboard = () => {
  const [sensorData, setSensorData] = useState({});
  const [angleInput, setAngleInput] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Data arrays for charts
  const [temperatureData, setTemperatureData] = useState([]);
  const [humidityData, setHumidityData] = useState([]);
  const [combinedData, setCombinedData] = useState([]);
  const [motionData, setMotionData] = useState([]);
  const [angleData, setAngleData] = useState([]);

  // Keep only last 20 data points for performance
  const MAX_DATA_POINTS = 20;

  const addDataPoint = (newData) => {
    const timestamp = new Date().toLocaleTimeString();
    
    // Temperature data
    setTemperatureData(prev => {
      const newArray = [...prev, {
        time: timestamp,
        temperature: newData.Temperature || 0
      }];
      return newArray.slice(-MAX_DATA_POINTS);
    });

    // Humidity data
    setHumidityData(prev => {
      const newArray = [...prev, {
        time: timestamp,
        humidity: newData.Humidity || 0
      }];
      return newArray.slice(-MAX_DATA_POINTS);
    });

    // Combined data for dual chart
    setCombinedData(prev => {
      const newArray = [...prev, {
        time: timestamp,
        temperature: newData.Temperature || 0,
        humidity: newData.Humidity || 0
      }];
      return newArray.slice(-MAX_DATA_POINTS);
    });

    // Motion data
    setMotionData(prev => {
      const newArray = [...prev, {
        time: timestamp,
        motion: newData.Motion ? 1 : 0
      }];
      return newArray.slice(-MAX_DATA_POINTS);
    });

    // Angle data
    setAngleData(prev => {
      const newArray = [...prev, {
        time: timestamp,
        angle: newData.Angle || 0,
        servoAngle: newData.ServoAngle || 0
      }];
      return newArray.slice(-MAX_DATA_POINTS);
    });
  };

  useEffect(() => {
    console.log('Initializing Firebase connection...');
    setLoading(true);
    setError(null);
    
    try {
      const dataRef = ref(database, '2_KS5203_Temp_control_fan');
      
      const unsubscribe = onValue(dataRef, 
        (snapshot) => {
          console.log('Firebase snapshot received:', snapshot.exists());
          const data = snapshot.val();
          console.log('Firebase data:', data);
          
          if (data) {
            setSensorData(data);
            addDataPoint(data);
            setIsConnected(true);
            setError(null);
          } else {
            console.log('No data found at path: 2_KS5203_Temp_control_fan');
            setError('No data found in database');
            setIsConnected(false);
          }
          setLoading(false);
        }, 
        (error) => {
          console.error('Firebase connection error:', error);
          setError(`Connection error: ${error.message}`);
          setIsConnected(false);
          setLoading(false);
        }
      );

      return () => {
        console.log('Cleaning up Firebase listener');
        unsubscribe();
      };
    } catch (err) {
      console.error('Firebase initialization error:', err);
      setError(`Initialization error: ${err.message}`);
      setLoading(false);
    }
  }, []);

  const updateMode = async (newMode) => {
    try {
      console.log('Updating mode to:', newMode);
      const modeRef = ref(database, '2_KS5203_Temp_control_fan/Mode');
      await set(modeRef, newMode);
      console.log('Mode successfully updated to:', newMode);
    } catch (error) {
      console.error('Error updating mode:', error);
      alert(`Failed to update mode: ${error.message}`);
    }
  };

const updateAngle = async () => {
  if (angleInput === '' || isNaN(angleInput)) {
    alert('Please enter a valid angle');
    return;
  }

  const inputVal = parseInt(angleInput);
  if (inputVal < 0 || inputVal > 100) {
    alert('Value must be between 0 and 100');
    return;
  }

  // Map 0–100 to 0–180
  const mappedAngle = Math.round((inputVal * 180) / 100);

  try {
    console.log('Updating angle to (mapped):', mappedAngle);
    const angleRef = ref(database, '2_KS5203_Temp_control_fan/Angle');
    await set(angleRef, mappedAngle);
    setAngleInput('');
    console.log('Angle successfully updated to:', mappedAngle);
  } catch (error) {
    console.error('Error updating angle:', error);
    alert(`Failed to update angle: ${error.message}`);
  }
};

  const handleAngleKeyPress = (e) => {
    if (e.key === 'Enter') {
      updateAngle();
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <div className="loading-text">
            <h2>Connecting to Firebase</h2>
            <p>Establishing real-time connection...</p>
            <small>Database: regal-welder-453313-d6</small>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <h2>Connection Error</h2>
          <p className="error-message">{error}</p>
          <button className="retry-btn" onClick={() => window.location.reload()}>
            🔄 Retry Connection
          </button>
          <div className="debug-info">
            <h4>Debug Information:</h4>
            <div className="debug-details">
              <span>Database URL:</span>
              <span>{firebaseConfig.databaseURL}</span>
            </div>
            <div className="debug-details">
              <span>Path:</span>
              <span>2_KS5203_Temp_control_fan</span>
            </div>
            <p>Check browser console for more details</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-title">
            <h1>🌀 Smart Fan Control</h1>
            <p>Real-time IoT Dashboard</p>
          </div>
          <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            <div className="status-indicator">
              <div className="status-dot"></div>
              <div className="status-text">
                <span className="status-label">
                  {isConnected ? 'Connected' : 'Disconnected'}
                </span>
                <small>Firebase Realtime DB</small>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard */}
      <main className="dashboard-main">
        {/* Sensor Cards */}
        <section className="sensors-section">
          <div className="sensor-card temperature-card">
            <div className="sensor-header">
              <div className="sensor-icon">🌡️</div>
              <div className="sensor-info">
                <h3>Temperature</h3>
                <span className="sensor-unit">Celsius</span>
              </div>
            </div>
            <div className="sensor-value">{sensorData.Temperature || '--'}°C</div>
            <div className="sensor-trend">
              <span className="trend-indicator">📈</span>
              <span>Real-time</span>
            </div>
          </div>

          <div className="sensor-card humidity-card">
            <div className="sensor-header">
              <div className="sensor-icon">💧</div>
              <div className="sensor-info">
                <h3>Humidity</h3>
                <span className="sensor-unit">Percentage</span>
              </div>
            </div>
            <div className="sensor-value">{sensorData.Humidity || '--'}%</div>
            <div className="sensor-trend">
              <span className="trend-indicator">📊</span>
              <span>Real-time</span>
            </div>
          </div>

          <div className="sensor-card motion-card">
            <div className="sensor-header">
              <div className="sensor-icon">🏃</div>
              <div className="sensor-info">
                <h3>Motion</h3>
                <span className="sensor-unit">Detection</span>
              </div>
            </div>
            <div className={`sensor-value motion-value ${sensorData.Motion ? 'detected' : 'none'}`}>
              {sensorData.Motion ? 'Detected' : 'None'}
            </div>
            <div className="sensor-trend">
              <span className="trend-indicator">{sensorData.Motion ? '🟢' : '🔴'}</span>
              <span>{sensorData.Motion ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </section>

        {/* Control Panel */}
        <section className="controls-section">
          <div className="control-card mode-control">
            <div className="control-header">
              <h3>🎛️ Mode Control</h3>
              <span className="control-subtitle">Fan Operation Mode</span>
            </div>
            <div className="mode-buttons">
              <button 
                className={`mode-btn auto-btn ${sensorData.Mode === 'A' ? 'active' : ''}`}
                onClick={() => updateMode('A')}
              >
                <span className="btn-icon">🤖</span>
                <span className="btn-text">Auto</span>
              </button>
              <button 
                className={`mode-btn manual-btn ${sensorData.Mode === 'M' ? 'active' : ''}`}
                onClick={() => updateMode('M')}
              >
                <span className="btn-icon">👋</span>
                <span className="btn-text">Manual</span>
              </button>
            </div>
            <div className="current-mode">
              <span className="mode-label">Current Mode:</span>
              <span className={`mode-value ${sensorData.Mode === 'A' ? 'auto' : 'manual'}`}>
                {sensorData.Mode === 'A' ? '🤖 Auto' : '👋 Manual'}
              </span>
            </div>
          </div>

          <div className={`control-card angle-control ${sensorData.Mode !== 'M' ? 'disabled' : ''}`}>
            <div className="control-header">
              <h3>🎯 Angle Control</h3>
              <span className="control-subtitle">Servo Positioning</span>
              {sensorData.Mode !== 'M' && (
                <div className="mode-warning">
                  <span>⚠️ Available only in Manual mode</span>
                </div>
              )}
            </div>
            <div className="angle-display">
              <div className="current-angle">
                <span className="angle-label">Current Angle</span>
                <span className="angle-value">{sensorData.Angle || 0}°</span>
                <small className="angle-mapped">
                  (Input equivalent: {sensorData.Angle ? Math.round((sensorData.Angle * 100) / 180) : 0})
                </small>
              </div>
              <div className="servo-angle">
                <span className="angle-label">Servo Position</span>
                <span className="angle-value">{sensorData.ServoAngle || 0}°</span>
                <small className="angle-mapped">
                  (Input equivalent: {sensorData.ServoAngle ? Math.round((sensorData.ServoAngle * 100) / 180) : 0})
                </small>
              </div>
            </div>
            <div className="mapping-examples">
              <div className="mapping-info">
                <h4>📊 Input Mapping Examples:</h4>
                <div className="mapping-row">
                  <span>Input 0 → 0°</span>
                  <span>Input 25 → 45°</span>
                  <span>Input 50 → 90°</span>
                  <span>Input 75 → 135°</span>
                  <span>Input 100 → 180°</span>
                </div>
              </div>
            </div>
            <div className="angle-input-section">
              <div className="angle-preview">
                {angleInput && !isNaN(angleInput) && angleInput >= 0 && angleInput <= 100 && (
                  <div className="preview-mapping">
                    <span>Preview: {angleInput} → {Math.round((parseFloat(angleInput) * 180) / 100)}°</span>
                  </div>
                )}
              </div>
              <div className="angle-input-group">
                <input
                  type="number"
                  className="angle-input"
                  placeholder="0-100"
                  value={angleInput}
                  onChange={(e) => setAngleInput(e.target.value)}
                  onKeyPress={handleAngleKeyPress}
                  min="0"
                  max="100"
                  step="1"
                  disabled={sensorData.Mode !== 'M'}
                />
                <button 
                  className="angle-btn" 
                  onClick={updateAngle}
                  disabled={sensorData.Mode !== 'M'}
                >
                  <span>✓</span>
                  Set
                </button>
              </div>
              <small className="input-hint">
                {sensorData.Mode === 'M' 
                  ? (
                    <>
                      Enter value 0-100 (maps to 0-180°)
                      {angleInput && (
                        <span className="input-validation">
                          {angleInput === '100' ? ' • Maximum reached' : 
                           angleInput === '0' ? ' • Minimum value' : ''}
                        </span>
                      )}
                    </>
                  )
                  : 'Switch to Manual mode to control angle'
                }
              </small>
            </div>
          </div>
        </section>

        {/* Charts Section */}
        <section className="charts-section">
          {/* Main Combined Chart - Full Width */}
          <div className="chart-card main-chart">
            <div className="chart-header">
              <h3>📈 Environmental Trends</h3>
              <span className="chart-subtitle">Temperature & Humidity Over Time</span>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={combinedData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" opacity={0.7} />
                  <XAxis 
                    dataKey="time" 
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={{ stroke: '#e5e7eb' }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={{ stroke: '#e5e7eb' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(255,255,255,0.98)', 
                      border: 'none', 
                      borderRadius: '12px',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                      fontSize: '14px'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="temperature" 
                    stroke="#ef4444" 
                    strokeWidth={3}
                    dot={{ fill: '#ef4444', strokeWidth: 2, r: 5 }}
                    activeDot={{ r: 6, stroke: '#ef4444', strokeWidth: 2, fill: '#fff' }}
                    name="Temperature (°C)"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="humidity" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', strokeWidth: 2, r: 5 }}
                    activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2, fill: '#fff' }}
                    name="Humidity (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Secondary Charts Row */}
          <div className="charts-row">
            <div className="chart-card temperature-chart">
              <div className="chart-header">
                <h3>🌡️ Temperature</h3>
                <span className="chart-subtitle">Historical Data</span>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={temperatureData} margin={{ top: 15, right: 15, left: 15, bottom: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" opacity={0.5} />
                    <XAxis 
                      dataKey="time" 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(239, 68, 68, 0.95)', 
                        border: 'none', 
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '12px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="temperature" 
                      stroke="#ef4444" 
                      fill="url(#temperatureGradient)"
                      strokeWidth={2}
                    />
                    <defs>
                      <linearGradient id="temperatureGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="chart-card humidity-chart">
              <div className="chart-header">
                <h3>💧 Humidity</h3>
                <span className="chart-subtitle">Historical Data</span>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={humidityData} margin={{ top: 15, right: 15, left: 15, bottom: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" opacity={0.5} />
                    <XAxis 
                      dataKey="time" 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(59, 130, 246, 0.95)', 
                        border: 'none', 
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '12px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="humidity" 
                      stroke="#3b82f6" 
                      fill="url(#humidityGradient)"
                      strokeWidth={2}
                    />
                    <defs>
                      <linearGradient id="humidityGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Charts Row */}
          <div className="charts-row">
            <div className="chart-card motion-chart">
              <div className="chart-header">
                <h3>🏃 Motion Detection</h3>
                <span className="chart-subtitle">Activity Timeline</span>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={motionData} margin={{ top: 15, right: 15, left: 15, bottom: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" opacity={0.5} />
                    <XAxis 
                      dataKey="time" 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      domain={[0, 1]}
                      tickFormatter={(value) => value === 1 ? 'Yes' : 'No'}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(34, 197, 94, 0.95)', 
                        border: 'none', 
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '12px'
                      }}
                      formatter={(value) => [value === 1 ? 'Detected' : 'None', 'Motion']}
                    />
                    <Bar 
                      dataKey="motion" 
                      fill="#22c55e"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="chart-card angle-chart">
              <div className="chart-header">
                <h3>🎯 Angle Control</h3>
                <span className="chart-subtitle">Servo Positioning</span>
              </div>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={angleData} margin={{ top: 15, right: 15, left: 15, bottom: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" opacity={0.5} />
                    <XAxis 
                      dataKey="time" 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      domain={[0, 180]}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(0,0,0,0.85)', 
                        border: 'none', 
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '12px'
                      }}
                    />
                    <Legend />
                    <Line 
                      type="stepAfter" 
                      dataKey="angle" 
                      stroke="#8b5cf6" 
                      strokeWidth={2}
                      dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                      name="Target"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="servoAngle" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                      name="Actual"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default FanControlDashboard;