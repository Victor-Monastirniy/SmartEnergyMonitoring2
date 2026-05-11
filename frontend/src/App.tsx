import { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom'; // Додано для навігації
import mqtt from 'mqtt';
import {
  Cpu, Smartphone, Refrigerator
} from 'lucide-react';
import type {HistoryPoint, SystemStatus, ConsumerDevice} from './types';
import AnalyticsPage from "./components/AnalyticsPage.tsx"; // Імпорт вашої сторінки аналітики
import ComparisonPage from "./components/ComparisonPage.tsx";
import { Dashboard } from './components/Dashboard.tsx';

let globalMqttClient: mqtt.MqttClient | null = null;



const MAX_CHART_POINTS = 50;

const App = () => {
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [isMqttConnected, setIsMqttConnected] = useState(false);
  const isMqttConnectedRef = useRef(isMqttConnected);
  useEffect(() => {
    isMqttConnectedRef.current = isMqttConnected;
  }, [isMqttConnected]);
  const [ingestorInfo, setIngestorInfo] = useState<Object | null>({
    status: 'waiting',
    lastRecordTime: null,
    secondsSinceLastRecord: null,
    message: 'Очікування на відповідь від бази даних'
  });
  const lastDataTime = useRef<number>(Date.now());

  const [status, setStatus] = useState<SystemStatus>({
    solarPower: 0,
    chargePower: 0,
    dischargePower: 0,
    solarV: 0,
    solarA: 0,
    dischargeV: 0,
    dischargeA: 0,
    batteryCharge: 82,
    batteryTemp: 24.5,
    mpptEfficiency: 0,
  });

  const [devices, setDevices] = useState<ConsumerDevice[]>([
    { id: 'dev1', name: 'Прилад 1', consumption: 0, voltage: 0, current: 0, icon: Cpu, color: 'text-indigo-500' },
    { id: 'dev2', name: 'Прилад 2', consumption: 0, voltage: 0, current: 0, icon: Refrigerator, color: 'text-amber-500' },
    { id: 'dev3', name: 'Прилад 3', consumption: 0, voltage: 0, current: 0, icon: Smartphone, color: 'text-emerald-500' },
  ]);

  const formatTime = (date: Date) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  useEffect(() => {
     fetch('http://localhost:3000/api/history')
         .then(res => res.json())
         .then(data => {
           const historyData = data.map((d: any) => ({
             timestamp: new Date(d.time).getTime(),
             time: formatTime(new Date(d.time)),
             solar: d.solar_p || 0,
             consumption: d.discharge_p || 0,
             solar_v: d.solar_v || 0,
             solar_i: d.solar_i || 0,
             charge_v: d.charge_v || 0,
             charge_i: d.charge_i || 0,
             discharge_v: d.discharge_v || 0,
             discharge_i: d.discharge_i || 0,
           })).sort((a: any, b: any) => a.timestamp - b.timestamp)
              .slice(-MAX_CHART_POINTS);
  
           setHistory(historyData);
         })
         .catch(err => console.error("History load failed", err));

     // Підключення до MQTT сервера
    if (!globalMqttClient) {
      globalMqttClient = mqtt.connect('ws://localhost:9001', {
        clientId: 'smart_ui_' + Math.random().toString(16).substring(2, 8),
      });
    }

    const client = globalMqttClient;
    client.on('connect', () => client.subscribe(['sensor/data'])); // підписка на тему "sensor/data"

    const handleMessage = (topic: string, message: Buffer) => {
      try {
        const payload = JSON.parse(message.toString());

        if (topic === 'sensor/data') {
          if (payload.status === 'offline') {
            setIsMqttConnected(false);
            setDevices(prev => prev.map(d => ({ ...d, voltage: 0, current: 0, consumption: 0 })));
            return;
          }
          if (payload.status === 'online') {
            setIsMqttConnected(true);
          } else if (payload.status === undefined) { // Обробник для повідомлень, які містять дані, але не мають статусу
             setIsMqttConnected(true);
          }
          lastDataTime.current = Date.now();

          const pS = (payload.solar?.v || 0) * (payload.solar?.i || 0);
          const pD = (payload.discharge?.v || 0) * (payload.discharge?.i || 0);
          const dataTimestamp = payload.timestamp ? new Date(payload.timestamp) : new Date();

          setStatus(prev => ({
            ...prev,
            solarPower: pS,
            solarV: payload.solar?.v || 0,
            solarA: payload.solar?.i || 0,
            chargePower: (payload.charge?.v || 0) * (payload.charge?.i || 0),
            dischargePower: pD,
            dischargeV: payload.discharge?.v || 0,
            dischargeA: payload.discharge?.i || 0,
            batteryCharge: payload.battery?.charge || prev.batteryCharge,
            mpptEfficiency: pS > 0 ? (((payload.charge?.v || 0) * (payload.charge?.i || 0)) / pS) * 100 : 0,
          }));

          setHistory(prev => {
            const newPoint: HistoryPoint = {
              timestamp: dataTimestamp.getTime(),
              time: formatTime(dataTimestamp),
              solar: pS,
              consumption: pD,
              solar_v: payload.solar?.v || 0,
              solar_i: payload.solar?.i || 0,
              charge_v: payload.charge?.v || 0,
              charge_i: payload.charge?.i || 0,
              discharge_v: payload.discharge?.v || 0,
              discharge_i: payload.discharge?.i || 0
            };
            return [...prev, newPoint].sort((a, b) => a.timestamp - b.timestamp).slice(-MAX_CHART_POINTS);
          });

          if (payload.devices) {
            setDevices(prev => prev.map(d => {
              const devData = payload.devices[d.id];
              return devData ? { ...d, voltage: devData.v, current: devData.i, consumption: devData.v * devData.i } : d;
            }));
          }
        }
      } catch (e) { console.error("Data error", e); }
    };

    client.on('message', handleMessage);

    const intervalMqttMonitoring = setInterval(() => {
      if (Date.now() - lastDataTime.current > 5000) {
        setIsMqttConnected(false);
        setDevices(prev => prev.map(d => ({ ...d, voltage: 0, current: 0, consumption: 0 })));
      }
    }, 2000);

    const intervalIngestorMonitoring = setInterval(() => {
      // Check ingestor status
      if(!isMqttConnectedRef.current){
        console.log("HERE!")
        console.log(ingestorInfo)
        console.log(isMqttConnected)
        setIngestorInfo({
          status: "error",
          errorDetails: "Система Офлайн, дані не передаються і нема що зберігати"
        })
        return
      }
      fetch('http://localhost:3000/api/status')
          .then(res => res.json())
          .then(data => setIngestorInfo(data))
          .catch(() => setIngestorInfo({
            status: "error",
            errorDetails: "Не вийшло встановити зв'язок з History-API модулем. Стан бази даних невідомий"
          }));
    }, 10000)

    return () => {
      client.removeListener('message', handleMessage);
      clearInterval(intervalMqttMonitoring);
      clearInterval(intervalIngestorMonitoring);
    };
  }, []);

  return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={
            <Dashboard
                history={history}
                status={status}
                devices={devices}
                isMqttConnected={isMqttConnected}
                ingestorInfo={ingestorInfo}
            />
          } />
          <Route path="/analytics/:type" element={<AnalyticsPage />} />
          <Route path="/comparison" element={<ComparisonPage />} />
        </Routes>
      </BrowserRouter>
  );
};

export default App;